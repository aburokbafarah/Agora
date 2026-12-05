import { useEffect, useRef, useState } from 'react'
import { api, ApiError, errorMessage } from '../../api/client'
import type { Comment } from '../../api/types'
import { COMMENT_LIMIT, relativeTime, type LocalComment } from './data'

type Props = {
  row: LocalComment
  token?: string
  onSaved: (row: Comment) => void
  onDeleted: (id: string) => void
  onReload: () => void
  onExpire: () => void
}

/** One comment: display name, relative time and plain text. The owner can edit or delete it. */
export function CommentRow({ row, token, onSaved, onDeleted, onReload, onExpire }: Props) {
  const [mode, setMode] = useState<'view' | 'edit' | 'confirm'>('view')
  const [draft, setDraft] = useState(row.body)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [stale, setStale] = useState(false)
  const busy = useRef(false)
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])

  const canChange = row.is_owner === true && !!token && !row.pending

  async function change(remove: boolean) {
    if (busy.current || !canChange || stale) return
    busy.current = true; setPending(true); setError(''); controller.current = new AbortController()
    try {
      // If-Match carries the revision we last saw; the server refuses with 412 if it changed since.
      const result = await api.changeComment(row.comment_id, remove ? undefined : draft, row.revision, { token, signal: controller.current.signal })
      if (remove) onDeleted(row.comment_id)
      else { onSaved({ ...(result as Comment), is_owner: true }); setMode('view') }
    } catch (e) {
      if (controller.current.signal.aborted) return
      setError(errorMessage(e))
      if (e instanceof ApiError && e.status === 412) setStale(true)
      if (e instanceof ApiError && e.status === 401) onExpire()
    } finally { busy.current = false; setPending(false) }
  }

  return (
    <li className={`cv-comment${row.pending ? ' is-pending' : ''}`}>
      <p className="cv-comment-meta">
        <strong>{row.author_display_name}</strong>
        <span aria-hidden="true"> · </span>
        {row.pending
          ? <span>Posting…</span>
          : <time dateTime={row.created_at} title={new Date(row.created_at).toLocaleString()}>{relativeTime(row.created_at)}</time>}
        {canChange && <span className="cv-you">You</span>}
      </p>

      {mode === 'edit'
        ? <form className="cv-edit" onSubmit={e => { e.preventDefault(); void change(false) }}>
            <label className="cv-sr-only" htmlFor={`edit-${row.comment_id}`}>Edit your comment</label>
            <textarea id={`edit-${row.comment_id}`} value={draft} maxLength={COMMENT_LIMIT} rows={3} disabled={pending} onChange={e => { setDraft(e.target.value); setError('') }} />
            <p className="cv-counter">{draft.length.toLocaleString()} / {COMMENT_LIMIT.toLocaleString()}</p>
            <div className="fy-actions">
              <button type="submit" className="fy-button" disabled={pending || stale || !draft.trim()}>{pending ? 'Saving…' : 'Save'}</button>
              <button type="button" className="fy-button-secondary" disabled={pending} onClick={() => { setMode('view'); setDraft(row.body); setError('') }}>Cancel</button>
            </div>
          </form>
        : <p className="cv-comment-body">{row.body}</p>}

      {canChange && mode === 'view' && <div className="cv-comment-actions">
        <button type="button" className="fy-link-button" onClick={() => { setDraft(row.body); setMode('edit') }}>Edit</button>
        <button type="button" className="fy-link-button" onClick={() => setMode('confirm')}>Delete</button>
      </div>}

      {mode === 'confirm' && <div className="cv-confirm" role="group" aria-label="Confirm comment deletion">
        <p>Delete your comment? This can&apos;t be undone.</p>
        <div className="fy-actions">
          <button type="button" className="fy-button" disabled={pending || stale} onClick={() => void change(true)}>{pending ? 'Deleting…' : 'Delete'}</button>
          <button type="button" className="fy-button-secondary" disabled={pending} onClick={() => { setMode('view'); setError('') }}>Keep comment</button>
        </div>
      </div>}

      {error && <div className="fy-error" role="alert">
        <p>{error}</p>
        {stale
          ? <button type="button" className="fy-button-secondary" onClick={onReload}>Reload comments</button>
          : <button type="button" className="fy-button-secondary" onClick={() => void change(mode === 'confirm')}>Retry</button>}
      </div>}
    </li>
  )
}
