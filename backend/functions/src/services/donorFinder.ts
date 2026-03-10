import type { QueryDocumentSnapshot } from 'firebase-admin/firestore'
import { db } from '../config/firebase'
import { haversineDistanceKm, RADIUS_KM } from '../utils/distanceCalculator'

export interface DonorInfo {
  id: string
  fcmToken?: string
  email?: string
  phone?: string
  smsEnabled?: boolean
}

export async function findDonorsWithinRadius(
  requestLat: number,
  requestLon: number,
  bloodGroup: string,
  excludeUid: string
): Promise<QueryDocumentSnapshot[]> {
  const usersSnap = await db
    .collection('users')
    .where('isDonor', '==', true)
    .where('isAvailable', '==', true)
    .where('bloodGroup', '==', bloodGroup)
    .get()

  const inRadius: QueryDocumentSnapshot[] = []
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

export function donorSnapshotToInfo(doc: QueryDocumentSnapshot): DonorInfo {
  const d = doc.data()
  return {
    id: doc.id,
    fcmToken: d.fcmToken,
    email: d.email,
    phone: d.phone,
    smsEnabled: d.smsEnabled,
  }
}
