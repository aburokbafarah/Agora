import '@fontsource/caveat-brush/latin-400.css'
import { Skeleton } from '@mui/material'
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'

// The map, its libraries and the state shapes form a separate chunk, requested only once this
// section is partly in view, so the homepage's main bundle does not grow.
const UsMap = lazy(() => import('./UsMap'))

function useNearViewport<T extends Element>() {
  const ref = useRef<T>(null)
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const element = ref.current
    if (near || !element) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setNear(true); observer.disconnect() }
    }, { threshold: 0.15 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [near])
  return [ref, near] as const
}

// Two columns from 1024px: only there does the info card sit over the side column.
const TWO_COLUMNS = '(min-width: 1024px)'
const subscribeToColumns = (onChange: () => void) => {
  const query = window.matchMedia?.(TWO_COLUMNS)
  query?.addEventListener('change', onChange)
  return () => query?.removeEventListener('change', onChange)
}
const isTwoColumns = () => window.matchMedia?.(TWO_COLUMNS).matches ?? false

const placeholder = <Skeleton className="us-map-placeholder" variant="rounded" sx={{ aspectRatio: '975 / 610', height: 'auto' }} aria-label="Loading the map" />

export function FindCommunity({ onOpenAuth }: { onOpenAuth: (mode: 'login' | 'signup') => void }) {
  const [ref, near] = useNearViewport<HTMLElement>()
  // The lazy map renders the state picker and the legend into these slots, and on wide screens its
  // info card into the card slot, which covers this column while the card is open.
  const [picker, setPicker] = useState<HTMLDivElement | null>(null)
  const [legend, setLegend] = useState<HTMLDivElement | null>(null)
  const [cardSlot, setCardSlot] = useState<HTMLDivElement | null>(null)
  // While the info card covers this column (it is frosted glass, so the column stays visible behind
  // it), the column's own heading, picker and legend are inert: not clickable, focusable or read out.
  const [cardOpen, setCardOpen] = useState(false)
  // Under 1024px the card is a bottom sheet that does not cover this column, so it stays usable.
  const twoColumns = useSyncExternalStore(subscribeToColumns, isTwoColumns)
  return (
    <section ref={ref} className={`home-section find-community${near ? ' is-in-view' : ''}`} aria-labelledby="find-community-title">
      <div className="find-community-layout">
        <div className="find-community-side">
          <div className="find-community-side-content" inert={cardOpen && twoColumns}>
            {/* One heading; the spans only stagger the two lines, and the space keeps "Find your community" one phrase for screen readers. */}
            <h2 id="find-community-title" className="script-heading"><span className="script-line">Find your</span> <span className="script-line script-line-indent">community</span></h2>
            <div className="find-community-tools">
              <div className="find-community-picker" ref={setPicker} />
              <div className="find-community-legend" ref={setLegend} />
            </div>
            <p className="find-community-intro">Pick your state or enter your ZIP code to see what&apos;s happening near you.</p>
          </div>
          <div className="find-community-card-slot" ref={setCardSlot} />
        </div>
        <div className="find-community-map">
          {near ? <Suspense fallback={placeholder}><UsMap onOpenAuth={onOpenAuth} pickerSlot={picker} legendSlot={legend} cardSlot={cardSlot} onCardChange={setCardOpen} /></Suspense> : placeholder}
        </div>
      </div>
    </section>
  )
}
