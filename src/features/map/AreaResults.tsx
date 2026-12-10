import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { Skeleton } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../../api/client'
import type { Comment } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import type { Ranked } from '../../pages/ForYou'
import { indianaCounties } from '../indianaCounties'
import { topicLabels } from '../labels'
import { formatMeasure } from '../numbers'

type Insight = { topic: keyof typeof topicLabels; score?: number; reason?: string }
type Comparison = { result: { label: string; value: string | null; unit: string; peer_median?: number | null; midrank_percentile: string | null } | null; reason: string | null }
type AreaData = { issues: Ranked[]; insights: Insight[]; comparisons: Comparison[] }
type Preferences = { area: string | null; topics: string[] }

const SCORED_TOPICS = ['housing', 'health'] as const
const MEASURES = ['HOUSINSECU', 'MHLTH'] as const
const TOP_COUNT = 2
const COMMENT_PAGES = 5
const RECENT_DAYS = 30

async function loadArea(county: string, signal: AbortSignal): Promise<AreaData> {
  const topics = new URLSearchParams({ area: county }); for (const topic of SCORED_TOPICS) topics.append('topic', topic)
  const [ranking, insights, ...comparisons] = await Promise.all([
    api.request<{ items: Ranked[] }>(`/for-you?${new URLSearchParams({ area: county })}`, { signal }),
    api.request<{ items: Insight[] }>(`/insights?${topics}`, { signal }),
    ...MEASURES.map(measure => api.request<Comparison>(`/relates?${new URLSearchParams({ area: county, measure })}`, { signal })),
  ])
  // The ranking lists every published issue; area_match marks the ones that belong to this area, in ranked order.
  return { issues: ranking.items.filter(issue => issue.area_match), insights: insights.items, comparisons }
}

