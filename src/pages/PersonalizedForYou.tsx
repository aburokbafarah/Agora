import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, errorMessage } from '../api/client'
import type { CrashSummary, Geography } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { AreaComparison } from '../features/AreaComparison'
import type { Result } from '../features/AreaComparison'
import { ProfileInsights } from '../features/ProfileInsights'
import { NextSteps } from '../features/NextSteps'
import { areaPickerLabel, focusAreaLabel, focusAreaMap, safeSource, topicLabels } from '../features/labels'
import type { Topic } from '../features/labels'
import ForYou from './ForYou'
import type { Ranked } from './ForYou'

type Preferences = { area: string | null; topics: Topic[] }
type Comparison = { result: Result | null; reason: string | null }

export default function PersonalizedForYou() {
  const auth = useAuth()
  const [params] = useSearchParams()
  const preview = ['explore', 'demo', 'area', 'topic', 'submission'].some(name => params.has(name))
  if (auth.loading && !preview) return <main className="workspace" id="main-content"><p role="status">Checking your session…</p></main>
  if (preview || !auth.session) return <ForYou key={auth.identity} />
  if (auth.profileStatus === 'loading') return <main className="workspace" id="main-content"><p role="status">Checking your account…</p></main>
  if (!auth.profile) return <main className="workspace" id="main-content">
    <h1>For you</h1><p>Set up your account profile to save interests and a focus area.</p>
    <Link to="/account">Go to your account</Link>{' · '}<Link to="/for-you?explore=1">Explore interests and areas</Link>
  </main>
  return <SavedDashboard key={auth.identity} token={auth.session.access_token} issue={params.get('issue')} />
}

