import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useEffect, useRef, useState } from 'react'
import { api, ApiError, errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { supabase } from '../auth/provider'
import { MyAgora } from '../features/account/MyAgora'
import { Feedback } from '../features/common'
import './account.css'
export default function AccountPage() {
  useDocumentTitle('My Agora')
  const auth = useAuth()
  // Signed in with a profile, the page is the My Agora dashboard (its header holds the page's h1).
  const dashboard = !!(auth.session && auth.profile)
  return <main className={`workspace${dashboard ? ' account-dashboard' : ''}`} id="main-content">{!dashboard && <header className="page-heading"><h1>My Agora</h1></header>}<AccountForm key={auth.identity} /></main>
}
function AccountForm() {
  const auth = useAuth(); const [username, setUsername] = useState(''); const [name, setName] = useState(''); const [password, setPassword] = useState(''); const [pending, setPending] = useState(false); const [error, setError] = useState(''); const [success, setSuccess] = useState('')
  const busy = useRef(false); const c = useRef<AbortController | null>(null); const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; c.current?.abort() } }, [])
  const save = async () => {
    if (busy.current || !auth.session) return
    busy.current = true; setPending(true); setError(''); c.current = new AbortController()
    try { await api.provision(username, name, { token: auth.session.access_token, signal: c.current.signal }); if (mounted.current) { setSuccess('Profile ready.'); auth.reloadProfile() } }
    catch (e) { if (mounted.current) { setError(errorMessage(e)); if (e instanceof ApiError && e.status === 401) auth.expire() } }
    finally { busy.current = false; if (mounted.current) setPending(false) }
  }
  const recover = async () => {
    if (!supabase || busy.current) return
    busy.current = true; setPending(true); setError('')
    try {
      const { error: e } = await supabase.auth.updateUser({ password })
      if (e) throw e
      if (mounted.current) { setSuccess('Password updated by your provider.'); setPassword('') }
    } catch { if (mounted.current) setError('Password could not be changed. Try the recovery link again.') }
    finally { busy.current = false; if (mounted.current) setPending(false) }
  }
  if (!auth.available) return <p className="notice" role="status">Sign-in is unavailable right now. Public evidence and published issues can be read without an account.</p>
  if (auth.loading) return <p role="status">Checking session…</p>
  if (!auth.session) return <><p>Use Log In above to sign in through the configured provider.</p><Feedback error={auth.error} /></>
  const recoveryForm = auth.recovery && <form className="account-form" onSubmit={e => { e.preventDefault(); void recover() }}><label>New password<input type="password" autoComplete="new-password" required value={password} disabled={pending} onChange={e => setPassword(e.target.value)} /></label><button type="submit" disabled={pending}>Update provider password</button></form>
  if (auth.profile) return <>
    <Feedback error={auth.error || error} loading={pending} /><p role="status" className="dash-page-status">{success}</p>
    <MyAgora profile={auth.profile} token={auth.session.access_token} recoveryForm={recoveryForm} />
  </>
  return <section className="filter-panel"><Feedback error={auth.error || error} loading={auth.profileStatus === 'loading' || pending} /><p role="status">{success}</p>
    {recoveryForm}
    {auth.profileStatus !== 'loading' && <form className="account-form" onSubmit={e => { e.preventDefault(); void save() }}><h2>New profile setup</h2><p>If your existing account is inactive, this form cannot reactivate it. Contact the team through its approved channel.</p><label>Username<input autoComplete="username" pattern="[A-Za-z0-9_]{3,32}" minLength={3} maxLength={32} required disabled={pending} value={username} onChange={e => setUsername(e.target.value)} /></label><p className="fine-print">3–32 ASCII letters, digits or underscores; stored lowercase.</p><label>Public display name<input autoComplete="nickname" maxLength={80} required disabled={pending} value={name} onChange={e => setName(e.target.value)} /></label><button type="submit" disabled={pending}>Create my profile</button></form>}
  </section>
}
