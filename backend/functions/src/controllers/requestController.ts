import * as functions from 'firebase-functions'
import * as admin from 'firebase-admin'
import { db } from '../config/firebase'
import {
  assertAuthenticated,
  assertHospitalVerified,
  getCooldownMinutes,
  validateBloodRequestInput,
} from '../utils/validation'
import { findDonorsWithinRadius, donorSnapshotToInfo } from '../services/donorFinder'
import {
  sendBloodRequestAlerts,
  notifyRequesterDonorAccepted,
} from '../services/notificationService'
import { COOLDOWN_MINUTES } from '../types'

const region = functions.region('us-central1')

function isHttpsError(err: unknown): err is { code: string; message: string } {
  return (
    err instanceof Error &&
    'code' in err &&
    typeof (err as { code?: string }).code === 'string'
  )
}

export const createBloodRequest = region.https.onCall(async (data, context) => {
  try {
    const uid = assertAuthenticated(context)
    const payload = validateBloodRequestInput(data)

    const userDoc = await db.collection('users').doc(uid).get()
    if (!userDoc.exists) {
      throw new functions.https.HttpsError('failed-precondition', 'User profile not found')
    }
    const userData = userDoc.data()!
    if (userData.blocked === true) {
      throw new functions.https.HttpsError('permission-denied', 'User is blocked')
    }
    assertHospitalVerified(uid, userDoc)

    const now = admin.firestore.Timestamp.now()
    const cooldownEnd = new admin.firestore.Timestamp(
      now.seconds + COOLDOWN_MINUTES * 60,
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
      throw new functions.https.HttpsError(
        'failed-precondition',
        'You already have an active request'
      )
    }

    if (!recentByRequester.empty) {
      const last = recentByRequester.docs[0].data()
      const cooldownUntil = last.cooldownUntil as admin.firestore.Timestamp | undefined
      if (cooldownUntil && cooldownUntil.toMillis() > Date.now()) {
        throw new functions.https.HttpsError(
          'failed-precondition',
          `Please wait until cooldown ends (${getCooldownMinutes()} minutes between requests)`
        )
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

    return { requestId: ref.id }
  } catch (err) {
    if (isHttpsError(err)) throw err
    console.error('createBloodRequest error:', err)
    throw new functions.https.HttpsError(
      'internal',
      err instanceof Error ? err.message : 'Failed to create blood request'
    )
  }
})

export const respondToBloodRequest = region.https.onCall(async (data, context) => {
  try {
    const uid = assertAuthenticated(context)
    const { requestId, accept } = data as { requestId: string; accept: boolean }
    if (!requestId || typeof accept !== 'boolean') {
      throw new functions.https.HttpsError('invalid-argument', 'Missing requestId or accept')
    }

    const userDoc = await db.collection('users').doc(uid).get()
    if (!userDoc.exists) {
      throw new functions.https.HttpsError('failed-precondition', 'User profile not found')
    }
    if ((userDoc.data() as { blocked?: boolean }).blocked === true) {
      throw new functions.https.HttpsError('permission-denied', 'User is blocked')
    }

    const requestRef = db.collection('bloodRequests').doc(requestId)
    const requestSnap = await requestRef.get()
    if (!requestSnap.exists) {
      throw new functions.https.HttpsError('not-found', 'Request not found')
    }
    const reqData = requestSnap.data()!
    if (reqData.requesterId === uid) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'Cannot respond to your own request'
      )
    }
    if (reqData.status !== 'active') {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Request is no longer active'
      )
    }

    const responseRef = requestRef.collection('donorResponses').doc(uid)
    await responseRef.set({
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

    return { success: true }
  } catch (err) {
    if (isHttpsError(err)) throw err
    console.error('respondToBloodRequest error:', err)
    throw new functions.https.HttpsError(
      'internal',
      err instanceof Error ? err.message : 'Failed to respond to request'
    )
  }
})

export const onBloodRequestCreated = region.firestore
  .document('bloodRequests/{requestId}')
  .onCreate(async (snap, context) => {
    const requestId = context.params.requestId
    const data = snap.data()
    const requesterId = data.requesterId as string
    const bloodGroup = data.bloodGroup as string
    const units = data.units as number
    const hospitalName = data.hospitalName as string
    const urgency = data.urgency as string
    const location = data.location as admin.firestore.GeoPoint | null
    if (!location) return
    const lat = location.latitude
    const lng = location.longitude

    const donorDocs = await findDonorsWithinRadius(lat, lng, bloodGroup, requesterId)
    const donors = donorDocs.map((doc) => ({
      doc,
      info: donorSnapshotToInfo(doc),
    }))

    await sendBloodRequestAlerts(donors, requestId, {
      bloodGroup,
      units,
      hospitalName,
      urgency,
    })

    await db.collection('analytics').add({
      type: 'request_created',
      requestId,
      requesterId,
      donorsNotified: donors.length,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    })
  })
