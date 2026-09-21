import { Box, Button, Stack, TextField, Typography } from '@mui/material'
import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'

type SignupFormProps = {
  onSuccess: () => void
}

const passwordRules = [
  { label: 'At least 8 characters', test: (value: string) => value.length >= 8 },
  { label: 'One uppercase letter', test: (value: string) => /[A-Z]/.test(value) },
  { label: 'One number', test: (value: string) => /\d/.test(value) },
  { label: 'One special character', test: (value: string) => /[^A-Za-z0-9]/.test(value) },
]

export default function SignupForm({ onSuccess }: SignupFormProps) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const passwordStatus = useMemo(
    () => passwordRules.map((rule) => ({ ...rule, passed: rule.test(password) })),
    [password],
  )

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (
      firstName.trim().length > 0 &&
      email.includes('@') &&
      passwordStatus.every((rule) => rule.passed) &&
      password === confirmPassword &&
      password.length > 0
    ) {
      onSuccess()
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={2.5}>
        <TextField
          label="First Name"
          required
          fullWidth
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
        />
        <TextField
          label="Last Name"
          fullWidth
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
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

        <Button type="submit" variant="contained" fullWidth size="large">
          Create account
        </Button>
      </Stack>
    </Box>
  )
}
