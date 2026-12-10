import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined'
import ChatOutlinedIcon from '@mui/icons-material/ChatOutlined'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { IssueDetail as IssueData } from '../api/types'
import { api, ApiError, errorMessage } from '../api/client'
import { Feedback, SourceTrace } from '../features/common'
import { geographyLabel } from '../features/labels'
import { Comments } from '../features/Comments'
import { NextSteps } from '../features/NextSteps'
import { exploreLink } from '../features/explore/questions'
import { loadIssueComments } from '../features/conversation/data'
import { displayTitle, publishedDate } from '../features/issues/format'
import { topicStyle, topicTile } from '../features/issues/topicMeta'
import './issueDetail.css'

type IssueRecord = { id: string; data?: IssueData; error?: string; missing?: boolean }
const geoid = (geographyId: string) => geographyId.split(':').pop() ?? ''
/** The county (5 digits) an issue's first area belongs to; a statewide issue has none. */
const countyOf = (data: IssueData) => data.scope.map(g => geoid(g.geography_id)).find(id => /^18\d{3}/.test(id))?.slice(0, 5)

export default function IssueDetailPage({ onOpenAuth = () => {} }: { onOpenAuth?: (mode: 'login' | 'signup') => void }) {
  const { issueId = '' } = useParams(); const [record, setRecord] = useState<IssueRecord>({ id: '' }); const [retry, setRetry] = useState(0); const [morePending, setMorePending] = useState(false)
  useEffect(() => {
    // A new issue id shows "Loading" without a reset here: `current` below ignores a record for another id.
    const c = new AbortController()
    void api.issue(issueId, c.signal).then(data => { if (!c.signal.aborted) setRecord({ id: issueId, data }) }).catch(e => { if (!c.signal.aborted) setRecord({ id: issueId, error: errorMessage(e), missing: e instanceof ApiError && e.status === 404 }) })
    return () => c.abort()
  }, [issueId, retry])
  const current: IssueRecord = record.id === issueId ? record : { id: issueId }; const data = current.data
  useDocumentTitle(data ? displayTitle(data.title) : current.missing ? 'Issue not available' : 'Issue')
  const [commentsChanged, setCommentsChanged] = useState(0)
  const commentCount = useCommentCount(issueId, commentsChanged)
  const more = async () => { if (!data?.citations_next || morePending) return; setMorePending(true); try { const page = await api.citations(issueId, data.citations_next); setRecord(old => old.id === issueId && old.data ? { ...old, data: { ...old.data, citations: [...old.data.citations, ...page.items], citations_next: page.next } } : old) } catch (e) { setRecord(old => ({ ...old, error: errorMessage(e) })) } finally { setMorePending(false) } }

  if (!data) return <main className="workspace issue-page" id="main-content">
    {current.missing
      ? <section className="ip-missing"><h1>This issue isn&apos;t available</h1><p>It may have been removed, or the link may be incomplete.</p><Link className="ip-button" to="/issues">Browse issues</Link></section>
      : current.error
        ? <><h1 className="ip-error-title">We couldn&apos;t load this issue</h1><Feedback error={current.error} retry={() => { setRecord({ id: issueId }); setRetry(v => v + 1) }} /></>
        : <div className="ip-skeleton" role="status" aria-label="Loading issue"><span /><span /><span /><span /></div>}
  </main>

  const tile = data.categories.map(c => topicTile(c.category_id)).find(Boolean)
  const topics = data.categories.map(c => c.category_id)
  const county = countyOf(data)
  const areas = data.scope.map(g => g.geography_id)
  const sources = data.citations.length
  const Icon = tile?.Icon
  return <main className="workspace issue-page" id="main-content" style={tile ? topicStyle(tile) : undefined}>
    <header className="ip-header">
      <p className="ip-band">{Icon && <Icon fontSize="small" aria-hidden="true" />}<span>{tile?.label ?? (data.categories.map(c => c.name).join(' · ') || 'Community issue')}</span></p>
      <h1>{displayTitle(data.title)}</h1>
      <ul className="ip-meta" aria-label="About this issue">
        <li><PlaceOutlinedIcon fontSize="small" aria-hidden="true" /><span className="ip-sr">Area covered: </span>{areas.length === 0 ? 'Not tied to one area' : areas.map((id, i) => <span key={id}>{i > 0 && ', '}<AreaLink geographyId={id} /></span>)}</li>
        {data.published_at && <li><CalendarTodayOutlinedIcon fontSize="small" aria-hidden="true" />Published {publishedDate(data.published_at)}</li>}
        <li><DescriptionOutlinedIcon fontSize="small" aria-hidden="true" /><a href="#citations-title">{sources}{data.citations_next ? '+' : ''} {sources === 1 && !data.citations_next ? 'source' : 'sources'}</a></li>
        {commentCount !== undefined && <li><ChatOutlinedIcon fontSize="small" aria-hidden="true" /><a href="#comments-title">{commentCount} {commentCount === 1 ? 'comment' : 'comments'}</a></li>}
      </ul>
      {data.description && <p className="ip-description preserve-text">{data.description}</p>}
    </header>

    <div className="ip-layout">
      <section className="ip-facts" aria-labelledby="citations-title"><h2 id="citations-title">Facts behind this issue</h2>
        {data.citations.length === 0 && <p className="ip-empty">No facts are linked to this issue yet.</p>}
        <ol className="ip-fact-list">{data.citations.map(c => <li className="ip-fact" key={c.evidence_id}><p>{c.rationale}</p><SourceTrace source={c} /></li>)}</ol>
        {data.citations_next && <button type="button" className="ip-more" disabled={morePending} onClick={() => void more()}>{morePending ? 'Loading…' : 'Load more facts'}</button>}
        {current.error && <Feedback error={current.error} />}
      </section>
      <TakePart issueId={issueId} topic={tile?.id} topicLabel={tile?.label} topics={topics} county={county} area={geoid(areas[0] ?? '')} />
      <NextSteps topics={topics} areas={areas.map(geoid)} />
      <Comments issueId={issueId} onOpenAuth={onOpenAuth} onChanged={() => setCommentsChanged(v => v + 1)} />
    </div>
  </main>
}

