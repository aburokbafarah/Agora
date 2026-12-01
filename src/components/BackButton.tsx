import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { Button } from '@mui/material'
import { useLocation, useNavigate } from 'react-router-dom'
import { backFallback, landedDirectly } from './backNavigation'

export default function BackButton({ fallback }: { fallback: string }) {
  const navigate = useNavigate()
  const { key } = useLocation()
  return (
    <Button
      className="back-button"
      size="small"
      startIcon={<ArrowBackIcon fontSize="small" />}
      aria-label="Go back"
      onClick={() => { if (landedDirectly(key)) navigate(fallback); else navigate(-1) }}
      sx={{ ml: -1.25, px: 1.25, py: 0.5 }}
    >
      Back
    </Button>
  )
}

// Rendered once in the app layout, under the navbar. Hidden on Home.
export function BackButtonBar() {
  const { pathname } = useLocation()
  if (pathname === '/') return null
  return (
    <div className={`back-bar${pathname.startsWith('/devplan') ? ' is-narrow' : ''}`}>
      <BackButton fallback={backFallback(pathname)} />
    </div>
  )
}
