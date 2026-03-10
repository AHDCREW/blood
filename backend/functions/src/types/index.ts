export type UserRole = 'user' | 'hospital' | 'admin'

export type UrgencyLevel = 'Normal' | 'Urgent' | 'Critical'

export interface CreateBloodRequestPayload {
  bloodGroup: string
  units: number
  hospitalName: string
  urgency?: string
  latitude?: number
  longitude?: number
}

export interface RespondToBloodRequestPayload {
  requestId: string
  accept: boolean
}

export interface BlockUserPayload {
  targetUid: string
  blocked: boolean
}

export interface SetUserRolePayload {
  targetUid: string
  role: UserRole
}

export const RADIUS_KM = 5
export const COOLDOWN_MINUTES = 30

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const
export type BloodGroup = (typeof BLOOD_GROUPS)[number]
