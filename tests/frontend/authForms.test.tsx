import { it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import LoginSignupDrawer from '../../src/components/auth/LoginSignupDrawer'
import AccountPage from '../../src/pages/Account'
import { authState, deferred } from './fixtures'
const sdk = vi.hoisted(() => ({ signInWithPassword: vi.fn(), signUp: vi.fn(), resetPasswordForEmail: vi.fn(), updateUser: vi.fn() }))
let auth = { ...authState(), session: null as ReturnType<typeof authState>['session'], identity: 'anonymous' }
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => auth }))
vi.mock('../../src/auth/provider', () => ({ authRedirect: 'http://localhost:5173/auth/callback', supabase: { auth: sdk } }))
beforeEach(() => { auth = { ...authState(), session: null, identity: 'anonymous' }; for (const f of Object.values(sdk)) f.mockReset() })
it('calls provider password sign-in, blocks duplicate submit and only reports success on resolution', async () => {
  const result = deferred<{ error: null }>(); sdk.signInWithPassword.mockImplementation(() => result.promise)
  render(<MemoryRouter><LoginSignupDrawer open onClose={() => {}} /></MemoryRouter>)
  await userEvent.type(screen.getByLabelText(/^Email/), 'fixture@example.test'); await userEvent.type(screen.getByLabelText(/^Password/), 'fixture-password')
  await userEvent.dblClick(screen.getByRole('button', { name: 'Log in', exact: true })); expect(sdk.signInWithPassword).toHaveBeenCalledTimes(1); expect(screen.queryByText(/Signed in. Continue/)).not.toBeInTheDocument()
  result.resolve({ error: null }); await screen.findByText(/Signed in. Continue to profile/)
  expect(sdk.signInWithPassword).toHaveBeenCalledWith({ email: 'fixture@example.test', password: 'fixture-password' })
})
it('uses provider signup confirmation contract with approved callback; never creates a local password', async () => {
  sdk.signUp.mockResolvedValue({ data: { session: null }, error: null })
  render(<MemoryRouter><LoginSignupDrawer open initialMode="signup" onClose={() => {}} /></MemoryRouter>)
  await userEvent.type(screen.getByLabelText(/^Email/), 'fixture@example.test'); await userEvent.type(screen.getByLabelText(/^Password/), 'fixture-password'); await userEvent.type(screen.getByLabelText(/^Confirm password/), 'fixture-password')
  await userEvent.click(screen.getByRole('button', { name: 'Create account', exact: true })); await screen.findByText(/Request accepted. Check your email/)
  expect(sdk.signUp).toHaveBeenCalledWith({ email: 'fixture@example.test', password: 'fixture-password', options: { emailRedirectTo: 'http://localhost:5173/auth/callback' } })
})
it('reports provider errors without fabricated success and keeps email for recovery', async () => {
  sdk.signInWithPassword.mockResolvedValue({ error: new Error('fixture failure') })
  render(<MemoryRouter><LoginSignupDrawer open onClose={() => {}} /></MemoryRouter>)
  await userEvent.type(screen.getByLabelText(/^Email/), 'fixture@example.test'); await userEvent.type(screen.getByLabelText(/^Password/), 'fixture-password'); await userEvent.click(screen.getByRole('button', { name: 'Log in', exact: true }))
  await screen.findByRole('alert'); expect(screen.queryByText(/Signed in. Continue/)).not.toBeInTheDocument(); expect(screen.getByLabelText(/^Email/)).toHaveValue('fixture@example.test')
  sdk.resetPasswordForEmail.mockResolvedValue({ error: null }); await userEvent.click(screen.getByRole('button', { name: 'Forgot password?' })); await userEvent.click(screen.getByRole('button', { name: 'Request recovery link' })); await screen.findByText(/If this email is eligible/)
  expect(sdk.resetPasswordForEmail).toHaveBeenCalledWith('fixture@example.test', { redirectTo: 'http://localhost:5173/auth/callback' })
})
it('handles recovery password errors through the provider without hanging pending state', async () => {
  auth = { ...authState(), recovery: true }; sdk.updateUser.mockRejectedValue(new Error('fixture provider unavailable'))
  render(<MemoryRouter><AccountPage /></MemoryRouter>); await userEvent.type(screen.getByLabelText('New password'), 'fixture-password'); await userEvent.click(screen.getByRole('button', { name: 'Update provider password' })); await screen.findByText(/Password could not be changed/)
  expect(screen.getByRole('button', { name: 'Update provider password' })).toBeEnabled(); expect(screen.getByLabelText('New password')).toHaveValue('fixture-password')
})
