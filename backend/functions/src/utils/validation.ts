import * as functions from 'firebase-functions'
import type { CallableContext } from 'firebase-functions/v1/https'
import type { DocumentSnapshot } from 'firebase-admin/firestore'
import type { CreateBloodRequestPayload } from '../types'
import type { UserRole } from '../types'
import { COOLDOWN_MINUTES } from '../types'

export function validateBloodRequestInput(data: unknown): CreateBloodRequestPayload {
  if (!data || typeof data !== 'object') {
    throw new functions.https.HttpsError('invalid-argument', 'Missing or invalid payload')
  }
  const d = data as Record<string, unknown>
  const bloodGroup = d.bloodGroup
  const hospitalName = d.hospitalName
  const units = d.units
  if (typeof bloodGroup !== 'string' || !bloodGroup.trim()) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing or invalid bloodGroup')
  }
  if (typeof hospitalName !== 'string' || !hospitalName.trim()) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing or invalid hospitalName')
  }
  if (typeof units !== 'number' || !Number.isFinite(units)) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing or invalid units')
  }
  const latitude = d.latitude != null ? Number(d.latitude) : undefined
  const longitude = d.longitude != null ? Number(d.longitude) : undefined
  return {
    bloodGroup: String(bloodGroup).trim(),
    hospitalName: String(hospitalName).trim(),
    units: Math.max(1, Math.min(50, Math.floor(units))),
    urgency: typeof d.urgency === 'string' ? d.urgency : undefined,
    latitude: Number.isFinite(latitude) ? latitude : undefined,
    longitude: Number.isFinite(longitude) ? longitude : undefined,
  }
}

export function assertAuthenticated(context: CallableContext): string {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be signed in')
  }
  return context.auth.uid
}

export function assertRole(
  uid: string,
  userDoc: DocumentSnapshot | null,
  allowedRoles: UserRole[]
): void {
  if (!userDoc?.exists) {
    throw new functions.https.HttpsError('failed-precondition', 'User profile not found')
  }
  const role = userDoc.data()?.role as string | undefined
  if (!role || !allowedRoles.includes(role as UserRole)) {
    throw new functions.https.HttpsError('permission-denied', 'Insufficient permissions')
  }
}

export function assertHospitalVerified(
  _uid: string,
  userDoc: DocumentSnapshot | null
): void {
  if (!userDoc?.exists) return
  const data = userDoc.data()
  const role = data?.role as string | undefined
  if (role === 'hospital') {
    if (data?.verified !== true) {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Hospital accounts must be verified to create requests'
      )
    }
  }
}

export function getCooldownMinutes(): number {
  return COOLDOWN_MINUTES
}
