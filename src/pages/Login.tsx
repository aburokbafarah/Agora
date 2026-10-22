import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthPage from '../components/AuthPage'
import { useMockAuth } from '../context/useMockAuth'

export default function Login() {
  const { user, loading, logIn } = useMockAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (loading) return null
  if (user && !submitting) return <Navigate to="/home" replace />

  const submit = async () => {
    setError(null)
    setSubmitting(true)
    try {
      await logIn(email, password)
      navigate('/home', { replace: true })
    } catch (err) {
      setError((err as Error).message)
      setSubmitting(false)
    }
  }

  return (
    <AuthPage
      title="Welcome back."
      submitLabel="Log in"
      submitting={submitting}
      error={error}
      onSubmit={submit}
      footer={<>New here? <Link to="/signup">Sign up</Link></>}
    >
      <label className="field">
        <span>Email</span>
        <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label className="field">
        <span>Password</span>
        <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </label>
      <p className="auth-hint">Demo: maya.thompson@example.com with any password.</p>
    </AuthPage>
  )
}
