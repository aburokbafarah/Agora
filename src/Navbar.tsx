import { useAuth } from './auth/AuthContext'
import { Drawer } from '@mui/material'
import { useState } from 'react'
import { Link as RouterLink, useLocation } from 'react-router-dom'

type NavbarProps = {
  onOpenAuth: (mode: 'login' | 'signup') => void
}

const navItems = [
  { label: 'Home', path: '/' },
  { label: 'Community issues', path: '/issues' },
  { label: 'Community facts', path: '/evidence' },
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
  const auth = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { pathname } = useLocation()

  const closeMobile = () => setMobileOpen(false)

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
            {auth.session ? <><RouterLink className="auth-button auth-login" to="/account">My account</RouterLink><button className="auth-button auth-signup" type="button" onClick={() => void auth.logout()}>Log out</button></> : <><button className="auth-button auth-login" type="button" onClick={() => onOpenAuth('login')}>Log In</button><button className="auth-button auth-signup" type="button" onClick={() => onOpenAuth('signup')}>Sign Up</button></>}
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
            {auth.session ? <><RouterLink to="/account" onClick={closeMobile}>My account</RouterLink><button className="auth-button auth-signup" type="button" onClick={() => { closeMobile(); void auth.logout() }}>Log out</button></> : <><button className="auth-button auth-login" type="button" onClick={() => { closeMobile(); onOpenAuth('login') }}>Log In</button><button className="auth-button auth-signup" type="button" onClick={() => { closeMobile(); onOpenAuth('signup') }}>Sign Up</button></>}
          </div>
        </div>
      </Drawer>
    </>
  )
}