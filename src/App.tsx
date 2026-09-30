import { CssBaseline, ThemeProvider } from '@mui/material'
import { useEffect, useState } from 'react'
import LoginSignupDrawer from './components/auth/LoginSignupDrawer'
import Navbar from './Navbar'
import theme from './theme'

function App() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [initialMode, setInitialMode] = useState<'login' | 'signup'>('login')

  const openAuthDrawer = (mode: 'login' | 'signup') => {
    setInitialMode(mode)
    setDrawerOpen(true)
  }

  useEffect(() => {
    const overlay = document.getElementById('about-overlay')
    if (!overlay) return

    let previousOverflow = ''
    const closeOverlay = () => {
      overlay.classList.remove('is-open')
      overlay.setAttribute('aria-hidden', 'true')
      overlay.setAttribute('inert', '')
      document.body.style.overflow = previousOverflow
    }
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      if (event.target.closest('[data-open-about]')) {
        previousOverflow = document.body.style.overflow
        overlay.classList.add('is-open')
        overlay.setAttribute('aria-hidden', 'false')
        overlay.removeAttribute('inert')
        document.body.style.overflow = 'hidden'
      } else if (event.target.closest('[data-close-about]')) {
        closeOverlay()
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && overlay.classList.contains('is-open')) closeOverlay()
    }

    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Navbar onOpenAuth={openAuthDrawer} />
      <LoginSignupDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        initialMode={initialMode}
      />
    </ThemeProvider>
  )
}

export default App
