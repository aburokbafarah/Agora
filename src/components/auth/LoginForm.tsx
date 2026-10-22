import { Alert, Box, Button, Link, Stack, TextField } from '@mui/material'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../../context/useAuth.js'

type LoginFormProps = {
  onForgotPassword: () => void
  onSuccess: () => void
}

export default function LoginForm({ onForgotPassword, onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn } = useAuth()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }
    setLoading(true)
    const { error: authError } = await signIn({ email, password })
    setLoading(false)
    if (authError) {
      setError(authError.message.toLowerCase().includes('invalid login credentials')
        ? 'That email and password combination was not recognized.'
        : `We could not log you in: ${authError.message}`)
    } else {
      onSuccess()
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={2.5}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField label="Email" type="email" fullWidth value={email} onChange={(event) => setEmail(event.target.value)} />
        <TextField
          label="Password"
          type="password"
          fullWidth
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <Button type="submit" variant="contained" fullWidth size="large" disabled={loading}>
          {loading ? 'Logging in...' : 'Continue'}
        </Button>

        <Link
          component="button"
          type="button"
          onClick={onForgotPassword}
          underline="hover"
          sx={{ alignSelf: 'flex-start', color: 'primary.main', fontWeight: 600 }}
        >
          Forgot password?
        </Link>
      </Stack>
    </Box>
  )
}
