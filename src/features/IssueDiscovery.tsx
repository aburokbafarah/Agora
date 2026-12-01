import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { Issue } from '../api/types'

// Navigation topics are application configuration, not imported issues or service claims.
export const topics = [
  { name: 'Housing', search: 'housing', indicator: 'HOUSINSECU', detail: 'Housing insecurity and rent' },
  { name: 'Health', search: 'health', indicator: 'DIABETES', detail: 'Health and access to care' },
  { name: 'Road safety', search: 'traffic', indicator: '', detail: 'Fatal traffic crashes' },
]
// compact: topic shortcuts only, without the explanation line and the "Browse all issues" card (used on Home).
export function TopicLinks({ compact = false }: { compact?: boolean }) {
  return <section className={`topic-browser${compact ? ' is-compact' : ''}`} aria-label="Browse by topic"><h2>Not sure what to search for?</h2>{!compact && <p>Choose a topic. These are starting points, not a list of published issues.</p>}<div className="topic-links">{topics.map(t => <Link key={t.name} to={`/issues?q=${encodeURIComponent(t.search)}`}>{t.name}<span>{t.detail}</span></Link>)}{!compact && <Link to="/issues">Browse all issues<span>No search words needed</span></Link>}</div></section>
}
export function IssueSearchInput({ value, onChange, label, helpId }: { value: string; onChange: (value: string) => void; label: string; helpId?: string }) {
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
  return <div className="issue-search-field"><label htmlFor={id}>{label}</label><input id={id} name="q" type="search" maxLength={120} value={value} onChange={e => onChange(e.target.value)} list={`${id}-suggestions`} autoComplete="off" placeholder="Try housing, health or road safety" aria-describedby={[helpId, `${id}-help`].filter(Boolean).join(' ')} /><datalist id={`${id}-suggestions`}>{current?.items.map(issue => <option key={issue.issue_id} value={issue.title} />)}</datalist><p id={`${id}-help`} className="fine-print" role="status">{query.length < 2 ? 'Type at least two letters for matching published issue titles, or browse a topic below.' : !current ? 'Looking for matching issues…' : current.failed ? 'Suggestions are unavailable. You can still submit your search.' : current.items.length ? 'Choose a suggested title or keep typing and search.' : 'No matching published titles yet. You can still search or browse community facts.'}</p></div>
}
