import { auth } from './firebase'

const API_BASE = import.meta.env.VITE_API_URL ?? ''

export interface CreateBloodRequestPayload {
  bloodGroup: string
  units: number
  hospitalName: string
  urgency: 'Normal' | 'Urgent' | 'Critical'
  latitude?: number
  longitude?: number
}

async function apiRequest<T>(
  path: string,
  options: { method: string; body?: object }
): Promise<T> {
  const user = auth.currentUser
  if (!user) throw new Error('Must be signed in')
  const token = await user.getIdToken(true)
  const url = API_BASE ? `${API_BASE.replace(/\/$/, '')}${path}` : path
  const res = await fetch(url, {
    method: options.method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data.message as string) || res.statusText || 'Request failed')
  }
  return data as T
}

export async function createBloodRequest(payload: CreateBloodRequestPayload) {
  return apiRequest<{ requestId: string }>('/api/blood-requests', {
    method: 'POST',
    body: payload,
  })
}

export async function respondToBloodRequest(
  requestId: string,
  accept: boolean
) {
  return apiRequest<{ success: boolean }>(
    `/api/blood-requests/${encodeURIComponent(requestId)}/respond`,
    { method: 'POST', body: { accept } }
  )
}
