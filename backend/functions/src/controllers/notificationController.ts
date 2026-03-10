import * as functions from 'firebase-functions'
import { db } from '../config/firebase'
import { assertAuthenticated } from '../utils/validation'

const region = functions.region('us-central1')

/**
 * Optional: mark a notification as read. Frontend can also update Firestore directly.
 */
export const markNotificationRead = region.https.onCall(async (data, context) => {
  const uid = assertAuthenticated(context)
  const { notificationId } = data as { notificationId: string }
  if (!notificationId) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing notificationId')
  }

  const notifRef = db.collection('notifications').doc(notificationId)
  const notifSnap = await notifRef.get()
  if (!notifSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Notification not found')
  }
  if (notifSnap.data()?.userId !== uid) {
    throw new functions.https.HttpsError('permission-denied', 'Not your notification')
  }

  await notifRef.update({ read: true })
  return { success: true }
})
