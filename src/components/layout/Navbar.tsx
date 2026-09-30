import MenuIcon from '@mui/icons-material/Menu'
import { AppBar, Box, Button, Container, Drawer, IconButton, Stack, Toolbar, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

type NavbarProps = {
  onOpenAuth: (mode: 'login' | 'signup') => void
}

const navItems = [
  { label: 'Home', path: '/' },
  { label: 'Development Plan', path: '/devplan.html' },
]

export default function Navbar({ onOpenAuth }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const navigateToPage = (path: string) => {
    setMobileOpen(false)
    navigate(path)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleLogoClick = () => {
    navigateToPage('/')
  }

  return (
    <>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          backgroundColor: scrolled ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.18)',
          backdropFilter: 'blur(10px)',
          color: '#1a1714',
          borderBottom: scrolled ? '1px solid rgba(0,0,0,0.06)' : '1px solid rgba(0,0,0,0.04)',
          transition: 'all 0.2s ease',
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ minHeight: 80, display: 'flex', justifyContent: 'space-between' }}>
            <Button
              onClick={handleLogoClick}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                p: 0,
                minWidth: 0,
                color: 'inherit',
                '&:hover': { backgroundColor: 'transparent' },
              }}
            >
              <Box sx={{ width: 30, height: 30, borderRadius: '50%', border: '1px solid rgba(22,22,22,0.2)', display: 'grid', placeItems: 'center', fontWeight: 700 }}>
                A
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.04em' }}>
                Agora
              </Typography>
            </Button>

            <Stack direction="row" spacing={3} sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}>
              {navItems.map((item) => (
                <Button
                  key={item.path}
                  onClick={() => navigateToPage(item.path)}
                  aria-current={location.pathname === item.path ? 'page' : undefined}
                  sx={{
                    color: 'inherit',
                    p: 0,
                    minWidth: 0,
                    fontWeight: location.pathname === item.path ? 700 : 500,
                    letterSpacing: '0.02em',
                    '&:hover': { backgroundColor: 'transparent' },
                  }}
                >
                  {item.label}
                </Button>
              ))}
            </Stack>

            <Stack direction="row" spacing={1.5} sx={{ display: { xs: 'none', md: 'flex' } }}>
              <Button variant="text" onClick={() => onOpenAuth('login')}>
                Log In
              </Button>
              <Button variant="contained" onClick={() => onOpenAuth('signup')}>
                Sign Up
              </Button>
            </Stack>

            <IconButton aria-label="Open navigation" sx={{ display: { xs: 'flex', md: 'none' } }} onClick={() => setMobileOpen(true)}>
              <MenuIcon />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>

      <Drawer anchor="right" open={mobileOpen} onClose={() => setMobileOpen(false)}>
        <Box sx={{ width: 260, p: 3 }}>
          <Stack spacing={2}>
            {navItems.map((item) => (
              <Button
                key={item.path}
                onClick={() => {
                  navigateToPage(item.path)
                }}
                aria-current={location.pathname === item.path ? 'page' : undefined}
                sx={{
                  color: 'inherit',
                  justifyContent: 'flex-start',
                  p: 0,
                  minWidth: 0,
                  fontWeight: location.pathname === item.path ? 700 : 500,
                  '&:hover': { backgroundColor: 'transparent' },
                }}
              >
                {item.label}
              </Button>
            ))}
            <Button fullWidth variant="outlined" onClick={() => { onOpenAuth('login'); setMobileOpen(false) }}>
              Log In
            </Button>
            <Button fullWidth variant="contained" onClick={() => { onOpenAuth('signup'); setMobileOpen(false) }}>
              Sign Up
            </Button>
          </Stack>
        </Box>
      </Drawer>
    </>
  )
}
