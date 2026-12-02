import '@fontsource/caveat-brush/latin-400.css'
import CheckIcon from '@mui/icons-material/Check'
import { useEffect, useId, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError, errorMessage } from '../../api/client'
import type { Profile } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import { authRedirect, supabase } from '../../auth/provider'
import type { Ranked } from '../../pages/ForYou'
import { indianaCounties } from '../indianaCounties'
import { areaName } from '../labels'
import { lookupZip, type CountyMatch } from '../map/areaLookup'
import { ProfileInsights } from '../ProfileInsights'

type Preferences = { area: string | null; topics: string[] }
type PrefsState = { value?: Preferences; error?: string }

// Topic chips use the site's topic colors (the --topic-* variables in index.css).
const TOPICS = [
  { id: 'housing', label: 'Housing', color: 'var(--topic-housing)' },
  { id: 'health', label: 'Health', color: 'var(--topic-health)' },
  { id: 'road_safety', label: 'Road safety', color: 'var(--topic-road-safety)' },
] as const

const firstName = (profile: Profile) => profile.display_name.trim().split(/\s+/)[0] || profile.username
const initials = (profile: Profile) => profile.display_name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() ?? '').join('') || profile.username.slice(0, 2).toUpperCase()
const memberSince = (joined: string) => {
  const date = new Date(joined)
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}

function Card({ index, className = '', label, children }: { index: number; className?: string; label: string; children: ReactNode }) {
  const id = useId()
  return (
    <section className={`dash-card ${className}`.trim()} style={{ '--dash-i': index } as CSSProperties} aria-labelledby={id}>
      <h2 id={id} className="dash-card-title">{label}</h2>
      {children}
    </section>
  )
}

const InlineError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div className="dash-error" role="alert"><p>{message}</p><button type="button" onClick={onRetry}>Retry</button></div>
)
const Skeleton = ({ label, rows = 2 }: { label: string; rows?: number }) => (
  <div className="dash-skeleton" aria-label={label}>{Array.from({ length: rows }, (_, i) => <span key={i} />)}</div>
)

/** The signed-in account page: profile, setup progress, saved area and topics, ranked issues and settings. */
export function MyAgora({ profile, token, recoveryForm }: { profile: Profile; token: string; recoveryForm: ReactNode }) {
  const auth = useAuth()
  const [prefs, setPrefs] = useState<PrefsState>({})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api.request<Preferences>('/me/preferences', { token, signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setPrefs({ value }) })
      .catch(error => {
        if (controller.signal.aborted) return
        setPrefs({ error: errorMessage(error) })
        if (error instanceof ApiError && error.status === 401) auth.expire()
      })
    return () => controller.abort()
  }, [token, attempt]) // eslint-disable-line react-hooks/exhaustive-deps

  // Saves through the existing preferences route and keeps whatever the server returns.
  const savePrefs = async (next: Preferences) => {
    const saved = await api.request<Preferences>('/me/preferences', { token }, 'PUT', next)
    setPrefs({ value: saved })
    return saved
  }
  const retryPrefs = () => { setPrefs({}); setAttempt(value => value + 1) }
  const since = memberSince(profile.joined_on)
  const value = prefs.value

  return (
    <div className="dash">
      <div className="dash-column dash-left">
        <header className="dash-card dash-header" style={{ '--dash-i': 0 } as CSSProperties}>
          <span className="dash-avatar" aria-hidden="true">{initials(profile)}</span>
          <div>
            <h1 className="dash-hello">Hi, {firstName(profile)}</h1>
            <p className="dash-handle">@{profile.username}</p>
            {since && <p className="dash-muted">Member since {since}</p>}
            {value?.area && <p><span className="dash-tag">{areaName(value.area)}</span></p>}
          </div>
        </header>

        {!value && !prefs.error && <Card index={1} label="Get set up"><Skeleton label="Loading your setup" /></Card>}
        {prefs.error && <Card index={1} label="Get set up"><InlineError message={prefs.error} onRetry={retryPrefs} /></Card>}
        {value && <Checklist prefs={value} />}

        {profile.is_admin === true && (
          <Card index={2} className="dash-admin" label="Publish an issue">
            <p>As an administrator you can publish a new issue with its evidence.</p>
            <Link className="dash-button" to="/issues">Go to publishing →</Link>
          </Card>
        )}

        <Card index={3} className="dash-settings" label="Account settings">
          <Settings onSignOut={() => void auth.logout()} email={auth.session?.user.email ?? null} recoveryForm={recoveryForm} />
        </Card>
      </div>

      <div className="dash-column dash-right">
        <Card index={4} label="My area">
          {!value && !prefs.error && <Skeleton label="Loading your area" rows={3} />}
          {prefs.error && <InlineError message={prefs.error} onRetry={retryPrefs} />}
          {value && (value.area
            ? <>
                <p className="dash-area-name">{areaName(value.area)}</p>
                <ProfileInsights area={value.area} topics={value.topics} token={token} compact />
                <Link to="/for-you">See your area →</Link>
              </>
            : <ZipArea onSave={county => savePrefs({ area: county, topics: value.topics })} />)}
        </Card>

        <Card index={5} label="My topics">
          {!value && !prefs.error && <Skeleton label="Loading your topics" rows={1} />}
          {prefs.error && <InlineError message={prefs.error} onRetry={retryPrefs} />}
          {value && <TopicChips prefs={value} onSave={savePrefs} />}
        </Card>

        <Card index={6} label="Ranked for you">
          <RankedIssues token={token} refreshKey={value ? `${value.area}|${value.topics.join()}` : ''} />
        </Card>

        <Card index={7} label="My activity">
          {/* No endpoint lists a member's own comments yet, so this stays an empty state. */}
          <p className="dash-muted">Your comments will appear here.</p>
          <Link to="/issues">Browse issues to join a conversation →</Link>
        </Card>
      </div>
    </div>
  )
}

