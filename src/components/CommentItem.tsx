import { useState } from 'react'
import type { FormEvent } from 'react'
import type { CommentWithAuthor } from '../data/types'
import { byline } from './byline'
import ItemActions from './ItemActions'

type CommentItemProps = {
  comment: CommentWithAuthor
  isOwner: boolean
  pending: boolean
  onSave: (body: string) => void
  onDelete: () => void
}

export default function CommentItem({ comment, isOwner, pending, onSave, onDelete }: CommentItemProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  const save = (event: FormEvent) => {
    event.preventDefault()
    if (!draft.trim()) return
    onSave(draft)
    setEditing(false)
  }

  if (editing) {
    return (
      <form className="item-edit" onSubmit={save}>
        <label className="sr-only" htmlFor={`comment-edit-${comment.id}`}>Edit your comment</label>
        <textarea id={`comment-edit-${comment.id}`} autoFocus rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <div className="item-edit-actions">
          <button type="button" className="btn btn-outline" onClick={() => setEditing(false)}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>Save</button>
        </div>
      </form>
    )
  }

  return (
    <>
      <div className="feed-head">
        <p className="comment-author">{byline(comment.author)}</p>
        {isOwner && (
          <ItemActions
            noun="comment"
            disabled={pending}
            onEdit={() => { setDraft(comment.body); setEditing(true) }}
            onDelete={onDelete}
          />
        )}
      </div>
      <p className="comment-body">{comment.body}</p>
    </>
  )
}
