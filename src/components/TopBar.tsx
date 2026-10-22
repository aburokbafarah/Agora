import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useMockAuth } from '../context/useMockAuth'
import DevPlanLink from './DevPlanLink'
import './TopBar.css'

const links = [
  { label: 'Issues', to: '/issues' },
  { label: 'Near me', to: '/near-me' },
  { label: 'Analytics', to: '/analytics' },
]

const MOBILE_QUERY = '(max-width: 767px)'

export default function TopBar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)

  const closeMenu = () => setMenuOpen(false)

  // While the full-screen menu is open: lock page scroll, close on Escape,
  // and close if the window grows past the mobile breakpoint.
  useEffect(() => {
    if (!menuOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      toggleRef.current?.focus()
    }
    const media = window.matchMedia(MOBILE_QUERY)
    const onResize = () => { if (!media.matches) setMenuOpen(false) }
    document.addEventListener('keydown', onKey)
    media.addEventListener('change', onResize)
    // Move focus into the menu so keyboard users land on the first link.
    document.querySelector<HTMLElement>('#mobile-menu a')?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKey)
      media.removeEventListener('change', onResize)
    }
  }, [menuOpen])

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-brand">
            <Link className="topbar-wordmark" to="/" onClick={closeMenu}>Agora</Link>
            <DevPlanLink />
          </div>

          <nav className="topbar-links" aria-label="Main">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} className="topbar-link">
                {({ isActive }) => (
                  <>
                    {link.label}
                    {isActive && (
                      <motion.span
                        className="topbar-link-underline"
                        layoutId="topbar-underline"
                        transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="topbar-actions">
            <AccountButton onNavigate={closeMenu} />
            <button
              ref={toggleRef}
              className="topbar-menu-toggle"
              type="button"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="mobile-menu"
            className="mobile-menu"
            aria-label="Main"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <ul>
              {links.map((link, i) => (
                <motion.li
                  key={link.to}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * i, duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <NavLink to={link.to} className="mobile-menu-link" onClick={closeMenu}>
                    {link.label}
                  </NavLink>
                </motion.li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  )
}

/** "Sign in" when signed out; an avatar with a small Profile / Log out menu when signed in. */
function AccountButton({ onNavigate }: { onNavigate: () => void }) {
  const { user, logOut } = useMockAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      document.getElementById('account-avatar')?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!user) {
    return <Link className="btn btn-outline topbar-signin" to="/login" onClick={onNavigate}>Sign in</Link>
  }

  const name = user.name
  const initials = name.split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  const handleSignOut = async () => {
    setSigningOut(true)
    // Go to the public landing page first so ProtectedRoute doesn't bounce to /login.
    navigate('/', { replace: true })
    await logOut()
    setSigningOut(false)
    setOpen(false)
  }

  return (
    <div className="account" ref={wrapRef}>
      <button
        id="account-avatar"
        className="account-avatar"
        type="button"
        aria-label={`Account menu for ${name}`}
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen((v) => !v)}
      >
        {initials || '?'}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id="account-menu"
            className="account-menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
          >
            <p className="account-name">{name}</p>
            <Link to="/profile" className="account-item" onClick={() => { setOpen(false); onNavigate() }}>Profile</Link>
            <button className="account-item" type="button" onClick={handleSignOut} disabled={signingOut}>
              {signingOut ? 'Logging out…' : 'Log out'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
