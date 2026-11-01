import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { api, ApiError, errorMessage } from '../api/client'
import type { Profile } from '../api/types'
import { supabase, authAvailable } from './provider'

type ProfileState = { identity: string; token: string | null; profile: Profile | null; status: 'loading' | 'ready' | 'unavailable'; error: string }
export type AuthState = { available: boolean; session: Session | null; loading: boolean; identity: string; profile: Profile | null; profileStatus: ProfileState['status']; error: string; reloadProfile: () => void; logout: () => Promise<void>; expire: () => void; recovery: boolean }
const Context = createContext<AuthState | null>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const currentSession = useRef<Session | null>(null)
  const [loading, setLoading] = useState(authAvailable)
  const [error, setError] = useState('')
  const [recovery, setRecovery] = useState(false)
  const [reload, setReload] = useState(0)
  const [record, setRecord] = useState<ProfileState | null>(null)
  const identity = session?.user.id ?? 'anonymous'
  const token = session?.access_token ?? null
  useEffect(() => {
    if (!supabase) return
    let alive = true; let eventSeen = false
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      eventSeen = true
      if (!alive) return
      currentSession.current = next; setSession(next); setLoading(false); if (event !== 'SIGNED_OUT') setError('')
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (!next) setRecovery(false)
    })
    void supabase.auth.getSession().then(({ data: initial, error: e }) => {
      if (alive && !eventSeen) { currentSession.current = initial.session; setSession(initial.session); setLoading(false); if (e) setError('Session unavailable. Please sign in again.') }
    }).catch(() => { if (alive && !eventSeen) { setLoading(false); setError('Session unavailable. Please sign in again.') } })
    return () => { alive = false; data.subscription.unsubscribe() }
  }, [])
  useEffect(() => {
    if (!token) return
    const controller = new AbortController(); let alive = true
    const isCurrent = () => currentSession.current?.user.id === identity && currentSession.current?.access_token === token
    const base = { identity, token }
    setRecord({ ...base, profile: null, status: 'loading', error: '' })
    void api.me({ token, signal: controller.signal }).then(profile => {
      if (alive && isCurrent()) setRecord({ ...base, profile, status: 'ready', error: '' })
    }).catch(e => {
      if (!alive || !isCurrent()) return
      if (e instanceof ApiError && e.status === 401) { currentSession.current = null; setSession(null); setError('Session expired. Please sign in again.'); void supabase?.auth.signOut({ scope: 'local' }) }
      else setRecord({ ...base, profile: null, status: 'unavailable', error: e instanceof ApiError && e.status === 403 ? 'A new profile may need setup, or this account may be inactive. Existing inactive accounts cannot be reactivated here.' : errorMessage(e) })
    })
    return () => { alive = false; controller.abort() }
  }, [token, identity, reload])
  const current = record?.identity === identity && record?.token === token ? record : null
  const expire = () => { if (currentSession.current?.user.id !== identity || currentSession.current?.access_token !== token) return; currentSession.current = null; setSession(null); setRecord(null); setError('Session expired. Please sign in again.'); void supabase?.auth.signOut({ scope: 'local' }) }
  const logout = async () => {
    currentSession.current = null; setSession(null); setRecord(null); setRecovery(false); setError('')
    const result = await supabase?.auth.signOut({ scope: 'local' })
    if (result?.error && !currentSession.current) setError('Local session cleared. Provider sign-out could not be confirmed.')
  }
  return <Context.Provider value={{ available: authAvailable, session, loading, identity, profile: current?.profile ?? null, profileStatus: current?.status ?? (token ? 'loading' : 'unavailable'), error: current?.error || error, reloadProfile: () => setReload(v => v + 1), logout, expire, recovery }}>{children}</Context.Provider>
}
export function useAuth() { const v = useContext(Context); if (!v) throw new Error('AuthProvider required'); return v }
