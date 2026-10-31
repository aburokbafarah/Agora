import { Alert } from '@mui/material'

/** Legacy form entry point. Real provider flow lives in LoginSignupDrawer. */
export default function LoginForm() {
  return <Alert severity="info">Use the account drawer for provider sign-in. This legacy form does not authenticate.</Alert>
}
