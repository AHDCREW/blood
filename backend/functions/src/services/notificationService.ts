import * as admin from 'firebase-admin'
import type { QueryDocumentSnapshot } from 'firebase-admin/firestore'
import { db } from '../config/firebase'
import { sendBloodRequestEmail } from './emailService'
import type { DonorInfo } from './donorFinder'
import { RADIUS_KM } from '../types'

const SMS_LIMIT_PER_REQUEST = 10

export async function sendPushToDonor(
  donorId: string,
  fcmToken: string,
  title: string,
  body: string,
  data: Record<string, string>
): Promise<void> {
  try {
    await admin.messaging().send({
      token: fcmToken,
      notification: { title, body },
      data,
    })
  } catch (e) {
    console.warn('FCM to', donorId, e)
  }
}

export async function sendBloodRequestAlerts(
  donors: { doc: QueryDocumentSnapshot; info: DonorInfo }[],
  requestId: string,
  payload: { bloodGroup: string; units: number; hospitalName: string; urgency: string }
): Promise<void> {
  const appUrl = process.env.APP_URL || 'https://yourapp.com'
  const message = `Emergency: ${payload.bloodGroup} blood needed within ${RADIUS_KM}km. ${payload.units} unit(s). ${payload.hospitalName}. Urgency: ${payload.urgency}. Tap to respond.`
  let smsSent = 0
  const sendSmsForCritical = payload.urgency === 'Critical'

  for (const { doc: donorDoc, info } of donors) {
    const donorId = donorDoc.id
    await db.collection('notifications').add({
      userId: donorId,
      requestId,
      type: 'blood_request_alert',
      read: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      payload: { message, ...payload },
    })

    if (info.fcmToken) {
      await sendPushToDonor(
        donorId,
        info.fcmToken,
        'Blood needed nearby',
        message,
        { requestId, screen: 'alert' }
      )
    }

    if (info.email) {
      try {
        await sendBloodRequestEmail(info.email, message, requestId, appUrl)
      } catch (e) {
        console.warn('Email to', donorId, e)
      }
    }

    if (sendSmsForCritical || info.smsEnabled) {
      if (smsSent < SMS_LIMIT_PER_REQUEST) {
        smsSent++
        // Optional: integrate Twilio to send SMS to info.phone
      }
    }
  }
}

// Used when a donor accepts: notify the requester
export async function notifyRequesterDonorAccepted(
  requesterId: string,
  requestId: string,
  donorId: string,
  donorName: string
): Promise<void> {
  const message = `A donor (${donorName || 'Someone'}) accepted your blood request.`
  await db.collection('notifications').add({
    userId: requesterId,
    requestId,
    type: 'donor_accepted',
    read: false,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    payload: { message, donorId },
  })

  const requesterSnap = await db.collection('users').doc(requesterId).get()
  const fcmToken = requesterSnap.data()?.fcmToken as string | undefined
  if (fcmToken) {
    await sendPushToDonor(
      requesterId,
      fcmToken,
      'Donor accepted',
      'A donor accepted your blood request. Check the app for contact details.',
      { requestId, screen: 'alert' }
    )
  }
}