function SavedDashboard({ token, issue }: { token: string; issue: string | null }) {
  const [saved, setSaved] = useState<Preferences | null>(null)
  const [draft, setDraft] = useState<Preferences | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [retry, setRetry] = useState(0)
  const [write, setWrite] = useState<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    api.request<Preferences>('/me/preferences', { token, signal: controller.signal }).then(value => {
      if (controller.signal.aborted) return
      setSaved(value)
      setDraft(previous => previous ?? value)
      setError('')
    }).catch(e => { if (!controller.signal.aborted) setError(errorMessage(e)) })
    return () => controller.abort()
  }, [token, retry])
  useEffect(() => () => write?.abort(), [write])

  async function save(value: Preferences) {
    const controller = new AbortController()
    setWrite(controller)
    setPending(true)
    setError('')
    setMessage('')
    try {
      const updated = await api.request<Preferences>('/me/preferences', { token, signal: controller.signal }, 'PUT', value)
      if (!controller.signal.aborted) {
        setSaved(updated)
        setDraft(updated)
        setMessage(updated.area || updated.topics.length ? 'Preferences saved.' : 'Preferences cleared.')
      }
    } catch (e) {
      if (!controller.signal.aborted) setError(errorMessage(e))
    } finally {
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return <main id="main-content" className="workspace">
    <header className="page-heading">
      <h1>For you</h1>
      <p>See local issues, compare community conditions and find ways to act.</p>
      <Link to="/for-you?explore=1">Explore interests and areas</Link>
    </header>
    <section className="filter-panel">
      <h2>Your preferences</h2>
      <p>Choose a public area you care about and any topics you want to follow. Your choices are saved privately to this account.</p>
      {error && <p role="alert">{error} {!draft && <button onClick={() => setRetry(n => n + 1)}>Retry</button>}</p>}
      <p role="status">{message || (!draft && !error ? 'Loading preferences…' : '')}</p>
      {draft && <form className="account-form" onSubmit={e => { e.preventDefault(); void save(draft) }}>
        <AreaPicker area={draft.area} onChange={area => setDraft({ ...draft, area })} disabled={pending} />
        <fieldset className="topic-choices" disabled={pending}>
          <legend>Topics you care about</legend>
          {(Object.keys(topicLabels) as Topic[]).map(topic => <label key={topic}>
            <input type="checkbox" checked={draft.topics.includes(topic)}
              onChange={e => setDraft({ ...draft, topics: e.target.checked ? [...draft.topics, topic] : draft.topics.filter(value => value !== topic) })} />
            {topicLabels[topic]}
          </label>)}
        </fieldset>
        <div className="button-row">
          <button type="submit" disabled={pending}>Save preferences</button>
          <button type="button" disabled={pending || !saved || (!saved.area && !saved.topics.length)}
            onClick={() => void save({ area: null, topics: [] })}>Clear saved preferences</button>
        </div>
      </form>}
    </section>
    {saved && <ProfileInsights key={'insights:' + JSON.stringify(saved)} area={saved.area} topics={saved.topics} token={token} />}
    {saved && <SavedResults key={JSON.stringify(saved)} token={token} preferences={saved} issue={issue} />}
    <NextSteps topics={saved?.topics ?? []} areas={saved?.area ? [saved.area] : []} />
  </main>
}

function AreaPicker({ area, onChange, disabled }: { area: string | null; onChange: (area: string | null) => void; disabled: boolean }) {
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
    if (!county) return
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
  }, [county, retry])

  const options = tracts?.county === county ? tracts.rows : []
  return <>
    {error && <p role="alert">{error} <button type="button" onClick={() => { setError(''); setRetry(n => n + 1) }}>Retry area lookup</button></p>}
    <label>Focus county<select value={county} disabled={disabled} onChange={e => onChange(e.target.value || null)}>
      <option value="">No focus area</option>
      {county && !counties.some(value => value.geoid === county) && <option value={county}>{areaPickerLabel(county)}</option>}
      {counties.map(value => <option key={value.geography_id} value={value.geoid}>{areaPickerLabel(value.geoid)}</option>)}
    </select></label>
    {county && <>
      <label>Smaller area (optional)<select value={area ?? county} disabled={disabled} onChange={e => onChange(e.target.value)}>
        <option value={county}>Whole county</option>
        {area !== county && area && !options.some(value => value.geoid === area) && <option value={area}>{areaPickerLabel(area)}</option>}
        {options.map(value => <option key={value.geography_id} value={value.geoid}>{areaPickerLabel(value.geoid)}</option>)}
      </select></label>
      <p className="fine-print">The Census divides counties into smaller areas called census tracts. Choose the whole county if you’re unsure. <a href="https://geocoding.geo.census.gov/geocoder/geographies/address?form" referrerPolicy="no-referrer">Find your area by address</a> and match the tract number from the result to the area number here. A ZIP code may cover more than one area.</p>
    </>}
    {area && focusAreaMap(area) && <p className="fine-print"><a href={focusAreaMap(area)} referrerPolicy="no-referrer">See the selected area on a map</a></p>}
  </>
}

