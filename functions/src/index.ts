import * as functions from 'firebase-functions'
import * as admin from 'firebase-admin'

admin.initializeApp()

const db = admin.firestore()
const auth = admin.auth()
const COOLDOWN_MINUTES = 30
const RADIUS_KM = 5
const EARTH_RADIUS_KM = 6371

function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return EARTH_RADIUS_KM * c
}

export const createBloodRequest = functions.region('us-central1').https.onCall(
  async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'Must be signed in')
    }
    const uid = context.auth.uid
    const { bloodGroup, units, hospitalName, urgency } = data as {
      bloodGroup: string
      units: number
      hospitalName: string
      urgency: string
      latitude?: number
      longitude?: number
    }
    if (!bloodGroup || !hospitalName || typeof units !== 'number') {
      throw new functions.https.HttpsError('invalid-argument', 'Missing or invalid fields')
    }

    const userDoc = await db.collection('users').doc(uid).get()
    if (!userDoc.exists) {
      throw new functions.https.HttpsError('failed-precondition', 'User profile not found')
    }
    const userData = userDoc.data()!
    if (userData.blocked === true) {
      throw new functions.https.HttpsError('permission-denied', 'User is blocked')
    }

    const now = admin.firestore.Timestamp.now()
    const cooldownEnd = new admin.firestore.Timestamp(
      now.seconds + COOLDOWN_MINUTES * 60,
      now.nanoseconds
    )

    const activeSnapshot = await db
      .collection('bloodRequests')
      .where('requesterId', '==', uid)
      .where('status', '==', 'active')
      .limit(1)
      .get()
    if (!activeSnapshot.empty) {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'You already have an active request'
      )
    }

    const recentSnapshot = await db
      .collection('bloodRequests')
      .where('requesterId', '==', uid)
      .orderBy('createdAt', 'desc')
      .limit(1)
      .get()
    if (!recentSnapshot.empty) {
      const last = recentSnapshot.docs[0].data()
      const cooldownUntil = last.cooldownUntil as admin.firestore.Timestamp | undefined
      if (cooldownUntil && cooldownUntil.toMillis() > Date.now()) {
        throw new functions.https.HttpsError(
          'failed-precondition',
          `Please wait until cooldown ends (${COOLDOWN_MINUTES} minutes between requests)`
        )
      }
    }

    let lat = data.latitude ?? userData.location?.latitude
    let lng = data.longitude ?? userData.location?.longitude
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      lat = 0
      lng = 0
    }
    const location = new admin.firestore.GeoPoint(lat, lng)

    const ref = await db.collection('bloodRequests').add({
      requesterId: uid,
      bloodGroup,
      units: Math.max(1, Math.min(50, Math.floor(units))),
      hospitalName: String(hospitalName).trim(),
      urgency: urgency === 'Urgent' || urgency === 'Critical' ? urgency : 'Normal',
      location,
      status: 'active',
      createdAt: now,
      cooldownUntil: cooldownEnd,
    })

    return { requestId: ref.id }
  }
)

export const respondToBloodRequest = functions.region('us-central1').https.onCall(
  async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'Must be signed in')
    }
    const uid = context.auth.uid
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
      throw new functions.https.HttpsError('invalid-argument', 'Cannot respond to your own request')
    }
    if (reqData.status !== 'active') {
      throw new functions.https.HttpsError('failed-precondition', 'Request is no longer active')
    }

    const responseRef = requestRef.collection('donorResponses').doc(uid)
    await responseRef.set({
      donorId: uid,
      status: accept ? 'accepted' : 'declined',
      respondedAt: admin.firestore.FieldValue.serverTimestamp(),
    })

    if (accept) {
      const donorData = userDoc.data()!
      const requesterRef = db.collection('users').doc(reqData.requesterId as string)
      const notifRef = db.collection('notifications').doc()
      await notifRef.set({
        userId: reqData.requesterId,
        requestId,
        type: 'donor_accepted',
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        payload: {
          message: `A donor (${(donorData as { name?: string }).name ?? 'Someone'}) accepted your blood request.`,
          donorId: uid,
        },
      })
      try {
        const requesterSnap = await requesterRef.get()
        const fcmToken = (requesterSnap.data() as { fcmToken?: string } | undefined)?.fcmToken
        if (fcmToken) {
          await admin.messaging().send({
            token: fcmToken,
            notification: {
              title: 'Donor accepted',
              body: `A donor accepted your blood request. Check the app for contact details.`,
            },
            data: { requestId, screen: 'alert' },
          })
        }
      } catch (e) {
        console.warn('FCM send failed', e)
      }
    }

    return { success: true }
  }
)

