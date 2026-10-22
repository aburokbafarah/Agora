import { useEffect, useState } from 'react'
import { AuthContext } from './useAuth.js'
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient'

const notConfigured = () =>
  Promise.resolve({ data: {}, error: new Error('Supabase is not configured.') })

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [passwordRecovery, setPasswordRecovery] = useState(false)

  useEffect(() => {
    let mounted = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
      if (event === 'SIGNED_OUT') setPasswordRecovery(false)
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      setLoading(false)
    })

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return
      if (error) console.error('Unable to restore the Supabase session:', error.message)
      setSession(data.session)
      setUser(data.session?.user ?? null)
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const signUp = ({ email, password, displayName }) =>
    isSupabaseConfigured
      ? supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName } },
      })
      : notConfigured()

  const signIn = ({ email, password }) =>
    isSupabaseConfigured ? supabase.auth.signInWithPassword({ email, password }) : notConfigured()

  const signOut = () => supabase.auth.signOut()

  const resetPassword = (email) =>
    isSupabaseConfigured
      ? supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      : notConfigured()

  const updatePassword = async (password) => {
    const result = await supabase.auth.updateUser({ password })
    if (!result.error) setPasswordRecovery(false)
    return result
  }

  return (
    <AuthContext.Provider
      value={{ user, session, loading, passwordRecovery, signUp, signIn, signOut, resetPassword, updatePassword }}
    >
      {children}
    </AuthContext.Provider>
  )
}
