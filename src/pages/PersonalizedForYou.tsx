import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, ApiError, errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Reveal } from '../components/Reveal'
import { AtAGlance } from '../features/foryou/AtAGlance'
import { IssuesForYou } from '../features/foryou/IssuesForYou'
import { PreferenceBar, PreferencesPanel, type Preferences } from '../features/foryou/Preferences'
import { SectionError } from '../features/foryou/states'
import { AboutData, WhatYouCanDo } from '../features/foryou/WhatYouCanDo'
import ForYou from './ForYou'
import './forYou.css'

export default function PersonalizedForYou({ onOpenAuth }: { onOpenAuth?: (mode: 'login' | 'signup') => void }) {
  useDocumentTitle('For you')
  const auth = useAuth()
  const [params] = useSearchParams()
  const preview = ['explore', 'area', 'topic'].some(name => params.has(name))
  if (auth.loading && !preview) return <main className="workspace" id="main-content"><p role="status">Checking your session…</p></main>
  if (preview || !auth.session) return <ForYou key={auth.identity} onOpenAuth={onOpenAuth} signedIn={!!auth.session} />
  if (auth.profileStatus === 'loading') return <main className="workspace" id="main-content"><p role="status">Checking your account…</p></main>
  if (!auth.profile) return <main className="workspace" id="main-content">
    <h1>For you</h1><p>Set up your account profile to save interests and a focus area.</p>
    <Link to="/account">Go to your account</Link>{' · '}<Link to="/for-you?explore=1">Explore interests and areas</Link>
  </main>
  return <SavedDashboard key={auth.identity} token={auth.session.access_token} issue={params.get('issue')} />
}

function SavedDashboard({ token, issue }: { token: string; issue: string | null }) {
  const auth = useAuth()
  const [prefs, setPrefs] = useState<{ value?: Preferences; error?: string }>({})
  const [attempt, setAttempt] = useState(0)
  const [editing, setEditing] = useState<boolean | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    api.request<Preferences>('/me/preferences', { token, signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setPrefs({ value }) })
      .catch(e => {
        if (controller.signal.aborted) return
        setPrefs({ error: errorMessage(e) })
        if (e instanceof ApiError && e.status === 401) auth.expire()
      })
    return () => controller.abort()
  }, [token, attempt]) // eslint-disable-line react-hooks/exhaustive-deps

  async function save(next: Preferences) {
    const updated = await api.request<Preferences>('/me/preferences', { token }, 'PUT', next)
    setPrefs({ value: updated })
    setEditing(updated.area || updated.topics.length ? false : null)
    setMessage(updated.area || updated.topics.length ? 'Preferences saved.' : 'Preferences cleared.')
  }

  const value = prefs.value
  const hasPrefs = !!(value && (value.area || value.topics.length))
  // With nothing saved yet, the panel opens by itself and the sections that need choices stay hidden.
  const panelOpen = !!value && (editing ?? !hasPrefs)
  const choices = value ? `${value.area}|${value.topics.join()}` : ''

  return <main id="main-content" className="workspace for-you-page">
    <PreferenceBar prefs={value ?? null} editing={panelOpen} onEdit={() => setEditing(!panelOpen)} />
    <p className="fy-status" role="status">{message}</p>
    {prefs.error && <SectionError message={prefs.error} onRetry={() => { setPrefs({}); setAttempt(n => n + 1) }} />}
    {!value && !prefs.error && <div className="fy-card fy-skeleton" aria-label="Loading your choices" aria-busy="true"><span /><span /></div>}
    {value && <PreferencesPanel open={panelOpen} saved={value} intro={!hasPrefs} onSave={save} onClose={() => setEditing(false)} />}
    {value && hasPrefs && <>
      <Reveal><AtAGlance key={'glance:' + choices} token={token} area={value.area} topics={value.topics} issue={issue} /></Reveal>
      <Reveal><IssuesForYou key={'issues:' + choices} token={token} hasArea={!!value.area} /></Reveal>
    </>}
    <Reveal><WhatYouCanDo topics={value?.topics ?? []} area={value?.area ?? null} /></Reveal>
    <AboutData />
  </main>
}
