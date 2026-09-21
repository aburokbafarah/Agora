import { Box, Button, Link, Stack, TextField } from '@mui/material'
import { useState } from 'react'
import type { FormEvent } from 'react'

type LoginFormProps = {
  onForgotPassword: () => void
  onSuccess: () => void
}

export default function LoginForm({ onForgotPassword, onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (email.includes('@') && password.length > 0) {
      onSuccess()
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={2.5}>
        <TextField label="Email" type="email" fullWidth value={email} onChange={(event) => setEmail(event.target.value)} />
        <TextField
          label="Password"
          type="password"
          fullWidth
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <Button type="submit" variant="contained" fullWidth size="large">
          Continue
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
