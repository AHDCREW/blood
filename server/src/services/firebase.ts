import * as admin from 'firebase-admin'
import path from 'path'
import { readFileSync, existsSync, readdirSync } from 'fs'

let keyPath =
  process.env.GOOGLE_APPLICATION_CREDENTIALS ||
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH

function findFirebaseKeyInDir(dir: string): string | null {
  if (!existsSync(dir)) return null
  const files = readdirSync(dir).filter(
    (f) => f.endsWith('.json') && f.includes('firebase') && f.includes('adminsdk')
  )
  return files.length > 0 ? path.resolve(dir, files[0]) : null
}

if (keyPath) {
  keyPath = path.isAbsolute(keyPath) ? keyPath : path.resolve(process.cwd(), keyPath)
} else {
  const cwd = process.cwd()
  const serverDir = path.resolve(cwd, 'server')
  const keyFileName = 'blood-b5985-firebase-adminsdk-fbsvc-0f7d995dfb.json'
  const candidates = [
    path.resolve(serverDir, keyFileName),
    path.resolve(cwd, keyFileName),
    path.resolve(serverDir, 'blood-b5985-key.json'),
    path.resolve(cwd, 'blood-b5985-key.json'),
    path.resolve(__dirname, '..', '..', keyFileName),
  ]
  for (const p of candidates) {
    if (existsSync(p)) {
      keyPath = p
      break
    }
  }
  if (!keyPath) {
    keyPath = findFirebaseKeyInDir(serverDir) ?? findFirebaseKeyInDir(cwd) ?? undefined
  }
}

if (keyPath && existsSync(keyPath)) {
  const key = JSON.parse(readFileSync(keyPath, 'utf-8')) as admin.ServiceAccount
  admin.initializeApp({
    credential: admin.credential.cert(key),
    projectId: key.project_id,
  })
} else {
  admin.initializeApp()
  if (!keyPath) {
    console.warn(
      'Firebase Admin: No service account key found. Set FIREBASE_SERVICE_ACCOUNT_PATH or add server/blood-b5985-key.json. Token verification may fail.'
    )
  }
}

export const db = admin.firestore()
export const auth = admin.auth()
