import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, ApiError, errorMessage } from '../api/client'
import type { Comment } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { Reveal } from '../components/Reveal'
import { TOPIC_CHOICES, topicChoice } from '../components/topicChoices'
import { Composer } from '../features/conversation/Composer'
import { loadAreaIssues, loadIssueComments, type AreaIssue, type LocalComment } from '../features/conversation/data'
import { ThreadCard } from '../features/conversation/ThreadCard'
import { AreaPicker } from '../features/foryou/AreaPicker'
import { SectionError } from '../features/foryou/states'
import { indianaCounties } from '../features/indianaCounties'
import { areaName } from '../features/labels'
import './forYou.css'
import './conversation.css'

const AREA = /^18\d{3}(\d{6})?$/
const ALL = 'all'
type OpenAuth = (mode: 'login' | 'signup') => void

/** /conversation?area=<county or tract>. Without ?area= it uses the saved area, otherwise asks for one. */
export default function ConversationPage({ onOpenAuth }: { onOpenAuth: OpenAuth }) {
  useDocumentTitle('Conversation')
  const auth = useAuth()
  const [params, setParams] = useSearchParams()
  const requested = params.get('area') ?? ''
  const fromUrl = AREA.test(requested) ? requested : null
  // ?issue=<id> (from an issue card): preselect it and scroll to its discussion.
  const focusIssue = (params.get('issue') ?? '').slice(0, 250) || null
  const token = auth.session?.access_token ?? null
  const writable = !!token && auth.profileStatus === 'ready'
  const [saved, setSaved] = useState<{ identity: string; area: string | null; failed?: boolean } | null>(null)

  // Only needed when the link carries no area: read the signed-in user's saved area.
  useEffect(() => {
    if (fromUrl || !writable || !token) return
    const controller = new AbortController()
    api.request<{ area: string | null }>('/me/preferences', { token, signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setSaved({ identity: auth.identity, area: value.area && AREA.test(value.area) ? value.area : null }) })
      .catch(() => { if (!controller.signal.aborted) setSaved({ identity: auth.identity, area: null, failed: true }) })
    return () => controller.abort()
  }, [fromUrl, writable, token, auth.identity])

  // An issue link without an area: use the county the issue covers.
  const [issueArea, setIssueArea] = useState<{ issue: string; county: string | null } | null>(null)
  useEffect(() => {
    if (fromUrl || !focusIssue) return
    const controller = new AbortController()
    api.issue(focusIssue, controller.signal)
      .then(detail => {
        if (controller.signal.aborted) return
        const geoid = detail.scope[0]?.geography_id.split(':').pop() ?? ''
        const county = AREA.test(geoid) ? geoid.slice(0, 5) : null
        if (county) setParams({ area: county, issue: focusIssue }, { replace: true })
        else setIssueArea({ issue: focusIssue, county: null })
      })
      .catch(() => { if (!controller.signal.aborted) setIssueArea({ issue: focusIssue, county: null }) })
    return () => controller.abort()
  }, [fromUrl, focusIssue, setParams])

  // Picking an area replaces the history entry, so one Back leaves the page.
  const choose = (value: string | null) => { if (value) setParams({ area: value }, { replace: true }) }
  const savedArea = saved?.identity === auth.identity ? saved : null
  const resolvingIssue = !fromUrl && !!focusIssue && issueArea?.issue !== focusIssue
  const waiting = resolvingIssue || !fromUrl && (auth.loading || (!!token && auth.profileStatus === 'loading') || (writable && !savedArea))
  const area = fromUrl ?? savedArea?.area ?? null

  if (waiting) return <main id="main-content" className="workspace conversation-page"><div className="fy-card fy-skeleton" aria-label="Loading your area" aria-busy="true"><span /><span /></div></main>
  if (!area) return (
    <main id="main-content" className="workspace conversation-page">
      <header className="cv-header"><h1>Join the conversation</h1><p className="fy-note">Choose a county to see what people there are discussing.</p></header>
      {savedArea?.failed && <p className="fy-note" role="status">We couldn&apos;t load your saved area. Choose a county below.</p>}
      <div className="fy-card cv-picker"><AreaPicker area={null} onChange={choose} disabled={false} countyOnly label="County" /></div>
    </main>
  )
  return <AreaConversation key={`${area}:${auth.identity}:${writable}`} area={area} focusIssue={focusIssue} token={writable ? token : null} onChooseArea={choose} onOpenAuth={onOpenAuth} />
}

