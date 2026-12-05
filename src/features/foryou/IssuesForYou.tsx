import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../../api/client'
import type { IssueDetail } from '../../api/types'
import type { Ranked } from '../../pages/ForYou'
import { placeFromGeographyId } from './format'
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
      <div className="fy-grid">{shown.map(item => <IssueCard key={item.issue_id} item={item} />)}</div>
      {items.length > PER_GROUP && !all && <button type="button" className="fy-button-secondary" onClick={() => setAll(true)}>Show more ({items.length - PER_GROUP})</button>}
    </div>
  )
}

// The topic and area tags and the source count come from the issue's own detail.
function IssueCard({ item }: { item: Ranked }) {
  const [detail, setDetail] = useState<IssueDetail | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    api.issue(item.issue_id, controller.signal).then(d => { if (!controller.signal.aborted) setDetail(d) }).catch(() => {})
    return () => controller.abort()
  }, [item.issue_id])
  const sources = detail ? detail.citations.length : item.support.length
  const href = '/issues/' + encodeURIComponent(item.issue_id)
  return (
    <article className="fy-card fy-issue">
      <h4><Link to={href}>{item.title}</Link></h4>
      <p className="fy-tags">
        {detail?.categories.map(category => <span key={category.category_id} className="fy-tag">{category.name}</span>)}
        {detail?.scope[0] && <span className="fy-tag">{placeFromGeographyId(detail.scope[0].geography_id)}</span>}
      </p>
      <p className="fy-tags fy-why">
        {item.topic_match && <span className="fy-tag fy-why-tag">Your topic</span>}
        {item.area_match && <span className="fy-tag fy-why-tag">Your area</span>}
        {item.evidence_match && <span className="fy-tag fy-why-tag">Has evidence</span>}
      </p>
      <div className="fy-issue-foot">
        <span className="fy-note">{sources} {sources === 1 ? 'source' : 'sources'}</span>
        <Link className="fy-button" to={href}>Read &amp; discuss →</Link>
      </div>
    </article>
  )
}
