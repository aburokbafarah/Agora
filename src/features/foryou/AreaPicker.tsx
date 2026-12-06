import { useEffect, useState } from 'react'
import { api, errorMessage } from '../../api/client'
import type { Geography } from '../../api/types'
import { indianaCounties } from '../indianaCounties'

const countyName = (geoid: string) => indianaCounties[geoid] ?? 'Indiana county'
const tractName = (geoid: string) => `Census tract ${Number(geoid.slice(5, 9))}.${geoid.slice(9)}`

/** Focus county and optional census tract (the existing preferences fields), labelled by name, never by code. */
export function AreaPicker({ area, onChange, disabled, countyOnly = false, label = 'Focus county' }: { area: string | null; onChange: (area: string | null) => void; disabled: boolean; countyOnly?: boolean; label?: string }) {
  const [counties, setCounties] = useState<Geography[]>([])
  const [tracts, setTracts] = useState<{ county: string; rows: Geography[] } | null>(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const county = area?.slice(0, 5) ?? ''

  useEffect(() => {
    const controller = new AbortController()
    api.geographies({ kind: 'county', limit: 100 }, controller.signal)
      .then(page => { if (!controller.signal.aborted) setCounties(page.items) })
      .catch(e => { if (!controller.signal.aborted) setError(errorMessage(e)) })
    return () => controller.abort()
  }, [retry])

  useEffect(() => {
    if (!county || countyOnly) return
    const controller = new AbortController()
    async function load() {
      const rows: Geography[] = []
      let after: string | null = ''
      do {
        const page = await api.geographies({ kind: 'tract', parent: 'geo:2020:county:' + county, limit: 100, after }, controller.signal)
        rows.push(...page.items)
        after = page.next
      } while (after && !controller.signal.aborted)
      if (!controller.signal.aborted) setTracts({ county, rows })
    }
    void load().catch(e => { if (!controller.signal.aborted) setError(errorMessage(e)) })
    return () => controller.abort()
  }, [county, countyOnly, retry])

  const options = tracts?.county === county ? tracts.rows : []
  const sortedCounties = [...counties].sort((a, b) => countyName(a.geoid).localeCompare(countyName(b.geoid)))
  return <>
    {error && <div className="fy-error" role="alert"><p>{error}</p><button type="button" className="fy-button-secondary" onClick={() => { setError(''); setRetry(n => n + 1) }}>Retry</button></div>}
    <label className="fy-field">{label}
      <select value={county} disabled={disabled} onChange={e => onChange(e.target.value || null)}>
        <option value="">{countyOnly ? 'Choose a county' : 'No focus area'}</option>
        {county && !counties.some(value => value.geoid === county) && <option value={county}>{countyName(county)}</option>}
        {sortedCounties.map(value => <option key={value.geography_id} value={value.geoid}>{countyName(value.geoid)}</option>)}
      </select>
    </label>
    {county && !countyOnly && <>
      <label className="fy-field">Smaller area (optional)
        <select value={area ?? county} disabled={disabled} onChange={e => onChange(e.target.value)}>
          <option value={county}>Whole county</option>
          {area !== county && area && !options.some(value => value.geoid === area) && <option value={area}>{tractName(area)}</option>}
          {options.map(value => <option key={value.geography_id} value={value.geoid}>{tractName(value.geoid)}</option>)}
        </select>
      </label>
      <p className="fy-note">The Census divides counties into smaller areas called census tracts. Choose the whole county if you&apos;re unsure. <a target="_blank" rel="noopener noreferrer" href="https://geocoding.geo.census.gov/geocoder/geographies/address?form" referrerPolicy="no-referrer">Find your area by address</a> and match the tract number from the result to the area number here. A ZIP code may cover more than one area.</p>
    </>}
  </>
}
