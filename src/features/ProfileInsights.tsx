import { useEffect, useState } from 'react'
import { api, errorMessage } from '../api/client'
import { focusAreaLabel, focusAreaMap, safeSource, topicLabels } from './labels'
import { findLocalActions } from './localActions'
import { formatNumber, formatPercent } from './numbers'
import type { Topic } from './labels'

type Insight = {
  topic: Topic
  reason?: string
  label?: string
  value?: number
  percentile?: number
  median?: number
  low?: string
  high?: string
  period?: number
  comparison_count?: number
  area_rank_first?: number
  area_rank_last?: number
  median_gap?: number
  interval_peers?: number
  clearly_lower_peers?: number
  source_url?: string
  score?: number
}

// compact: small score meters with one explanatory line (used on the My Agora dashboard).
export function ProfileInsights({ area, topics, token, compact = false }: { area: string | null; topics: string[]; token?: string; compact?: boolean }) {
  const query = new URLSearchParams({ area: area ?? '' })
  for (const topic of topics) query.append('topic', topic)
  const path = token ? '/me/insights' : '/insights?' + query
  if (!area || !topics.length) return compact
    ? <p className="dash-muted">Pick at least one topic to see priority scores for your area.</p>
    : <section className="definition-panel"><h2>Community priorities</h2>
      <p>Choose a focus area and at least one interest to rank local insights.</p></section>
  // The key includes the saved choices so the scores reload when the area or topics change.
  return compact
    ? <CompactInsights key={`${path}|${area}|${topics.join()}`} path={path} token={token} />
    : <InsightResults key={path} area={area} path={path} token={token} />
}

function CompactInsights({ path, token }: { path: string; token?: string }) {
  const [state, setState] = useState<{ items?: Insight[]; error?: string }>({})
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api.request<{ items: Insight[] }>(path, { token, signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setState({ items: result.items }) })
      .catch(error => { if (!controller.signal.aborted) setState({ error: errorMessage(error) }) })
    return () => controller.abort()
  }, [path, token, attempt])
  if (state.error) return <div className="dash-error" role="alert"><p>{state.error}</p><button type="button" onClick={() => { setState({}); setAttempt(value => value + 1) }}>Retry</button></div>
  if (!state.items) return <div className="dash-skeleton" aria-label="Loading priority scores"><span /><span /></div>
  const scored = state.items.filter(item => item.score != null)
  if (!scored.length) return <p className="dash-muted">{state.items.find(item => item.reason)?.reason ?? 'No priority score is available for this area yet.'}</p>
  return <>
    <ul className="dash-meters">
      {scored.map(item => <li key={item.topic}>
        <span className="dash-meter-label">{topicLabels[item.topic]}</span>
        <meter min={0} max={100} value={item.score} aria-label={`${topicLabels[item.topic]} priority score`} />
        <span className="dash-meter-value">{Math.round(item.score as number)}</span>
      </li>)}
    </ul>
    <p className="dash-muted">Priority score out of 100: how much each topic stands out in your area compared with similar areas, allowing for uncertainty.</p>
  </>
}

function InsightResults({ area, path, token }: { area: string; path: string; token?: string }) {
  const [items, setItems] = useState<Insight[]>([])
  const [status, setStatus] = useState('Loading community insights…')
  useEffect(() => {
    const controller = new AbortController()
    api.request<{ items: Insight[] }>(path, { token, signal: controller.signal }).then(result => {
      if (controller.signal.aborted) return
      setItems(result.items)
      setStatus('')
    }).catch(error => { if (!controller.signal.aborted) setStatus(errorMessage(error)) })
    return () => controller.abort()
  }, [path, token])
  const scoredCount = items.filter(item => item.score != null).length
  return <section className="insight-panel" aria-label="Community priorities">
    <h2>Community priorities</h2>
    <p>See how the issues you care about show up in the area you chose.</p>
    {status && <p role="status">{status}</p>}
    <div className="insight-grid">
      {items.map((item, index) => <InsightCard key={item.topic} item={item} area={area} rank={index + 1} scoredCount={scoredCount} />)}
    </div>
    <details><summary>How Agora calculates the score</summary>
      <p>70% comes from the area percentile. The other 30% comes from the share of peers whose upper uncertainty bound is below your area’s lower bound. A census tract is compared with other tracts in its county, and a whole county with the other Indiana counties. The score orders your selected topics by how common each condition is in your area compared with similar areas. It describes community conditions. The interval comparison is descriptive.</p>
    </details>
  </section>
}


