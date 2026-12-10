import { useDocumentTitle } from '../hooks/useDocumentTitle'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import CloseIcon from '@mui/icons-material/Close'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import SearchIcon from '@mui/icons-material/Search'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, ApiError, errorMessage } from '../api/client'
import type { Issue, IssueDetail } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { indianaCounties } from '../features/indianaCounties'
import { IssueCard } from '../features/issues/IssueCard'
import { ALL, isTopic, TOPIC_TILES, topicStyle, topicTile } from '../features/issues/topicMeta'
import { PublishIssue } from '../features/PublishIssue'
import { usePaged } from '../hooks/usePaged'
import type { Ranked } from './ForYou'
import './issues.css'

type OpenAuth = (mode: 'login' | 'signup') => void
const MIN_QUERY = 2
const DEBOUNCE_MS = 300
const COUNTY = /^18\d{3}$/
const COUNTIES = Object.entries(indianaCounties).sort(([, a], [, b]) => a.localeCompare(b))

// Issues about a county or a place inside it (its census tracts), from the same ranking the map card
// and Conversation page use. /issues?geography= only matches the exact place, so it would miss tract issues.
// undefined while loading; null when no area is chosen.
function useAreaIssueIds(area: string | null) {
  const [state, setState] = useState<{ area: string; ids?: Set<string>; error?: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!area) return
    const controller = new AbortController()
    api.request<{ items: Ranked[] }>(`/for-you?${new URLSearchParams({ area })}`, { signal: controller.signal })
      .then(r => { if (!controller.signal.aborted) setState({ area, ids: new Set(r.items.filter(i => i.area_match).map(i => i.issue_id)) }) })
      .catch(e => { if (!controller.signal.aborted) setState({ area, error: errorMessage(e) }) })
    return () => controller.abort()
  }, [area, attempt])
  const current = area && state?.area === area ? state : null
  return { ids: area ? current?.ids : null, error: current?.error, retry: () => { setState(null); setAttempt(n => n + 1) } }
}

