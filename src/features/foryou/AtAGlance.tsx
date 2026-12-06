import DirectionsCarIcon from '@mui/icons-material/DirectionsCar'
import FavoriteIcon from '@mui/icons-material/Favorite'
import HomeIcon from '@mui/icons-material/Home'
import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../../api/client'
import type { CrashSummary } from '../../api/types'
import { exploreLink } from '../explore/questions'
import { safeSource } from '../labels'
import { CommunityBenchmark } from '../ProfileInsights'
import { topicChoice } from '../../components/topicChoices'
import { AreaPicker } from './AreaPicker'
import { countyOf, isTract, num, per100, placeName, TOPIC_MEASURE } from './format'
import { SectionError, SectionSkeleton } from './states'

type Insight = { topic: 'housing' | 'health' | 'road_safety'; reason?: string; label?: string; value?: number; median?: number; low?: string; high?: string; period?: number; comparison_count?: number; area_rank_last?: number; source_url?: string; score?: number }
type Comparison = { result: { value: string | null; usable_records: number; below: number; geoid: string } | null; reason: string | null }

const ICONS = { housing: HomeIcon, health: FavoriteIcon, road_safety: DirectionsCarIcon }

/** Your area at a glance: one card per followed topic, most pressing first. */
export function AtAGlance({ token, area, topics, issue }: { token: string; area: string | null; topics: string[]; issue: string | null }) {
  const [insights, setInsights] = useState<{ items?: Insight[]; error?: string }>({})
  const [road, setRoad] = useState<{ items?: CrashSummary[]; error?: string }>({})
  const [attempt, setAttempt] = useState(0)
  const followsRoad = topics.includes('road_safety')

  useEffect(() => {
    if (!area || !topics.length) return
    const controller = new AbortController()
    api.request<{ items: Insight[] }>('/me/insights', { token, signal: controller.signal })
      .then(r => { if (!controller.signal.aborted) setInsights({ items: r.items }) })
      .catch(e => { if (!controller.signal.aborted) setInsights({ error: errorMessage(e) }) })
    if (followsRoad) api.request<{ items: CrashSummary[] }>('/me/road-safety', { token, signal: controller.signal })
      .then(r => { if (!controller.signal.aborted) setRoad({ items: r.items }) })
      .catch(e => { if (!controller.signal.aborted) setRoad({ error: errorMessage(e) }) })
    return () => controller.abort()
  }, [token, area, topics, followsRoad, attempt])

  const retry = () => { setInsights({}); setRoad({}); setAttempt(n => n + 1) }
  let body
  if (!area) body = <p className="fy-empty">Choose your area with Edit to see how it compares.</p>
  else if (!topics.length) body = <p className="fy-empty">Pick at least one topic with Edit to see it here.</p>
  else if (insights.error) body = <SectionError message={insights.error} onRetry={retry} />
  else if (!insights.items) body = <SectionSkeleton label="Loading your area at a glance" cards={Math.min(topics.length, 3)} />
  else {
    const firstScored = insights.items.find(item => item.score != null)?.topic
    body = <div className="fy-grid">
      {insights.items.map(item => item.topic === 'road_safety'
        ? <RoadCard key={item.topic} area={area} state={road} onRetry={retry} />
        : item.value != null
          ? <TopicCard key={item.topic} item={item} area={area} first={item.topic === firstScored} />
          : <article key={item.topic} className="fy-card fy-topic-card"><h3>{topicChoice(item.topic)?.label}</h3><p className="fy-empty">{item.reason ?? 'No estimate is available for this area yet.'}</p></article>)}
    </div>
  }

  return (
    <section className="fy-section" aria-labelledby="fy-glance">
      <h2 id="fy-glance">Your area at a glance</h2>
      {body}
      {area && topics.some(topic => TOPIC_MEASURE[topic]) && insights.items && (
        <div className="fy-section-controls">
          <CompareCounty token={token} area={area} topics={topics} issue={issue} />
          <details className="fy-details">
            <summary>How we calculate this</summary>
            <p>Cards are ordered by Agora&apos;s priority score. 70% comes from the area percentile. The other 30% comes from the share of peers whose upper uncertainty bound is below your area&apos;s lower bound. A census tract is compared with other tracts in its county, and a whole county with the other Indiana counties. The score describes community conditions; the interval comparison is descriptive.</p>
          </details>
        </div>
      )}
    </section>
  )
}

