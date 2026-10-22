import { CircularProgress, Box } from '@mui/material'
import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth.js'

type ProtectedRouteProps = {
  children: React.ReactNode
  onRequireAuth: () => void
}

export default function ProtectedRoute({ children, onRequireAuth }: ProtectedRouteProps) {
  const { loading, session } = useAuth()

  useEffect(() => {
    if (!loading && !session) onRequireAuth()
  }, [loading, session, onRequireAuth])

  if (loading) {
    return (
      <Box sx={{ minHeight: '50vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress aria-label="Checking sign-in status" />
      </Box>
    )
  }

  if (!session) return <Navigate to="/" replace />
  return children
}