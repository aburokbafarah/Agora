import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, errorMessage } from '../api/client'
import { safeSource, unitLabel, geographyLabel, focusAreaLabel } from '../features/labels'
import { AreaComparison } from '../features/AreaComparison'
import type { Result } from '../features/AreaComparison'
import { ProfileInsights } from '../features/ProfileInsights'
import { NextSteps } from '../features/NextSteps'
type Choice = { area: string; topic: string }
const presets: Record<string, Choice> = {
  A: { area: '18141000100', topic: 'housing' },
  B: { area: '18141000100', topic: 'health' },
  C: { area: '18141000200', topic: 'housing' },
  D: { area: '', topic: '' },
}
export type Ranked = { issue_id: string; title: string; score: number; topic_match: boolean; area_match: boolean; evidence_match: boolean; support: { evidence_id: string; rationale: string; source_url: string; label: string; start_date: string; end_date: string; value: string | null; unit: string; geoid: string; code: string; period_id: string }[] }
export default function ForYou() {
  const [params] = useSearchParams()
  if (params.has('submission')) return <main id="main-content" className="workspace"><DatabaseProfiles /></main>
  return <PreviewForYou />
}

function PreviewForYou() {
  const [params] = useSearchParams()
  const compare = params.get('view') === 'compare'
  const issue = params.get('issue') || ''
  const initial = { area: params.get('area') || '', topic: params.get('topic') || '' }
  const [profile, setProfile] = useState<Choice>(initial); const [scenario, setScenario] = useState<Choice>(initial)
  const [measure, setMeasure] = useState(initial.topic === 'health' ? 'MHLTH' : 'HOUSINSECU'); const [rows, setRows] = useState<Ranked[]>([])
  const [result, setResult] = useState<Result | null>(null); const [reason, setReason] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(false); const [retry, setRetry] = useState(0)
  useEffect(() => {
    const c = new AbortController(); setLoading(true); setError(''); setRows([]); setResult(null); setReason('')
    const path = compare ? `/relates?${new URLSearchParams({ area: scenario.area, measure, ...(issue ? { issue } : {}) })}` : `/for-you?${new URLSearchParams(profile)}`
    if (compare && !scenario.area) { setReason('Choose an area to see its evidence.'); setLoading(false); return () => c.abort() }
    void api.request<{ items?: Ranked[]; result?: Result; reason?: string }>(path, { signal: c.signal }).then(r => { if (!c.signal.aborted) { setRows(r.items || []); setResult(r.result || null); setReason(r.reason || '') } }).catch(e => { if (!c.signal.aborted) setError(errorMessage(e)) }).finally(() => { if (!c.signal.aborted) setLoading(false) })
    return () => c.abort()
  }, [profile, scenario, compare, measure, issue, retry])
  const choose = (value: Choice) => { setProfile({ ...value }); setScenario({ ...value }); setMeasure(value.topic === 'health' ? 'MHLTH' : 'HOUSINSECU') }
  const preset = Object.entries(presets).find(([, v]) => v.area === profile.area && v.topic === profile.topic)?.[0] || ''
  return <main id="main-content" className="workspace"><header className="page-heading"><h1>{compare ? 'How this relates to you' : 'For you'}</h1><p>Explore what matters in your community. Sign in to save your interests and focus area.</p><Link to="/for-you">Use my account preferences</Link>{' · '}<Link to={compare ? `/for-you?${new URLSearchParams(profile)}` : `/for-you?explore=1&view=compare&${new URLSearchParams(profile)}`}>{compare ? 'For you' : 'Compare another area'}</Link></header>
    <section className="filter-panel"><h2>Explore by interest and area</h2>{import.meta.env.DEV && <p><Link to="/for-you?submission=1">See how different interests shape results</Link></p>}<p>Choose an interest and an area to see relevant issues, insights, and resources. Your account preferences stay the same.</p>
      <label>Example profiles <select value={preset} onChange={e => choose(presets[e.target.value])}><option value="" disabled>Custom choices</option><option value="A">A. Housing in St. Joseph County, Area 1.00</option><option value="B">B. Mental health in St. Joseph County, Area 1.00</option><option value="C">C. Housing in St. Joseph County, Area 2.00</option><option value="D">D. Start with no preferences</option></select></label>
      <label>Interest <select value={profile.topic} onChange={e => choose({ ...profile, topic: e.target.value })}><option value="">No interest selected</option><option value="housing">Housing</option><option value="road_safety">Road safety</option><option value="health">Health</option></select></label>
      <label>Profile area <select value={profile.area} onChange={e => choose({ ...profile, area: e.target.value })}><option value="">No area selected</option><option value="18141000100">St. Joseph County, Area 1.00</option><option value="18141000200">St. Joseph County, Area 2.00</option></select></label>
      <p>Current profile: {profile.area || 'no area'} · {profile.topic || 'no interest'}. {profile.topic === 'housing' ? 'Housing interest defaults to housing-insecurity evidence.' : profile.topic === 'health' ? 'Health interest defaults to mental-distress evidence.' : 'The comparison uses community estimates for housing and mental health.'}</p>
    </section>
    {!compare && profile.area && profile.topic && <ProfileInsights area={profile.area} topics={[profile.topic]} />}
    {compare && <section className="filter-panel"><h2>Compare another area</h2><label>Scenario area <select value={scenario.area} onChange={e => setScenario({ ...scenario, area: e.target.value })}><option value="">Choose an area</option><option value="18141000100">St. Joseph County, Area 1.00</option><option value="18141000200">St. Joseph County, Area 2.00</option></select></label><label>Measure <select value={measure} onChange={e => setMeasure(e.target.value)}><option value="HOUSINSECU">Adult housing insecurity</option><option value="MHLTH">Frequent mental distress</option></select></label><p>Trying another area leaves the profile above unchanged.</p><button onClick={() => setProfile({ ...scenario })}>Use scenario as this page’s profile</button></section>}
    <section aria-live="polite" aria-busy={loading}>{loading && <p>Loading public evidence…</p>}{error && <p role="alert">{error} <button onClick={() => setRetry(x => x + 1)}>Retry</button></p>}{reason && <p>{reason}</p>}
      {!compare && !loading && !error && <><details><summary>How Agora orders these issues</summary><p>Matching an interest adds 6 points. An issue about the selected area, a place inside it, or the county that contains it adds 3. Citing evidence for one of those places adds 2. Ties follow issue ID order.</p></details>{!rows.length && <p>No eligible published issues. Explore <Link to="/evidence">community facts</Link> while reviewed content is prepared.</p>}{rows.map(r => <article className="record-card" key={r.issue_id}><h2><Link to={`/issues/${encodeURIComponent(r.issue_id)}?${new URLSearchParams(profile)}`}>{r.title}</Link></h2><p>{r.topic_match ? 'Matches the interest you selected.' : 'A published issue you can explore.'}
        {r.area_match && profile.area && <> It concerns {focusAreaLabel(profile.area)} or a place in or around it.</>}
        {r.evidence_match && ' It includes evidence for the selected area or a place in or around it.'}</p>{r.support.map(s => <p key={s.evidence_id}>{s.rationale} {s.value !== null && `${s.label}: ${Number(s.value)} ${unitLabel(s.unit)}, ${geographyLabel(s.geoid)}, ${s.start_date} to ${s.end_date}. `}<a href={safeSource(s.source_url)}>Supporting source</a></p>)}<Link to={`/for-you?explore=1&view=compare&issue=${encodeURIComponent(r.issue_id)}&${new URLSearchParams(profile)}`}>How this relates to you →</Link></article>)}</>}
      {compare && result && <AreaComparison result={result} />}
    </section><NextSteps topics={[compare ? (measure === 'MHLTH' ? 'health' : 'housing') : profile.topic]} areas={[compare ? scenario.area : profile.area]} /></main>
}

