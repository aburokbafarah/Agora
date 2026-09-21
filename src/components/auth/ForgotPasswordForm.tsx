import { Box, Button, Stack, TextField } from '@mui/material'
import { useState } from 'react'
import type { FormEvent } from 'react'

type ForgotPasswordFormProps = {
  onSuccess: () => void
}

export default function ForgotPasswordForm({ onSuccess }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState('')

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (email.includes('@')) {
      onSuccess()
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={2.5}>
        <TextField
          label="Email"
          type="email"
          fullWidth
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Button type="submit" variant="contained" fullWidth size="large">
          Submit
        </Button>
      </Stack>
    </Box>
  )
}
