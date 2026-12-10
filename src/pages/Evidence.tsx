import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage } from '../api/client'
import type { Geography, Indicator } from '../api/types'
import { CountyCrashes } from '../features/CountyCrashes'
import { usePaged } from '../hooks/usePaged'
import { useAuth } from '../auth/AuthContext'
import { EvidenceCard, Feedback } from '../features/common'
import { indianaCounties } from '../features/indianaCounties'
import { geographyLabel, indicatorLabel, safeSource } from '../features/labels'
export default function EvidencePage() {
  useDocumentTitle('Community facts')
  const admin = useAuth().profile?.is_admin === true
  const [indicators, setIndicators] = useState<Indicator[]>([]); const [counties, setCounties] = useState<Geography[]>([])
  const [indicator, setIndicator] = useState('HOUSINSECU'); const [county, setCounty] = useState('18141'); const [tract, setTract] = useState('')
  const [error, setError] = useState(''); const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const c = new AbortController()
    void Promise.all([api.indicators(c.signal), api.geographies({ kind: 'county', limit: 100 }, c.signal)]).then(([i, g]) => { if (!c.signal.aborted) { setIndicators(i.items); setCounties(g.items) } }).catch(e => { if (!c.signal.aborted) setError(errorMessage(e)) })
    return () => c.abort()
  }, [attempt])
  const loadTracts = useCallback((after: string, signal: AbortSignal) => api.geographies({ kind: 'tract', parent: `geo:2020:county:${county}`, after, limit: 100 }, signal), [county])
  const tracts = usePaged(`tracts:${county}`, loadTracts)
  const geography = tract || county
  const load = useCallback((after: string, signal: AbortSignal) => api.evidence(geography, indicator, after, signal), [geography, indicator])
  const rows = usePaged(`${geography}:${indicator}`, load)
  const selected = indicators.find(i => i.code === indicator || i.indicator_id === indicator)
  return <main className="workspace" id="main-content"><header className="page-heading"><h1 className="script-page-title">Understand your community</h1><p>Indiana-wide data, with local issues starting in St. Joseph and Marion counties. Choose a topic and an area to explore public information. No account needed.</p></header>
    <section className="filter-panel" aria-label="Evidence filters"><div className="filter-grid">
      <label>What do you want to understand?<select value={indicator} onChange={e => setIndicator(e.target.value)}>{indicators.length === 0 && <option value="HOUSINSECU">Housing insecurity</option>}{indicators.map(i => <option key={i.indicator_id} value={i.code}>{indicatorLabel(i)}</option>)}</select></label>
      <label>Choose your county<select value={county} onChange={e => { setCounty(e.target.value); setTract('') }}>{counties.length === 0 && <option value="18141">St. Joseph County</option>}{[...counties].sort((a, b) => (indianaCounties[a.geoid] ?? '').localeCompare(indianaCounties[b.geoid] ?? '')).map(g => <option key={g.geography_id} value={g.geoid}>{geographyLabel(g.geoid)}</option>)}</select></label>
      <label>Choose a smaller area (optional)<select value={tract} onChange={e => setTract(e.target.value)}><option value="">Show all small areas in this county</option>{tracts.items.map(g => <option key={g.geography_id} value={g.geoid}>{geographyLabel(g.geoid)}</option>)}</select></label></div>
      {selected && <p className="selected-indicator" aria-live="polite"><strong>You are exploring:</strong> {indicatorLabel(selected)}</p>}
      {tracts.next && <button type="button" disabled={tracts.loading} onClick={tracts.more}>Show more small areas</button>}
      <Feedback error={error || tracts.error} retry={() => { setError(''); setAttempt(v => v + 1); tracts.retry() }} />
      <div className="notice"><p>Each result describes one small census area (a census tract), not the whole county. Do not add or average these estimates to make a county figure.</p><p>Each number is the published estimate with its range of uncertainty (margin of error or confidence interval); the range is not a count of people.</p></div>
    </section>
    {selected && <section className="definition-panel" aria-label="Indicator definition"><h2>{indicatorLabel(selected)}</h2><p>{selected.definition}</p><p className="fine-print">Publisher label: {selected.label}</p><p><strong>Who or what is counted:</strong> {selected.universe}</p><p><strong>Time covered by the question:</strong> {selected.case_definition_period}</p><p><strong>What to keep in mind:</strong> {selected.interpretation_limit}</p><a href={safeSource(selected.definition_url)} target="_blank" rel="noopener noreferrer">Read the source definition ↗</a></section>}
    <CountyCrashes county={county} />
    <section aria-label="Evidence results" aria-busy={rows.loading}><Feedback error={rows.error} loading={rows.loading} retry={rows.retry} />
      {!rows.loading && !rows.error && rows.items.length === 0 && <p className="empty-state">No information is available for this topic and area. Missing information does not mean zero; the source may not explain why it is missing.</p>}
      <div className="record-grid">{rows.items.map(row => <EvidenceCard key={row.evidence_id} row={row} showId={admin} />)}</div>
      {rows.next && <button type="button" className="primary-button" disabled={rows.loading} onClick={rows.more}>Show more results</button>}
    </section></main>
}
