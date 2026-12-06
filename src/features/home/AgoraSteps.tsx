import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined'
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import VolunteerActivismOutlinedIcon from '@mui/icons-material/VolunteerActivismOutlined'
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useSeenOnce } from '../../hooks/useSeenOnce'

const STEPS = [
  { Icon: PlaceOutlinedIcon, title: 'Find your community', text: 'Pick your state or enter your ZIP code.' },
  { Icon: InsightsOutlinedIcon, title: 'See the facts', text: 'Public data, with every number linked to its source.', link: { to: '/explore', label: 'Ask the data →' } },
  { Icon: ForumOutlinedIcon, title: 'Join the conversation', text: 'Talk through local issues with your neighbors.' },
  { Icon: VolunteerActivismOutlinedIcon, title: 'Take action', text: 'Find local resources and next steps.' },
]
// The line takes 1.2s; each step pops in as the line reaches it.
const DRAW_MS = 1200
const MAP_HEADING_ID = 'find-community-title'

type Point = { x: number; y: number }

/** A gently wavy, hand-drawn-looking curve through the step circle centres (alternating bows per segment). */
function wavyPath(points: Point[]) {
  if (points.length < 2) return ''
  let d = `M ${points[0].x} ${points[0].y}`
  points.slice(1).forEach((to, i) => {
    const from = points[i]
    const dx = to.x - from.x, dy = to.y - from.y
    const length = Math.hypot(dx, dy) || 1
    const bow = (i % 2 === 0 ? 1 : -1) * Math.min(18, length * 0.08)
    const nx = (-dy / length) * bow, ny = (dx / length) * bow
    d += ` C ${from.x + dx * 0.33 + nx} ${from.y + dy * 0.33 + ny}, ${from.x + dx * 0.66 - nx} ${from.y + dy * 0.66 - ny}, ${to.x} ${to.y}`
  })
  return d
}

/** Measures the circles inside the list and rebuilds the path when the layout changes (row, 2×2 or vertical). */
function useStepPath(list: RefObject<HTMLOListElement | null>) {
  const [shape, setShape] = useState({ d: '', width: 0, height: 0 })
  useLayoutEffect(() => {
    const element = list.current
    if (!element) return
    const measure = () => {
      const box = element.getBoundingClientRect()
      const points = [...element.querySelectorAll('.agora-step-circle')].map(circle => {
        const r = circle.getBoundingClientRect()
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top }
      })
      setShape({ d: wavyPath(points), width: box.width, height: box.height })
    }
    measure()
    // Text wraps differently once the web fonts arrive, which moves the circles.
    void document.fonts?.ready.then(measure)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [list])
  return shape
}

/** "How Agora works": four steps joined by a dashed line that draws itself, then two calls to action. */
export function AgoraSteps({ signedIn, onOpenAuth }: { signedIn: boolean; onOpenAuth: (mode: 'login' | 'signup') => void }) {
  const reducedMotion = useReducedMotion()
  const list = useRef<HTMLOListElement>(null)
  const [seenRef, seen] = useSeenOnce<HTMLDivElement>(0.3)
  const shape = useStepPath(list)
  const animate = !reducedMotion && typeof IntersectionObserver !== 'undefined'
  const maskId = `agora-line-${useId().replace(/:/g, '')}`

  // Smooth-scrolls to the map section ("Find your community") and moves focus to its heading.
  const toMap = () => {
    const heading = document.getElementById(MAP_HEADING_ID)
    const section = heading?.closest('section') ?? heading
    section?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
    if (heading) { if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }) }
  }

  return (
    <section className="trees-section agora-how" aria-labelledby="agora-how-title">
      <h2 id="agora-how-title" className="script-heading agora-script">From your street to the public square</h2>
      <p className="agora-intro">In ancient Athens, the agora was the public square where people gathered to talk about the issues of the day. Agora brings that square online, grounded in real public data.</p>
      <div ref={seenRef} className={`agora-steps-wrap${animate ? ' will-animate' : ''}${seen ? ' is-visible' : ''}`} style={{ '--draw-ms': `${DRAW_MS}ms` } as CSSProperties}>
        {shape.d && (
          <svg className="agora-line" width={shape.width} height={shape.height} viewBox={`0 0 ${shape.width} ${shape.height}`} aria-hidden="true" focusable="false">
            <defs>
              {/* The solid mask path draws itself; it reveals the dashed line underneath. */}
              <mask id={maskId} maskUnits="userSpaceOnUse">
                <path className="agora-line-reveal" d={shape.d} pathLength={1} />
              </mask>
            </defs>
            <path className="agora-line-dash" d={shape.d} mask={`url(#${maskId})`} />
          </svg>
        )}
        <ol ref={list} className="agora-steps">
          {STEPS.map(({ Icon, title, text, link }, index) => (
            <li key={title} className="agora-step" style={{ '--step-delay': `${Math.round((index / (STEPS.length - 1)) * DRAW_MS * 0.85)}ms` } as CSSProperties}>
              <span className="agora-step-circle" aria-hidden="true">
                <Icon className="agora-step-icon" />
                <span className="agora-step-badge">{index + 1}</span>
              </span>
              <div className="agora-step-text">
                <h3>{title}</h3>
                <p>{text}</p>
                {link && <Link className="agora-step-link" to={link.to}>{link.label}</Link>}
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="trees-section-actions">
        <button type="button" className="primary-button" onClick={toMap}>Find your community</button>
        {signedIn
          ? <Link className="trees-outline-button" to="/for-you">Go to For You</Link>
          : <button type="button" className="trees-outline-button" onClick={() => onOpenAuth('signup')}>Join Agora</button>}
      </div>
    </section>
  )
}
