/**
 * Map Firebase Auth error codes to user-friendly messages.
 * Firebase errors have shape { code: string, message?: string }.
 */
export function getAuthErrorMessage(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: string }).code)
      : ''
  const fallback = err instanceof Error ? err.message : 'Something went wrong'

  switch (code) {
    case 'auth/configuration-not-found':
      return 'Authentication is not set up. In Firebase Console go to Build → Authentication → Sign-in method and enable "Email/Password" and "Google".'
    case 'auth/operation-not-allowed':
      return 'This sign-in method is disabled. Enable Email/Password and Google in Firebase Console → Authentication → Sign-in method.'
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/user-disabled':
      return 'This account has been disabled.'
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password.'
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.'
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.'
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked. Allow popups for this site and try again.'
    case 'auth/popup-closed-by-user':
      return 'Sign-in was cancelled.'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    default:
      return fallback
  }
}
