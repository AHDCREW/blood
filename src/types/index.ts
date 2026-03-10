import type { GeoPoint } from 'firebase/firestore'

export type UserRole = 'user' | 'hospital' | 'admin'

export interface UserProfile {
  uid: string
  name: string
  email: string
  phone: string
  bloodGroup: string
  location: GeoPoint | null
  isDonor: boolean
  isAvailable: boolean
  role: UserRole
  verified: boolean
  fcmToken?: string
  smsEnabled?: boolean
  blocked?: boolean
  createdAt: FirebaseTimestamp
  updatedAt: FirebaseTimestamp
}

export interface FirebaseTimestamp {
  seconds: number
  nanoseconds: number
}

export type UrgencyLevel = 'Normal' | 'Urgent' | 'Critical'

export type BloodRequestStatus = 'active' | 'resolved' | 'cancelled'

export interface BloodRequest {
  id: string
  requesterId: string
  bloodGroup: string
  units: number
  hospitalName: string
  urgency: UrgencyLevel
  location: GeoPoint | null
  status: BloodRequestStatus
  createdAt: FirebaseTimestamp
  cooldownUntil?: FirebaseTimestamp
  donorResponses?: DonorResponse[]
}

export interface DonorResponse {
  donorId: string
  status: 'accepted' | 'declined'
  respondedAt: FirebaseTimestamp
}

export interface NotificationDoc {
  id: string
  userId: string
  requestId: string
  type: string
  read: boolean
  createdAt: FirebaseTimestamp
  payload?: {
    message?: string
    bloodGroup?: string
    units?: number
    urgency?: string
    hospitalName?: string
  }
}

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const
export type BloodGroup = (typeof BLOOD_GROUPS)[number]
