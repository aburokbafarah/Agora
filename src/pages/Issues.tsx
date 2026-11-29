import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { usePaged } from '../hooks/usePaged'
import { IssueSearchInput, TopicLinks } from '../features/IssueDiscovery'
import { Feedback } from '../features/common'
import { PublishIssue } from '../features/PublishIssue'
export default function IssuesPage() {
  const [params] = useSearchParams(); const initial = (params.get('q') || '').slice(0, 120).trim()
  const [draft, setDraft] = useState(initial); const [query, setQuery] = useState(initial)
  useEffect(() => { setDraft(initial); setQuery(initial) }, [initial])
  const load = useCallback((after: string, signal: AbortSignal) => api.issues(query, after, signal), [query])
  const rows = usePaged(query, load)
  return <main className="workspace" id="main-content"><header className="page-heading"><p className="eyebrow">COMMUNITY ISSUES</p><h1>What matters to your community?</h1><p>Search for a concern, understand the facts behind it, and find a conversation to join. You can read without an account.</p></header>
    <form className="filter-panel inline-form" onSubmit={e => { e.preventDefault(); setQuery(draft.trim()); if (draft.trim() === query) rows.retry() }}><IssueSearchInput value={draft} onChange={setDraft} label="Search community issues" helpId="issue-search-help" /><button type="submit">Search issues</button></form><p id="issue-search-help" className="fine-print">Search words in issue titles and descriptions. This is not a search for organizations or volunteer activities.</p>
    <p><Link to="/for-you">See issues matched to your interests</Link></p><PublishIssue /><TopicLinks /><section aria-label="Published issues" aria-busy={rows.loading}><Feedback loading={rows.loading} error={rows.error} retry={rows.retry} />
      {!rows.loading && !rows.error && rows.items.length === 0 && <div className="empty-state"><h2>No community issues to show yet.</h2><p>{query ? 'No reviewed issues match your search. Try a different word, such as housing or health.' : 'The first local issues are still being prepared and reviewed. There is nothing to join here yet. You can explore community facts while we get them ready.'}</p><Link to="/evidence">Explore community facts →</Link></div>}
      <div className="record-grid">{rows.items.map(row => <article className="record-card" key={row.issue_id}><p className="eyebrow">REVIEWED COMMUNITY ISSUE</p><h2><Link to={`/issues/${encodeURIComponent(row.issue_id)}`}>{row.title}</Link></h2><p className="preserve-text summary">{row.description}</p><p className="fine-print">Published {row.published_at.slice(0, 10)}</p></article>)}</div>
      {rows.next && <button type="button" className="primary-button" onClick={rows.more} disabled={rows.loading}>Load more issues</button>}
    </section></main>
}