async function sendEmailToDonor(
  to: string,
  body: string,
  requestId: string,
  appUrl: string
): Promise<void> {
  const apiKey = process.env.SENDGRID_API_KEY
  if (!apiKey) {
    console.log('SENDGRID_API_KEY not set; skipping email to', to)
    return
  }
  const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: process.env.SENDGRID_FROM || 'noreply@bloodsos.app', name: 'Blood SOS' },
      subject: 'Emergency: Blood needed nearby',
      content: [{ type: 'text/plain', value: body + '\n\nRespond here: ' + appUrl + '/alert/' + requestId }],
    }),
  })
  if (!res.ok) throw new Error('SendGrid ' + res.status)
}

async function findDonorsWithinRadius(
  requestLat: number,
  requestLon: number,
  bloodGroup: string,
  excludeUid: string
): Promise<FirebaseFirestore.QueryDocumentSnapshot[]> {
  const usersSnap = await db
    .collection('users')
    .where('isDonor', '==', true)
    .where('isAvailable', '==', true)
    .where('bloodGroup', '==', bloodGroup)
    .get()
  const inRadius: FirebaseFirestore.QueryDocumentSnapshot[] = []
  for (const doc of usersSnap.docs) {
    if (doc.id === excludeUid) continue
    const d = doc.data()
    const loc = d.location
    if (!loc || typeof loc.latitude !== 'number' || typeof loc.longitude !== 'number') continue
    const dist = haversineDistanceKm(requestLat, requestLon, loc.latitude, loc.longitude)
    if (dist <= RADIUS_KM) inRadius.push(doc)
  }
  return inRadius
}

export const onBloodRequestCreated = functions
  .region('us-central1')
  .firestore.document('bloodRequests/{requestId}')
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

    const donors = await findDonorsWithinRadius(lat, lng, bloodGroup, requesterId)
    const message = `Emergency: ${bloodGroup} blood needed within ${RADIUS_KM}km. ${units} unit(s). ${hospitalName}. Urgency: ${urgency}. Tap to respond.`

    const smsLimitPerRequest = 10
    let smsSent = 0
    const sendSms = urgency === 'Critical' || false
    const appUrl = process.env.APP_URL || 'https://yourapp.com'

    for (const donorDoc of donors) {
      const donorId = donorDoc.id
      const donorData = donorDoc.data() as { fcmToken?: string; smsEnabled?: boolean; email?: string; phone?: string }
      await db.collection('notifications').add({
        userId: donorId,
        requestId,
        type: 'blood_request_alert',
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        payload: { message, bloodGroup, units, urgency, hospitalName },
      })

      if (donorData.fcmToken) {
        try {
          await admin.messaging().send({
            token: donorData.fcmToken,
            notification: {
              title: 'Blood needed nearby',
              body: message,
            },
            data: { requestId, screen: 'alert' },
          })
        } catch (e) {
          console.warn('FCM to', donorId, e)
        }
      }

      if (donorData.email) {
        try {
          await sendEmailToDonor(donorData.email, message, requestId, appUrl)
        } catch (e) {
          console.warn('Email to', donorId, e)
        }
      }

      if (sendSms || donorData.smsEnabled) {
        if (smsSent < smsLimitPerRequest) {
          smsSent++
          // Optional: integrate Twilio to send SMS to donorData.phone
        }
      }
    }

    await db.collection('analytics').add({
      type: 'request_created',
      requestId,
      requesterId,
      donorsNotified: donors.length,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    })
  })
