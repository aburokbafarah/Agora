import type { CSSProperties } from 'react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Comment } from '../../api/types'
import { topicChoice } from '../../components/topicChoices'
import { CommentRow } from './CommentRow'
import type { AreaIssue, LocalComment } from './data'

export const PREVIEW_COUNT = 3

type Props = {
  issue: AreaIssue
  comments: LocalComment[]
  focused?: boolean
  token?: string
  onSaved: (row: Comment) => void
  onDeleted: (id: string) => void
  onReload: () => void
  onExpire: () => void
}

/** One issue's discussion: title, topic, count and the latest comments (newest first). */
export function ThreadCard({ issue, comments, focused = false, token, onSaved, onDeleted, onReload, onExpire }: Props) {
  const [expanded, setExpanded] = useState(false)
  const topic = issue.topic ? topicChoice(issue.topic) : undefined
  const shown = expanded ? comments : comments.slice(0, PREVIEW_COUNT)
  const href = `/issues/${encodeURIComponent(issue.issue_id)}`
  const titleId = `thread-${issue.issue_id}`
  return (
    <article className={`fy-card cv-thread${focused ? ' is-focused' : ''}`} aria-labelledby={titleId} style={topic ? { '--chip': topic.color } as CSSProperties : undefined}>
      <header className="cv-thread-head">
        <h3 id={titleId}><Link to={href}>{issue.title}</Link></h3>
        <p className="fy-tags">
          {topic && <span className="fy-tag fy-topic-tag">{topic.label}</span>}
          <span className="fy-tag">{comments.length} {comments.length === 1 ? 'comment' : 'comments'}</span>
        </p>
      </header>
      <ul className="cv-comments">
        {shown.map(row => <CommentRow key={`${row.comment_id}:${row.revision}`} row={row} token={token} onSaved={onSaved} onDeleted={onDeleted} onReload={onReload} onExpire={onExpire} />)}
      </ul>
      <footer className="cv-thread-foot">
        {comments.length > PREVIEW_COUNT
          ? <button type="button" className="fy-link-button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
              {expanded ? 'Show fewer comments' : `Show all ${comments.length} comments`}
            </button>
          : <span />}
        <Link className="fy-link" to={href}>Open issue →</Link>
      </footer>
    </article>
  )
}
