import { Navigate, Outlet } from 'react-router-dom'
import { useMockAuth } from '../context/useMockAuth'

/** Layout route: renders its child routes when logged in, otherwise sends you to /login. */
export default function ProtectedRoute() {
  const { user, loading } = useMockAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}
