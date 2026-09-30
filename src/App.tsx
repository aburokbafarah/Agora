import { CssBaseline, ThemeProvider } from '@mui/material'
import { useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import LoginSignupDrawer from './components/auth/LoginSignupDrawer'
import Navbar from './components/layout/Navbar'
import DevelopmentPlan from './pages/DevelopmentPlan'
import Home from './pages/Home'
import theme from './theme/theme'

function App() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [initialMode, setInitialMode] = useState<'login' | 'signup'>('login')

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
          <Route path="/devplan.html" element={<DevelopmentPlan />} />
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