function Checklist({ prefs }: { prefs: Preferences }) {
  const steps = [
    { label: 'Set your area', done: !!prefs.area },
    { label: 'Pick your topics', done: prefs.topics.length > 0 },
  ]
  const done = steps.filter(step => step.done).length
  if (done === steps.length) return null
  return (
    <Card index={1} className="dash-checklist" label="Get set up">
      <div className="dash-progress" role="progressbar" aria-label="Setup progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done}>
        <span style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <p className="dash-muted">{done} of {steps.length} done</p>
      <ul className="dash-steps">
        {steps.map(step => <li key={step.label} className={step.done ? 'is-done' : ''}>
          <span className="dash-step-mark" aria-hidden="true">{step.done && <CheckIcon fontSize="inherit" />}</span>
          {step.label}<span className="visually-hidden">{step.done ? ' (done)' : ' (to do)'}</span>
        </li>)}
      </ul>
    </Card>
  )
}

function ZipArea({ onSave }: { onSave: (county: string) => Promise<Preferences> }) {
  const inputId = useId(); const errorId = useId()
  const [zip, setZip] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [matches, setMatches] = useState<CountyMatch[]>([])

  async function choose(county: string) {
    setPending(true); setError('')
    try { await onSave(county) } catch (e) { setError(errorMessage(e)) } finally { setPending(false) }
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    const result = await lookupZip(zip)
    if (!result.ok) { setError(result.error); return }
    setMatches(result.counties)
    await choose(result.counties[0].county)
  }
  return (
    <form className="dash-zip" onSubmit={event => void submit(event)} noValidate>
      <p className="dash-muted">You haven&apos;t saved an area yet. Enter your ZIP code to find your county.</p>
      <label htmlFor={inputId}>Enter your ZIP code</label>
      <div className="dash-zip-row">
        <input id={inputId} inputMode="numeric" autoComplete="postal-code" maxLength={5} value={zip} onChange={event => { setZip(event.target.value); setError('') }} aria-invalid={!!error} aria-describedby={error ? errorId : undefined} />
        <button className="dash-button" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save my area'}</button>
      </div>
      {error && <p id={errorId} className="dash-error-text" role="alert">{error}</p>}
      {matches.length > 1 && !error && <p className="dash-muted">This ZIP also covers {matches.slice(1).map(match => indianaCounties[match.county]).join(', ')}.</p>}
    </form>
  )
}

