import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../../api/client'
import type { Issue } from '../../api/types'
import type { Ranked } from '../../pages/ForYou'
import { IssueCard } from '../issues/IssueCard'
import { SectionError, SectionSkeleton } from './states'

const PER_GROUP = 4

/** Issues for you: the existing ranking, split into issues about your area and related ones elsewhere. */
export function IssuesForYou({ token, hasArea }: { token: string; hasArea: boolean }) {
  const [state, setState] = useState<{ items?: Ranked[]; error?: string }>({})
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api.request<{ items: Ranked[] }>('/me/recommendations', { token, signal: controller.signal })
      .then(r => { if (!controller.signal.aborted) setState({ items: r.items }) })
      .catch(e => { if (!controller.signal.aborted) setState({ error: errorMessage(e) }) })
    return () => controller.abort()
  }, [token, attempt])

  let body
  if (state.error) body = <SectionError message={state.error} onRetry={() => { setState({}); setAttempt(n => n + 1) }} />
  else if (!state.items) body = <SectionSkeleton label="Loading issues for you" cards={2} />
  else {
    const local = state.items.filter(item => item.area_match)
    const related = state.items.filter(item => !item.area_match && item.topic_match)
    body = !local.length && !related.length
      ? <p className="fy-empty">No published issues match your area or topics yet. <Link to="/issues">Browse all issues</Link></p>
      : <>
          {local.length > 0 && <IssueGroup title={hasArea ? 'In your area' : 'For your topics'} items={local} />}
          {related.length > 0 && <IssueGroup title="Related across Indiana" items={related} />}
        </>
  }

  return (
    <section className="fy-section" aria-labelledby="fy-issues">
      <h2 id="fy-issues">Issues for you</h2>
      {body}
      <details className="fy-details">
        <summary>How we order these</summary>
        <p>Matching a topic you follow adds 6 points. An issue about your area, a place inside it, or the county that contains it adds 3. Citing evidence for one of those places adds 2. Ties follow issue order.</p>
      </details>
    </section>
  )
}

function IssueGroup({ title, items }: { title: string; items: Ranked[] }) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, PER_GROUP)
  return (
    <div className="fy-issue-group">
      <h3>{title}</h3>
      <div className="fy-issue-grid">{shown.map((item, index) => <ForYouCard key={item.issue_id} item={item} index={index} />)}</div>
      {items.length > PER_GROUP && !all && <button type="button" className="fy-button-secondary" onClick={() => setAll(true)}>Show more ({items.length - PER_GROUP})</button>}
    </div>
  )
}

/** The shared issue card, plus why it was ranked for you. */
function ForYouCard({ item, index }: { item: Ranked; index: number }) {
  const why = [item.topic_match && 'Your topic', item.area_match && 'Your area', item.evidence_match && 'Has evidence'].filter(Boolean) as string[]
  return <IssueCard issue={item as unknown as Issue} index={index} headingLevel={4}
    extra={why.length > 0 && <p className="fy-tags fy-why">{why.map(label => <span key={label} className="fy-tag fy-why-tag">{label}</span>)}</p>} />
}
