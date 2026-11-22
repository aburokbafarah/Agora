import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError, errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { supabase } from '../auth/provider'
import { Feedback } from '../features/common'
export default function AccountPage() {
  const auth = useAuth()
  return <main className="workspace" id="main-content"><header className="page-heading"><p className="eyebrow">YOUR ACCOUNT</p><h1>A profile you control.</h1></header><AccountForm key={auth.identity} /></main>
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
  return <section className="filter-panel"><Feedback error={auth.error || error} loading={auth.profileStatus === 'loading' || pending} /><p role="status">{success}</p>
    {auth.recovery && <form className="account-form" onSubmit={e => { e.preventDefault(); void recover() }}><label>New password<input type="password" autoComplete="new-password" required value={password} disabled={pending} onChange={e => setPassword(e.target.value)} /></label><button type="submit" disabled={pending}>Update provider password</button></form>}
    {auth.profile ? <><h2>{auth.profile.display_name}</h2><p>@{auth.profile.username}</p><p>Your active profile is ready for commenting. Administrator status is not assigned by signup.</p><Link to="/for-you">Set the topics and area you want to follow</Link></> : auth.profileStatus !== 'loading' && <form className="account-form" onSubmit={e => { e.preventDefault(); void save() }}><h2>New profile setup</h2><p>If your existing account is inactive, this form cannot reactivate it. Contact the team through its approved channel.</p><label>Username<input autoComplete="username" pattern="[A-Za-z0-9_]{3,32}" minLength={3} maxLength={32} required disabled={pending} value={username} onChange={e => setUsername(e.target.value)} /></label><p className="fine-print">3–32 ASCII letters, digits or underscores; stored lowercase.</p><label>Public display name<input autoComplete="nickname" maxLength={80} required disabled={pending} value={name} onChange={e => setName(e.target.value)} /></label><button type="submit" disabled={pending}>Create my profile</button></form>}
    <button type="button" onClick={auth.reloadProfile} disabled={pending}>Refresh profile</button>
  </section>
}
