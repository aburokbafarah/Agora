import { motion } from 'framer-motion'
import { Check, HandHeart, Link2, LogOut, Pencil, ThumbsUp, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import IssueCard from '../components/IssueCard'
import { useMockAuth } from '../context/useMockAuth'
import { getCategories, getCities, getContributionsByUser, getIssues, getStates } from '../data/api'
import type { Category, CityOption, ContributionWithIssue, ID, IssueSummary, StateCode, StateOption, User } from '../data/types'

type Tab = 'issues' | 'contributions'
const tabs: { id: Tab; label: string }[] = [
  { id: 'issues', label: 'My issues' },
  { id: 'contributions', label: 'My contributions' },
]

const ease = [0.2, 0.8, 0.2, 1] as const

export default function MyProfile() {
  const { user, logOut, updateProfile } = useMockAuth()
  const navigate = useNavigate()
  const [categories, setCategories] = useState<Category[]>([])
  const [issues, setIssues] = useState<IssueSummary[] | null>(null)
  const [contributions, setContributions] = useState<ContributionWithIssue[] | null>(null)
  const [tab, setTab] = useState<Tab>('issues')
  const [error, setError] = useState<string | null>(null)
  const userId = user?.id

  useEffect(() => {
    if (userId === undefined) return
    let active = true
    Promise.all([getCategories(), getIssues({ authorId: userId }), getContributionsByUser(userId)]).then(([cats, mine, contribs]) => {
      if (!active) return
      setCategories(cats)
      setIssues(mine)
      setContributions(contribs)
    })
    return () => { active = false }
  }, [userId])

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  if (!user) return null

  const save = (patch: Parameters<typeof updateProfile>[0]) => {
    setError(null)
    updateProfile(patch).catch((err: Error) => setError(err.message))
  }

  const toggleInterest = (id: ID) => save({
    interests: user.interests.includes(id) ? user.interests.filter((i) => i !== id) : [...user.interests, id],
  })

  const handleLogOut = async () => {
    // Leave the protected page first so it doesn't bounce to /login.
    navigate('/', { replace: true })
    await logOut()
  }

  // Left/Right arrows move between tabs, as screen-reader users expect.
  const onTabKey = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const next = tab === 'issues' ? 'contributions' : 'issues'
    setTab(next)
    document.getElementById(`profile-tab-${next}`)?.focus()
  }

  return (
    <main className="profile">
      <div className="profile-side">
        <Identity user={user} onSave={save} />

        <section className="profile-block" aria-labelledby="interests-title">
          <h2 id="interests-title">What you care about</h2>
          <div className="chips profile-chips">
            {categories.map((c) => {
              const on = user.interests.includes(c.id)
              return (
                <button key={c.id} type="button" className="chip" aria-pressed={on} onClick={() => toggleInterest(c.id)}>
                  <span className="chip-dot" style={{ background: c.color }} aria-hidden="true" />
                  {c.name}
                  {on && <Check size={16} strokeWidth={3} aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        </section>

        <section className="profile-block" aria-label="Visibility">
          <div className="switch-row">
            <span id="profile-visibility">Let nearby people find me</span>
            <button
              type="button"
              role="switch"
              className="switch"
              aria-checked={user.visible}
              aria-labelledby="profile-visibility"
              onClick={() => save({ visible: !user.visible })}
            >
              <motion.span className="switch-knob" layout transition={{ type: 'spring', stiffness: 600, damping: 35 }} />
            </button>
          </div>
          <p className="signup-hint">
            People near you who share your interests will see your name and city, never your email or exact location.
          </p>
        </section>

        {error && <p className="auth-error" role="alert">{error}</p>}

        <button type="button" className="btn btn-outline profile-logout" onClick={handleLogOut}>
          <LogOut size={18} aria-hidden="true" /> Log out
        </button>
      </div>

      <div className="profile-main">
        <div className="profile-tabs" role="tablist" aria-label="Your activity">
          {tabs.map((t) => (
            <button
              key={t.id}
              id={`profile-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              aria-controls="profile-panel"
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={onTabKey}
              className="profile-tab"
            >
              {t.label}
              {tab === t.id && <motion.span className="profile-tab-underline" layoutId="profile-tab-underline" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
            </button>
          ))}
        </div>

        <div id="profile-panel" role="tabpanel" aria-labelledby={`profile-tab-${tab}`} className="profile-panel">
          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease }}>
            {tab === 'issues' && (issues === null ? <div className="rail-skeleton" /> : issues.length === 0 ? (
              <div className="issue-empty">
                <p>You haven’t raised an issue yet.</p>
                <Link className="btn btn-primary" to="/issues/new">Raise an issue</Link>
              </div>
            ) : (
              <ul className="panel-list profile-list">
                {issues.map((issue) => (
                  <li key={issue.id}><IssueCard issue={issue} category={categoryById.get(issue.categoryId)} /></li>
                ))}
              </ul>
            ))}

            {tab === 'contributions' && (contributions === null ? <div className="rail-skeleton" /> : contributions.length === 0 ? (
              <div className="issue-empty">
                <p>No contributions yet.</p>
                <Link className="btn btn-primary" to="/issues">Find an issue</Link>
              </div>
            ) : (
              <ul className="feed profile-list">
                {contributions.map((c) => <li key={c.id} className="feed-item"><ContributionRow contribution={c} /></li>)}
              </ul>
            ))}
          </motion.div>
        </div>
      </div>
    </main>
  )
}

function ContributionRow({ contribution: c }: { contribution: ContributionWithIssue }) {
  const what = {
    pledge: { icon: <HandHeart size={16} aria-hidden="true" />, label: 'Pledge', text: c.kind === 'pledge' ? `“${c.text}”` : '' },
    volunteer: { icon: <Users size={16} aria-hidden="true" />, label: 'Volunteer', text: 'Signed up to help.' },
    resource: { icon: <Link2 size={16} aria-hidden="true" />, label: 'Resource', text: c.kind === 'resource' ? c.title : '' },
    endorse: { icon: <ThumbsUp size={16} aria-hidden="true" />, label: 'Endorsed', text: '' },
  }[c.kind]
  return (
    <>
      <span className="feed-kind">{what.icon} {what.label}</span>
      {what.text && <p className="feed-main">{what.text}</p>}
      <p className="feed-by">on <Link to={`/issues/${c.issueId}`}>{c.issueTitle}</Link></p>
    </>
  )
}

/** Name and city/state, with a small inline editor. */
function Identity({ user, onSave }: { user: User; onSave: (patch: { name: string; city: string; state: StateCode }) => void }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState<StateCode>(user.state)
  const [problem, setProblem] = useState<string | null>(null)
  const [states, setStates] = useState<StateOption[]>([])
  const [cities, setCities] = useState<CityOption[]>([])

  useEffect(() => {
    if (!editing || states.length) return
    let active = true
    Promise.all([getStates(), getCities()]).then(([s, c]) => {
      if (!active) return
      setStates(s)
      setCities(c)
    })
    return () => { active = false }
  }, [editing, states.length])

  const start = () => {
    setName(user.name)
    setCity(user.city)
    setState(user.state)
    setProblem(null)
    setEditing(true)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return setProblem('Your name can’t be empty.')
    if (!city.trim()) return setProblem('Which city?')
    onSave({ name, city, state })
    setEditing(false)
  }

  if (!editing) {
    return (
      <header className="profile-identity">
        <h1>{user.name}</h1>
        <p>
          {user.city}, {user.state}
          <button type="button" className="item-action" onClick={start} aria-label="Edit your name and city">
            <Pencil size={14} aria-hidden="true" /> Edit
          </button>
        </p>
      </header>
    )
  }

  return (
    <form className="profile-identity-form" onSubmit={submit} noValidate>
      <label className="field">
        <span>Name</span>
        <input autoFocus autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="form-row">
        <label className="field">
          <span>City</span>
          <input list="profile-cities" autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)} />
          <datalist id="profile-cities">
            {cities.filter((c) => c.state === state).map((c) => <option key={c.city} value={c.city} />)}
          </datalist>
        </label>
        <label className="field">
          <span>State</span>
          <select autoComplete="address-level1" value={state} onChange={(e) => setState(e.target.value as StateCode)}>
            {states.length === 0 && <option value={state}>{state}</option>}
            {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
        </label>
      </div>
      {problem && <p className="field-error" role="alert">{problem}</p>}
      <div className="item-edit-actions">
        <button type="button" className="btn btn-outline" onClick={() => setEditing(false)}>Cancel</button>
        <button type="submit" className="btn btn-primary">Save</button>
      </div>
    </form>
  )
}
