import CloseIcon from '@mui/icons-material/Close'
import { Box, Button, Drawer, IconButton, Typography } from '@mui/material'
import { useMemo, useState } from 'react'
import ForgotPasswordForm from './ForgotPasswordForm'
import LoginForm from './LoginForm'
import SignupForm from './SignupForm'

type AuthMode = 'login' | 'signup' | 'forgot'

type LoginSignupDrawerProps = {
  open: boolean
  onClose: () => void
  initialMode?: AuthMode
}

export default function LoginSignupDrawer({
  open,
  onClose,
  initialMode = 'login',
}: LoginSignupDrawerProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [confirmationState, setConfirmationState] = useState<'none' | 'email-sent' | 'reset-sent'>('none')

  const [wasOpen, setWasOpen] = useState(open)

  // Reset to the requested mode each time the drawer opens (adjusting state during render, not in an effect).
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setMode(initialMode)
      setConfirmationState('none')
    }
  }

  const title = useMemo(() => {
    switch (mode) {
      case 'login':
        return 'LOGIN'
      case 'signup':
        return 'SIGN UP'
      case 'forgot':
        return 'RESET PASSWORD'
      default:
        return 'LOGIN'
    }
  }, [mode])

  const heading = useMemo(() => {
    switch (mode) {
      case 'login':
        return 'Welcome back'
      case 'signup':
        return 'Create account'
      case 'forgot':
        return 'Reset your password'
      default:
        return 'Welcome back'
    }
  }, [mode])

  const resetDrawerState = () => {
    setMode(initialMode)
    setConfirmationState('none')
  }

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={() => {
        onClose()
        resetDrawerState()
      }}
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 460 },
            p: 3,
            borderTopLeftRadius: 28,
            borderBottomLeftRadius: 28,
          },
        },
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, height: '100%' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <IconButton
            aria-label="Close auth drawer"
            onClick={() => {
              onClose()
              resetDrawerState()
            }}
          >
            <CloseIcon />
          </IconButton>
          <Typography variant="overline" sx={{ letterSpacing: '0.16em', color: 'text.secondary' }}>
            {title}
          </Typography>
        </Box>

        {confirmationState === 'email-sent' && (
          <Box sx={{ p: 2, borderRadius: 2, backgroundColor: '#eafaf1', border: '1px solid #bfe3cf' }}>
            <Typography variant="h6" sx={{ color: '#135c3b', mb: 1 }}>
              Check your email to confirm your account
            </Typography>
            <Typography variant="body2" sx={{ color: '#1d5b41' }}>
              We sent a confirmation link to the email address you provided.
            </Typography>
          </Box>
        )}

        {confirmationState === 'reset-sent' && (
          <Box sx={{ p: 2, borderRadius: 2, backgroundColor: '#eef5ff', border: '1px solid #cfe0ff' }}>
            <Typography variant="h6" sx={{ color: '#214d9d', mb: 1 }}>
              Reset link sent
            </Typography>
            <Typography variant="body2" sx={{ color: '#1f4a8f' }}>
              If an account exists for that email, a password reset link is on its way.
            </Typography>
          </Box>
        )}

        {confirmationState === 'none' && (
          <>
            <Typography variant="h4" sx={{ fontWeight: 700, letterSpacing: '-0.04em', color: '#171412' }}>
              {heading}
            </Typography>

            {mode === 'login' && (
              <LoginForm
                onForgotPassword={() => setMode('forgot')}
                onSuccess={onClose}
              />
            )}

            {mode === 'signup' && (
              <SignupForm onSuccess={(needsConfirmation) => {
                if (needsConfirmation) setConfirmationState('email-sent')
                else onClose()
              }} />
            )}

            {mode === 'forgot' && (
              <ForgotPasswordForm onSuccess={() => setConfirmationState('reset-sent')} />
            )}
          </>
        )}

        {confirmationState !== 'none' && (
          <Button
            variant="contained"
            onClick={() => {
              setConfirmationState('none')
              setMode('login')
            }}
          >
            Back to login
          </Button>
        )}

        {confirmationState === 'none' && mode !== 'forgot' && (
          <Button
            variant="text"
            onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
            sx={{ alignSelf: 'flex-start', color: 'text.primary', fontWeight: 600 }}
          >
            {mode === 'login' ? 'Need an account? Create one' : 'Already have an account? Log in'}
          </Button>
        )}
      </Box>
    </Drawer>
  )
}