/** What Agora has for one Indiana county. Signed-out visitors see the data; discussion activity needs an account. */
export function AreaResults({ county, onChange, onOpenAuth }: { county: string; onChange: () => void; onOpenAuth: (mode: 'login' | 'signup') => void }) {
  const auth = useAuth()
  const token = auth.session?.access_token ?? null
  const [record, setRecord] = useState<{ county: string; data?: AreaData; error?: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [showAll, setShowAll] = useState(false)
  const [topicsById, setTopicsById] = useState<Record<string, string[]>>({})
  const title = useRef<HTMLHeadingElement>(null)
  // The ZIP form that had focus is gone, so move focus to the area's name.
  useEffect(() => { title.current?.focus() }, [county])

  useEffect(() => {
    const controller = new AbortController()
    loadArea(county, controller.signal)
      .then(data => { if (!controller.signal.aborted) setRecord({ county, data }) })
      .catch(error => { if (!controller.signal.aborted) setRecord({ county, error: errorMessage(error) }) })
    return () => controller.abort()
  }, [county, attempt])

  const current = record?.county === county ? record : null
  const issues = current?.data?.issues

  // Topic tags come from each issue's detail; a failed lookup just leaves the tag off.
  useEffect(() => {
    if (!issues?.length) return
    const controller = new AbortController()
    for (const issue of issues.slice(0, 20)) {
      api.issue(issue.issue_id, controller.signal)
        .then(detail => { if (!controller.signal.aborted) setTopicsById(previous => ({ ...previous, [issue.issue_id]: detail.categories.map(category => category.name) })) })
        .catch(() => {})
    }
    return () => controller.abort()
  }, [issues])

  const name = indianaCounties[county] ?? county
  return (
    <div className="area-results" aria-busy={!current}>
      <div className="area-results-head">
        <h3 ref={title} className="area-results-title" tabIndex={-1}>{name}</h3>
        <button className="link-button" type="button" onClick={onChange}>Change</button>
      </div>

      {!current && <div className="area-skeleton" aria-label="Loading your area">
        <Skeleton variant="rounded" height={64} /><Skeleton variant="text" width="80%" /><Skeleton variant="text" width="65%" /><Skeleton variant="rounded" height={48} />
      </div>}

      {current?.error && <div className="area-error" role="alert">
        <p>{current.error}</p>
        <button className="map-button-secondary" type="button" onClick={() => { setRecord(null); setAttempt(value => value + 1) }}>Retry</button>
      </div>}

      {current?.data && <>
        <section className="area-block" aria-labelledby="area-priority">
          <h4 id="area-priority">Priority score</h4>
          <ul className="area-scores">
            {current.data.insights.filter(item => item.score != null).map(item => (
              <li key={item.topic}><span className="area-score">{Math.round(item.score as number)}</span><span>{topicLabels[item.topic]}</span></li>
            ))}
          </ul>
          <p className="area-note">Out of 100: how much each topic stands out in {name} compared with Indiana&apos;s other counties, allowing for uncertainty. Road safety has no comparable score yet.</p>
        </section>

        <section className="area-block" aria-labelledby="area-issues">
          <h4 id="area-issues">Top issues in your area</h4>
          {current.data.issues.length === 0
            ? <p className="area-empty">No issues have been published for this area yet. <Link to="/issues">Browse issues across Indiana.</Link></p>
            : <>
                <p className="area-note">{current.data.issues.length} published {current.data.issues.length === 1 ? 'issue' : 'issues'} for this area</p>
                <ol className="area-issues">
                  {(showAll ? current.data.issues : current.data.issues.slice(0, TOP_COUNT)).map(issue => (
                    <li key={issue.issue_id}>
                      <Link to={`/issues/${encodeURIComponent(issue.issue_id)}`}>{issue.title}</Link>
                      {topicsById[issue.issue_id]?.map(topic => <span key={topic} className="area-topic">{topic}</span>)}
                    </li>
                  ))}
                </ol>
                {current.data.issues.length > TOP_COUNT && !showAll && <button className="link-button" type="button" onClick={() => setShowAll(true)}>Show all {current.data.issues.length} issues</button>}
              </>}
        </section>

        <section className="area-block" aria-labelledby="area-compare">
          <h4 id="area-compare">Compared with other Indiana counties</h4>
          <ul className="area-compare">
            {current.data.comparisons.map((comparison, index) => <li key={MEASURES[index]}>{comparisonLine(comparison)}</li>)}
          </ul>
        </section>

        {token
          ? <><CommentActivity county={county} issues={current.data.issues} /><SaveArea county={county} token={token} /></>
          : <LockedPreview county={county} onOpenAuth={onOpenAuth} />}
      </>}
    </div>
  )
}

function comparisonLine({ result, reason }: Comparison) {
  if (!result || result.value === null) return reason ?? 'No comparison is available for this measure.'
  const median = result.peer_median != null ? ` · county median ${formatMeasure(result.peer_median, result.unit)}` : ''
  const rank = result.midrank_percentile !== null ? ` · higher than about ${Math.round(Number(result.midrank_percentile))}% of counties` : ''
  return <><strong>{result.label.replace(/ among adults$/, '')}:</strong> {formatMeasure(result.value, result.unit)} here{median}{rank}</>
}

/** Signed-out view of the discussion area. Placeholders only: no real data sits behind the blur. */
function LockedPreview({ county, onOpenAuth }: { county: string; onOpenAuth: (mode: 'login' | 'signup') => void }) {
  return (
    <section className="area-block area-locked" aria-labelledby="area-locked-title">
      <h4 id="area-locked-title">Conversation</h4>
      <div className="area-locked-rows" aria-hidden="true">
        {[78, 62, 70].map(width => <div key={width} className="area-locked-row"><span style={{ width: `${width}%` }} /><span style={{ width: '24%' }} /></div>)}
      </div>
      <div className="area-locked-message">
        <LockOutlinedIcon className="area-lock-icon" aria-hidden="true" />
        <p>Log in to see what people in your area are discussing, save your area and join the conversation.</p>
        <div className="area-actions">
          <button className="map-button" type="button" onClick={() => onOpenAuth('login')}>Log in</button>
          <button className="map-button-secondary" type="button" onClick={() => onOpenAuth('signup')}>Sign up</button>
        </div>
        <JoinConversation county={county} secondary />
      </div>
    </section>
  )
}

type Activity = { issue_id: string; title: string; total: number; recent: number }

/** Comment counts for the area's issues. Only counts are shown, never names or comment text. */
function CommentActivity({ county, issues }: { county: string; issues: Ranked[] }) {
  const [activity, setActivity] = useState<{ items?: Activity[]; error?: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const since = Date.now() - RECENT_DAYS * 86400000
    const count = async (issue: Ranked): Promise<Activity> => {
      let total = 0, recent = 0, after = ''
      for (let page = 0; page < COMMENT_PAGES; page++) {
        const result = await api.list<Comment>(`/issues/${encodeURIComponent(issue.issue_id)}/comments`, { after, limit: 100 }, { signal: controller.signal })
        total += result.items.length
        recent += result.items.filter(comment => Date.parse(comment.created_at) >= since).length
        if (!result.next) break
        after = result.next
      }
      return { issue_id: issue.issue_id, title: issue.title, total, recent }
    }
    Promise.all(issues.map(count))
      .then(items => { if (!controller.signal.aborted) setActivity({ items }) })
      .catch(error => { if (!controller.signal.aborted) setActivity({ error: errorMessage(error) }) })
    return () => controller.abort()
  }, [issues, attempt])

  const total = activity?.items?.reduce((sum, item) => sum + item.total, 0) ?? 0
  const recent = activity?.items?.reduce((sum, item) => sum + item.recent, 0) ?? 0
  return (
    <section className="area-block" aria-labelledby="area-activity">
      <h4 id="area-activity">Conversation</h4>
      {!activity && <><Skeleton variant="text" width="70%" /><Skeleton variant="text" width="55%" /></>}
      {activity?.error && <div className="area-error" role="alert"><p>{activity.error}</p><button className="map-button-secondary" type="button" onClick={() => { setActivity(null); setAttempt(value => value + 1) }}>Retry</button></div>}
      {activity?.items && (total === 0
        ? <p className="area-note">No comments yet on this area&apos;s issues. Open an issue to start the conversation.</p>
        : <>
            <p className="area-note">{total} {total === 1 ? 'comment' : 'comments'} on this area&apos;s issues, {recent} in the last {RECENT_DAYS} days</p>
            <ul className="area-activity">
              {activity.items.filter(item => item.total > 0).map(item => (
                <li key={item.issue_id}><Link to={`/issues/${encodeURIComponent(item.issue_id)}`}>{item.title}</Link> <span>{item.total} {item.total === 1 ? 'comment' : 'comments'}</span></li>
              ))}
            </ul>
          </>)}
      {activity?.items && <JoinConversation county={county} />}
    </section>
  )
}

