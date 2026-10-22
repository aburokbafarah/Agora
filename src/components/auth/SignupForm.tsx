import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material'
import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../../context/useAuth.js'

type SignupFormProps = {
  onSuccess: (needsConfirmation: boolean) => void
}

const passwordRules = [
  { label: 'At least 8 characters', test: (value: string) => value.length >= 8 },
]

export default function SignupForm({ onSuccess }: SignupFormProps) {
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signUp } = useAuth()

  const passwordStatus = useMemo(
    () => passwordRules.map((rule) => ({ ...rule, passed: rule.test(password) })),
    [password],
  )

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!displayName.trim()) {
      setError('Enter your display name.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 8) {
      setError('Your password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }
    setLoading(true)
    const { data, error: authError } = await signUp({ email, password, displayName: displayName.trim() })
    setLoading(false)
    if (authError) {
      setError(authError.message.toLowerCase().includes('already registered')
        ? 'An account already exists for this email.'
        : `We could not create your account: ${authError.message}`)
      return
    }
    // With email confirmation on, Supabase hides duplicate sign-ups by returning a user with no identities.
    if (data.user && data.user.identities?.length === 0) {
      setError('An account already exists for this email.')
      return
    }
    onSuccess(!data.session)
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={2.5}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Display Name"
          required
          fullWidth
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
        />
        <TextField
          label="Email"
          required
          type="email"
          fullWidth
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Box>
          <TextField
            label="Password"
            required
            type="password"
            fullWidth
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Stack spacing={0.6} sx={{ mt: 1.5 }}>
            {passwordStatus.map((rule) => (
              <Typography
                key={rule.label}
                variant="caption"
                sx={{
                  color: rule.passed ? 'success.main' : 'text.secondary',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <Box component="span" sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: rule.passed ? 'success.main' : 'text.disabled' }} />
                {rule.label}
              </Typography>
            ))}
          </Stack>
        </Box>

        <TextField
          label="Confirm Password"
          required
          type="password"
          fullWidth
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          error={confirmPassword.length > 0 && password !== confirmPassword}
          helperText={
            confirmPassword.length > 0 && password !== confirmPassword ? 'Passwords do not match.' : ' '
          }
        />

        <Button type="submit" variant="contained" fullWidth size="large" disabled={loading}>
          {loading ? 'Creating account...' : 'Create account'}
        </Button>
      </Stack>
    </Box>
  )
}
