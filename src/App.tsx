import { CssBaseline, ThemeProvider } from '@mui/material'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import TopBar from './components/TopBar'
import Dashboard from './pages/Dashboard'
import DevPlan from './pages/DevPlan'
import EditIssue from './pages/EditIssue'
import Home from './pages/Home'
import IssueDetail from './pages/IssueDetail'
import Issues from './pages/Issues'
import Login from './pages/Login'
import MyProfile from './pages/MyProfile'
import NewIssue from './pages/NewIssue'
import NotFound from './pages/NotFound'
import Signup from './pages/Signup'
import theme from './theme'

// The map and chart libraries are only needed on these pages, so they load on demand.
const NearMe = lazy(() => import('./pages/NearMe'))
const Analytics = lazy(() => import('./pages/Analytics'))

// Pages fade and rise in, and fade out, on every route change.
function AppRoutes() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo(0, 0)}>
      <motion.div
        id="main"
        tabIndex={-1}
        key={location.pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.24, ease: [0.2, 0.8, 0.2, 1] } }}
        exit={{ opacity: 0, transition: { duration: 0.12 } }}
      >
        <Suspense fallback={null}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/issues" element={<Issues />} />
            <Route path="/issues/:id" element={<IssueDetail />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/devplan" element={<DevPlan />} />
            <Route path="/devplan.html" element={<Navigate to="/devplan" replace />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/home" element={<Dashboard />} />
              <Route path="/near-me" element={<NearMe />} />
              <Route path="/profile" element={<MyProfile />} />
              <Route path="/issues/new" element={<NewIssue />} />
              <Route path="/issues/:id/edit" element={<EditIssue />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  )
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      {/* MUI is kept only for CssBaseline's page defaults, which /devplan relies on. */}
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <TopBar />
          <AppRoutes />
        </BrowserRouter>
      </ThemeProvider>
    </MotionConfig>
  )
}

export default App
