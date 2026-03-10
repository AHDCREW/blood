import * as functions from 'firebase-functions'
import { db } from '../config/firebase'
import { assertAuthenticated, assertRole } from '../utils/validation'
import type { UserRole } from '../types'

const region = functions.region('us-central1')
const VALID_ROLES: UserRole[] = ['user', 'hospital', 'admin']

export const blockUser = region.https.onCall(async (data, context) => {
  const uid = assertAuthenticated(context)
  const { targetUid, blocked } = data as { targetUid: string; blocked: boolean }
  if (!targetUid || typeof blocked !== 'boolean') {
    throw new functions.https.HttpsError('invalid-argument', 'Missing targetUid or blocked')
  }

  const callerDoc = await db.collection('users').doc(uid).get()
  assertRole(uid, callerDoc, ['admin'])

  await db.collection('users').doc(targetUid).update({ blocked })
  return { success: true }
})

export const setUserRole = region.https.onCall(async (data, context) => {
  const uid = assertAuthenticated(context)
  const { targetUid, role } = data as { targetUid: string; role: string }
  if (!targetUid || !role) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing targetUid or role')
  }
  if (!VALID_ROLES.includes(role as UserRole)) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'role must be one of: user, hospital, admin'
    )
  }

  const callerDoc = await db.collection('users').doc(uid).get()
  assertRole(uid, callerDoc, ['admin'])

  await db.collection('users').doc(targetUid).update({ role })
  return { success: true }
})

export const verifyHospital = region.https.onCall(async (data, context) => {
  const uid = assertAuthenticated(context)
  const { targetUid } = data as { targetUid: string }
  if (!targetUid) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing targetUid')
  }

  const callerDoc = await db.collection('users').doc(uid).get()
  assertRole(uid, callerDoc, ['admin'])

  await db.collection('users').doc(targetUid).update({ verified: true })
  return { success: true }
})
