import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import AccountPage from '../../src/pages/Account'
import { authState } from './fixtures'

const auth = vi.hoisted(() => ({ current: null as unknown }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => auth.current }))

it('signed out, My Agora explains what it offers and opens Log in / Sign up', async () => {
  auth.current = { ...authState(), session: null, identity: 'anonymous', profile: null, profileStatus: 'unavailable' }
  const onOpenAuth = vi.fn()
  render(<MemoryRouter><AccountPage onOpenAuth={onOpenAuth} /></MemoryRouter>)
  expect(screen.getByRole('heading', { level: 1, name: 'My Agora' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: 'Log in to see your Agora' })).toBeInTheDocument()
  expect(screen.getByText('Save your area and the topics you follow.')).toBeInTheDocument()
  expect(screen.queryByText(/configured provider|Use Log In above/)).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))
  expect(onOpenAuth.mock.calls).toEqual([['login'], ['signup']])
})
