import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Dashboard from './pages/Dashboard'
import RequestBlood from './pages/RequestBlood'
import DonorAlert from './pages/DonorAlert'
import MapPage from './pages/MapPage'
import AdminPanel from './pages/AdminPanel'
import Profile from './pages/Profile'

function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode
  roles?: string[]
}) {
  const { user, profile, loading } = useAuth()
  if (loading) return <div className="loading-screen flex items-center justify-center min-h-screen font-semibold text-gray-500" aria-busy="true">Loading…</div>
  if (!user) return <Navigate to="/login" replace />
  if (profile?.blocked) return <div className="blocked-message flex items-center justify-center min-h-screen text-red-600 font-bold">Your account has been blocked.</div>
  if (roles && profile && !roles.includes(profile.role)) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route element={<Layout />}>
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/request-blood" element={<ProtectedRoute><RequestBlood /></ProtectedRoute>} />
        <Route path="/alert/:requestId?" element={<ProtectedRoute><DonorAlert /></ProtectedRoute>} />
        <Route path="/map" element={<ProtectedRoute><MapPage /></ProtectedRoute>} />
        <Route path="/map/:requestId" element={<ProtectedRoute><MapPage /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminPanel /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
