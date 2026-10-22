import { Alert, Box, Button, Container, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

export default function ResetPassword() {
  const { session, loading, updatePassword } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [complete, setComplete] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (password.length < 8) return setError('Your password must be at least 8 characters.')
    if (password !== confirmPassword) return setError('Your passwords do not match.')
    setSaving(true)
    const { error: updateError } = await updatePassword(password)
    setSaving(false)
    if (updateError) setError(`We could not update your password: ${updateError.message}`)
    else setComplete(true)
  }

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 700 }}>Set a new password</Typography>
      {complete ? (
        <Stack spacing={2}>
          <Alert severity="success">Your password has been updated.</Alert>
          <Button component={RouterLink} to="/" variant="contained">Return to Agora</Button>
        </Stack>
      ) : loading ? (
        <Typography>Checking your reset link...</Typography>
      ) : !session ? (
        <Stack spacing={2}>
          <Alert severity="error">This reset link is invalid or has expired. Request a new one from Log In.</Alert>
          <Button component={RouterLink} to="/" variant="contained">Return to Agora</Button>
        </Stack>
      ) : (
        <Box component="form" onSubmit={handleSubmit} noValidate>
          <Stack spacing={2.5}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="New password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <TextField label="Confirm new password" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
            <Button type="submit" variant="contained" size="large" disabled={saving}>
              {saving ? 'Updating...' : 'Update password'}
            </Button>
          </Stack>
        </Box>
      )}
    </Container>
  )
}