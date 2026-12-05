import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../../api/client'
import { COMMENT_LIMIT, type AreaIssue } from './data'

type Access = 'signed-out' | 'unavailable' | 'no-profile' | 'checking' | 'ready'

type Props = {
  access: Access
  // Preselected issue (from ?issue=); ignored unless it is one of this area's issues.
  initialIssue?: string | null
  issues: AreaIssue[] | null
  issuesError: boolean
  // False until the feed has loaded, so a new comment always has a thread to appear in.
  feedReady: boolean
  highlighted: boolean
  onPost: (issueId: string, body: string, key: string) => Promise<void>
  onOpenAuth: (mode: 'login' | 'signup') => void
}

/** "Start a conversation". Posting goes through the existing create-comment route with an idempotency key. */
export function Composer({ access, initialIssue, issues, issuesError, feedReady, highlighted, onPost, onOpenAuth }: Props) {
  const [chosen, setIssueId] = useState(initialIssue ?? '')
  // A new ?issue= link while this page is open selects that issue (state adjusted during render, as React recommends).
  const [linked, setLinked] = useState(initialIssue)
  if (initialIssue !== linked) { setLinked(initialIssue); if (initialIssue) setIssueId(initialIssue) }
  const issueId = issues?.some(issue => issue.issue_id === chosen) ? chosen : ''
  const [body, setBody] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)
  // One key per (issue, text). Retrying the same text reuses it, so the server never stores it twice.
  const attempt = useRef<{ issueId: string; body: string; key: string } | null>(null)

  const ready = access === 'ready'
  const noIssues = issues !== null && issues.length === 0

  async function submit() {
    if (busy.current || !ready || !feedReady || !issueId || !body.trim()) return
    busy.current = true; setPending(true); setError('')
    if (!attempt.current || attempt.current.issueId !== issueId || attempt.current.body !== body) attempt.current = { issueId, body, key: crypto.randomUUID() }
    try {
      await onPost(issueId, body, attempt.current.key)
      attempt.current = null; setBody('')
    } catch (e) {
      setError(errorMessage(e))
    } finally { busy.current = false; setPending(false) }
  }

  return (
    <section className={`fy-card cv-composer${highlighted ? ' is-highlighted' : ''}${ready ? '' : ' is-locked'}`} aria-labelledby="cv-compose-title">
      <h2 id="cv-compose-title">Start a conversation</h2>
      <form className="cv-form" onSubmit={e => { e.preventDefault(); void submit() }}>
        <label className="fy-field">Issue
          <select value={issueId} required disabled={!ready || pending || !issues?.length} onChange={e => { setIssueId(e.target.value); setError('') }}>
            <option value="">{issuesError ? "Issues couldn't be loaded" : issues === null ? 'Loading issues…' : noIssues ? 'No published issues for this area yet' : 'Choose an issue'}</option>
            {issues?.map(issue => <option key={issue.issue_id} value={issue.issue_id}>{issue.title}</option>)}
          </select>
        </label>
        <label className="fy-field">Your comment
          <textarea value={body} maxLength={COMMENT_LIMIT} rows={4} disabled={!ready || pending} aria-describedby="cv-counter cv-help"
            placeholder={ready ? 'Share a question, local knowledge or a source.' : undefined}
            onChange={e => { setBody(e.target.value); setError('') }} />
        </label>
        <div className="cv-form-foot">
          <p id="cv-help" className="fy-note">Only your display name is shown.</p>
          <p id="cv-counter" className="cv-counter">{body.length.toLocaleString()} / {COMMENT_LIMIT.toLocaleString()}</p>
        </div>
        {ready && <div className="fy-actions">
          <button type="submit" className="fy-button" disabled={pending || !feedReady || !issueId || !body.trim()}>{pending ? 'Posting…' : 'Post'}</button>
        </div>}
        {error && <div className="fy-error" role="alert">
          <p>Your comment wasn&apos;t posted. {error}</p>
          <button type="button" className="fy-button-secondary" disabled={pending || !feedReady} onClick={() => void submit()}>Retry</button>
        </div>}
      </form>

      {access === 'signed-out' && <div className="cv-locked" role="group" aria-label="Log in to join the conversation">
        <LockOutlinedIcon className="cv-lock-icon" aria-hidden="true" />
        <p>Log in to join the conversation</p>
        <div className="fy-actions">
          <button type="button" className="fy-button" onClick={() => onOpenAuth('login')}>Log in</button>
          <button type="button" className="fy-button-secondary" onClick={() => onOpenAuth('signup')}>Sign up</button>
        </div>
      </div>}
      {access === 'unavailable' && <p className="fy-note">Sign-in is unavailable right now. You can still read the conversation.</p>}
      {access === 'no-profile' && <p className="fy-note">Set up your profile to post. <Link className="fy-link" to="/account">Go to your account</Link></p>}
      {access === 'checking' && <p className="fy-note" role="status">Checking your account…</p>}
    </section>
  )
}
