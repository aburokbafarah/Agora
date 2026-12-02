import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

// Pin only on wide screens: below this width the map's info card is a bottom sheet, which a pinned
// (and therefore layered) section would put underneath the sliding scene.
const PIN_MIN_WIDTH = 1024

/**
 * Pins `pinned` (sticky, .scene-pinned) while the children (a .scene-cover element) slide up over it,
 * the same slide-over as hero -> cream panel. The stage bounds the pinning to this pair. Pinning is
 * only switched on while the pinned part fits in one screen, so nothing is ever cut off.
 */
export function SceneStage({ pinned, children }: { pinned: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState({ pin: false, height: 0 })
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const update = () => {
      const height = element.offsetHeight
      const pin = window.innerWidth >= PIN_MIN_WIDTH && height > 0 && height <= window.innerHeight
      setFit(previous => previous.pin === pin && previous.height === height ? previous : { pin, height })
    }
    update()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
    observer?.observe(element)
    window.addEventListener('resize', update)
    return () => { observer?.disconnect(); window.removeEventListener('resize', update) }
  }, [])
  return (
    <div className={`scene-stage${fit.pin ? ' is-pinned' : ''}`} style={{ '--scene-pinned-height': `${fit.height}px` } as CSSProperties}>
      <div ref={ref} className={`scene-stage-pinned${fit.pin ? ' scene-pinned' : ''}`}>{pinned}</div>
      {children}
    </div>
  )
}