function InsightCard({ item, area, rank, scoredCount }: { item: Insight; area: string; rank: number; scoredCount: number }) {
  const actions = findLocalActions([item.topic], [area])
  const action = actions[0]
  const gap = item.median_gap
  const map = focusAreaMap(area)
  const areaName = focusAreaLabel(area)
  const lower = item.comparison_count != null && item.area_rank_last != null
    ? item.comparison_count - item.area_rank_last : null
  const higher = item.area_rank_first != null ? item.area_rank_first - 1 : null
  const otherAreas = item.comparison_count != null ? item.comparison_count - 1 : null
  const comparisonGroup = area.length === 11 ? 'other areas in the county' : 'other counties in Indiana'
  return <article className="insight-card">
    <h3>{topicLabels[item.topic]}</h3>
    <p>You follow this topic in {areaName}.</p>
    {map && <p><a target="_blank" rel="noopener noreferrer" href={map} referrerPolicy="no-referrer">See your selected area on a map</a></p>}
    {item.reason ? <p>{item.reason}</p> : <>
      <p className="insight-score"><strong>About {formatPercent(item.value ?? 0)} of adults</strong></p>
      <p>Estimated for {item.period}: {item.label?.toLowerCase().replace(/ among adults$/, '')}. The typical area in the comparison was about {formatPercent(item.median ?? 0)}.</p>
      {lower !== null && higher !== null && otherAreas !== null && <>
        <p>Of {otherAreas} {comparisonGroup}, <strong>{lower} had a lower estimate</strong> and {higher} had a higher one.{otherAreas - lower - higher > 0 && ' The rest had the same estimate.'}</p>
        <p>These figures describe adults in the area as a group.</p>
      </>}
      {scoredCount > 1 && item.score != null && <p><strong>Priority {rank} of {scoredCount} scored interests.</strong> This is where the topic falls among the issues you chose to follow.</p>}
      <details>
        <summary>See the numbers and how Agora ranked this</summary>
        <p>Area estimate {formatPercent(item.value ?? 0)}. Peer median {formatPercent(item.median ?? 0)}.</p>
        {gap != null && <p>{gap === 0 ? 'The estimated difference rounds to zero.' : <strong>{Math.abs(gap).toFixed(1)} percentage points {gap > 0 ? 'above' : 'below'} the peer median</strong>}</p>}
        {item.score != null && <p>Community Priority Score {item.score.toFixed(1)} out of 100. Agora uses it to order the topics you follow.</p>}
        <p>{item.low != null && item.high != null && <>The source’s confidence interval is {formatPercent(item.low)}–{formatPercent(item.high)}. </>}
          {item.clearly_lower_peers} of {item.interval_peers} peers with compatible intervals fell entirely below this area’s range.</p>
      </details>
      {item.source_url && <p><a target="_blank" rel="noopener noreferrer" href={safeSource(item.source_url)}>View original evidence</a></p>}
      {item.value != null && item.median != null && <CommunityBenchmark value={item.value} median={item.median} topic={item.topic} />}

    </>}
    <h4>What you can do next</h4>
    {action ? <><p>{action.nextStep}</p><a target="_blank" rel="noopener noreferrer" href={action.href} referrerPolicy="no-referrer">{action.linkLabel}</a></> :
      <p><a href="#next-steps">Explore resources for your interests</a></p>}
  </article>
}

export function CommunityBenchmark({ value, median, topic }: { value: number; median: number; topic: Topic }) {
  const [chosen, setChosen] = useState('')
  const goal = chosen === '' ? median : Number(chosen)
  const valid = Number.isFinite(goal) && goal >= 0 && goal <= 100
  const gap = Math.round((value - goal) * 10) / 10
  return <details>
    <summary>Set a community target</summary>
    <p>Start with the typical area as a benchmark, or enter a different target. Use the same measure and compare it with future published estimates.</p>
    <label>Target (% of adults)<input type="number" min={0} max={100} step="0.1"
      placeholder={median.toFixed(1)} value={chosen} onChange={event => setChosen(event.target.value)} /></label>
    {valid ? <p role="status">{gap > 0 ? <>The current estimate is <strong>{formatNumber(gap)} percentage points above</strong> your target.</>
      : gap < 0 ? <>The current estimate is <strong>{formatNumber(Math.abs(gap))} percentage points below</strong> your target.</>
      : <>The current estimate is at your target.</>}</p> : <p role="status">Enter a number from 0 to 100.</p>}
    <p>{topic === 'housing'
      ? 'If housing is your priority, ask a local provider about barriers to getting help. Bring what you learn and this benchmark to an issue discussion.'
      : 'If access to support is your priority, ask a local provider about intake, cost, or availability. Use that information and this benchmark in a community discussion.'}</p>
    <p>This target is for planning. The published estimate describes the whole area, and the effect of any action would need its own evidence.</p>
  </details>
}
