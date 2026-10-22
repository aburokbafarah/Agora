import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import * as api from '../data/api'
import type { ID, ProfilePatch, SignUpInput, User } from '../data/types'
import { MockAuthContext } from './useMockAuth'

// Only the logged-in user's id is stored; the account itself comes from api.ts.
const SESSION_KEY = 'agora.session'

function readSession(): ID | null {
  try {
    const id = Number(localStorage.getItem(SESSION_KEY))
    return Number.isInteger(id) && id > 0 ? id : null
  } catch {
    return null
  }
}

function writeSession(id: ID | null) {
  try {
    if (id === null) localStorage.removeItem(SESSION_KEY)
    else localStorage.setItem(SESSION_KEY, String(id))
  } catch {
    // Storage blocked: the session lasts until reload.
  }
}

export function MockAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => readSession() !== null)

  useEffect(() => {
    const saved = readSession()
    if (saved === null) return
    let active = true
    api.resumeSession(saved)
      .then((restored) => {
        if (!active) return
        if (!restored) writeSession(null)
        setUser(restored)
      })
      .catch(() => writeSession(null))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const signUp = useCallback(async (input: SignUpInput) => {
    const created = await api.signUp(input)
    writeSession(created.id)
    setUser(created)
    return created
  }, [])

  const logIn = useCallback(async (email: string, password: string) => {
    const found = await api.logIn(email, password)
    writeSession(found.id)
    setUser(found)
    return found
  }, [])

  const logOut = useCallback(async () => {
    await api.logOut()
    writeSession(null)
    setUser(null)
  }, [])

  // Each save gets a number; only the newest one's reply is applied, so quick taps
  // (toggling several interests) don't flicker back through older states.
  const lastSave = useRef(0)
  const updateProfile = useCallback(async (patch: ProfilePatch) => {
    if (!user) throw new Error('Log in first.')
    const before = user
    const save = ++lastSave.current
    setUser({ ...before, ...patch })
    try {
      const saved = await api.updateProfile(patch)
      if (save === lastSave.current) setUser(saved)
      return saved
    } catch (err) {
      if (save === lastSave.current) setUser(before)
      throw err
    }
  }, [user])

  const value = useMemo(
    () => ({ user, loading, signUp, logIn, logOut, updateProfile }),
    [user, loading, signUp, logIn, logOut, updateProfile],
  )
  return <MockAuthContext.Provider value={value}>{children}</MockAuthContext.Provider>
}
