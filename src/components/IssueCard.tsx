import { MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Category, IssueSummary } from '../data/types'
import './IssueCard.css'

type IssueCardProps = {
  issue: IssueSummary
  category?: Category
  /** Why it's shown, e.g. "12 mi away". Only used where a list is personalized. */
  reason?: string
}

/** Title, location, category tag, and supporter count. Nothing else, per CLAUDE.md. */
export default function IssueCard({ issue, category, reason }: IssueCardProps) {
  const location = issue.scope === 'national' ? 'National' : [issue.city, issue.state].filter(Boolean).join(', ')
  const supporters = issue.supporterCount

  return (
    <Link className="issue-card" to={`/issues/${issue.id}`}>
      {reason && <span className="card-reason">{reason}</span>}
      {category && (
        <span className="tag">
          <span className="tag-dot" style={{ background: category.color }} aria-hidden="true" />
          {category.name}
        </span>
      )}
      <h3 className="issue-card-title">{issue.title}</h3>
      <div className="issue-card-footer">
        <span className="issue-card-location">
          <MapPin size={16} aria-hidden="true" />
          {location}
        </span>
        <span className="issue-card-supporters">
          <strong>{supporters}</strong> {supporters === 1 ? 'supporter' : 'supporters'}
        </span>
      </div>
    </Link>
  )
}
