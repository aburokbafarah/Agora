import { FileText } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

// Course artifact: a quiet way into /devplan, sitting next to the wordmark in the
// top bar. Deliberately not styled like the product or the nav. To remove the dev
// plan, delete this file, its <DevPlanLink /> in TopBar, and the /devplan route.
export default function DevPlanLink() {
  const { pathname } = useLocation()
  const [hint, setHint] = useState(false)
  if (pathname === '/devplan') return null

  const show = () => setHint(true)
  const hide = () => setHint(false)

  return (
    <Link
      to="/devplan"
      aria-label="Dev plan"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      style={{
        position: 'relative', display: 'grid', placeItems: 'center',
        width: 28, height: 28, borderRadius: 6, color: '#888',
        opacity: hint ? 0.9 : 0.5, transition: 'opacity 150ms ease',
      }}
    >
      <FileText size={16} strokeWidth={1.75} aria-hidden="true" />
      {hint && (
        <span
          role="tooltip"
          style={{
            position: 'absolute', top: '100%', left: '50%', marginTop: 4, transform: 'translateX(-50%)',
            whiteSpace: 'nowrap', padding: '2px 6px', borderRadius: 3, background: '#555', color: '#fff',
            font: '400 11px/1.4 system-ui, sans-serif', pointerEvents: 'none',
          }}
        >
          Dev plan
        </span>
      )}
    </Link>
  )
}
