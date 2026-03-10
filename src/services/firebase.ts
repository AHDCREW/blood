import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator, type Firestore } from 'firebase/firestore'
import { getFunctions, connectFunctionsEmulator, type Functions } from 'firebase/functions'
import { getMessaging, getToken, onMessage, type Messaging } from 'firebase/messaging'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

let app: FirebaseApp | null = null
let auth: Auth
let db: Firestore
let functionsInstance: Functions

const hasConfig =
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.apiKey !== 'undefined' &&
  firebaseConfig.projectId !== 'undefined'

try {
  if (hasConfig) {
    app = initializeApp(firebaseConfig)
    auth = getAuth(app)
    db = getFirestore(app)
    functionsInstance = getFunctions(app, 'us-central1')
    // When enabled: only Functions use the emulator (Auth + Firestore stay on production).
    // Run: firebase emulators:start --only functions
    if (import.meta.env.DEV && import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true') {
      connectFunctionsEmulator(functionsInstance, '127.0.0.1', 5001)
    }
  } else {
    throw new Error('Firebase config missing')
  }
} catch (e) {
  console.warn('Firebase not initialized. Add .env with VITE_FIREBASE_* keys.', e)
  if (!app) {
    app = initializeApp({
      apiKey: 'demo-key',
      authDomain: 'demo.firebaseapp.com',
      projectId: 'demo-project',
      storageBucket: 'demo.appspot.com',
      messagingSenderId: '0',
      appId: '1',
    })
    auth = getAuth(app)
    db = getFirestore(app)
    functionsInstance = getFunctions(app, 'us-central1')
  }
}

export { auth, db, functionsInstance as functions }

let messaging: Messaging | null = null
if (app && typeof window !== 'undefined' && 'Notification' in window) {
  try {
    messaging = getMessaging(app)
  } catch {
    messaging = null
  }
}
export { messaging }

export function isFirebaseConfigured(): boolean {
  return !!app && !!hasConfig
}

export async function getFCMToken(): Promise<string | null> {
  if (!messaging) return null
  try {
    const token = await getToken(messaging, {
      vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY ?? undefined,
    })
    return token
  } catch {
    return null
  }
}

export function onForegroundMessage(callback: (payload: unknown) => void): (() => void) | null {
  if (!messaging) return null
  return onMessage(messaging, callback) as () => void
}

export default app
