import {
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  onSnapshot,
  updateDoc,
  serverTimestamp,
  GeoPoint,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from './firebase'
import type { UserRole } from '@/types'

const DEFAULT_ROLE: UserRole = 'user'

export async function createOrUpdateUserProfile(
  uid: string,
  data: Partial<{
    name: string
    email: string
    phone: string
    bloodGroup: string
    location: { latitude: number; longitude: number } | null
    isDonor: boolean
    isAvailable: boolean
    role: UserRole
    verified: boolean
    fcmToken: string
    smsEnabled: boolean
  }>
) {
  const ref = doc(db, 'users', uid)
  const existing = await getDoc(ref)
  const now = serverTimestamp()
  const base = {
    updatedAt: now,
    ...data,
  }
  const location =
    data.location != null
      ? new GeoPoint(data.location.latitude, data.location.longitude)
      : null
  const payload = {
    ...base,
    location,
  }
  if (!existing.exists()) {
    await setDoc(ref, {
      ...payload,
      name: data.name ?? '',
      email: data.email ?? '',
      phone: data.phone ?? '',
      bloodGroup: data.bloodGroup ?? '',
      isDonor: data.isDonor ?? false,
      isAvailable: data.isAvailable ?? false,
      role: data.role ?? DEFAULT_ROLE,
      verified: data.verified ?? false,
      smsEnabled: data.smsEnabled ?? false,
      createdAt: now,
    })
  } else {
    const { location: _loc, ...rest } = data
    const updatePayload: Record<string, any> = { ...rest, updatedAt: now }
    if (data.location !== undefined) updatePayload.location = location
    await updateDoc(ref, updatePayload)
  }
}

export async function getActiveRequestForUser(uid: string) {
  const q = query(
    collection(db, 'bloodRequests'),
    where('requesterId', '==', uid),
    where('status', '==', 'active'),
    limit(1)
  )
  const snap = await getDocs(q)
  return snap.docs[0] ?? null
}

export function subscribeToActiveRequest(
  uid: string,
  onResult: (doc: { id: string; data: () => unknown } | null) => void
): Unsubscribe {
  const q = query(
    collection(db, 'bloodRequests'),
    where('requesterId', '==', uid),
    where('status', '==', 'active'),
    limit(1)
  )
  return onSnapshot(q, (snap) => {
    const d = snap.docs[0]
    onResult(d ? { id: d.id, data: d.data.bind(d) } : null)
  })
}

export function subscribeToRequestHistory(
  uid: string,
  onResult: (docs: Array<{ id: string; data: () => any }>) => void
): Unsubscribe {
  const q = query(
    collection(db, 'bloodRequests'),
    where('requesterId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(50)
  )
  return onSnapshot(q, (snap) => {
    const filtered = snap.docs.filter((d) => d.data().status !== 'active')
    onResult(filtered.map((d) => ({ id: d.id, data: () => d.data() })))
  })
}

export async function getBloodRequest(requestId: string) {
  const ref = doc(db, 'bloodRequests', requestId)
  const snap = await getDoc(ref)
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function getNotificationsForUser(uid: string, limitCount = 30) {
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function setNotificationRead(notificationId: string) {
  await updateDoc(doc(db, 'notifications', notificationId), { read: true })
}

export async function getDonorsForRequest(requestId: string) {
  const ref = collection(db, 'bloodRequests', requestId, 'donorResponses')
  const snap = await getDocs(ref)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}
