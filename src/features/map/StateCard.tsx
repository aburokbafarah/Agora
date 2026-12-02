import CloseIcon from '@mui/icons-material/Close'
import { forwardRef, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { indianaCounties } from '../indianaCounties'
import { AreaResults } from './AreaResults'
import { LIVE_STATE, locateCounty, lookupZip, type CountyMatch } from './areaLookup'

export type MapState = { id: string; name: string }
type Props = { state: MapState; onClose: () => void; onSeeIndiana: () => void; onOpenAuth: (mode: 'login' | 'signup') => void }

/** The card that opens over the map when a state is chosen. */
export const StateCard = forwardRef<HTMLDivElement, Props>(function StateCard({ state, onClose, onSeeIndiana, onOpenAuth }, ref) {
  const titleId = useId()
  return (
    <div ref={ref} className="state-card" role="dialog" aria-labelledby={titleId} tabIndex={-1}>
      <div className="state-card-head">
        <button className="state-card-close" type="button" aria-label="Close" onClick={onClose}><CloseIcon fontSize="small" /></button>
        <h3 id={titleId}>{state.id === LIVE_STATE ? <>Indiana <span className="state-card-meta">· {Object.keys(indianaCounties).length} counties</span></> : state.name}</h3>
      </div>
      {state.id === LIVE_STATE
        ? <IndianaPanel onOpenAuth={onOpenAuth} />
        : <div className="state-card-body">
            <p>{state.name} is coming soon. Agora currently covers Indiana.</p>
            <button className="map-button" type="button" onClick={onSeeIndiana}>See Indiana</button>
          </div>}
    </div>
  )
})

function IndianaPanel({ onOpenAuth }: { onOpenAuth: (mode: 'login' | 'signup') => void }) {
  const inputId = useId(); const errorId = useId()
  const [zip, setZip] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState<'zip' | 'location' | null>(null)
  const [choice, setChoice] = useState<{ county: string; matches: CountyMatch[] } | null>(null)
  const [returned, setReturned] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  // After "Change", put focus back in the ZIP field.
  useEffect(() => { if (returned && !choice) input.current?.focus() }, [returned, choice])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setPending('zip'); setError('')
    const result = await lookupZip(zip)
    setPending(null)
    if (result.ok) setChoice({ county: result.counties[0].county, matches: result.counties })
    else setError(result.error)
  }

  async function findByLocation() {
    setPending('location'); setError('')
    const result = await locateCounty()
    setPending(null)
    if (result.ok) setChoice({ county: result.county, matches: [{ county: result.county, share: 1 }] })
    else setError(result.error)
  }

  if (choice) {
    const others = choice.matches.filter(match => match.county !== choice.county)
    return (
      <div className="state-card-body">
        {others.length > 0 && <p className="area-also">Also in: {others.map((match, index) => <span key={match.county}>{index > 0 && ', '}<button className="link-button" type="button" onClick={() => setChoice({ ...choice, county: match.county })}>{indianaCounties[match.county]}</button></span>)}</p>}
        <AreaResults county={choice.county} onChange={() => { setChoice(null); setReturned(true) }} onOpenAuth={onOpenAuth} />
      </div>
    )
  }

  return (
    <div className="state-card-body">
      <p>See the health, housing and road-safety issues Agora has published for your county, with the public data behind them.</p>
      <form className="zip-form" onSubmit={event => void submit(event)} noValidate>
        <label htmlFor={inputId}>Enter your ZIP code</label>
        <div className="zip-row">
          <input ref={input} id={inputId} name="zip" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={zip}
            onChange={event => { setZip(event.target.value); setError('') }} aria-invalid={!!error} aria-describedby={error ? errorId : undefined} />
          <button className="map-button" type="submit" disabled={pending !== null}>{pending === 'zip' ? 'Finding…' : 'Show my area'}</button>
        </div>
        {error && <p id={errorId} className="zip-error" role="alert">{error}</p>}
      </form>
      <button className="link-button locate-link" type="button" disabled={pending !== null} onClick={() => void findByLocation()}>{pending === 'location' ? 'Finding your county…' : 'Use my location'}</button>
      <p className="area-note">Your location is matched to a county in your browser and is not sent anywhere.</p>
    </div>
  )
}
