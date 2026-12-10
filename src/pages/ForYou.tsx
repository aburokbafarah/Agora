import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, errorMessage } from '../api/client'
import type { Issue } from '../api/types'
import { TopicChips } from '../components/TopicChips'
import { topicChoice } from '../components/topicChoices'
import { indianaCounties } from '../features/indianaCounties'
import { IssueCard } from '../features/issues/IssueCard'
import { SectionError } from '../features/foryou/states'

export type Ranked = { issue_id: string; title: string; score: number; topic_match: boolean; area_match: boolean; evidence_match: boolean; support: { evidence_id: string; rationale: string; source_url: string; label: string; start_date: string; end_date: string; value: string | null; unit: string; geoid: string; code: string; period_id: string }[] }

type OpenAuth = (mode: 'login' | 'signup') => void
const COUNTY = /^18\d{3}$/
const COUNTIES = Object.entries(indianaCounties).sort(([, a], [, b]) => a.localeCompare(b))

/**
 * For you, signed out: pick a county and a topic to see matching published issues (the public
 * /for-you ranking), as the same cards the Issues page uses, with a prompt to sign in.
 */
export default function ForYou({ onOpenAuth = () => {}, signedIn = false }: { onOpenAuth?: OpenAuth; signedIn?: boolean }) {
  const [params, setParams] = useSearchParams()
  const areaParam = params.get('area') ?? ''
  const area = COUNTY.test(areaParam) && indianaCounties[areaParam] ? areaParam : ''
  const topic = topicChoice(params.get('topic') ?? '')?.id ?? ''
  const [state, setState] = useState<{ key: string; items?: Ranked[]; error?: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const key = `${area}|${topic}|${attempt}`

  useEffect(() => {
    const controller = new AbortController()
    api.request<{ items?: Ranked[] }>(`/for-you?${new URLSearchParams({ area, topic })}`, { signal: controller.signal })
      .then(r => { if (!controller.signal.aborted) setState({ key, items: r.items ?? [] }) })
      .catch(e => { if (!controller.signal.aborted) setState({ key, error: errorMessage(e) }) })
    return () => controller.abort()
  }, [area, topic, key])

  // Filters replace the URL entry, so one Back leaves the page.
  const set = (next: { area?: string; topic?: string }) => {
    const values = { area, topic, ...next }
    const search = new URLSearchParams()
    if (values.area) search.set('area', values.area)
    if (values.topic) search.set('topic', values.topic)
    setParams(search, { replace: true })
  }

  const current = state?.key === key ? state : null
  // The ranking lists every eligible issue; show the ones about the chosen county and topic.
  const issues = current?.items?.filter(item => (!area || item.area_match) && (!topic || item.topic_match)) ?? []
  const place = area ? indianaCounties[area] : 'Indiana'

  return (
    <main id="main-content" className="workspace for-you-page">
      <header className="fy-header">
        <h1>Here&apos;s what matters in {place}</h1>
      </header>

      <section className="fy-card fy-preview-filters" aria-label="Choose an area and topic">
        <label className="fy-field">County
          <select value={area} onChange={e => set({ area: e.target.value })}>
            <option value="">All Indiana</option>
            {COUNTIES.map(([geoid, name]) => <option key={geoid} value={geoid}>{name}</option>)}
          </select>
        </label>
        <TopicChips label="Filter by topic" value={topic ? [topic] : []} onToggle={id => set({ topic: id === topic ? '' : id })} />
      </section>

      {/* Signed-in people can open this preview too (Explore interests and areas); they don't need the prompt. */}
      {!signedIn && <div className="fy-signin-banner" role="group" aria-label="Sign in">
        <LockOutlinedIcon aria-hidden="true" />
        <p>Sign in to save your area and get issues ranked for you</p>
        <div className="fy-actions">
          <button type="button" className="fy-button" onClick={() => onOpenAuth('login')}>Log in</button>
          <button type="button" className="fy-button-secondary" onClick={() => onOpenAuth('signup')}>Sign up</button>
        </div>
      </div>}

      <section className="fy-section" aria-labelledby="fy-preview-issues" aria-busy={!current}>
        <h2 id="fy-preview-issues">Issues{topic ? ` about ${topicChoice(topic)?.label.toLowerCase()}` : ''}{area ? ` in ${place}` : ' across Indiana'}</h2>
        {!current && <div className="fy-issue-grid" aria-label="Loading issues">{[0, 1].map(i => <div key={i} className="iss-card iss-skeleton"><span /><span /><span /></div>)}</div>}
        {current?.error && <SectionError message={current.error} onRetry={() => setAttempt(n => n + 1)} />}
        {current?.items && issues.length === 0 && (
          <p className="fy-empty">No published issues match yet. Try another county or topic, or <Link to="/issues">browse all issues</Link>.</p>
        )}
        {issues.length > 0 && (
          <div className="fy-issue-grid">
            {issues.map((item, index) => <IssueCard key={item.issue_id} issue={item as unknown as Issue} index={index} topicHint={topic || undefined} />)}
          </div>
        )}
      </section>
    </main>
  )
}
