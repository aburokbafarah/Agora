import AccountCircleIcon from '@mui/icons-material/AccountCircle'
import { Avatar, Drawer, IconButton, Menu, MenuItem, Typography } from '@mui/material'
import { useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './context/useAuth.js'

type NavbarProps = {
  onOpenAuth: (mode: 'login' | 'signup') => void
}

const navItems = [
  { label: 'Home', path: '/' },
  { label: 'Development Plan', path: '/devplan' },
]

function PageLink({
  item,
  active,
  onClick,
}: {
  item: (typeof navItems)[number]
  active: boolean
  onClick?: () => void
}) {
  return (
    <RouterLink className="nav-link" to={item.path} aria-current={active ? 'page' : undefined} onClick={onClick}>
      {item.label}
    </RouterLink>
  )
}

export default function Navbar({ onOpenAuth }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountAnchor, setAccountAnchor] = useState<HTMLElement | null>(null)
  const [signingOut, setSigningOut] = useState(false)
  const { user, signOut } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const closeMobile = () => setMobileOpen(false)
  const displayName = user?.user_metadata?.display_name || user?.email || 'Account'
  const initials = displayName.split(/\s+/).map((part: string) => part[0]).join('').slice(0, 2).toUpperCase()

  const accountButton = (
    <IconButton
      aria-label={`Open ${displayName} menu`}
      onClick={(event) => setAccountAnchor(event.currentTarget)}
      sx={{ p: 0.5, color: 'text.primary' }}
    >
      <Avatar sx={{ width: 38, height: 38, bgcolor: 'primary.main', fontSize: 14, fontWeight: 700 }}>
        {initials || <AccountCircleIcon />}
      </Avatar>
    </IconButton>
  )

  const authActions = user ? accountButton : (
    <>
      <button className="auth-button auth-login" type="button" onClick={() => onOpenAuth('login')}>
        Log In
      </button>
      <button className="auth-button auth-signup" type="button" onClick={() => onOpenAuth('signup')}>
        Sign Up
      </button>
    </>
  )

  const handleSignOut = async () => {
    setSigningOut(true)
    // Leave protected pages first so ProtectedRoute doesn't reopen the login panel.
    if (pathname === '/profile') navigate('/', { replace: true })
    const { error } = await signOut()
    if (error) console.error('Sign out failed:', error.message)
    setSigningOut(false)
    setAccountAnchor(null)
    closeMobile()
  }

  return (
    <>
      <nav className="site-navbar" aria-label="Main navigation">
        <div className="navbar-inner">
          <RouterLink className="brand" to="/">
            <span className="brand-mark" aria-hidden="true">A</span>
            <span className="brand-name">Agora</span>
          </RouterLink>

          <div className="nav-links">
            {navItems.map((item) => (
              <PageLink key={item.path} item={item} active={pathname === item.path} />
            ))}
          </div>

          <div className="nav-actions">
            {authActions}
          </div>

          <button
            className="mobile-menu-toggle"
            type="button"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
          >
            <span></span><span></span><span></span>
          </button>
        </div>
      </nav>

      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={closeMobile}
        slotProps={{
          paper: { className: 'mobile-menu-panel' },
          backdrop: { className: 'navbar-backdrop' },
        }}
      >
        <div className="mobile-drawer-content">
          <div className="mobile-links">
            {navItems.map((item) => (
              <PageLink
                key={item.path}
                item={item}
                active={pathname === item.path}
                onClick={closeMobile}
              />
            ))}
          </div>
          <div className="mobile-actions">
            {user ? accountButton : (
              <>
                <button className="auth-button auth-login" type="button" onClick={() => { closeMobile(); onOpenAuth('login') }}>
                  Log In
                </button>
                <button className="auth-button auth-signup" type="button" onClick={() => { closeMobile(); onOpenAuth('signup') }}>
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      </Drawer>

      <Menu anchorEl={accountAnchor} open={Boolean(accountAnchor)} onClose={() => setAccountAnchor(null)}>
        <MenuItem disabled>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{displayName}</Typography>
        </MenuItem>
        <MenuItem component={RouterLink} to="/profile" onClick={() => { setAccountAnchor(null); closeMobile() }}>
          Profile
        </MenuItem>
        <MenuItem onClick={handleSignOut} disabled={signingOut}>{signingOut ? 'Logging out...' : 'Log out'}</MenuItem>
      </Menu>
    </>
  )
}