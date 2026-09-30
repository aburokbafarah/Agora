import { CssBaseline, ThemeProvider } from '@mui/material'
import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import LoginSignupDrawer from './components/auth/LoginSignupDrawer'
import Navbar from './Navbar'
import DevPlan from './pages/DevPlan'
import Home from './pages/Home'
import theme from './theme'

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
      <BrowserRouter>
        <Navbar onOpenAuth={openAuthDrawer} />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/devplan" element={<DevPlan />} />
          <Route path="/devplan.html" element={<Navigate to="/devplan" replace />} />
        </Routes>
        <LoginSignupDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          initialMode={initialMode}
        />
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