/** Link to the area's Conversation page. Secondary under Log in / Sign up, so the card keeps one primary button. */
function JoinConversation({ county, secondary = false }: { county: string; secondary?: boolean }) {
  return <div className="area-actions"><Link className={`${secondary ? 'map-button-secondary' : 'map-button'} area-join`} to={`/conversation?${new URLSearchParams({ area: county })}`}>Join the conversation</Link></div>
}

/** "Save as my area" through the existing saved-preferences routes, keeping the topics already saved. */
function SaveArea({ county, token }: { county: string; token: string }) {
  const [saved, setSaved] = useState<Preferences | null>(null)
  const [state, setState] = useState<{ pending?: boolean; message?: string; error?: string }>({})
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api.request<Preferences>('/me/preferences', { token, signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) { setSaved(value); setState({}) } })
      .catch(error => { if (!controller.signal.aborted) setState({ error: errorMessage(error) }) })
    return () => controller.abort()
  }, [token, attempt])

  async function save() {
    if (!saved) return
    setState({ pending: true })
    try {
      const updated = await api.request<Preferences>('/me/preferences', { token }, 'PUT', { area: county, topics: saved.topics })
      setSaved(updated)
      setState({ message: 'Saved as your area. You will find it on For You.' })
    } catch (error) {
      setState({ error: errorMessage(error) })
    }
  }

  const isSaved = saved?.area === county
  return (
    <div className="area-save">
      {state.error && <div className="area-error" role="alert"><p>{state.error}</p>{!saved && <button className="map-button-secondary" type="button" onClick={() => setAttempt(value => value + 1)}>Retry</button>}</div>}
      {isSaved && !state.message
        ? <p className="area-note">This is your saved area. <Link to="/for-you">Go to For You</Link></p>
        : <button className="map-button" type="button" disabled={!saved || state.pending || isSaved} onClick={() => void save()}>{state.pending ? 'Saving…' : 'Save as my area'}</button>}
      {state.message && <p className="area-note" role="status">{state.message}</p>}
    </div>
  )
}
