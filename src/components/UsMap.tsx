import { animate, useReducedMotion } from 'framer-motion'
import type { AnimationPlaybackControls } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ComposableMap, Geographies, Geography, Marker, useMapContext, ZoomableGroup } from 'react-simple-maps'
// Loaded as a separate file at runtime, so the atlas never lands in the JS bundle.
import statesUrl from 'us-atlas/states-10m.json?url'
import type { StateCode } from '../data/types'
import './UsMap.css'

export type MapDot = {
  key: string
  lat: number
  lng: number
  state: StateCode
  /** Read by screen readers and shown as a tooltip, e.g. "Chicago, IL: 3 issues". */
  label: string
  count: number
}

type UsMapProps = {
  /** State names keyed by code, from api.getStates(). */
  stateNames: Map<StateCode, string>
  dots: MapDot[]
  dotStyle: 'issue' | 'person'
  /** The viewer's state, highlighted. */
  homeState: StateCode | null
  selected: StateCode | null
  onSelect: (state: StateCode) => void
}

const WIDTH = 975
const HEIGHT = 610
const MAX_ZOOM = 8

/** An Albers USA map of the 50 states and DC. Clicking a state selects it; the map then flies to it. */
export default function UsMap(props: UsMapProps) {
  return (
    <div className="us-map">
      <ComposableMap projection="geoAlbersUsa" width={WIDTH} height={HEIGHT} aria-label="Map of the United States">
        <MapContent {...props} />
      </ComposableMap>
    </div>
  )
}

type View = { center: [number, number]; zoom: number }

function MapContent({ stateNames, dots, dotStyle, homeState, selected, onSelect }: UsMapProps) {
  const { projection } = useMapContext()
  const reduceMotion = useReducedMotion()
  const groupRef = useRef<SVGGElement>(null)
  // The whole-country view: the point at the middle of the map, unzoomed.
  const home = useMemo<View>(() => ({ center: projection.invert?.([WIDTH / 2, HEIGHT / 2]) ?? [-96, 38], zoom: 1 }), [projection])
  const [view, setView] = useState<View>(home)
  const viewRef = useRef(view)
  const flight = useRef<AnimationPlaybackControls | null>(null)
  const codeByName = useMemo(() => new Map([...stateNames].map(([code, name]) => [name, code])), [stateNames])

  // Fly to the selected state's bounding box, or back out to the whole country.
  useEffect(() => {
    let target = home
    if (selected) {
      const path = groupRef.current?.querySelector<SVGPathElement>(`[data-state="${selected}"]`)
      const box = path?.getBBox()
      const center = box && projection.invert?.([box.x + box.width / 2, box.y + box.height / 2])
      if (box && center) {
        const fit = 0.8 * Math.min(WIDTH / box.width, HEIGHT / box.height)
        target = { center, zoom: Math.min(MAX_ZOOM, Math.max(1, fit)) }
      }
    }
    const from = viewRef.current
    flight.current?.stop()
    flight.current = animate(0, 1, {
      duration: reduceMotion ? 0 : 0.6,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (t) => {
        // Zoom eases in log space so zooming in and out feel equally fast.
        const next: View = {
          center: [from.center[0] + (target.center[0] - from.center[0]) * t, from.center[1] + (target.center[1] - from.center[1]) * t],
          zoom: from.zoom * (target.zoom / from.zoom) ** t,
        }
        viewRef.current = next
        setView(next)
      },
    })
    return () => flight.current?.stop()
  }, [selected, projection, reduceMotion, home])

  return (
    <ZoomableGroup
      ref={groupRef}
      center={view.center}
      zoom={view.zoom}
      maxZoom={MAX_ZOOM}
      // Navigation is by tapping states; drag and wheel would hijack page scrolling on phones.
      filterZoomEvent={() => false}
    >
      <Geographies geography={statesUrl}>
        {({ geographies }) => geographies.map((geo) => {
          const name = String(geo.properties?.name ?? '')
          const code = codeByName.get(name)
          if (!code) return null
          const classes = ['map-state', code === homeState && 'is-home', code === selected && 'is-selected'].filter(Boolean).join(' ')
          return (
            <Geography
              key={geo.rsmKey}
              geography={geo}
              className={classes}
              data-state={code}
              tabIndex={0}
              role="button"
              aria-label={name}
              aria-pressed={code === selected}
              onClick={() => onSelect(code)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                onSelect(code)
              }}
            />
          )
        })}
      </Geographies>

      {dots.map((dot) => (
        <Marker key={dot.key} coordinates={[dot.lng, dot.lat]} onClick={() => onSelect(dot.state)}>
          <circle
            className={`map-dot is-${dotStyle}`}
            // Divide by zoom so dots stay the same size on screen as the map scales.
            r={(5 + Math.min(dot.count, 5)) / view.zoom}
            strokeWidth={2 / view.zoom}
          >
            <title>{dot.label}</title>
          </circle>
        </Marker>
      ))}
    </ZoomableGroup>
  )
}
