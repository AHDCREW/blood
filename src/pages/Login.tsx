import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { getAuthErrorMessage } from '@/utils/authErrors'
import Button from '@/components/Button'
import Card from '@/components/Card'
import Input from '@/components/Input'
import { Droplet, AlertCircle } from 'lucide-react'

export default function Login() {
  const { signIn, signInWithGoogle, resetPassword } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await signIn(email, password)
      navigate('/dashboard')
    } catch (err) {
      setError(getAuthErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    setError('')
    setLoading(true)
    try {
      await signInWithGoogle()
      navigate('/dashboard')
    } catch (err) {
      setError(getAuthErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center py-10 px-4 sm:px-6 lg:px-8 animate-in fade-in zoom-in-95 duration-500">
      <Link to="/" className="flex items-center gap-2 mb-8 group">
        <div className="bg-primary text-white p-2.5 rounded-2xl group-hover:bg-primary-hover transition-colors shadow-sm">
          <Droplet className="w-7 h-7 fill-white drop-shadow-sm" />
        </div>
        <span className="text-3xl font-black tracking-tight text-gray-900 group-hover:text-primary transition-colors">Blood SOS</span>
      </Link>

      <Card padding="large" className="w-full max-w-md shadow-xl border-gray-100 rounded-[2rem]">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 mb-2">Welcome back</h1>
          <p className="text-gray-500 font-medium">Please enter your details to sign in.</p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 text-red-700 border border-red-100 flex items-start gap-3 shadow-inner">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-500" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}
        {resetSent && (
          <div className="mb-6 p-4 rounded-xl bg-green-50 text-green-800 border border-green-100 flex items-start gap-3 shadow-inner">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-green-600" />
            <p className="text-sm font-medium text-left">Password reset link sent to your email.</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Input
            id="login-email"
            label="Email address"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            fullWidth
            className="shadow-sm"
          />
          <div className="flex flex-col gap-1.5 shadow-sm">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="text-sm font-semibold text-gray-700">
                Password
              </label>
              <button
                type="button"
                className="text-sm font-bold text-primary hover:text-primary-hover hover:underline"
                onClick={async () => {
                  if (!email.trim()) { setError('Enter your email first'); return }
                  try {
                    await resetPassword(email.trim())
                    setResetSent(true)
                    setError('')
                  } catch (e) {
                    setError(e instanceof Error ? e.message : 'Failed to send reset email')
                  }
                }}
              >
                Forgot password?
              </button>
            </div>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="flex h-12 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-base placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors shadow-sm"
              required
            />
          </div>

          <Button type="submit" variant="primary" size="large" fullWidth isLoading={loading} className="mt-4 text-base shadow-lg shadow-red-500/20 active:scale-[0.98]">
            Sign in
          </Button>
        </form>

        <div className="mt-8 flex items-center justify-center">
          <div className="w-full border-t border-gray-200" />
          <span className="px-4 text-sm tracking-widest text-gray-400 font-bold bg-white">OR</span>
          <div className="w-full border-t border-gray-200" />
        </div>

        <Button type="button" variant="secondary" size="large" fullWidth onClick={handleGoogle} disabled={loading} className="mt-8 flex items-center gap-3 text-base font-semibold shadow-sm hover:bg-gray-50 border-gray-200">
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          Continue with Google
        </Button>

        <p className="mt-8 text-center text-sm font-medium text-gray-500">
          Don't have an account?{' '}
          <Link to="/signup" className="font-bold text-primary hover:text-primary-hover hover:underline transition-colors px-1 py-1 rounded-md">
            Sign up for free
          </Link>
        </p>
      </Card>
      <Link to="/" className="mt-8 text-sm font-semibold text-gray-500 hover:text-primary transition-colors">
        &larr; Back to home
      </Link>
    </div>
  )
}
