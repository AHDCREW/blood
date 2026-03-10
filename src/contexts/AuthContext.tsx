import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  type User,
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '@/services/firebase'
import { createOrUpdateUserProfile } from '@/services/firestore'
import type { UserProfile } from '@/types'

interface AuthContextValue {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = useCallback(async (uid: string) => {
    const snap = await getDoc(doc(db, 'users', uid))
    if (snap.exists()) {
      const data = snap.data()
      setProfile({
        uid: snap.id,
        name: data.name ?? '',
        email: data.email ?? '',
        phone: data.phone ?? '',
        bloodGroup: data.bloodGroup ?? '',
        location: data.location ?? null,
        isDonor: data.isDonor ?? false,
        isAvailable: data.isAvailable ?? false,
        role: data.role ?? 'user',
        verified: data.verified ?? false,
        fcmToken: data.fcmToken,
        smsEnabled: data.smsEnabled ?? false,
        blocked: data.blocked ?? false,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      })
    } else {
      setProfile(null)
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    if (user) await fetchProfile(user.uid)
  }, [user, fetchProfile])

  useEffect(() => {
    let cancelled = false
    const timeout = window.setTimeout(() => {
      if (cancelled) return
      setLoading(false)
    }, 3000)
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (cancelled) return
      setUser(firebaseUser)
      if (firebaseUser) {
        try {
          await fetchProfile(firebaseUser.uid)
          const snap = await getDoc(doc(db, 'users', firebaseUser.uid))
          if (!snap.exists()) {
            await createOrUpdateUserProfile(firebaseUser.uid, {
              name: firebaseUser.displayName ?? '',
              email: firebaseUser.email ?? '',
              phone: '',
              bloodGroup: '',
              location: null,
              isDonor: false,
              isAvailable: false,
              role: 'user',
              verified: false,
              smsEnabled: false,
            })
            await fetchProfile(firebaseUser.uid)
          }
        } catch (e) {
          console.warn('Profile fetch failed', e)
        }
      } else {
        setProfile(null)
      }
      setLoading(false)
    })
    return () => {
      cancelled = true
      window.clearTimeout(timeout)
      unsub()
    }
  }, [fetchProfile])

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password)
  }, [])

  const signUp = useCallback(
    async (email: string, password: string, name: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      if (cred.user) {
        await createOrUpdateUserProfile(cred.user.uid, {
          name,
          email,
          phone: '',
          bloodGroup: '',
          location: null,
          isDonor: false,
          isAvailable: false,
          role: 'user',
          verified: false,
          smsEnabled: false,
        })
        await fetchProfile(cred.user.uid)
      }
    },
    [fetchProfile]
  )

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, new GoogleAuthProvider())
  }, [])

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth)
    setProfile(null)
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email)
  }, [])

  const value: AuthContextValue = {
    user,
    profile,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    resetPassword,
    refreshProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