type DemoProfile = { id: string; label: string; area: string; topics: string[] }
function DatabaseProfiles() {
  const [profiles, setProfiles] = useState<DemoProfile[]>([])
  const [selected, setSelected] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api.request<{ items: DemoProfile[] }>('/local-demo-profiles', { signal: controller.signal }).then(result => {
      if (controller.signal.aborted) return
      setProfiles(result.items)
      setSelected(result.items[0]?.id ?? '')
    }).catch(e => { if (!controller.signal.aborted) setError(errorMessage(e)) })
    return () => controller.abort()
  }, [])
  const profile = profiles.find(item => item.id === selected)
  return <section className="filter-panel">
    <h1>Community perspectives</h1>
    <p>Explore how interests and location shape the insights you see.</p>
    {error && <p role="alert">{error}</p>}
    {!error && !profiles.length && <p role="status">Loading community perspectives…</p>}
    {profile && <>
      <label>Choose a perspective<select value={selected} onChange={event => setSelected(event.target.value)}>
        {profiles.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select></label>
      <p>{geographyLabel(profile.area)} · {profile.topics.map(topic => topic.replaceAll('_',' ')).join(', ')}</p>
      <ProfileInsights area={profile.area} topics={profile.topics} />
      <NextSteps topics={profile.topics} areas={[profile.area]} />
    </>}
  </section>
}
