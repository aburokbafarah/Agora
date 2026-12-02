import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { Issue } from '../api/types'
import { topics, topicSearchPath } from './topics'

export function TopicLinks() {
  return <section className="topic-browser" aria-label="Browse by topic"><h2>Not sure what to search for?</h2><p>Choose a topic. These are starting points, not a list of published issues.</p><div className="topic-links">{topics.map(t => <Link key={t.name} to={topicSearchPath(t)}>{t.name}<span>{t.detail}</span></Link>)}<Link to="/issues">Browse all issues<span>No search words needed</span></Link></div></section>
}
// quiet: no visible helper line (the status is still announced to screen readers).
export function IssueSearchInput({ value, onChange, label, helpId, quiet = false }: { value: string; onChange: (value: string) => void; label: string; helpId?: string; quiet?: boolean }) {
  const id = useId(); const [result, setResult] = useState<{ query: string; items: Issue[]; failed: boolean } | null>(null)
  const query = value.trim()
  useEffect(() => {
    if (query.length < 2) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      void api.issues(query, '', controller.signal).then(data => {
        if (!controller.signal.aborted) setResult({ query, items: data.items.slice(0, 6), failed: false })
      }).catch(() => { if (!controller.signal.aborted) setResult({ query, items: [], failed: true }) })
    }, 250)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [query])
  const current = result?.query === query ? result : null
  return <div className="issue-search-field"><label htmlFor={id}>{label}</label><input id={id} name="q" type="search" maxLength={120} value={value} onChange={e => onChange(e.target.value)} list={`${id}-suggestions`} autoComplete="off" placeholder="Try housing, health or road safety" aria-describedby={[helpId, `${id}-help`].filter(Boolean).join(' ')} /><datalist id={`${id}-suggestions`}>{current?.items.map(issue => <option key={issue.issue_id} value={issue.title} />)}</datalist><p id={`${id}-help`} className={quiet ? 'visually-hidden' : 'fine-print'} role="status">{query.length < 2 ? (quiet ? 'Type at least two letters for matching published issue titles.' : 'Type at least two letters for matching published issue titles, or browse a topic below.') : !current ? 'Looking for matching issues…' : current.failed ? 'Suggestions are unavailable. You can still submit your search.' : current.items.length ? 'Choose a suggested title or keep typing and search.' : 'No matching published titles yet. You can still search or browse community facts.'}</p></div>
}
