import { motion } from 'framer-motion'
import { ArrowLeft, Check, MapPin, Pencil, Plus, ThumbsUp, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import AnimatedCount from '../components/AnimatedCount'
import CommentItem from '../components/CommentItem'
import ConfirmDialog from '../components/ConfirmDialog'
import ContributeSheet from '../components/ContributeSheet'
import ContributionItem from '../components/ContributionItem'
import PagePlaceholder from '../components/PagePlaceholder'
import { useMockAuth } from '../context/useMockAuth'
import {
  createComment,
  createContribution,
  deleteComment,
  deleteContribution,
  deleteIssue,
  getCategories,
  getComments,
  getContributions,
  getIssue,
  hasEndorsed,
  toggleEndorse,
  toPublic,
  updateComment,
  updateContribution,
} from '../data/api'
import type {
  Category,
  CommentWithAuthor,
  ContributionPatch,
  ContributionWithAuthor,
  ID,
  IssueSummary,
  NewContribution,
} from '../data/types'

type Loaded = {
  issue: IssueSummary
  category?: Category
  contributions: ContributionWithAuthor[]
  comments: CommentWithAuthor[]
}

type PendingDelete =
  | { type: 'issue' }
  | { type: 'comment'; id: ID }
  | { type: 'contribution'; id: ID }

const ease = [0.2, 0.8, 0.2, 1] as const

// Items shown before the API confirms them get temporary negative ids.
let lastTempId = 0
const tempId = () => --lastTempId
const isPending = (id: ID) => id < 0

/** Put an item back where it was after a failed delete. */
function restoreAt<T>(list: T[], index: number, item: T) {
  const next = [...list]
  next.splice(Math.min(index, next.length), 0, item)
  return next
}

export default function IssueDetail() {
  const { id } = useParams()
  const issueId = Number(id)
  const { user } = useMockAuth()
  const navigate = useNavigate()

  // undefined = loading, null = not found
  const [data, setData] = useState<Loaded | null | undefined>(undefined)
  const [endorsed, setEndorsed] = useState(false)
  const [supporters, setSupporters] = useState(0)
  const [endorsing, setEndorsing] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)
  const [deletingIssue, setDeletingIssue] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([getIssue(issueId), getCategories(), getContributions(issueId), getComments(issueId)]).then(
      ([issue, categories, contributions, comments]) => {
        if (!active) return
        if (!issue) {
          setData(null)
          return
        }
        setData({
          issue,
          category: categories.find((c) => c.id === issue.categoryId),
          contributions: contributions.filter((c) => c.kind !== 'endorse'),
          comments,
        })
        setSupporters(issue.supporterCount)
      },
    )
    return () => { active = false }
  }, [issueId])

  // Whether *you* endorse this depends on who's logged in.
  useEffect(() => {
    let active = true
    hasEndorsed(issueId).then((yes) => { if (active) setEndorsed(yes) })
    return () => { active = false }
  }, [issueId, user])

  if (data === undefined) return null
  if (data === null) {
    return <PagePlaceholder title="Issue not found." line="It may have been removed." action={{ label: 'Browse issues', to: '/issues' }} />
  }

  const { issue, category, contributions, comments } = data
  const location = issue.scope === 'national' ? 'National' : [issue.city, issue.state].filter(Boolean).join(', ')
  const isAuthor = user !== null && issue.authorId === user.id
  const me = user ? toPublic(user) : null
  const volunteered = user !== null && contributions.some((c) => c.kind === 'volunteer' && c.userId === user.id)

  const setContributions = (update: (list: ContributionWithAuthor[]) => ContributionWithAuthor[]) =>
    setData((d) => (d ? { ...d, contributions: update(d.contributions) } : d))
  const setComments = (update: (list: CommentWithAuthor[]) => CommentWithAuthor[]) =>
    setData((d) => (d ? { ...d, comments: update(d.comments) } : d))
  const fail = (err: unknown) => setError((err as Error).message)

  // ---------- Endorse ----------

  // Flip immediately so the toggle feels physical, then settle on the server's count.
  const handleEndorse = async () => {
    if (!user) return navigate('/login')
    if (endorsing) return
    setEndorsing(true)
    setError(null)
    const wasEndorsed = endorsed
    setEndorsed(!wasEndorsed)
    setSupporters((n) => n + (wasEndorsed ? -1 : 1))
    try {
      const result = await toggleEndorse(issueId)
      setEndorsed(result.endorsed)
      setSupporters(result.supporterCount)
    } catch (err) {
      setEndorsed(wasEndorsed)
      setSupporters((n) => n + (wasEndorsed ? 1 : -1))
      fail(err)
    } finally {
      setEndorsing(false)
    }
  }

  // ---------- Contributions ----------

  const openContribute = () => (user ? setSheetOpen(true) : navigate('/login'))

  const contribute = async (input: NewContribution) => {
    if (!user || !me) return navigate('/login')
    setError(null)
    const draft = { ...input, id: tempId(), issueId, userId: user.id, createdAt: new Date().toISOString(), author: me } as ContributionWithAuthor
    setContributions((list) => [draft, ...list])
    try {
      const saved = await createContribution(issueId, input)
      setContributions((list) => list.map((c) => (c.id === draft.id ? saved : c)))
    } catch (err) {
      setContributions((list) => list.filter((c) => c.id !== draft.id))
      fail(err)
    }
  }

  const saveContribution = async (contributionId: ID, patch: ContributionPatch) => {
    const before = contributions.find((c) => c.id === contributionId)
    if (!before) return
    setError(null)
    setContributions((list) => list.map((c) => (c.id === contributionId ? ({ ...c, ...patch } as ContributionWithAuthor) : c)))
    try {
      const saved = await updateContribution(contributionId, patch)
      setContributions((list) => list.map((c) => (c.id === contributionId ? saved : c)))
    } catch (err) {
      setContributions((list) => list.map((c) => (c.id === contributionId ? before : c)))
      fail(err)
    }
  }

  const removeContribution = async (contributionId: ID) => {
    const index = contributions.findIndex((c) => c.id === contributionId)
    if (index === -1) return
    const before = contributions[index]
    setError(null)
    setContributions((list) => list.filter((c) => c.id !== contributionId))
    try {
      await deleteContribution(contributionId)
    } catch (err) {
      setContributions((list) => restoreAt(list, index, before))
      fail(err)
    }
  }

  // ---------- Comments ----------

  const postComment = async (body: string) => {
    if (!user || !me) return navigate('/login')
    setError(null)
    const now = new Date().toISOString()
    const draft: CommentWithAuthor = { id: tempId(), issueId, userId: user.id, body: body.trim(), createdAt: now, updatedAt: now, author: me }
    setComments((list) => [...list, draft])
    try {
      const saved = await createComment(issueId, body)
      setComments((list) => list.map((c) => (c.id === draft.id ? saved : c)))
    } catch (err) {
      setComments((list) => list.filter((c) => c.id !== draft.id))
      fail(err)
    }
  }

  const saveComment = async (commentId: ID, body: string) => {
    const before = comments.find((c) => c.id === commentId)
    if (!before) return
    setError(null)
    setComments((list) => list.map((c) => (c.id === commentId ? { ...c, body: body.trim() } : c)))
    try {
      const saved = await updateComment(commentId, body)
      setComments((list) => list.map((c) => (c.id === commentId ? saved : c)))
    } catch (err) {
      setComments((list) => list.map((c) => (c.id === commentId ? before : c)))
      fail(err)
    }
  }

  const removeComment = async (commentId: ID) => {
    const index = comments.findIndex((c) => c.id === commentId)
    if (index === -1) return
    const before = comments[index]
    setError(null)
    setComments((list) => list.filter((c) => c.id !== commentId))
    try {
      await deleteComment(commentId)
    } catch (err) {
      setComments((list) => restoreAt(list, index, before))
      fail(err)
    }
  }

  // ---------- Deleting ----------

  const confirmDelete = async () => {
    if (!pendingDelete) return
    if (pendingDelete.type === 'comment') {
      setPendingDelete(null)
      return removeComment(pendingDelete.id)
    }
    if (pendingDelete.type === 'contribution') {
      setPendingDelete(null)
      return removeContribution(pendingDelete.id)
    }
    setDeletingIssue(true)
    try {
      await deleteIssue(issueId)
      navigate('/issues', { replace: true })
    } catch (err) {
      setDeletingIssue(false)
      setPendingDelete(null)
      fail(err)
    }
  }

  const deleteCopy = {
    issue: { title: 'Delete this issue?', line: 'Its comments and contributions go with it. This can’t be undone.' },
    comment: { title: 'Delete your comment?', line: 'This can’t be undone.' },
    contribution: { title: 'Delete your contribution?', line: 'This can’t be undone.' },
  }[pendingDelete?.type ?? 'issue']

  return (
    <main className="issue-page">
      <Link className="issue-back" to="/issues">
        <ArrowLeft size={18} aria-hidden="true" /> All issues
      </Link>

      <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease }}>
        {issue.title}
      </motion.h1>

      <div className="issue-meta">
        <span className="issue-location"><MapPin size={18} aria-hidden="true" />{location}</span>
        {category && (
          <span className="tag">
            <span className="tag-dot" style={{ background: category.color }} aria-hidden="true" />
            {category.name}
          </span>
        )}
      </div>

      <p className="issue-description">{issue.summary}</p>

      <div className="issue-actions">
        <div className="issue-main-actions">
          <motion.button
            type="button"
            className="endorse"
            aria-pressed={endorsed}
            onClick={handleEndorse}
            whileTap={{ scale: 0.95 }}
          >
            {endorsed ? <Check size={24} strokeWidth={3} aria-hidden="true" /> : <ThumbsUp size={24} aria-hidden="true" />}
            <span>{endorsed ? 'Endorsed' : 'Endorse'}</span>
            <span className="endorse-count" aria-label={`${supporters} supporters`}>
              <AnimatedCount value={supporters} />
            </span>
          </motion.button>
          <button type="button" className="btn btn-primary contribute-button" onClick={openContribute}>
            <Plus size={22} strokeWidth={3} aria-hidden="true" /> Contribute
          </button>
        </div>

        {isAuthor && (
          <div className="issue-owner-actions">
            <Link className="btn btn-outline" to={`/issues/${issue.id}/edit`}>
              <Pencil size={16} aria-hidden="true" /> Edit
            </Link>
            <button type="button" className="btn btn-outline btn-outline-danger" onClick={() => setPendingDelete({ type: 'issue' })}>
              <Trash2 size={16} aria-hidden="true" /> Delete
            </button>
          </div>
        )}
      </div>

      {error && <p className="auth-error" role="alert">{error}</p>}

      <section className="issue-section" aria-labelledby="contributions-title">
        <h2 id="contributions-title">Contributions</h2>
        {contributions.length === 0 ? (
          <div className="issue-empty">
            <p>No pledges, volunteers, or links yet.</p>
            <button type="button" className="btn btn-outline" onClick={openContribute}>Be the first</button>
          </div>
        ) : (
          <ul className="feed">
            {contributions.map((c, i) => (
              <motion.li
                key={c.id}
                className={`feed-item${isPending(c.id) ? ' is-pending' : ''}`}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.25, delay: Math.min(i, 6) * 0.03, ease }}
              >
                <ContributionItem
                  contribution={c}
                  isOwner={user !== null && c.userId === user.id}
                  pending={isPending(c.id)}
                  onSave={(patch) => saveContribution(c.id, patch)}
                  onDelete={() => setPendingDelete({ type: 'contribution', id: c.id })}
                />
              </motion.li>
            ))}
          </ul>
        )}
      </section>

      <section className="issue-section" aria-labelledby="comments-title">
        <h2 id="comments-title">Comments</h2>
        {comments.length === 0 && <div className="issue-empty"><p>No comments yet. Start the conversation.</p></div>}
        {comments.length > 0 && (
          <ul className="feed">
            {comments.map((c) => (
              <motion.li
                key={c.id}
                className={`feed-item comment${isPending(c.id) ? ' is-pending' : ''}`}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.25, ease }}
              >
                <CommentItem
                  comment={c}
                  isOwner={user !== null && c.userId === user.id}
                  pending={isPending(c.id)}
                  onSave={(body) => saveComment(c.id, body)}
                  onDelete={() => setPendingDelete({ type: 'comment', id: c.id })}
                />
              </motion.li>
            ))}
          </ul>
        )}
        {user
          ? <CommentForm onPost={postComment} />
          : <Link className="btn btn-outline" to="/login">Log in to comment</Link>}
      </section>

      <ContributeSheet
        open={sheetOpen}
        volunteered={volunteered}
        onClose={() => setSheetOpen(false)}
        onContribute={contribute}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title={deleteCopy.title}
        line={deleteCopy.line}
        confirmLabel="Delete"
        busy={deletingIssue}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </main>
  )
}

function CommentForm({ onPost }: { onPost: (body: string) => void }) {
  const [body, setBody] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!body.trim()) return
    onPost(body)
    setBody('')
  }

  return (
    <form className="comment-form" onSubmit={submit}>
      <label className="sr-only" htmlFor="comment-body">Add a comment</label>
      <textarea
        id="comment-body"
        rows={3}
        placeholder="Add a comment"
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      <button type="submit" className="btn btn-outline" disabled={!body.trim()}>Post</button>
    </form>
  )
}
