import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
const method = import.meta.env.VITE_AUTH_METHOD as string | undefined
const redirect = import.meta.env.VITE_AUTH_REDIRECT_URL as string | undefined
function safeBrowserKey(value: string) {
  if (value.startsWith('sb_publishable_')) return true
  // Decode only to reject privileged keys in configuration, NEVER authenticate.
  try { return JSON.parse(atob(value.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'anon' } catch { return false }
}
function configured() {
  if (!url || !key || !redirect || method !== 'email_password' || !safeBrowserKey(key)) return false
  try { const u = new URL(url); const r = new URL(redirect); return u.protocol === 'https:' && !u.username && !u.password && (u.pathname === '' || u.pathname === '/') && !u.search && !u.hash && r.origin === window.location.origin && r.pathname === '/auth/callback' && !r.search && !r.hash } catch { return false }
}
export const authAvailable = configured()
export const authRedirect = redirect
export const supabase = authAvailable ? createClient(url!, key!, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null
