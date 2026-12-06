import { useAuth } from './auth/AuthContext'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import MenuIcon from '@mui/icons-material/Menu'
import PersonIcon from '@mui/icons-material/Person'
import QueryStatsIcon from '@mui/icons-material/QueryStats'
import SearchIcon from '@mui/icons-material/Search'
import { Drawer, Tooltip } from '@mui/material'
import { useState, useSyncExternalStore } from 'react'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import GetStartedPanel from './components/GetStartedPanel'
import { profileInitials } from './features/account/profileInitials'

type NavbarProps = {
  onOpenAuth: (mode: 'login' | 'signup') => void
}

const navItems = [
  { label: 'Home', path: '/' },
  { label: 'Community issues', path: '/issues' },
  { label: 'For you', path: '/for-you' },
  { label: 'Explore data', path: '/explore' },
  { label: 'Community facts', path: '/evidence' },
  { label: 'Development Plan', path: '/devplan' },
]

// The bar turns solid once the rising panel reaches it (its bottom edge is under this offset).
const NAVBAR_CLEARANCE = 88
function subscribeToViewport(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true })
  window.addEventListener('resize', onChange)
  return () => {
    window.removeEventListener('scroll', onChange)
    window.removeEventListener('resize', onChange)
  }
}
const isPastHero = () => window.scrollY >= window.innerHeight - NAVBAR_CLEARANCE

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
  const pastHero = useSyncExternalStore(subscribeToViewport, isPastHero)
  const solid = pathname !== '/' || pastHero
  const [panelOpen, setPanelOpen] = useState(false)
  const [panelPath, setPanelPath] = useState(pathname)
  if (panelPath !== pathname) setPanelPath(pathname)
  if (panelOpen && (auth.session || panelPath !== pathname)) setPanelOpen(false)

  const closeMobile = () => setMobileOpen(false)
  const onForYou = pathname.startsWith('/for-you')
  const onExplore = pathname.startsWith('/explore')
  const onAccount = pathname.startsWith('/account')

  return (
    <>
      <nav className={`site-navbar${solid ? ' is-solid' : ''}`} aria-label="Main navigation">
        <div className="navbar-inner">
          <RouterLink className="brand" to="/">Agora</RouterLink>

          <div className="nav-actions">
            {/* For everyone: signed-out visitors get the anonymous preview, members their own page. */}
            <Tooltip title="For you">
              <RouterLink className={`nav-icon-button${onForYou ? ' is-active' : ''}`} to="/for-you" aria-label="For you" aria-current={onForYou ? 'page' : undefined}><AutoAwesomeIcon fontSize="small" /></RouterLink>
            </Tooltip>
            <Tooltip title="Explore data">
              <RouterLink className={`nav-icon-button${onExplore ? ' is-active' : ''}`} to="/explore" aria-label="Explore data" aria-current={onExplore ? 'page' : undefined}><QueryStatsIcon fontSize="small" /></RouterLink>
            </Tooltip>
            <Tooltip title="Search issues">
              <RouterLink className="nav-icon-button" to="/issues" aria-label="Issue search"><SearchIcon fontSize="small" /></RouterLink>
            </Tooltip>
            {auth.session
              ? <Tooltip title="My account">
                  <RouterLink className={`nav-avatar${onAccount ? ' is-active' : ''}`} to="/account" aria-label="My account" aria-current={onAccount ? 'page' : undefined}>
                    {auth.profile ? <span aria-hidden="true">{profileInitials(auth.profile)}</span> : <PersonIcon fontSize="small" aria-hidden="true" />}
                  </RouterLink>
                </Tooltip>
              : <button className="nav-cta" type="button" onClick={() => setPanelOpen(true)}>Get started</button>}
            <button className="nav-icon-button" type="button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><MenuIcon fontSize="small" /></button>
          </div>
        </div>
      </nav>

      <GetStartedPanel open={panelOpen} onClose={() => setPanelOpen(false)} onChoose={onOpenAuth} />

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
            {auth.session ? <><RouterLink className="nav-link" to="/account" onClick={closeMobile}>My account</RouterLink><button className="auth-button auth-signup" type="button" onClick={() => { closeMobile(); void auth.logout() }}>Log out</button></> : <><button className="auth-button auth-login" type="button" onClick={() => { closeMobile(); onOpenAuth('login') }}>Log In</button><button className="auth-button auth-signup" type="button" onClick={() => { closeMobile(); onOpenAuth('signup') }}>Sign Up</button></>}
          </div>
        </div>
      </Drawer>
    </>
  )
}