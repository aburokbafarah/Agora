import { CssBaseline, ThemeProvider } from '@mui/material'
import { lazy, Suspense, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { BackButtonBar } from './components/BackButton'
import LoginSignupDrawer from './components/auth/LoginSignupDrawer'
import Navbar from './Navbar'
import Home from './pages/Home'
import theme from './theme'
import { AuthProvider } from './auth/AuthContext'
import IssuesPage from './pages/Issues'
import IssueDetailPage from './pages/IssueDetail'
import './workspace.css'
import PersonalizedForYou from './pages/PersonalizedForYou'

// Pages most visitors don't open first load on demand, keeping the main bundle smaller.
const EvidencePage = lazy(() => import('./pages/Evidence'))
const AccountPage = lazy(() => import('./pages/Account'))
const ConversationPage = lazy(() => import('./pages/Conversation'))
const ExplorePage = lazy(() => import('./pages/Explore'))
const DevPlan = lazy(() => import('./pages/DevPlan'))
const NotFoundPage = lazy(() => import('./pages/NotFound'))

/** Shown for the moment a lazily loaded page takes to arrive. */
function PageSkeleton() {
  return <main id="main-content" className="workspace page-skeleton" aria-busy="true" aria-label="Loading page"><span /><span /><span /></main>
}

function App() {
  const requestedMode = new URLSearchParams(window.location.search).get('auth')
  const [drawerOpen, setDrawerOpen] = useState(requestedMode === 'login' || requestedMode === 'signup')
  const [initialMode, setInitialMode] = useState<'login' | 'signup'>(
    requestedMode === 'signup' ? 'signup' : 'login',
  )

  const openAuthDrawer = (mode: 'login' | 'signup') => {
    setInitialMode(mode)
    setDrawerOpen(true)
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider><BrowserRouter>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Navbar onOpenAuth={openAuthDrawer} />
        <BackButtonBar />
        <Suspense fallback={<PageSkeleton />}><Routes>
          <Route path="/" element={<Home onOpenAuth={openAuthDrawer} />} />
          <Route path="/evidence" element={<EvidencePage />} />
          <Route path="/for-you" element={<PersonalizedForYou onOpenAuth={openAuthDrawer} />} />
          <Route path="/conversation" element={<ConversationPage onOpenAuth={openAuthDrawer} />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/issues" element={<IssuesPage onOpenAuth={openAuthDrawer} />} />
          <Route path="/issues/:issueId" element={<IssueDetailPage onOpenAuth={openAuthDrawer} />} />
          <Route path="/account" element={<AccountPage onOpenAuth={openAuthDrawer} />} />
          <Route path="/auth/callback" element={<AccountPage onOpenAuth={openAuthDrawer} />} />
          <Route path="/devplan" element={<DevPlan />} />
          <Route path="/devplan.html" element={<Navigate to="/devplan" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes></Suspense>
        <LoginSignupDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          initialMode={initialMode}
        />
      </BrowserRouter></AuthProvider>
    </ThemeProvider>
  )
}

export default App
