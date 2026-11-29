import { useEffect, useState } from 'react'
import { api, errorMessage } from '../api/client'
import { geographyLabel, safeSource, topicLabels } from './labels'
import { findLocalActions } from './localActions'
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

export function ProfileInsights({ area, topics, token }: { area: string | null; topics: string[]; token?: string }) {
  const query = new URLSearchParams({ area: area ?? '' })
  for (const topic of topics) query.append('topic', topic)
  const path = token ? '/me/insights' : '/insights?' + query
  if (!area || !topics.length) return <section className="definition-panel"><h2>Community priorities</h2>
    <p>Choose a focus area and at least one interest to rank local insights.</p></section>
  return <InsightResults key={path} area={area} path={path} token={token} />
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
    <p>See which of your interests stands out in your area and what the evidence shows.</p>
    {status && <p role="status">{status}</p>}
    <div className="insight-grid">
      {items.map((item, index) => <InsightCard key={item.topic} item={item} area={area} rank={index + 1} scoredCount={scoredCount} />)}
    </div>
    <details><summary>How Agora calculates the score</summary>
      <p>70% comes from the area percentile. The other 30% comes from the share of peers whose upper uncertainty bound is below this tract’s lower bound. The score orders your selected topics by how common each condition is in your area compared with similar areas. It describes community conditions. The interval comparison is descriptive.</p>
    </details>
  </section>
}


function InsightCard({ item, area, rank, scoredCount }: { item: Insight; area: string; rank: number; scoredCount: number }) {
  const actions = findLocalActions([item.topic], [area])
  const action = actions[0]
  const gap = item.median_gap
  const peerRank = item.area_rank_first === item.area_rank_last
    ? String(item.area_rank_first) : item.area_rank_first + '–' + item.area_rank_last
  return <article className="insight-card">
    <h3>{topicLabels[item.topic]}</h3>
    <p><strong>Why you’re seeing this.</strong> You chose this topic and set your focus area to {geographyLabel(area)}.</p>
    {item.reason ? <p>{item.reason}</p> : <>
      {item.score != null && <>
        <p className="insight-score">{item.score.toFixed(1)}<small> / 100</small></p>
        <p className="insight-rank">Priority {rank} of {scoredCount} scored interests</p>
        <meter aria-label={topicLabels[item.topic] + ' community priority score'} value={item.score} min={0} max={100} />
      </>}
      <h4>What the data means</h4>
      <p>In {item.period}, the model estimated that <strong>{item.value} in 100 adults</strong> in this area reported {item.label?.toLowerCase().replace(/ among adults$/, '')}.</p>
      {gap != null && <p>{gap === 0 ? 'The estimate is close to the peer median.' :
        <>That’s <strong>{Math.abs(gap).toFixed(1)} percentage points {gap > 0 ? 'above' : 'below'}</strong> the peer median of {item.median?.toFixed(1)}%.</>}</p>}
      {item.area_rank_first != null && <p>By estimated prevalence, your focus area ranks <strong>{peerRank} of {item.comparison_count}</strong>, with the highest estimates first.</p>}
      <h4>How to use this insight</h4>
      {gap != null && gap > 0 && <p>The estimate is above the peer median. Compare it with nearby areas or share the estimate and its range in a community discussion.</p>}
      {gap != null && gap <= 0 && <p>The estimate is near or below the peer median. You can still use the resources below if you or someone you know needs support.</p>}
      <p>{item.low != null && item.high != null && <>The source’s confidence interval is {item.low}–{item.high}%. </>}
        {item.clearly_lower_peers} of {item.interval_peers} peers with compatible intervals fell entirely below this area’s range.</p>
      {item.source_url && <a href={safeSource(item.source_url)}>View original evidence</a>}
    </>}
    <h4>What you can do next</h4>
    {action ? <><p>{action.nextStep}</p><a href={action.href} referrerPolicy="no-referrer">{action.linkLabel}</a></> :
      <p><a href="#next-steps">Explore resources for your interests</a></p>}
  </article>
}
