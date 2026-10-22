import { motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import IssueCard from '../components/IssueCard'
import PersonCard from '../components/PersonCard'
import { useMockAuth } from '../context/useMockAuth'
import { getCategories, getRecommendations } from '../data/api'
import type { Category, Recommendations } from '../data/types'

const ease = [0.2, 0.8, 0.2, 1] as const

export default function Dashboard() {
  const { user } = useMockAuth()
  const [recs, setRecs] = useState<Recommendations | null>(null)
  const [categories, setCategories] = useState<Category[]>([])

  useEffect(() => {
    if (!user) return
    let active = true
    Promise.all([getRecommendations(user), getCategories()]).then(([r, cats]) => {
      if (!active) return
      setRecs(r)
      setCategories(cats)
    })
    return () => { active = false }
  }, [user])

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  if (!user) return null
  const firstName = user.name.split(' ')[0]

  return (
    <main className="home">
      <header className="home-greeting">
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease }}>
          Hi, {firstName}.
        </motion.h1>
        <p>Here’s what’s happening around {user.city}, {user.state}.</p>
      </header>

      <Rail
        title="Issues near you"
        loading={recs === null}
        empty={<><p>Nothing near you yet.</p><Link className="btn btn-primary" to="/issues">Browse issues</Link></>}
        items={(recs?.issues ?? []).map((r) => ({
          key: r.issue.id,
          node: <IssueCard issue={r.issue} category={categoryById.get(r.issue.categoryId)} reason={r.reason} />,
        }))}
      />

      <Rail
        title="People who care about what you care about"
        loading={recs === null}
        empty={<><p>No one shares your interests yet.</p><Link className="btn btn-primary" to="/issues">Browse issues</Link></>}
        items={(recs?.people ?? []).map((m) => ({
          key: m.person.id,
          node: <PersonCard person={m.person} reason={m.reason} />,
        }))}
      />
    </main>
  )
}

type RailProps = {
  title: string
  loading: boolean
  empty: ReactNode
  items: { key: number; node: ReactNode }[]
}

/** A titled row that scrolls sideways, snapping to each card. */
function Rail({ title, loading, empty, items }: RailProps) {
  const id = `rail-${title.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <section className="rail-section" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {loading ? (
        <ul className="rail" aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => <li key={i} className="rail-skeleton" />)}
        </ul>
      ) : items.length === 0 ? (
        <div className="issue-empty">{empty}</div>
      ) : (
        // Focusable so keyboard users can scroll it with the arrow keys.
        <ul className="rail" tabIndex={0} aria-labelledby={id}>
          {items.map((item, i) => (
            <motion.li
              key={item.key}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25, delay: Math.min(i, 6) * 0.04, ease }}
            >
              {item.node}
            </motion.li>
          ))}
        </ul>
      )}
    </section>
  )
}
