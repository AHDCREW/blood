import { useEffect } from 'react'
import { getFCMToken, onForegroundMessage } from '@/services/firebase'
import { useAuth } from '@/contexts/AuthContext'
import { createOrUpdateUserProfile } from '@/services/firestore'

export function useFCM() {
  const { user } = useAuth()

  useEffect(() => {
    if (!user) return
    getFCMToken().then((token) => {
      if (token) {
        createOrUpdateUserProfile(user.uid, { fcmToken: token }).catch(() => {})
      }
    })
  }, [user?.uid])

  useEffect(() => {
    try {
      const unsub = onForegroundMessage((payload) => {
        const data = payload as { data?: { requestId?: string; screen?: string } }
        const requestId = data?.data?.requestId
        if (requestId && typeof document !== 'undefined') {
          const event = new CustomEvent('blood-sos-notification', { detail: { requestId } })
          window.dispatchEvent(event)
        }
      })
      return () => { unsub?.() }
    } catch {
      return () => {}
    }
  }, [])
}
