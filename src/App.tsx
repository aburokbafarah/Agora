import { CssBaseline, ThemeProvider } from '@mui/material'
import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { BackButtonBar } from './components/BackButton'
import LoginSignupDrawer from './components/auth/LoginSignupDrawer'
import Navbar from './Navbar'
import DevPlan from './pages/DevPlan'
import Home from './pages/Home'
import theme from './theme'
import { AuthProvider } from './auth/AuthContext'
import EvidencePage from './pages/Evidence'
import IssuesPage from './pages/Issues'
import IssueDetailPage from './pages/IssueDetail'
import AccountPage from './pages/Account'
import './workspace.css'
import PersonalizedForYou from './pages/PersonalizedForYou'
import ConversationPage from './pages/Conversation'
import ExplorePage from './pages/Explore'
import NotFoundPage from './pages/NotFound'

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
        <Routes>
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
        </Routes>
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
