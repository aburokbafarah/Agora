import CloseIcon from '@mui/icons-material/Close'
import { Alert, Box, Button, Drawer, IconButton, Stack, TextField, Typography } from '@mui/material'
import { useRef, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { authRedirect, supabase } from '../../auth/provider'
import { Link } from 'react-router-dom'

type Mode = 'login' | 'signup' | 'forgot'
export default function LoginSignupDrawer({ open, onClose, initialMode = 'login' }: { open: boolean; onClose: () => void; initialMode?: Mode }) {
  const auth = useAuth(); const [mode, setMode] = useState<Mode>(initialMode)
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState('')
  const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [pending, setPending] = useState(false); const busy = useRef(false)
  const [lastOpen, setLastOpen] = useState(false)
  // Reset during render (React's pattern for state that follows props): a new session clears the form,
  // and closing the drawer clears the secrets and messages.
  const [lastIdentity, setLastIdentity] = useState(auth.identity)
  if (lastIdentity !== auth.identity) { setLastIdentity(auth.identity); setEmail(''); setPassword(''); setConfirm(''); setError(''); setNotice('') }
  if (lastOpen !== open) {
    setLastOpen(open)
    if (open) setMode(initialMode)
    else { setPassword(''); setConfirm(''); setError(''); setNotice('') }
  }
  const submit = async () => {
    if (!supabase || busy.current || !auth.available) return
    if (mode === 'signup' && password !== confirm) { setError('Passwords do not match.'); return }
    busy.current = true; setPending(true); setError(''); setNotice('')
    try {
      if (mode === 'login') {
        const { error: e } = await supabase.auth.signInWithPassword({ email, password })
        if (e) throw e
        setNotice('Signed in. Continue to profile setup.'); setPassword('')
      } else if (mode === 'signup') {
        const { data, error: e } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: authRedirect } })
        if (e) throw e
        setNotice(data.session ? 'Signed in. Continue to profile setup.' : 'Request accepted. Check your email if confirmation is required.'); setPassword(''); setConfirm('')
      } else {
        const { error: e } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: authRedirect })
        if (e) throw e
        setNotice('If this email is eligible, a recovery link will be sent. Follow it to change your password.')
      }
    } catch { setError('Authentication request failed. Check your details or try again later.') }
    finally { busy.current = false; setPending(false) }
  }
  return <Drawer anchor="right" open={open} onClose={pending ? undefined : onClose} slotProps={{ paper: { sx: { width: { xs: '100%', sm: 460 }, p: 3 } } }}>
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}><Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><IconButton aria-label="Close auth drawer" onClick={onClose} disabled={pending}><CloseIcon /></IconButton><Typography variant="subtitle2">{mode === 'signup' ? 'Sign up' : 'Account access'}</Typography></Box>
      <Typography variant="h4">{mode === 'login' ? 'Welcome back' : mode === 'signup' ? 'Create account' : 'Reset password'}</Typography>
      {!auth.available ? <Alert severity="info">Sign-in is unavailable right now. You can browse public evidence and published issues without an account.</Alert> : auth.session ? <><Alert severity="success">You are signed in.</Alert><Button component={Link} to="/account" onClick={onClose}>Continue to your profile</Button></> : <Box component="form" onSubmit={e => { e.preventDefault(); void submit() }}><Stack spacing={2.5}>
        <TextField label="Email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} disabled={pending} />
        {mode !== 'forgot' && <TextField label="Password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required value={password} onChange={e => setPassword(e.target.value)} disabled={pending} />}
        {mode === 'signup' && <TextField label="Confirm password" type="password" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} disabled={pending} />}
        <Button type="submit" variant="contained" disabled={pending}>{pending ? 'Contacting provider…' : mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create account' : 'Request recovery link'}</Button>
        {mode === 'login' && <Button type="button" disabled={pending} onClick={() => { setMode('forgot'); setError(''); setNotice('') }}>Forgot password?</Button>}
        <Button type="button" disabled={pending} onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setPassword(''); setConfirm(''); setError(''); setNotice('') }}>{mode === 'signup' ? 'Already have an account? Log in' : 'Need an account? Create one'}</Button>
      </Stack></Box>}
      {error && <Alert severity="error" role="alert">{error}</Alert>}{notice && <Alert severity="info" role="status">{notice}</Alert>}
    </Box></Drawer>
}
