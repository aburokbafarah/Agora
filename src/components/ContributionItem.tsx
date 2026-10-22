import { ExternalLink, HandHeart, Link2, Users } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { PLEDGE_MAX } from '../data/api'
import type { ContributionPatch, ContributionWithAuthor } from '../data/types'
import { byline } from './byline'
import ItemActions from './ItemActions'

type ContributionItemProps = {
  contribution: ContributionWithAuthor
  isOwner: boolean
  /** Not saved yet: shown, but can't be edited or deleted. */
  pending: boolean
  onSave: (patch: ContributionPatch) => void
  onDelete: () => void
}

const nouns = { pledge: 'pledge', volunteer: 'volunteer sign-up', resource: 'resource', endorse: 'endorsement' }

export default function ContributionItem({ contribution: c, isOwner, pending, onSave, onDelete }: ContributionItemProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<ContributionPatch>({})

  const startEditing = () => {
    if (c.kind === 'pledge') setDraft({ text: c.text })
    if (c.kind === 'volunteer') setDraft({ note: c.note ?? '' })
    if (c.kind === 'resource') setDraft({ title: c.title, url: c.url })
    setEditing(true)
  }

  const save = (event: FormEvent) => {
    event.preventDefault()
    onSave(draft)
    setEditing(false)
  }

  const actions = isOwner && !editing && (
    <ItemActions noun={nouns[c.kind]} disabled={pending} onEdit={startEditing} onDelete={onDelete} />
  )

  if (editing) {
    return (
      <form className="item-edit" onSubmit={save}>
        {c.kind === 'pledge' && (
          <label className="field">
            <span>I commit to…</span>
            <textarea autoFocus rows={2} maxLength={PLEDGE_MAX} value={draft.text ?? ''} onChange={(e) => setDraft({ text: e.target.value })} />
          </label>
        )}
        {c.kind === 'volunteer' && (
          <label className="field">
            <span>A note (optional)</span>
            <input autoFocus value={draft.note ?? ''} onChange={(e) => setDraft({ note: e.target.value })} />
          </label>
        )}
        {c.kind === 'resource' && (
          <>
            <label className="field">
              <span>Title</span>
              <input autoFocus value={draft.title ?? ''} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} />
            </label>
            <label className="field">
              <span>Link</span>
              <input type="url" value={draft.url ?? ''} onChange={(e) => setDraft((d) => ({ ...d, url: e.target.value }))} />
            </label>
          </>
        )}
        <div className="item-edit-actions">
          <button type="button" className="btn btn-outline" onClick={() => setEditing(false)}>Cancel</button>
          <button type="submit" className="btn btn-primary">Save</button>
        </div>
      </form>
    )
  }

  if (c.kind === 'pledge') {
    return (
      <>
        <div className="feed-head"><span className="feed-kind"><HandHeart size={16} aria-hidden="true" /> Pledge</span>{actions}</div>
        <p className="feed-pledge">“{c.text}”</p>
        <p className="feed-by">{byline(c.author)}</p>
      </>
    )
  }
  if (c.kind === 'volunteer') {
    return (
      <>
        <div className="feed-head"><span className="feed-kind"><Users size={16} aria-hidden="true" /> Volunteer</span>{actions}</div>
        <p className="feed-main">{c.author.name} signed up to help.</p>
        {c.note && <p className="feed-by">{c.note}</p>}
      </>
    )
  }
  if (c.kind === 'resource') {
    return (
      <>
        <div className="feed-head"><span className="feed-kind"><Link2 size={16} aria-hidden="true" /> Resource</span>{actions}</div>
        <a className="feed-link" href={c.url} target="_blank" rel="noreferrer">
          {c.title} <ExternalLink size={16} aria-hidden="true" />
        </a>
        <p className="feed-by">Shared by {c.author.name}</p>
      </>
    )
  }
  return null
}
