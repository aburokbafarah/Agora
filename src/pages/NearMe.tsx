import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import IssueCard from '../components/IssueCard'
import PersonCard from '../components/PersonCard'
import UsMap from '../components/UsMap'
import type { MapDot } from '../components/UsMap'
import { useMockAuth } from '../context/useMockAuth'
import { getCategories, getIssues, getStates, getVisiblePeople } from '../data/api'
import type { Category, IssueSummary, PublicUser, StateCode } from '../data/types'

type Mode = 'issues' | 'people'

type Loaded = {
  issues: IssueSummary[]
  people: PublicUser[]
  stateNames: Map<StateCode, string>
  categories: Map<number, Category>
}

const ease = [0.2, 0.8, 0.2, 1] as const

/** One dot per city, sized by how many things are there. */
function dotsByCity(items: { city: string | null; state: StateCode | null; lat: number | null; lng: number | null }[], noun: [string, string]): MapDot[] {
  const byCity = new Map<string, MapDot>()
  for (const item of items) {
    if (!item.city || !item.state || item.lat === null || item.lng === null) continue
    const key = `${item.city}|${item.state}`
    const dot = byCity.get(key) ?? { key, lat: item.lat, lng: item.lng, state: item.state, label: '', count: 0 }
    dot.count += 1
    byCity.set(key, dot)
  }
  return [...byCity.values()].map((dot) => {
    const [city, state] = dot.key.split('|')
    return { ...dot, label: `${city}, ${state}: ${dot.count} ${dot.count === 1 ? noun[0] : noun[1]}` }
  })
}

export default function NearMe() {
  const { user } = useMockAuth()
  const [data, setData] = useState<Loaded | null>(null)
  const [mode, setMode] = useState<Mode>('issues')
  const [selected, setSelected] = useState<StateCode | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([getIssues({ scope: 'local', sort: 'popular' }), getVisiblePeople(), getStates(), getCategories()]).then(
      ([issues, people, states, categories]) => {
        if (!active) return
        setData({
          issues,
          people,
          stateNames: new Map(states.map((s) => [s.code, s.name])),
          categories: new Map(categories.map((c) => [c.id, c])),
        })
      },
    )
    return () => { active = false }
  }, [])

  const dots = useMemo(() => {
    if (!data) return []
    return mode === 'issues' ? dotsByCity(data.issues, ['issue', 'issues']) : dotsByCity(data.people, ['person', 'people'])
  }, [data, mode])

  if (!user) return null
  const homeState = user.state
  const stateName = (code: StateCode) => data?.stateNames.get(code) ?? code

  const issuesHere = data && selected ? data.issues.filter((i) => i.state === selected) : []
  const peopleHere = data && selected ? data.people.filter((p) => p.state === selected) : []

  return (
    <main className="near-me">
      <header className="near-me-header">
        <h1>Near {user.city}.</h1>
        <div className="segmented" role="group" aria-label="Show on the map">
          {(['issues', 'people'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {mode === m && <motion.span className="segmented-thumb" layoutId="near-me-mode" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
              <span className="segmented-label">{m === 'issues' ? 'Issues' : 'People'}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="near-me-layout">
        <div className="near-me-map">
          {data ? (
            <UsMap
              stateNames={data.stateNames}
              dots={dots}
              dotStyle={mode === 'issues' ? 'issue' : 'person'}
              homeState={homeState}
              selected={selected}
              onSelect={setSelected}
            />
          ) : (
            <div className="map-skeleton" aria-hidden="true" />
          )}
        </div>

        <aside className="near-me-panel" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${selected ?? 'none'}-${mode}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease }}
            >
              {!selected ? (
                <div className="panel-intro">
                  <h2>Tap a state.</h2>
                  <p>{mode === 'issues' ? 'See the issues people are raising there.' : 'See who there has opted in to be found.'}</p>
                  <button type="button" className="btn btn-primary" onClick={() => setSelected(homeState)}>
                    Show {stateName(homeState)}
                  </button>
                </div>
              ) : (
                <>
                  <div className="panel-head">
                    <button type="button" className="issue-back" onClick={() => setSelected(null)}>
                      <ArrowLeft size={18} aria-hidden="true" /> All states
                    </button>
                    <h2>{stateName(selected)}</h2>
                  </div>

                  {mode === 'issues' && (issuesHere.length === 0 ? (
                    <div className="issue-empty">
                      <p>No issues in {stateName(selected)} yet.</p>
                      <Link className="btn btn-primary" to="/issues/new">Raise one</Link>
                    </div>
                  ) : (
                    <ul className="panel-list">
                      {issuesHere.map((issue) => (
                        <li key={issue.id}><IssueCard issue={issue} category={data?.categories.get(issue.categoryId)} /></li>
                      ))}
                    </ul>
                  ))}

                  {mode === 'people' && (peopleHere.length === 0 ? (
                    <div className="issue-empty">
                      <p>No one in {stateName(selected)} has opted in yet.</p>
                      <button type="button" className="btn btn-primary" onClick={() => setSelected(null)}>See all states</button>
                    </div>
                  ) : (
                    <ul className="panel-list">
                      {peopleHere.map((person) => (
                        <li key={person.id}><PersonCard person={person} /></li>
                      ))}
                    </ul>
                  ))}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </aside>
      </div>
    </main>
  )
}
