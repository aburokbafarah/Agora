import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { IssueDetail as IssueData } from '../api/types'
import { api, errorMessage } from '../api/client'
import { Feedback, SourceTrace } from '../features/common'
import { geographyLabel } from '../features/labels'
import { Comments } from '../features/Comments'
import { NextSteps } from '../features/NextSteps'
import { exploreLink } from '../features/explore/questions'
export default function IssueDetailPage({ onOpenAuth = () => {} }: { onOpenAuth?: (mode: 'login' | 'signup') => void }) {
  const { issueId = '' } = useParams(); const [record, setRecord] = useState<{ id: string; data?: IssueData; error?: string }>({ id: '' }); const [retry, setRetry] = useState(0); const [morePending, setMorePending] = useState(false)
  useEffect(() => {
    // A new issue id shows "Loading" without a reset here: `current` below ignores a record for another id.
    const c = new AbortController()
    void api.issue(issueId, c.signal).then(data => { if (!c.signal.aborted) setRecord({ id: issueId, data }) }).catch(e => { if (!c.signal.aborted) setRecord({ id: issueId, error: errorMessage(e) }) })
    return () => c.abort()
  }, [issueId, retry])
  const current = record.id === issueId ? record : { id: issueId }; const data = current.data
  useDocumentTitle(data?.title ?? 'Issue')
  const more = async () => { if (!data?.citations_next || morePending) return; setMorePending(true); try { const page = await api.citations(issueId, data.citations_next); setRecord(old => old.id === issueId && old.data ? { ...old, data: { ...old.data, citations: [...old.data.citations, ...page.items], citations_next: page.next } } : old) } catch (e) { setRecord(old => ({ ...old, error: errorMessage(e) })) } finally { setMorePending(false) } }
  return <main className="workspace" id="main-content"><Feedback error={current.error} loading={!data && !current.error} retry={() => { setRecord({ id: issueId }); setRetry(v => v + 1) }} />
    {data && <><header className="page-heading"><h1>{data.title}</h1><p className="preserve-text">{data.description}</p></header><section className="definition-panel"><h2>Where this issue applies</h2><p>{data.categories.map(c => c.name).join(' · ') || 'No category available'}</p><p>Area covered: {data.scope.map(g => geographyLabel(g.geography_id)).join(', ') || 'Not tied to one area'}</p></section>
      <section aria-labelledby="citations-title"><h2 id="citations-title">Facts behind this issue</h2>{data.citations.length === 0 && <p>No citations available.</p>}{data.citations.map(c => <article className="record-card" key={c.evidence_id}><p>{c.rationale}</p><SourceTrace source={c} /></article>)}{data.citations_next && <button type="button" disabled={morePending} onClick={() => void more()}>Load more citations</button>}</section>
      <ExploreThisData topics={data.categories.map(c => c.category_id)} area={data.scope[0]?.geography_id.replace(/^geo:\d{4}:(?:tract|county):/, '')} /><NextSteps topics={data.categories.map(category => category.category_id)}
        areas={data.scope.map(scope => scope.geography_id.replace(/^geo:\d{4}:(?:tract|county):/, ''))} />
      <Comments issueId={issueId} onOpenAuth={onOpenAuth} joinHref={conversationLink(issueId, data.scope[0]?.geography_id)} /></>}
  </main>
}

/** Opens Ask the data with this issue's topic and area filled in (the question is not sent until asked). */
function ExploreThisData({ topics, area }: { topics: string[]; area?: string }) {
  const href = topics.map(topic => exploreLink(topic, area)).find(Boolean)
  return href ? <p><Link to={href}>Explore this data →</Link></p> : null
}

/** The Conversation page for this issue's county, with the issue selected. */
function conversationLink(issueId: string, geographyId?: string) {
  const geoid = geographyId?.split(':').pop() ?? ''
  const params = new URLSearchParams(/^18\d{3}/.test(geoid) ? { area: geoid.slice(0, 5), issue: issueId } : { issue: issueId })
  return `/conversation?${params}`
}
