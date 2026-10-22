import { createContext, useContext } from 'react'

/**
 * @typedef {Object} AuthValue
 * @property {import('@supabase/supabase-js').User | null} user
 * @property {import('@supabase/supabase-js').Session | null} session
 * @property {boolean} loading
 * @property {boolean} passwordRecovery True after a password reset link signs the user in, until they set a new password
 * @property {(input: { email: string, password: string, displayName: string }) => Promise<any>} signUp
 * @property {(input: { email: string, password: string }) => Promise<any>} signIn
 * @property {() => Promise<any>} signOut
 * @property {(email: string) => Promise<any>} resetPassword
 * @property {(password: string) => Promise<any>} updatePassword
 */

/** @type {import('react').Context<AuthValue | null>} */
export const AuthContext = createContext(null)

/** @returns {AuthValue} */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}