function TopicChips({ prefs, onSave }: { prefs: Preferences; onSave: (next: Preferences) => Promise<Preferences> }) {
  const [status, setStatus] = useState<{ saved?: boolean; error?: string; pending?: string }>({})
  async function toggle(topic: string) {
    const topics = prefs.topics.includes(topic) ? prefs.topics.filter(t => t !== topic) : [...prefs.topics, topic]
    setStatus({ pending: topic })
    try { await onSave({ area: prefs.area, topics }); setStatus({ saved: true }) }
    catch (e) { setStatus({ error: `Your topics could not be saved. ${errorMessage(e)}` }) }
  }
  return (
    <>
      <div className="dash-chips" role="group" aria-label="Topics you follow">
        {TOPICS.map(topic => {
          const on = prefs.topics.includes(topic.id)
          return <button key={topic.id} type="button" className={`dash-chip${on ? ' is-on' : ''}`} style={{ '--chip': topic.color } as CSSProperties}
            aria-pressed={on} disabled={!!status.pending} onClick={() => void toggle(topic.id)}>
            {on && <CheckIcon fontSize="inherit" aria-hidden="true" />}{topic.label}
          </button>
        })}
      </div>
      <p className="dash-status" role="status">{status.saved ? 'Saved' : status.pending ? 'Saving…' : ''}</p>
      {status.error && <p className="dash-error-text" role="alert">{status.error}</p>}
    </>
  )
}

function RankedIssues({ token, refreshKey }: { token: string; refreshKey: string }) {
  const [state, setState] = useState<{ items?: Ranked[]; error?: string }>({})
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api.request<{ items: Ranked[] }>('/me/recommendations', { token, signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setState({ items: result.items }) })
      .catch(error => { if (!controller.signal.aborted) setState({ error: errorMessage(error) }) })
    return () => controller.abort()
  }, [token, attempt, refreshKey])
  if (state.error) return <InlineError message={state.error} onRetry={() => { setState({}); setAttempt(value => value + 1) }} />
  if (!state.items) return <Skeleton label="Loading issues ranked for you" rows={3} />
  const top = state.items.filter(item => item.score > 0).slice(0, 3)
  if (!top.length) return <><p className="dash-muted">Set your area and topics to see issues ranked for you.</p><Link to="/issues">Browse all issues →</Link></>
  return (
    <>
      <ol className="dash-ranked">
        {top.map(item => (
          <li key={item.issue_id}>
            <Link to={`/issues/${encodeURIComponent(item.issue_id)}`}>{item.title}</Link>
            <span className="dash-reasons">
              {item.topic_match && <span className="dash-tag">Your topic</span>}
              {item.area_match && <span className="dash-tag">Your area</span>}
              {item.evidence_match && <span className="dash-tag">Evidence for your area</span>}
            </span>
          </li>
        ))}
      </ol>
      <Link to="/for-you">See all →</Link>
    </>
  )
}

function Settings({ email, onSignOut, recoveryForm }: { email: string | null; onSignOut: () => void; recoveryForm: ReactNode }) {
  const [reset, setReset] = useState<{ pending?: boolean; message?: string; error?: string }>({})
  async function changePassword() {
    if (!supabase || !email) return
    setReset({ pending: true })
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: authRedirect })
      if (error) throw error
      setReset({ message: 'Check your email for a link to change your password.' })
    } catch {
      setReset({ error: 'The password email could not be sent. Try again in a moment.' })
    }
  }
  return (
    <>
      <dl className="dash-facts">
        <dt>Email</dt><dd>{email ?? 'Not available'}</dd>
      </dl>
      {recoveryForm}
      <div className="dash-actions">
        <button type="button" className="dash-button-secondary" disabled={!email || !supabase || reset.pending} onClick={() => void changePassword()}>{reset.pending ? 'Sending…' : 'Change password'}</button>
        <button type="button" className="dash-button-secondary" onClick={onSignOut}>Sign out</button>
      </div>
      {reset.message && <p className="dash-status" role="status">{reset.message}</p>}
      {reset.error && <p className="dash-error-text" role="alert">{reset.error}</p>}
      <p className="dash-muted">Others see your display name on your comments. Nothing else is public.</p>
    </>
  )
}
