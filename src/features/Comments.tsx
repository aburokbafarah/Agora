import { useCallback, useEffect, useRef, useState } from 'react'
import type { Comment } from '../api/types'
import { api, ApiError, errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { usePaged } from '../hooks/usePaged'
import { Feedback } from './common'
import { Link } from 'react-router-dom'
import { publishedDate } from './issues/format'

// onChanged: called after this person posts, edits or deletes a comment (the page refreshes its count).
type CommentProps = { issueId: string; onOpenAuth?: (mode: 'login' | 'signup') => void; onChanged?: () => void }
export function Comments(props: CommentProps) {
  const auth = useAuth()
  return <CommentThread key={`${props.issueId}:${auth.identity}`} {...props} />
}
function CommentThread({ issueId, onOpenAuth, onChanged }: CommentProps) {
  const auth = useAuth(); const token = auth.session?.access_token; const writable = !!token && auth.profileStatus === 'ready'
  const load = useCallback((after: string, signal: AbortSignal) => api.comments(issueId, after, { token: writable ? token : null, signal }), [issueId, writable, token])
  const rows = usePaged(`${issueId}:${auth.identity}:${writable ? token : 'public'}`, load)
  const [body, setBody] = useState(''); const [pending, setPending] = useState(false); const [uncertain, setUncertain] = useState(false); const [error, setError] = useState(''); const [success, setSuccess] = useState('')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const busy = useRef(false); const attempt = useRef<{ body: string; key: string } | null>(null); const mounted = useRef(true); const controller = useRef<AbortController | null>(null)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; controller.current?.abort() } }, [])
  const create = async () => {
    if (busy.current || !writable || !body.trim()) return
    busy.current = true; setPending(true); setError(''); setSuccess(''); controller.current = new AbortController()
    if (!attempt.current || attempt.current.body !== body) attempt.current = { body, key: crypto.randomUUID() }
    try {
      await api.createComment(issueId, attempt.current.body, attempt.current.key, { token, signal: controller.current.signal })
      if (mounted.current) { setBody(''); attempt.current = null; setUncertain(false); setSuccess('Comment posted.'); rows.retry(); onChanged?.() }
    } catch (e) {
      if (mounted.current) {
        setError(errorMessage(e)); setUncertain(e instanceof ApiError && (e.status === 0 || e.status >= 500))
        if (e instanceof ApiError && e.status === 401) auth.expire()
      }
    } finally { busy.current = false; if (mounted.current) setPending(false) }
  }
  return <section className="comment-section" aria-labelledby="comments-title"><div className="comment-head"><h2 id="comments-title">Community comments</h2><button type="button" className="link-button comment-refresh" disabled={rows.loading} onClick={rows.retry}>Refresh</button></div>
    <p className="comment-intro">Share what you&apos;ve seen. The facts above come from public data; your experience adds what they can&apos;t.</p>
    {!auth.available && <p className="notice">Sign-in isn&apos;t available right now. You can still read everything.</p>}
    {auth.available && !auth.session && <div className="notice comment-signin" role="group" aria-label="Log in to join the conversation"><p>Log in to join the conversation</p><div className="button-row"><button type="button" onClick={() => onOpenAuth?.('login')}>Log in</button><button type="button" className="secondary-button" onClick={() => onOpenAuth?.('signup')}>Sign up</button></div></div>}
    {auth.session && !writable && <p className="notice">An active profile is required to comment. <Link to="/account">Check profile setup</Link>.</p>}
    {writable && <form className="comment-form" onSubmit={e => { e.preventDefault(); void create() }}><label>Your comment<textarea value={body} maxLength={2000} rows={4} required disabled={pending || uncertain} onChange={e => { setBody(e.target.value); setError('') }} aria-describedby="comment-help" /></label><p id="comment-help" className="fine-print">Up to 2,000 characters. Do not post private contact information.</p><button type="submit" disabled={pending || !body.trim()}>{pending ? 'Posting…' : uncertain ? 'Retry same submission' : 'Post comment'}</button>{uncertain && <p className="notice">The result is unknown. Your text and submission key are retained; retry this same comment before starting another.</p>}</form>}
    <Feedback error={error} /><p role="status">{success}</p><Feedback error={rows.error} loading={rows.loading} retry={rows.retry} />
    {!rows.loading && !rows.error && rows.items.length === 0 && <p className="empty-state">No comments yet. Be the first to share what you&apos;ve seen.</p>}
    {rows.items.map(row => <CommentItem key={`${row.comment_id}:${row.revision}`} row={row} token={writable ? token : undefined} onChange={() => { rows.retry(); onChanged?.() }} onExpire={auth.expire} savedDraft={drafts[row.comment_id]} onDraft={value => setDrafts(old => { const next = { ...old }; if (value === undefined) delete next[row.comment_id]; else next[row.comment_id] = value; return next })} />)}
    {rows.next && <button type="button" disabled={rows.loading} onClick={rows.more}>Load more comments</button>}
  </section>
}
function CommentItem({ row, token, onChange, onExpire, savedDraft, onDraft }: { row: Comment; token?: string; onChange: () => void; onExpire: () => void; savedDraft?: string; onDraft: (value?: string) => void }) {
  const [edit, setEdit] = useState(savedDraft !== undefined); const [draft, setDraft] = useState(savedDraft ?? row.body); const [confirm, setConfirm] = useState(false)
  const [pending, setPending] = useState(false); const [error, setError] = useState(''); const [stale, setStale] = useState(false)
  const busy = useRef(false); const mounted = useRef(true); const controller = useRef<AbortController | null>(null)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; controller.current?.abort() } }, [])
  const change = async (remove: boolean) => {
    if (busy.current || !token || !row.is_owner || stale) return
    busy.current = true; setPending(true); setError(''); controller.current = new AbortController()
    try {
      await api.changeComment(row.comment_id, remove ? undefined : draft, row.revision, { token, signal: controller.current.signal })
      if (mounted.current) { onDraft(undefined); setEdit(false); setConfirm(false); onChange() }
    } catch (e) {
      if (mounted.current) { setError(errorMessage(e)); if (e instanceof ApiError && e.status === 412) setStale(true); if (e instanceof ApiError && e.status === 401) onExpire() }
    } finally { busy.current = false; if (mounted.current) setPending(false) }
  }
  return <article className="comment-card"><p className="comment-byline"><strong>{row.author_display_name}</strong> · <time dateTime={row.created_at}>{publishedDate(row.created_at) || row.created_at.slice(0, 10)}</time>{row.is_owner === true && token ? ' · Your comment' : ''}</p>
    {!edit ? <p className="preserve-text">{row.body}</p> : <form onSubmit={e => { e.preventDefault(); void change(false) }}><p className="fine-print">Latest saved comment: {row.body}</p><label>Edit your comment<textarea value={draft} maxLength={2000} rows={3} disabled={pending} onChange={e => { setDraft(e.target.value); onDraft(e.target.value) }} /></label><button type="submit" disabled={pending || stale || !draft.trim()}>Save changes</button> <button type="button" disabled={pending} onClick={() => { setEdit(false); onDraft(undefined) }}>Cancel editing</button></form>}
    {row.is_owner === true && token && !edit && !confirm && <div className="button-row"><button type="button" onClick={() => { setEdit(true); onDraft(draft) }}>Edit comment</button><button type="button" onClick={() => setConfirm(true)}>Delete comment</button></div>}
    {confirm && <div className="notice" role="group" aria-label="Confirm comment deletion"><p>Delete your comment? This removes its text and cannot be undone.</p><button type="button" disabled={pending || stale} onClick={() => void change(true)}>Confirm delete</button> <button type="button" disabled={pending} onClick={() => setConfirm(false)}>Keep comment</button></div>}
    <Feedback error={error} />{stale && <div className="notice"><p>Your unsaved edit:</p><blockquote className="preserve-text">{draft}</blockquote><button type="button" onClick={onChange}>Reload latest comments; retain my edit</button></div>}{pending && <p role="status">Saving…</p>}
  </article>
}