function TopicCard({ item, area, first }: { item: Insight; area: string; first: boolean }) {
  const choice = topicChoice(item.topic)
  const Icon = ICONS[item.topic]
  const value = item.value as number
  const median = item.median ?? 0
  const others = item.comparison_count != null ? item.comparison_count - 1 : null
  const lower = item.comparison_count != null && item.area_rank_last != null ? item.comparison_count - item.area_rank_last : null
  const group = isTract(area) ? `areas in ${countyOf(area)}` : 'Indiana counties'
  const peer = isTract(area) ? `Typical area in ${countyOf(area)}` : 'Indiana median'
  const scale = Math.max(value, median) * 1.25 || 1
  return (
    <article className="fy-card fy-topic-card" style={{ '--chip': choice?.color } as CSSProperties}>
      <div className="fy-card-head">
        <Icon className="fy-topic-icon" aria-hidden="true" />
        <h3>{choice?.label}</h3>
        {first && <span className="fy-tag fy-priority">Your #1 priority</span>}
      </div>
      {item.label && <p className="fy-measure">{item.label.replace(/ among adults$/, '').replace(/ in the past 12 months$/, '')}</p>}
      <p className="fy-big">{per100(value)}</p>
      {lower !== null && others !== null && <p>Higher than {lower} of {others} {group}</p>}
      <div className="fy-bar-chart" aria-hidden="true">
        <span className="fy-bar-fill" style={{ width: `${(value / scale) * 100}%` }} />
        <span className="fy-bar-median" style={{ left: `${(median / scale) * 100}%` }} />
      </div>
      <p className="fy-note">{placeName(area)}: {num(value)} · {peer}: {num(median)}</p>
      <details className="fy-details">
        <summary>See details</summary>
        {item.period && <p>Estimate for {item.period}.</p>}
        {item.low != null && item.high != null && <p>Likely between {num(item.low)} and {num(item.high)} in 100 adults.</p>}
        <p>{peer}: {per100(median)}.</p>
        {item.source_url && <p><a target="_blank" rel="noopener noreferrer" href={safeSource(item.source_url)}>View the source data</a></p>}
        <CommunityBenchmark value={value} median={median} topic={item.topic as 'housing' | 'health'} />
      </details>
      {exploreLink(item.topic, area) && <Link className="fy-link fy-explore-link" to={exploreLink(item.topic, area) as string}>Explore this data →</Link>}
    </article>
  )
}

function RoadCard({ area, state, onRetry }: { area: string; state: { items?: CrashSummary[]; error?: string }; onRetry: () => void }) {
  const choice = topicChoice('road_safety')
  let body
  if (state.error) body = <SectionError message={state.error} onRetry={onRetry} />
  else if (!state.items) body = <SectionSkeleton label="Loading road safety" />
  else {
    const latest = [...state.items].sort((a, b) => b.crash_year - a.crash_year)[0]
    body = latest
      ? <>
          <p className="fy-big">{latest.fatalities} {latest.fatalities === 1 ? 'person' : 'people'}</p>
          <p>died in traffic crashes in {countyOf(area)} in {latest.crash_year}, in {latest.crashes} fatal {latest.crashes === 1 ? 'crash' : 'crashes'}.</p>
          <details className="fy-details"><summary>See details</summary>
            <p>Fatal crashes only, counted for the whole county. Counts are not adjusted for population or miles driven, so they don&apos;t rank counties.</p>
            <p><a target="_blank" rel="noopener noreferrer" href="https://www.nhtsa.gov/research-data/fatality-analysis-reporting-system-fars">About the NHTSA FARS source</a></p>
          </details>
        </>
      : <p className="fy-empty">No fatal crash records are loaded for {countyOf(area)}.</p>
  }
  return (
    <article className="fy-card fy-topic-card" style={{ '--chip': choice?.color } as CSSProperties}>
      <div className="fy-card-head"><DirectionsCarIcon className="fy-topic-icon" aria-hidden="true" /><h3>{choice?.label}</h3></div>
      {body}
    </article>
  )
}

/** "Compare with another county": the existing what-if comparison, one line per followed measure. */
function CompareCounty({ token, area, topics, issue }: { token: string; area: string; topics: string[]; issue: string | null }) {
  const [other, setOther] = useState<string | null>(null)
  const [rows, setRows] = useState<{ key: string; items?: { topic: string; comparison: Comparison }[]; error?: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const measured = topics.filter(topic => TOPIC_MEASURE[topic])
  const key = `${other}|${measured.join()}|${attempt}`
  useEffect(() => {
    if (!other) return
    const controller = new AbortController()
    Promise.all(measured.map(topic => {
      const params = new URLSearchParams({ measure: TOPIC_MEASURE[topic] as string, scenario: other, ...(issue ? { issue } : {}) })
      return api.request<Comparison>('/me/comparison?' + params, { token, signal: controller.signal }).then(comparison => ({ topic, comparison }))
    }))
      .then(items => { if (!controller.signal.aborted) setRows({ key, items }) })
      .catch(e => { if (!controller.signal.aborted) setRows({ key, error: errorMessage(e) }) })
    return () => controller.abort()
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const current = rows?.key === key ? rows : null
  return (
    <details className="fy-details">
      <summary>Compare with another county</summary>
      <AreaPicker area={other} onChange={setOther} disabled={false} countyOnly label="Another county" />
      {other && other === area.slice(0, 5) && <p className="fy-note">That&apos;s your own county. Pick a different one to compare.</p>}
      {other && !current && <SectionSkeleton label="Loading the comparison" />}
      {current?.error && <SectionError message={current.error} onRetry={() => setAttempt(n => n + 1)} />}
      {current?.items && <ul className="fy-compare">
        {current.items.map(({ topic, comparison }) => <li key={topic}>
          <strong>{topicChoice(topic)?.label}:</strong>{' '}
          {comparison.result?.value != null
            ? <>{placeName(other as string)}: {per100(comparison.result.value)} · higher than {comparison.result.below} of {comparison.result.usable_records - 1} Indiana counties</>
            : comparison.reason ?? 'No comparison is available for this county.'}
        </li>)}
      </ul>}
    </details>
  )
}