/** A county or tract name that opens the Issues page for its county. */
function AreaLink({ geographyId }: { geographyId: string }) {
  const id = geoid(geographyId)
  return /^18\d{3}/.test(id) ? <Link to={`/issues?${new URLSearchParams({ area: id.slice(0, 5) })}`}>{geographyLabel(geographyId)}</Link> : <>{geographyLabel(geographyId)}</>
}

/** Where to go next from this issue: talk about it, look at the data, and more issues nearby. */
function TakePart({ issueId, topic, topicLabel, topics, county, area }: { issueId: string; topic?: string; topicLabel?: string; topics: string[]; county?: string; area: string }) {
  const countyName = county ? geographyLabel(county) : ''
  const talk = `/conversation?${new URLSearchParams(county ? { area: county, issue: issueId } : { issue: issueId })}`
  const explore = topics.map(t => exploreLink(t, area || undefined)).find(Boolean)
  const filters = { ...(county ? { area: county } : {}), ...(topic ? { topic } : {}) }
  const moreIssues = `/issues${Object.keys(filters).length ? `?${new URLSearchParams(filters)}` : ''}`
  const moreLabel = `More ${topicLabel ? `${topicLabel.toLowerCase()} ` : ''}issues${county ? ` in ${countyName}` : ''}`
  return <aside className="ip-aside" aria-labelledby="take-part-title">
    <h2 id="take-part-title">Take part</h2>
    <Link className="ip-button" to={talk}><ChatOutlinedIcon fontSize="small" aria-hidden="true" />Join the conversation</Link>
    <ul className="ip-links">
      {explore && <li><Link to={explore}>Explore this data →</Link></li>}
      <li><Link to={moreIssues}>{moreLabel} →</Link></li>
      {county && <li><Link to={`/for-you?${new URLSearchParams({ explore: '1', area: county, ...(topic ? { topic } : {}) })}`}>See what matters in {countyName} →</Link></li>}
    </ul>
  </aside>
}

/** How many comments the issue has (the same count the issue cards show); undefined until known. */
function useCommentCount(issueId: string, changed: number) {
  const [count, setCount] = useState<{ id: string; n: number } | null>(null)
  useEffect(() => {
    const c = new AbortController()
    loadIssueComments(issueId, null, c.signal).then(rows => { if (!c.signal.aborted) setCount({ id: issueId, n: rows.length }) }).catch(() => {})
    return () => c.abort()
  }, [issueId, changed])
  return count?.id === issueId ? count.n : undefined
}
