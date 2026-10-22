import { createContext, useContext } from 'react'
import type { ProfilePatch, SignUpInput, User } from '../data/types'

export interface MockAuthValue {
  /** The logged-in user, or null. */
  user: User | null
  /** True while a saved session is being restored on page load. */
  loading: boolean
  signUp: (input: SignUpInput) => Promise<User>
  logIn: (email: string, password: string) => Promise<User>
  logOut: () => Promise<void>
  /** Shows the change immediately, then settles on what the API saved (or reverts and throws). */
  updateProfile: (patch: ProfilePatch) => Promise<User>
}

export const MockAuthContext = createContext<MockAuthValue | null>(null)

export function useMockAuth(): MockAuthValue {
  const value = useContext(MockAuthContext)
  if (!value) throw new Error('useMockAuth must be used inside <MockAuthProvider>')
  return value
}