function AreaConversation({ area, focusIssue, token, onChooseArea, onOpenAuth }: { area: string; focusIssue: string | null; token: string | null; onChooseArea: (area: string | null) => void; onOpenAuth: OpenAuth }) {
  const auth = useAuth()
  const [issues, setIssues] = useState<{ items?: AreaIssue[]; error?: string }>({})
  const [issueAttempt, setIssueAttempt] = useState(0)
  const [threads, setThreads] = useState<{ byIssue?: Record<string, LocalComment[]>; error?: string }>({})
  const [threadAttempt, setThreadAttempt] = useState(0)
  const [topic, setTopic] = useState<string>(ALL)
  const [picking, setPicking] = useState(false)
  const name = indianaCounties[area.slice(0, 5)] ? areaName(area) : 'this area'

  useEffect(() => {
    const controller = new AbortController()
    loadAreaIssues(area, controller.signal)
      .then(items => { if (!controller.signal.aborted) setIssues({ items }) })
      .catch(e => { if (!controller.signal.aborted) setIssues({ error: errorMessage(e) }) })
    return () => controller.abort()
  }, [area, issueAttempt])

  const issueList = issues.items
  useEffect(() => {
    if (!issueList) return
    const controller = new AbortController()
    Promise.all(issueList.map(async issue => [issue.issue_id, await loadIssueComments(issue.issue_id, token, controller.signal)] as const))
      .then(entries => { if (!controller.signal.aborted) setThreads({ byIssue: Object.fromEntries(entries) }) })
      .catch(e => {
        if (controller.signal.aborted) return
        setThreads({ error: errorMessage(e) })
        if (e instanceof ApiError && e.status === 401) auth.expire()
      })
    return () => controller.abort()
  }, [issueList, token, threadAttempt]) // eslint-disable-line react-hooks/exhaustive-deps

  const threadsRef = useRef(threads)
  useEffect(() => { threadsRef.current = threads }, [threads])
  const reloadThreads = () => { setThreads({}); setThreadAttempt(n => n + 1) }
  const update = (issueId: string, change: (rows: LocalComment[]) => LocalComment[]) =>
    setThreads(old => old.byIssue ? { byIssue: { ...old.byIssue, [issueId]: change(old.byIssue[issueId] ?? []) } } : old)
  const findIssue = (commentId: string) => Object.entries(threads.byIssue ?? {}).find(([, rows]) => rows.some(row => row.comment_id === commentId))?.[0]

  // Shows the comment at once, then swaps in the server's copy. On failure the placeholder goes
  // and the composer keeps the text for Retry.
  async function post(issueId: string, body: string, key: string) {
    if (!token) return
    const temp: LocalComment = { comment_id: `pending:${key}`, issue_id: issueId, body, created_at: new Date().toISOString(), revision: 0, author_display_name: auth.profile?.display_name ?? 'You', is_owner: true, pending: true }
    update(issueId, rows => [temp, ...rows.filter(row => row.comment_id !== temp.comment_id)])
    try {
      const created = await api.createComment(issueId, body, key, { token })
      const { replayed: _replayed, ...row } = created
      update(issueId, rows => [{ ...row, is_owner: true }, ...rows.filter(r => r.comment_id !== temp.comment_id && r.comment_id !== row.comment_id)])
      // If the feed was reloaded while posting, the placeholder is gone: load again so the saved comment shows.
      if (!threadsRef.current.byIssue) reloadThreads()
    } catch (e) {
      update(issueId, rows => rows.filter(row => row.comment_id !== temp.comment_id))
      if (e instanceof ApiError && e.status === 401) auth.expire()
      throw e
    }
  }
  const saved = (row: Comment) => { const issueId = findIssue(row.comment_id); if (issueId) update(issueId, rows => rows.map(r => r.comment_id === row.comment_id ? { ...r, ...row } : r)) }
  const deleted = (id: string) => { const issueId = findIssue(id); if (issueId) update(issueId, rows => rows.filter(r => r.comment_id !== id)) }

  const active = useMemo(() => {
    if (!issueList || !threads.byIssue) return null
    const latest = (id: string) => Date.parse(threads.byIssue?.[id]?.[0]?.created_at ?? '') || 0
    return issueList.filter(issue => (threads.byIssue?.[issue.issue_id]?.length ?? 0) > 0).sort((a, b) => latest(b.issue_id) - latest(a.issue_id))
  }, [issueList, threads.byIssue])
  // Once the feed is in, bring the linked issue's discussion (or the composer, if it has none) into view.
  const scrolledTo = useRef<string | null>(null)
  useEffect(() => {
    if (!focusIssue || !active || scrolledTo.current === focusIssue) return
    scrolledTo.current = focusIssue
    const target = document.getElementById(`thread-${focusIssue}`)?.closest('article') ?? document.getElementById('cv-compose-title')
    const smooth = window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches
    target?.scrollIntoView?.({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
  }, [focusIssue, active])

  const shown = active?.filter(issue => topic === ALL || issue.topic === topic) ?? null
  const noIssues = issueList?.length === 0
  const empty = active !== null && active.length === 0 && !noIssues

  const access = token ? 'ready' : !auth.available ? 'unavailable' : !auth.session ? 'signed-out' : auth.profileStatus === 'loading' ? 'checking' : 'no-profile'

  return (
    <main id="main-content" className="workspace conversation-page">
      <Reveal>
        <header className="cv-header">
          <h1>Conversation in {name}</h1>
          <p className="fy-note">
            What people are saying about the published issues here.{' '}
            <button type="button" className="fy-link-button" aria-expanded={picking} onClick={() => setPicking(value => !value)}>Change area</button>
          </p>
          {picking && <div className="cv-picker"><AreaPicker area={area.slice(0, 5)} onChange={value => { setPicking(false); onChooseArea(value) }} disabled={false} countyOnly label="County" /></div>}
          <TopicFilter value={topic} onChange={setTopic} />
        </header>
      </Reveal>

      <div className="cv-layout">
        <div className="cv-main">
          <Reveal>
            <Composer access={access} initialIssue={focusIssue} issues={issues.items ?? null} issuesError={!!issues.error} feedReady={!!threads.byIssue} highlighted={empty} onPost={post} onOpenAuth={onOpenAuth} />
          </Reveal>

          <section className="cv-feed" aria-labelledby="cv-feed-title" aria-busy={!active && !threads.error && !issues.error}>
            <h2 id="cv-feed-title" className="cv-sr-only">Discussions</h2>
            {issues.error && <SectionError message={issues.error} onRetry={() => { setIssues({}); setThreads({}); setIssueAttempt(n => n + 1) }} />}
            {!issues.error && threads.error && <SectionError message={threads.error} onRetry={reloadThreads} />}
            {!issues.error && !threads.error && !active && <FeedSkeleton />}
            {empty && <p className="cv-empty">No one has started a conversation here yet. Be the first.</p>}
            {noIssues && <p className="cv-empty">No issues have been published for this area yet, so there&apos;s nothing to discuss here. <Link className="fy-link" to="/issues">Browse all issues</Link></p>}
            {shown && !empty && !noIssues && shown.length === 0 && <p className="cv-empty">No conversations about {topicChoice(topic)?.label.toLowerCase()} here yet.</p>}
            {shown?.map(issue => (
              <Reveal key={issue.issue_id}>
                <ThreadCard issue={issue} focused={issue.issue_id === focusIssue} comments={threads.byIssue?.[issue.issue_id] ?? []} token={token ?? undefined}
                  onSaved={saved} onDeleted={deleted} onReload={reloadThreads} onExpire={auth.expire} />
              </Reveal>
            ))}
          </section>
        </div>

        <aside className="cv-side" aria-label="About this conversation">
          <Reveal>
            <section className="fy-card cv-side-card" aria-labelledby="cv-guidelines">
              <h2 id="cv-guidelines">Community guidelines</h2>
              <ul>
                <li>Be respectful.</li>
                <li>Stay on the issue.</li>
                <li>Share local knowledge or sources.</li>
                <li>Don&apos;t post personal information about anyone.</li>
              </ul>
            </section>
          </Reveal>
          <Reveal>
            <section className="fy-card cv-side-card" aria-labelledby="cv-issues">
              <h2 id="cv-issues">Issues in this area</h2>
              {issues.error && <SectionError message={issues.error} onRetry={() => { setIssues({}); setThreads({}); setIssueAttempt(n => n + 1) }} />}
              {!issues.items && !issues.error && <div className="fy-skeleton" aria-busy="true" aria-label="Loading issues"><span /><span /></div>}
              {issues.items?.length === 0 && <p className="fy-note">No issues have been published for this area yet. <Link className="fy-link" to="/issues">Browse all issues</Link></p>}
              {!!issues.items?.length && <ul className="cv-issue-links">
                {issues.items.map(issue => <li key={issue.issue_id}><Link to={`/issues/${encodeURIComponent(issue.issue_id)}`}>{issue.title}</Link></li>)}
              </ul>}
            </section>
          </Reveal>
        </aside>
      </div>
    </main>
  )
}

/** Single-choice filter in the topic chip style: All, Housing, Health, Road safety. */
function TopicFilter({ value, onChange }: { value: string; onChange: (topic: string) => void }) {
  const options = [{ id: ALL, label: 'All', color: '#1f2937' }, ...TOPIC_CHOICES]
  return (
    <div className="topic-chips cv-filter" role="group" aria-label="Filter by topic">
      {options.map(option => (
        <button key={option.id} type="button" className={`topic-chip${value === option.id ? ' is-on' : ''}`} style={{ '--chip': option.color } as CSSProperties}
          aria-pressed={value === option.id} onClick={() => onChange(option.id)}>{option.label}</button>
      ))}
    </div>
  )
}

const FeedSkeleton = () => (
  <div className="cv-feed-skeleton" aria-label="Loading conversations">
    {[0, 1].map(i => <div key={i} className="fy-card fy-skeleton"><span /><span /><span /></div>)}
  </div>
)
