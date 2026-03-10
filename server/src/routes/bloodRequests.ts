import { Response } from 'express'
import * as admin from 'firebase-admin'
import { db } from '../services/firebase'
import { findDonorsWithinRadius, donorSnapshotToInfo } from '../services/donorFinder'
import {
  sendBloodRequestAlerts,
  notifyRequesterDonorAccepted,
} from '../services/notificationService'
import {
  validateBloodRequestInput,
  assertHospitalVerified,
  getCooldownMinutes,
  type ApiError,
  type CreateBloodRequestPayload,
} from '../utils/validation'
import type { AuthRequest } from '../middleware/auth'

function isApiError(err: unknown): err is ApiError {
  return err instanceof Error && 'code' in err && 'status' in err
}

function sendError(res: Response, err: unknown): void {
  if (isApiError(err)) {
    res.status(err.status).json({ error: err.code, message: err.message })
    return
  }
  console.error(err)
  res.status(500).json({
    error: 'internal',
    message: err instanceof Error ? err.message : 'Internal server error',
  })
}

export async function createBloodRequest(req: AuthRequest, res: Response): Promise<void> {
  try {
    const uid = req.uid!
    const payload = validateBloodRequestInput(req.body) as CreateBloodRequestPayload

    const userDoc = await db.collection('users').doc(uid).get()
    if (!userDoc.exists) {
      res.status(409).json({ error: 'failed-precondition', message: 'User profile not found' })
      return
    }
    const userData = userDoc.data()!
    if (userData.blocked === true) {
      res.status(403).json({ error: 'permission-denied', message: 'User is blocked' })
      return
    }
    assertHospitalVerified(userData)

    const now = admin.firestore.Timestamp.now()
    const cooldownEnd = new admin.firestore.Timestamp(
      now.seconds + getCooldownMinutes() * 60,
      now.nanoseconds
    )

    const recentByRequester = await db
      .collection('bloodRequests')
      .where('requesterId', '==', uid)
      .orderBy('createdAt', 'desc')
      .limit(10)
      .get()

    const activeDoc = recentByRequester.docs.find((d) => d.data().status === 'active')
    if (activeDoc) {
      res.status(409).json({
        error: 'failed-precondition',
        message: 'You already have an active request',
      })
      return
    }

    if (!recentByRequester.empty) {
      const last = recentByRequester.docs[0].data()
      const cooldownUntil = last.cooldownUntil as admin.firestore.Timestamp | undefined
      if (cooldownUntil && cooldownUntil.toMillis() > Date.now()) {
        res.status(409).json({
          error: 'failed-precondition',
          message: `Please wait until cooldown ends (${getCooldownMinutes()} minutes between requests)`,
        })
        return
      }
    }

    let lat = payload.latitude ?? userData.location?.latitude
    let lng = payload.longitude ?? userData.location?.longitude
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      lat = 0
      lng = 0
    }
    const location = new admin.firestore.GeoPoint(lat, lng)

    const urgency =
      payload.urgency === 'Urgent' || payload.urgency === 'Critical'
        ? payload.urgency
        : 'Normal'

    const ref = await db.collection('bloodRequests').add({
      requesterId: uid,
      bloodGroup: payload.bloodGroup,
      units: payload.units,
      hospitalName: payload.hospitalName,
      urgency,
      location,
      status: 'active',
      createdAt: now,
      cooldownUntil: cooldownEnd,
    })

    const donorDocs = await findDonorsWithinRadius(lat, lng, payload.bloodGroup, uid)
    const donors = donorDocs.map((doc) => ({
      doc,
      info: donorSnapshotToInfo(doc),
    }))

    await sendBloodRequestAlerts(donors, ref.id, {
      bloodGroup: payload.bloodGroup,
      units: payload.units,
      hospitalName: payload.hospitalName,
      urgency,
    })

    await db.collection('analytics').add({
      type: 'request_created',
      requestId: ref.id,
      requesterId: uid,
      donorsNotified: donors.length,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    })

    res.status(200).json({ requestId: ref.id })
  } catch (err) {
    sendError(res, err)
  }
}

export async function respondToBloodRequest(req: AuthRequest, res: Response): Promise<void> {
  try {
    const uid = req.uid!
    const requestId = req.params.requestId
    const { accept } = req.body as { accept?: boolean }

    if (!requestId || typeof accept !== 'boolean') {
      res.status(400).json({ error: 'invalid-argument', message: 'Missing requestId or accept' })
      return
    }

    const userDoc = await db.collection('users').doc(uid).get()
    if (!userDoc.exists) {
      res.status(409).json({ error: 'failed-precondition', message: 'User profile not found' })
      return
    }
    if ((userDoc.data() as { blocked?: boolean }).blocked === true) {
      res.status(403).json({ error: 'permission-denied', message: 'User is blocked' })
      return
    }

    const requestRef = db.collection('bloodRequests').doc(requestId)
    const requestSnap = await requestRef.get()
    if (!requestSnap.exists) {
      res.status(404).json({ error: 'not-found', message: 'Request not found' })
      return
    }
    const reqData = requestSnap.data()!
    if (reqData.requesterId === uid) {
      res.status(400).json({
        error: 'invalid-argument',
        message: 'Cannot respond to your own request',
      })
      return
    }
    if (reqData.status !== 'active') {
      res.status(409).json({
        error: 'failed-precondition',
        message: 'Request is no longer active',
      })
      return
    }

    await requestRef.collection('donorResponses').doc(uid).set({
      donorId: uid,
      status: accept ? 'accepted' : 'declined',
      respondedAt: admin.firestore.FieldValue.serverTimestamp(),
    })

    if (accept) {
      const donorData = userDoc.data()!
      const donorName = (donorData as { name?: string }).name ?? 'Someone'
      await notifyRequesterDonorAccepted(
        reqData.requesterId as string,
        requestId,
        uid,
        donorName
      )
    }

    res.status(200).json({ success: true })
  } catch (err) {
    sendError(res, err)
  }
}
