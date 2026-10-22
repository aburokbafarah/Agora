import type { PublicUser } from '../data/types'
import './PersonCard.css'

type PersonCardProps = {
  person: PublicUser
  /** Why they're shown, e.g. "Shares 3 interests". */
  reason?: string
}

/** Name, city, and why they're a match. City level only, never an exact location. */
export default function PersonCard({ person, reason }: PersonCardProps) {
  const initials = person.name.split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  return (
    <div className="person-card">
      {reason && <span className="card-reason">{reason}</span>}
      <span className="person-avatar" aria-hidden="true">{initials}</span>
      <p className="person-name">{person.name}</p>
      {person.city && <p className="person-city">{person.city}, {person.state}</p>}
    </div>
  )
}
