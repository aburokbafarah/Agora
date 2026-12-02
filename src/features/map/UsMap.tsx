// Loaded lazily (React.lazy) when the "Find your community" section scrolls into view, together
// with d3-geo, topojson-client and the bundled us-atlas state shapes. Nothing is fetched remotely.
import { geoAlbersUsa, geoPath } from 'd3-geo'
import type { FeatureCollection } from 'geojson'
import { useCallback, useEffect, useId, useMemo, useRef, useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import states from 'us-atlas/states-10m.json'
import { LIVE_STATE } from './areaLookup'
import { StateCard, type MapState } from './StateCard'
import './map.css'

const WIDTH = 975
const HEIGHT = 610

type Shape = MapState & { d: string; cx: number; cy: number }
type Hover = { id: string; x: number; y: number }

function useShapes(): Shape[] {
  return useMemo(() => {
    const topology = states as unknown as Topology<{ states: GeometryCollection<{ name: string }> }>
    const collection = feature(topology, topology.objects.states) as FeatureCollection<GeoJSON.Geometry, { name: string }>
    const path = geoPath(geoAlbersUsa().fitSize([WIDTH, HEIGHT], collection))
    // geoAlbersUsa covers the 50 states and DC; territories outside it have no path and are left out.
    return collection.features.flatMap(state => {
      const d = path(state)
      const [cx, cy] = path.centroid(state)
      return d && Number.isFinite(cx) ? [{ id: String(state.id), name: state.properties.name, d, cx, cy }] : []
    })
  }, [])
}

// pickerSlot / legendSlot: where the state picker and the legend render. cardSlot: where the info card renders on wide screens
// (the section's right column); without it the card stays next to the map.
// onCardChange is called in the same event that opens or closes the card, so the column the card covers
// can be made inert (and released) in the same render.
export default function UsMap({ onOpenAuth, pickerSlot, legendSlot, cardSlot = null, onCardChange }: { onOpenAuth: (mode: 'login' | 'signup') => void; pickerSlot: HTMLElement | null; legendSlot: HTMLElement | null; cardSlot?: HTMLElement | null; onCardChange?: (open: boolean) => void }) {
  const selectId = useId()
  const shapes = useShapes()
  const byName = useMemo(() => [...shapes].sort((a, b) => a.name.localeCompare(b.name)), [shapes])
  const [hover, setHover] = useState<Hover | null>(null)
  const [open, setOpen] = useState<MapState | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const origin = useRef<HTMLElement | SVGElement | null>(null)

  const show = (shape: MapState, from: HTMLElement | SVGElement | null) => {
    origin.current = from
    setOpen({ id: shape.id, name: shape.name })
    onCardChange?.(true)
  }
  const restoreFocus = useRef(false)
  const close = useCallback((restore: boolean) => {
    restoreFocus.current = restore
    setOpen(null)
    onCardChange?.(false)
  }, [onCardChange])

  // Focus moves into the card whenever it opens or switches state, and back to where it was opened
  // from after it closes. Restoring waits for the render, because the state picker is hidden while
  // the card covers it.
  useEffect(() => {
    if (open) card.current?.focus()
    else if (restoreFocus.current) { restoreFocus.current = false; origin.current?.focus() }
  }, [open])

  // Click outside the card closes it. Clicks on a state switch the card instead, and clicks inside
  // MUI overlays (such as the sign-in drawer the card opens) are not "outside".
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null
      if (!target || card.current?.contains(target) || target.closest('.map-state, .MuiModal-root, .MuiPopover-root')) return
      close(false)
    }
    // Escape closes the card wherever focus is, except inside an MUI overlay, which handles its own Escape.
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || (event.target as Element | null)?.closest?.('.MuiModal-root')) return
      close(true)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('pointerdown', onPointerDown); document.removeEventListener('keydown', onKeyDown) }
  }, [open, close])

  const toPercent = (x: number, y: number) => ({ x: (x / WIDTH) * 100, y: (y / HEIGHT) * 100 })
  const onPointerMove = (shape: Shape) => (event: MouseEvent<SVGPathElement>) => {
    const box = (event.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect()
    setHover({ id: shape.id, x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100 })
  }
  const hovered = hover && shapes.find(shape => shape.id === hover.id)
  const live = (id: string) => id === LIVE_STATE

  return (
    <div className="us-map-frame" ref={frame}>
      <p className="map-note-inline" aria-hidden="true">Tap your state to get connected</p>
      <div className="us-map">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="group" aria-label="United States map. Indiana is live on Agora; other states are coming soon.">
          {shapes.map(shape => (
            <path key={shape.id} d={shape.d}
              className={`map-state${live(shape.id) ? ' is-live' : ''}${open?.id === shape.id ? ' is-open' : ''}`}
              role="button" tabIndex={0} aria-label={`${shape.name}, ${live(shape.id) ? 'live on Agora' : 'coming soon'}`}
              onClick={event => show(shape, event.currentTarget)}
              onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); show(shape, event.currentTarget) } }}
              onMouseMove={onPointerMove(shape)} onMouseLeave={() => setHover(null)}
              onFocus={() => setHover({ id: shape.id, ...toPercent(shape.cx, shape.cy) })} onBlur={() => setHover(null)} />
          ))}
          {/* Redraw the hovered or focused state last so its outline sits on top of its neighbors. */}
          {hovered && <path className={`map-state-highlight${live(hovered.id) ? ' is-live' : ''}`} d={hovered.d} aria-hidden="true" />}
        </svg>
        {/* Hand-drawn hint over the empty Gulf of Mexico, wide screens only. It stays in place after a
            state is chosen. Decorative: the subtitle already gives the same instruction to screen readers. */}
        <div className="map-note-layer" aria-hidden="true">
          <p className="map-note"><span>Click on your state</span><span>to get connected</span></p>
          <svg className="map-note-arrow" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} focusable="false">
            <g className="map-note-arrow-nudge">
              <path className="map-note-arrow-line" pathLength={1} d="M 748 524 C 768 506, 756 484, 726 474" />
              <path className="map-note-arrow-head" pathLength={1} d="M 734 483 L 726 474 L 738 472" />
            </g>
          </svg>
        </div>
        {hover && hovered && (
          <div className="map-tooltip" style={{ left: `${hover.x}%`, top: `${hover.y}%` }} aria-hidden="true">
            <strong>{hovered.name}</strong> <span>{live(hovered.id) ? 'Live' : 'Coming soon'}</span>
          </div>
        )}
      </div>
      {/* The state picker and the legend render in the section's side column (see FindCommunity). */}
      {pickerSlot && createPortal(<>
        <label className="visually-hidden" htmlFor={selectId}>Choose a state</label>
        <select id={selectId} className="map-select" value="" onChange={event => { const shape = shapes.find(s => s.id === event.target.value); if (shape) show(shape, event.currentTarget) }}>
          <option value="" disabled>Choose a state</option>
          {byName.map(shape => <option key={shape.id} value={shape.id}>{shape.name}{live(shape.id) ? ' (live)' : ''}</option>)}
        </select>
      </>, pickerSlot)}
      {legendSlot && createPortal(<p className="map-legend" aria-hidden="true"><span className="map-legend-item"><span className="map-key is-live" />Live</span><span className="map-legend-item"><span className="map-key" />Coming soon</span></p>, legendSlot)}

      {open && (() => {
        const stateCard = <StateCard ref={card} key={open.id} state={open} onClose={() => close(true)} onOpenAuth={onOpenAuth}
          onSeeIndiana={() => { const indiana = shapes.find(shape => shape.id === LIVE_STATE); if (indiana) setOpen({ id: indiana.id, name: indiana.name }) }} />
        return cardSlot ? createPortal(stateCard, cardSlot) : stateCard
      })()}
    </div>
  )
}