/** Community issues: topic tiles, live keyword search, an area filter and an interests toggle, all kept in the URL. */
export default function IssuesPage({ onOpenAuth = () => {} }: { onOpenAuth?: OpenAuth }) {
  useDocumentTitle('Issues')
  const auth = useAuth()
  const [params, setParams] = useSearchParams()
  const topicParam = params.get('topic')
  const topic = isTopic(topicParam) ? topicParam : ALL
  const q = (params.get('q') ?? '').slice(0, 120)
  const matched = params.get('matched') === '1'
  const areaParam = params.get('area') ?? ''
  const area = COUNTY.test(areaParam) && indianaCounties[areaParam] ? areaParam : null
  const areaIssues = useAreaIssueIds(area)
  // Same rule as before: fewer than two letters is not a search.
  const query = q.trim().length >= MIN_QUERY ? q.trim() : ''
  const token = auth.session?.access_token && auth.profileStatus === 'ready' ? auth.session.access_token : null

  // Filters always REPLACE the current history entry: one Back leaves the page, however many filters
  // were changed. The URL still holds them, so shared links and refreshes restore the same view.
  const set = useCallback((change: { topic?: string; q?: string; matched?: boolean; area?: string | null }) => {
    setParams(old => {
      const next = new URLSearchParams(old)
      const put = (key: string, value: string | null) => { if (value) next.set(key, value); else next.delete(key) }
      if (change.topic !== undefined) put('topic', change.topic === ALL ? null : change.topic)
      if (change.q !== undefined) put('q', change.q)
      if (change.matched !== undefined) put('matched', change.matched ? '1' : null)
      if (change.area !== undefined) put('area', change.area)
      return next
    }, { replace: true })
  }, [setParams])

  // The input is local so typing stays instant; the URL follows 300ms after the last keystroke.
  const [draft, setDraft] = useState(q)
  const pushed = useRef(q)
  useEffect(() => { if (q !== pushed.current) { pushed.current = q; setDraft(q) } }, [q]) // Clear, or a new URL
  useEffect(() => {
    if (draft === pushed.current) return
    const timer = window.setTimeout(() => { pushed.current = draft; set({ q: draft }) }, DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [draft, set])

  // An unknown ?area= is ignored and removed from the URL.
  useEffect(() => { if (areaParam && !area) set({ area: null }) }, [areaParam, area, set])

  const active = topic !== ALL || !!q || matched || !!area
  const filters = { topic, query, area, areaIds: areaIssues.ids }
  const clear = () => { pushed.current = ''; setDraft(''); setParams({}, { replace: true }) }
  // Signed out it only opens the sign-in drawer; the filter turns on once they click again signed in.
  const toggleMatched = () => { if (auth.loading) return; if (!auth.session) onOpenAuth('login'); else set({ matched: !matched }) }

  return (
    <main className="workspace issues-page" id="main-content">
      <header className="iss-header">
        <h1 className="script-heading iss-script"><span className="script-line">What matters to</span> <span className="script-line script-line-indent">your community?</span></h1>
        <p className="iss-intro">Pick a topic or search to find an issue, then read the facts or join the conversation.</p>
      </header>

      <section className="iss-panel" aria-labelledby="iss-panel-title">
        <h2 id="iss-panel-title" className="iss-sr-only">Find an issue</h2>
        <TopicTiles value={topic} areaIds={areaIssues.ids} onChange={id => set({ topic: id })} />
        <form className="iss-search" role="search" onSubmit={e => { e.preventDefault(); pushed.current = draft; set({ q: draft }) }}>
          <label htmlFor="iss-q" className="iss-sr-only">Search community issues</label>
          <SearchIcon className="iss-search-icon" aria-hidden="true" />
          <input id="iss-q" type="search" maxLength={120} autoComplete="off" placeholder="Or search by keyword…" value={draft} onChange={e => setDraft(e.target.value)} />
          {draft && <button type="button" className="iss-search-clear" aria-label="Clear search" onClick={() => { pushed.current = ''; setDraft(''); set({ q: '' }) }}><CloseIcon fontSize="small" /></button>}
        </form>
        <div className="iss-panel-foot">
          <label className="iss-area">
            <PlaceOutlinedIcon fontSize="small" aria-hidden="true" />
            <span className="iss-sr-only">Filter by area</span>
            <select value={area ?? ''} onChange={e => set({ area: e.target.value || null })}>
              <option value="">All areas</option>
              {COUNTIES.map(([geoid, name]) => <option key={geoid} value={geoid}>{name}</option>)}
            </select>
          </label>
          <button type="button" className={`iss-matched${matched && auth.session ? ' is-on' : ''}`} aria-pressed={matched && !!auth.session} onClick={toggleMatched}>
            <AutoAwesomeIcon fontSize="small" aria-hidden="true" />Matched to your interests
          </button>
        </div>
      </section>

      {areaIssues.error && <ErrorBox message={areaIssues.error} onRetry={areaIssues.retry} />}
      {!areaIssues.error && (matched && !auth.session && !auth.loading
        ? <><p className="iss-note">Log in to see issues matched to your interests. <button type="button" className="iss-link" onClick={() => onOpenAuth('login')}>Log in</button></p><BrowseResults {...filters} active={active} onClear={clear} /></>
        : matched && !token
          ? <p className="iss-note">{auth.loading || auth.profileStatus === 'loading' ? 'Checking your account…' : <>Set up your profile to see matched issues. <Link className="iss-link" to="/account">Go to your account</Link></>}</p>
          : matched && token
            ? <MatchedResults {...filters} token={token} onClear={clear} onExpire={auth.expire} />
            : <BrowseResults {...filters} active={active} onClear={clear} />)}

      <PublishIssue />
    </main>
  )
}

/** Ids of every published issue in a topic (all topics for ALL), read page by page. */
async function topicIssueIds(topic: string, signal: AbortSignal) {
  const ids: string[] = []
  let after = ''
  do {
    const page = await api.list<Issue>('/issues', { category: topic === ALL ? undefined : topic, after, limit: 100 }, { signal })
    ids.push(...page.items.map(issue => issue.issue_id))
    after = page.next ?? ''
  } while (after)
  return ids
}

/** One row of topic tiles (2×2 on phones) with the number of published issues in each (within the area, if one is chosen). */
function TopicTiles({ value, areaIds, onChange }: { value: string; areaIds: Set<string> | null | undefined; onChange: (topic: string) => void }) {
  const [ids, setIds] = useState<Record<string, string[]>>({})
  useEffect(() => {
    const controller = new AbortController()
    for (const tile of TOPIC_TILES) {
      topicIssueIds(tile.id, controller.signal)
        .then(list => { if (!controller.signal.aborted) setIds(old => ({ ...old, [tile.id]: list })) })
        .catch(() => {})
    }
    return () => controller.abort()
  }, [])
  const counts = Object.fromEntries(Object.entries(ids).flatMap(([id, list]) =>
    areaIds === undefined ? [] : [[id, areaIds ? list.filter(issue => areaIds.has(issue)).length : list.length]]))
  return (
    <div className="iss-tiles" role="group" aria-label="Filter by topic">
      {TOPIC_TILES.map(({ Icon, ...tile }, index) => {
        const on = value === tile.id
        const count = counts[tile.id]
        return (
          <button key={tile.id} type="button" className={`iss-tile${on ? ' is-on' : ''}`} aria-pressed={on}
            style={{ ...topicStyle(tile), '--i': index } as CSSProperties} onClick={() => onChange(tile.id)}>
            <Icon className="iss-tile-icon" aria-hidden="true" />
            <span className="iss-tile-name">{tile.label}</span>
            <span className="iss-tile-count">{count === undefined ? ' ' : `${count} ${count === 1 ? 'issue' : 'issues'}`}</span>
          </button>
        )
      })}
    </div>
  )
}

const topicWord = (topic: string) => topicTile(topic)?.label.toLowerCase()

const inArea = (area: string | null) => area ? ` in ${indianaCounties[area]}` : ''

function ResultsLine({ count, more, topic, query, area, matched, active, onClear }: { count: number; more: boolean; topic: string; query: string; area: string | null; matched?: boolean; active: boolean; onClear: () => void }) {
  const word = topicWord(topic)
  const noun = count === 1 ? 'issue' : 'issues'
  return (
    <p className="iss-results-line" role="status">
      Showing {count}{more ? '+' : ''} {word ? `${word} ` : ''}{noun}{inArea(area)}{query ? ` matching “${query}”` : ''}{matched ? ' matched to your interests' : ''}
      {active && <> · <button type="button" className="iss-link" onClick={onClear}>Clear filters</button></>}
    </p>
  )
}

function Empty({ topic, query, area, matched, onClear }: { topic: string; query: string; area: string | null; matched?: boolean; onClear: () => void }) {
  const word = topicWord(topic)
  const what = `No ${word ? `${word} ` : ''}issues${inArea(area)}${matched ? ' matched to your interests' : ''}`
  const other = area ? 'another topic or area' : 'another topic'
  return (
    <div className="iss-empty">
      <p>{query ? <>{what} match “{query}”. Try {other} or clear the search.</> : <>{what} yet. Try {other}.</>}</p>
      <button type="button" className="iss-button-secondary" onClick={onClear}>Clear filters</button>
    </div>
  )
}

// Cards fade up with a stagger on the first results; after a filter change the new grid only crossfades in.
function Grid({ items, details, topic, filterKey, first }: { items: Issue[]; details?: Record<string, IssueDetail>; topic: string; filterKey: string; first: boolean }) {
  return (
    <div key={filterKey} className={`iss-grid${first ? ' is-first' : ''}`}>
      {items.map((issue, index) => <IssueCard key={issue.issue_id} issue={issue} detail={details?.[issue.issue_id]} topicHint={topic === ALL ? undefined : topic} index={index} />)}
    </div>
  )
}

const Skeleton = () => (
  <div className="iss-grid" aria-label="Loading issues" aria-busy="true">
    {[0, 1, 2, 3].map(i => <div key={i} className="iss-card iss-skeleton"><span /><span /><span /></div>)}
  </div>
)

const ErrorBox = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div className="iss-error" role="alert"><p>{message}</p><button type="button" className="iss-button-secondary" onClick={onRetry}>Retry</button></div>
)

/** Published issues from /issues, narrowed by category (topic) and q, 20 per page. */
type Filters = { topic: string; query: string; area: string | null; areaIds: Set<string> | null | undefined }

function BrowseResults({ topic, query, area, areaIds, active, onClear }: Filters & { active: boolean; onClear: () => void }) {
  const category = topic === ALL ? undefined : topic
  const load = useCallback((after: string, signal: AbortSignal) => api.issues(query, after, signal, category), [query, category])
  const rows = usePaged(`${topic}|${query}`, load)
  const key = `${topic}|${query}|${area ?? ''}`
  const [firstKey] = useState(key)
  // With an area chosen, read every page before filtering, so the count and empty state are complete.
  // A failed page stops here (no automatic retry loop); Retry starts again from the first page.
  const { next, loading, error, more } = rows
  useEffect(() => { if (areaIds && next && !loading && !error) more() }, [areaIds, next, loading, error]) // eslint-disable-line react-hooks/exhaustive-deps
  const items = areaIds ? rows.items.filter(issue => areaIds.has(issue.issue_id)) : rows.items
  const first = !rows.error && ((rows.loading && rows.items.length === 0) || areaIds === undefined || (!!areaIds && !!rows.next))
  return (
    <section className="iss-results" aria-label="Published issues" aria-busy={rows.loading}>
      {first && <Skeleton />}
      {rows.error && <ErrorBox message={rows.error} onRetry={rows.retry} />}
      {!first && !rows.error && <>
        {items.length > 0 && <ResultsLine count={items.length} more={!!rows.next} topic={topic} query={query} area={area} active={active} onClear={onClear} />}
        {items.length === 0 && (active
          ? <Empty topic={topic} query={query} area={area} onClear={onClear} />
          : <div className="iss-empty"><p>No community issues have been published yet. <Link className="iss-link" to="/evidence">Explore community facts →</Link></p></div>)}
        <Grid items={items} topic={topic} filterKey={key} first={key === firstKey} />
        {rows.next && <button type="button" className="iss-button-secondary iss-more" onClick={rows.more} disabled={rows.loading}>Load more issues</button>}
      </>}
    </section>
  )
}

type Matched = { items: Issue[]; details: Record<string, IssueDetail>; noInterests: boolean }

/** The For You ranking (/me/recommendations): issues scoring above 0, in rank order, filtered here by topic and keyword. */
function MatchedResults({ token, topic, query, area, areaIds, onClear, onExpire }: Filters & { token: string; onClear: () => void; onExpire: () => void }) {
  const [state, setState] = useState<{ value?: Matched; error?: string }>({})
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    async function load(): Promise<Matched> {
      const ranking = await api.request<{ items: (Ranked & Issue)[]; fallback: boolean }>('/me/recommendations', { token, signal: controller.signal })
      const ranked = ranking.items.filter(item => item.score > 0)
      // One issue that fails to load is left out rather than failing the whole list.
      const settled = await Promise.allSettled(ranked.map(item => api.issue(item.issue_id, controller.signal)))
      const details = settled.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])
      // If none could be loaded (e.g. offline), that's an error to retry, not "no matches".
      const failed = settled.find(result => result.status === 'rejected')
      if (ranked.length > 0 && details.length === 0 && failed) throw failed.reason
      return { items: ranked.filter(item => details.some(d => d.issue_id === item.issue_id)), details: Object.fromEntries(details.map(d => [d.issue_id, d])), noInterests: ranking.fallback }
    }
    load()
      .then(value => { if (!controller.signal.aborted) setState({ value }) })
      .catch(e => {
        if (controller.signal.aborted) return
        setState({ error: errorMessage(e) })
        if (e instanceof ApiError && e.status === 401) onExpire()
      })
    return () => controller.abort()
  }, [token, attempt]) // eslint-disable-line react-hooks/exhaustive-deps

  const key = `${topic}|${query}|${area ?? ''}`
  const [firstKey] = useState(key)
  const value = areaIds === undefined ? undefined : state.value
  const needle = query.toLowerCase()
  const shown = value?.items.filter(item =>
    (!areaIds || areaIds.has(item.issue_id)) &&
    (topic === ALL || value.details[item.issue_id]?.categories.some(c => c.category_id === topic)) &&
    (!needle || `${item.title} ${item.description ?? ''}`.toLowerCase().includes(needle))) ?? []
  return (
    <section className="iss-results" aria-label="Issues matched to your interests" aria-busy={!value && !state.error}>
      {!value && !state.error && <Skeleton />}
      {state.error && <ErrorBox message={state.error} onRetry={() => { setState({}); setAttempt(n => n + 1) }} />}
      {value?.noInterests && <p className="iss-note">You haven&apos;t chosen any interests yet. <Link className="iss-link" to="/for-you">Choose them on For You</Link></p>}
      {value && !value.noInterests && <>
        {shown.length > 0 && <ResultsLine count={shown.length} more={false} topic={topic} query={query} area={area} matched active onClear={onClear} />}
        {shown.length === 0 && <Empty topic={topic} query={query} area={area} matched onClear={onClear} />}
        <Grid items={shown} details={value.details} topic={topic} filterKey={key} first={key === firstKey} />
      </>}
    </section>
  )
}
