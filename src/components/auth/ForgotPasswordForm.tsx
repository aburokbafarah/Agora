import { Alert, Box, Button, Stack, TextField } from '@mui/material'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../../context/useAuth.js'

type ForgotPasswordFormProps = {
  onSuccess: () => void
}

export default function ForgotPasswordForm({ onSuccess }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { resetPassword } = useAuth()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    setLoading(true)
    const { error: authError } = await resetPassword(email)
    setLoading(false)
    if (authError) setError(`We could not send a reset email: ${authError.message}`)
    else onSuccess()
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={2.5}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Email"
          type="email"
          fullWidth
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Button type="submit" variant="contained" fullWidth size="large" disabled={loading}>
          {loading ? 'Sending...' : 'Submit'}
        </Button>
      </Stack>
    </Box>
  )
}
