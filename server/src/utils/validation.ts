export const COOLDOWN_MINUTES = 30

export interface CreateBloodRequestPayload {
  bloodGroup: string
  units: number
  hospitalName: string
  urgency?: string
  latitude?: number
  longitude?: number
}

export interface ApiError extends Error {
  code: string
  status: number
}

export function apiError(code: string, message: string, status: number): ApiError {
  const err = new Error(message) as ApiError
  err.code = code
  err.status = status
  return err
}

export function validateBloodRequestInput(data: unknown): CreateBloodRequestPayload {
  if (!data || typeof data !== 'object') {
    throw apiError('invalid-argument', 'Missing or invalid payload', 400)
  }
  const d = data as Record<string, unknown>
  const bloodGroup = d.bloodGroup
  const hospitalName = d.hospitalName
  const units = d.units
  if (typeof bloodGroup !== 'string' || !bloodGroup.trim()) {
    throw apiError('invalid-argument', 'Missing or invalid bloodGroup', 400)
  }
  if (typeof hospitalName !== 'string' || !hospitalName.trim()) {
    throw apiError('invalid-argument', 'Missing or invalid hospitalName', 400)
  }
  if (typeof units !== 'number' || !Number.isFinite(units)) {
    throw apiError('invalid-argument', 'Missing or invalid units', 400)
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

export function assertHospitalVerified(userData: Record<string, unknown> | null): void {
  if (!userData) return
  const role = userData.role as string | undefined
  if (role === 'hospital') {
    if (userData.verified !== true) {
      throw apiError(
        'failed-precondition',
        'Hospital accounts must be verified to create requests',
        409
      )
    }
  }
}

export function getCooldownMinutes(): number {
  return COOLDOWN_MINUTES
}
