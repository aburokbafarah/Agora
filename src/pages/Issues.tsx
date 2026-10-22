import { AnimatePresence, motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import FilterChip from '../components/FilterChip'
import IssueCard from '../components/IssueCard'
import { getCategories, getCities, getIssues, getStates } from '../data/api'
import type { Category, CityOption, IssueScope, IssueSummary, StateCode, StateOption } from '../data/types'

// URL query keys. Everything about the view lives in the URL so it can be shared and survives reloads.
const TAB = 'tab'
const Q = 'q'
const CATEGORY = 'category'
const STATE = 'state'
const CITY = 'city'

const tabs: { scope: IssueScope; label: string }[] = [
  { scope: 'national', label: 'National' },
  { scope: 'local', label: 'Local' },
]

const SEARCH_DELAY_MS = 200

export default function Issues() {
  const [params, setParams] = useSearchParams()
  const scope: IssueScope = params.get(TAB) === 'local' ? 'local' : 'national'
  const q = params.get(Q) ?? ''
  const categorySlug = params.get(CATEGORY) ?? ''
  const stateCode = params.get(STATE) ?? ''
  const city = params.get(CITY) ?? ''

  const [categories, setCategories] = useState<Category[] | null>(null)
  const [states, setStates] = useState<StateOption[]>([])
  const [cities, setCities] = useState<CityOption[]>([])
  // Results remember which filters produced them, so "loading" is just "the URL has moved on".
  const [loaded, setLoaded] = useState<{ key: string; issues: IssueSummary[] } | null>(null)
  const filterKey = JSON.stringify([scope, q, categorySlug, stateCode, city])
  const results = loaded?.issues ?? null
  const loading = loaded?.key !== filterKey

  useEffect(() => {
    let active = true
    Promise.all([getCategories(), getStates(), getCities()]).then(([cats, sts, cts]) => {
      if (!active) return
      setCategories(cats)
      setStates(sts)
      setCities(cts)
    })
    return () => { active = false }
  }, [])

  const category = categories?.find((c) => c.slug === categorySlug)
  const stateName = states.find((s) => s.code === stateCode)?.name
  const categoryById = useMemo(() => new Map(categories?.map((c) => [c.id, c])), [categories])

  // Fetch whenever the URL filters change, after a short pause so typing doesn't fire a request per key.
  useEffect(() => {
    if (!categories) return
    let active = true
    const timer = setTimeout(() => {
      getIssues({
        scope,
        q: q || undefined,
        categoryId: categories.find((c) => c.slug === categorySlug)?.id,
        state: scope === 'local' && stateCode ? (stateCode as StateCode) : undefined,
        city: scope === 'local' && city ? city : undefined,
        sort: 'popular',
      }).then((issues) => {
        if (active) setLoaded({ key: JSON.stringify([scope, q, categorySlug, stateCode, city]), issues })
      })
    }, SEARCH_DELAY_MS)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [categories, scope, q, categorySlug, stateCode, city])

  /** Set or remove query params. Typing replaces history; filter changes add an entry. */
  const setFilters = (changes: Record<string, string | null>, replace = false) => {
    setParams((current) => {
      const next = new URLSearchParams(current)
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      return next
    }, { replace })
  }

  // National issues have no location, so switching to National drops state and city.
  const selectTab = (next: IssueScope) => {
    if (next === scope) return
    setFilters(next === 'national' ? { [TAB]: null, [STATE]: null, [CITY]: null } : { [TAB]: 'local' })
  }

  const hasFilters = Boolean(q || categorySlug || (scope === 'local' && (stateCode || city)))
  const clearFilters = () => setFilters({ [Q]: null, [CATEGORY]: null, [STATE]: null, [CITY]: null })

  return (
    <main className="issues-page">
      <h1 className="sr-only">Issues</h1>

      <div className="issues-tabs" role="tablist" aria-label="Issue scope">
        {tabs.map((tab) => (
          <button
            key={tab.scope}
            type="button"
            role="tab"
            className="issues-tab"
            aria-selected={scope === tab.scope}
            aria-controls="issues-results"
            id={`issues-tab-${tab.scope}`}
            tabIndex={scope === tab.scope ? 0 : -1}
            onClick={() => selectTab(tab.scope)}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
              const next = scope === 'national' ? 'local' : 'national'
              selectTab(next)
              document.getElementById(`issues-tab-${next}`)?.focus()
            }}
          >
            {tab.label}
            {scope === tab.scope && (
              <motion.span
                className="issues-tab-underline"
                layoutId="issues-tab-underline"
                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              />
            )}
          </button>
        ))}
      </div>

      <label className="issues-search">
        <Search size={28} aria-hidden="true" />
        <span className="sr-only">Search issues</span>
        <input
          type="search"
          placeholder="Search issues"
          value={q}
          onChange={(e) => setFilters({ [Q]: e.target.value }, true)}
        />
      </label>

      <div className="issues-filters">
        <FilterChip label="Category" value={category?.name} onClear={() => setFilters({ [CATEGORY]: null })}>
          {(close) => (categories ?? []).map((c) => (
            <button
              key={c.id}
              type="button"
              className="filter-option"
              aria-pressed={c.slug === categorySlug}
              onClick={() => { setFilters({ [CATEGORY]: c.slug }); close() }}
            >
              <span className="tag-dot" style={{ background: c.color }} aria-hidden="true" />
              {c.name}
            </button>
          ))}
        </FilterChip>

        {scope === 'local' && (
          <>
            <FilterChip label="State" value={stateName} onClear={() => setFilters({ [STATE]: null, [CITY]: null })}>
              {(close) => (
                <StatePicker
                  states={states}
                  selected={stateCode}
                  onPick={(code) => { setFilters({ [STATE]: code, [CITY]: null }); close() }}
                />
              )}
            </FilterChip>
            <FilterChip label="City" value={city || undefined} onClear={() => setFilters({ [CITY]: null })}>
              {(close) => (
                <CityPicker
                  initial={city}
                  suggestions={cities.filter((c) => !stateCode || c.state === stateCode)}
                  onPick={(value) => { setFilters({ [CITY]: value }); close() }}
                />
              )}
            </FilterChip>
          </>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {results && !loading ? `${results.length} ${results.length === 1 ? 'issue' : 'issues'}` : ''}
      </p>

      <div id="issues-results" role="tabpanel" className={`issues-results${loading ? ' is-loading' : ''}`} aria-busy={loading}>
        {results === null ? (
          <ul className="issue-grid" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => <li key={i} className="issue-skeleton" />)}
          </ul>
        ) : results.length === 0 && !loading ? (
          <div className="empty-state">
            <p>{hasFilters ? 'No issues match that yet.' : 'No issues here yet.'}</p>
            {hasFilters
              ? <button type="button" className="btn btn-primary" onClick={clearFilters}>Clear filters</button>
              : <Link className="btn btn-primary" to="/issues/new">Raise an issue</Link>}
          </div>
        ) : (
          <ul className="issue-grid">
            <AnimatePresence mode="popLayout" initial={false}>
              {results.map((issue, i) => (
                <motion.li
                  key={issue.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.25, delay: Math.min(i, 8) * 0.03 } }}
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
                >
                  <IssueCard issue={issue} category={categoryById.get(issue.categoryId)} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </main>
  )
}

function StatePicker({ states, selected, onPick }: { states: StateOption[]; selected: string; onPick: (code: string) => void }) {
  const [filter, setFilter] = useState('')
  const needle = filter.trim().toLowerCase()
  const shown = states.filter((s) => !needle || s.name.toLowerCase().includes(needle) || s.code.toLowerCase() === needle)
  return (
    <>
      <input
        autoFocus
        className="filter-input"
        placeholder="Type a state"
        aria-label="Filter states"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />
      {shown.map((s) => (
        <button key={s.code} type="button" className="filter-option" aria-pressed={s.code === selected} onClick={() => onPick(s.code)}>
          {s.name}
        </button>
      ))}
    </>
  )
}

function CityPicker({ initial, suggestions, onPick }: { initial: string; suggestions: CityOption[]; onPick: (city: string) => void }) {
  const [value, setValue] = useState(initial)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onPick(value.trim())
  }
  return (
    <form className="filter-form" onSubmit={submit}>
      <input
        autoFocus
        className="filter-input"
        placeholder="Type a city"
        aria-label="City"
        list="issue-city-suggestions"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <datalist id="issue-city-suggestions">
        {suggestions.map((c) => <option key={`${c.city}|${c.state}`} value={c.city} />)}
      </datalist>
      <button type="submit" className="btn btn-primary">Apply</button>
    </form>
  )
}