function SavedResults({ token, preferences, issue }: { token: string; preferences: Preferences; issue: string | null }) {
  const [items, setItems] = useState<Ranked[] | null>(null)
  const [rankingError, setRankingError] = useState('')
  const [retry, setRetry] = useState(0)
  const [scenario, setScenario] = useState<string | null>(null)
  const [measure, setMeasure] = useState(preferences.topics.includes('health') && !preferences.topics.includes('housing') ? 'MHLTH' : 'HOUSINSECU')
  useEffect(() => {
    const controller = new AbortController()
    api.request<{ items: Ranked[] }>('/me/recommendations', { token, signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setItems(value.items) })
      .catch(e => { if (!controller.signal.aborted) setRankingError(errorMessage(e)) })
    return () => controller.abort()
  }, [token, retry])

  return <>
    <section>
      <h2>Recommended issues</h2>
      <p>Find issues tied to what you follow and the place you selected.</p>
      <details><summary>How Agora orders these issues</summary><p>Matching an interest adds 6 points. An issue about your area, a place inside it, or the county that contains it adds 3. Citing evidence for one of those places adds 2. Ties follow issue ID order.</p></details>
      {rankingError ? <p role="alert">{rankingError} <button onClick={() => { setRankingError(''); setRetry(n => n + 1) }}>Retry recommendations</button></p> : !items && <p role="status">Loading recommendations…</p>}
      {items?.length === 0 && <p>No published issues with traceable evidence are available. <Link to="/evidence">Browse public evidence</Link>.</p>}
      <div className="record-grid">{items?.map(item => <article className="record-card" key={item.issue_id}>
        <h3><Link to={'/issues/' + encodeURIComponent(item.issue_id)}>{item.title}</Link></h3>
        <p>{item.topic_match ? 'This issue matches an interest you follow.' : 'This issue has published evidence you can explore.'}
          {item.area_match && preferences.area && <> It concerns {focusAreaLabel(preferences.area)} or a place in or around it.</>}
          {item.evidence_match && ' It includes evidence for your focus area or a place in or around it.'}</p>
        {item.support.map(source => <p key={source.evidence_id}>{source.rationale} <a href={safeSource(source.source_url)}>View evidence source</a></p>)}
        <Link to={'/issues/' + encodeURIComponent(item.issue_id)}>Read the evidence and join the discussion</Link>
      </article>)}</div>
    </section>
    <section id="area-comparison">
      <h2>How does your area compare?</h2>
      {issue && <p><Link to="/for-you#area-comparison">Compare without an issue filter</Link></p>}
      <label>Community measure<select value={measure} onChange={e => setMeasure(e.target.value)}>
        <option value="HOUSINSECU">Adult housing insecurity</option>
        <option value="MHLTH">Frequent mental distress</option>
      </select></label>
      <div className={scenario ? 'record-grid' : undefined}>
        <div><h3>Saved focus area</h3>{preferences.area ? <SavedComparison key={measure + ':' + (issue ?? '')} token={token} measure={measure} issue={issue} />
          : <p>Save a focus area to compare it with similar areas.</p>}</div>
        {scenario && <div><h3>What-if area</h3><SavedComparison key={measure + ':' + (issue ?? '') + ':' + scenario} token={token} measure={measure} issue={issue} scenario={scenario} /></div>}
      </div>
      <details className="filter-panel">
        <summary>Try another area</summary>
        <p>Explore the same measure in a second area. Your saved focus area stays selected.</p>
        <AreaPicker area={scenario} onChange={setScenario} disabled={false} />
      </details>
      {preferences.topics.includes('road_safety') && preferences.area && <RoadSafety token={token} />}
    </section>
  </>
}

function SavedComparison({ token, measure, issue, scenario }: { token: string; measure: string; issue: string | null; scenario?: string }) {
  const [comparison, setComparison] = useState<Comparison | null>(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams({ measure, ...(issue ? { issue } : {}), ...(scenario ? { scenario } : {}) })
    api.request<Comparison>('/me/comparison?' + params, { token, signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setComparison(value) })
      .catch(e => { if (!controller.signal.aborted) setError(errorMessage(e)) })
    return () => controller.abort()
  }, [token, measure, issue, scenario, retry])
  if (error) return <p role="alert">{error} <button onClick={() => { setError(''); setRetry(n => n + 1) }}>Retry comparison</button></p>
  if (!comparison) return <p role="status">Loading area comparison…</p>
  return <>{comparison.reason && <p>{comparison.reason}</p>}{comparison.result && <AreaComparison result={comparison.result} />}</>
}

function RoadSafety({ token }: { token: string }) {
  const [rows, setRows] = useState<CrashSummary[] | null>(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api.request<{ items: CrashSummary[] }>('/me/road-safety', { token, signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setRows(value.items) })
      .catch(e => { if (!controller.signal.aborted) setError(errorMessage(e)) })
    return () => controller.abort()
  }, [token, retry])
  return <article className="record-card">
    <h3>Road safety in your county</h3>
    <p>Fatal crashes and fatalities recorded by NHTSA’s Fatality Analysis Reporting System. These are counts for the county, with no adjustment for traffic or population.</p>
    {error ? <p role="alert">{error} <button onClick={() => { setError(''); setRetry(n => n + 1) }}>Retry road safety</button></p> :
      rows === null ? <p role="status">Loading county crash counts…</p> :
        rows.length === 0 ? <p>No county crash records are available for this selection.</p> :
          <ul>{rows.map(row => <li key={row.crash_year + ':' + row.version_id}>{row.crash_year}: {row.crashes} fatal crashes and {row.fatalities} fatalities.</li>)}</ul>}
    <a href="https://www.nhtsa.gov/research-data/fatality-analysis-reporting-system-fars">About the FARS source</a>
  </article>
}
