import { Request, Response, NextFunction } from 'express'
import { auth } from '../services/firebase'

export interface AuthRequest extends Request {
  uid?: string
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'unauthenticated', message: 'Must be signed in' })
    return
  }
  const idToken = header.slice(7).trim()
  if (!idToken) {
    res.status(401).json({ error: 'unauthenticated', message: 'Missing token' })
    return
  }
  try {
    const decoded = await auth.verifyIdToken(idToken)
    req.uid = decoded.uid
    next()
  } catch (err) {
    console.error('Token verification failed:', err instanceof Error ? err.message : err)
    res.status(401).json({
      error: 'unauthenticated',
      message: 'Invalid or expired token. Ensure the server has a Firebase service account key for the same project as the app.',
    })
  }
}
