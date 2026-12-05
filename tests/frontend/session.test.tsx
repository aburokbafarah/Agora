import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider, useAuth } from '../../src/auth/AuthContext'
import AccountPage from '../../src/pages/Account'
import PersonalizedForYou from '../../src/pages/PersonalizedForYou'
import { api, ApiError } from '../../src/api/client'
import { deferred, session } from './fixtures'
import type { Session } from '@supabase/supabase-js'
import type { Profile } from '../../src/api/types'
const driver = vi.hoisted(() => ({ listener: undefined as undefined | ((event: string, session: unknown) => void), initial: Promise.resolve({ data: { session: null as unknown }, error: null }), signOut: vi.fn() }))
vi.mock('../../src/auth/provider', () => ({ authAvailable: true, authRedirect: 'http://localhost:5173/auth/callback', supabase: { auth: {
  onAuthStateChange: (listener: (event: string, session: unknown) => void) => { driver.listener = listener; return { data: { subscription: { unsubscribe: () => {} } } } },
  getSession: () => driver.initial, signOut: driver.signOut,
} } }))
const profile = (name: string): Profile => ({ user_id: `profile-${name}`, username: name.toLowerCase(), display_name: name, account_state: 'active', joined_on: '2026-01-01' })
function Observer() { const a = useAuth(); return <><p data-testid="identity">{a.identity}</p><p data-testid="profile">{a.profile?.display_name ?? 'No active profile'}</p><p>{a.error}</p><button onClick={() => void a.logout()}>Log out</button></> }
beforeEach(() => { driver.initial = Promise.resolve({ data: { session: null }, error: null }); driver.signOut.mockReset(); driver.signOut.mockImplementation(async () => { driver.listener?.('SIGNED_OUT', null); return { error: null } }) })
describe('SDK session and profile isolation (mock provider, real React context)', () => {
  it('ignores a late old-account profile and clears state on logout', async () => {
    const a = deferred<Profile>(); const b = deferred<Profile>(); vi.spyOn(api, 'me').mockImplementationOnce(() => a.promise).mockImplementationOnce(() => b.promise)
    render(<AuthProvider><Observer /></AuthProvider>); await act(async () => {})
    await act(async () => driver.listener?.('SIGNED_IN', session('A', 'token-A'))); await waitFor(() => expect(api.me).toHaveBeenCalledTimes(1))
    await act(async () => driver.listener?.('SIGNED_IN', session('B', 'token-B'))); await waitFor(() => expect(api.me).toHaveBeenCalledTimes(2))
    await act(async () => a.resolve(profile('Account A'))); expect(screen.getByTestId('profile')).not.toHaveTextContent('Account A')
    await act(async () => b.resolve(profile('Account B'))); expect(screen.getByTestId('profile')).toHaveTextContent('Account B')
    await userEvent.click(screen.getByRole('button', { name: 'Log out' })); expect(screen.getByTestId('identity')).toHaveTextContent('anonymous'); expect(screen.getByTestId('profile')).toHaveTextContent('No active profile')
  })
  it('does not let a late initial getSession override a newer account event', async () => {
    const initial = deferred<{ data: { session: Session | null }; error: null }>(); driver.initial = initial.promise; vi.spyOn(api, 'me').mockResolvedValue(profile('B'))
    render(<AuthProvider><Observer /></AuthProvider>); await act(async () => driver.listener?.('SIGNED_IN', session('B', 'token-B')))
    await act(async () => initial.resolve({ data: { session: session('A', 'token-A') }, error: null })); expect(screen.getByTestId('identity')).toHaveTextContent('B')
  })
  it('does not expire a newer account when an old profile request returns 401', async () => {
    const old = deferred<Profile>(); vi.spyOn(api, 'me').mockImplementationOnce(() => old.promise).mockResolvedValue(profile('B'))
    render(<AuthProvider><Observer /></AuthProvider>); await act(async () => driver.listener?.('SIGNED_IN', session('A', 'token-A'))); await waitFor(() => expect(api.me).toHaveBeenCalledTimes(1))
    await act(async () => driver.listener?.('SIGNED_IN', session('B', 'token-B'))); await act(async () => old.reject(new ApiError(401, 'invalid_token')))
    expect(screen.getByTestId('identity')).toHaveTextContent('B'); expect(driver.signOut).not.toHaveBeenCalled()
  })
  it('refreshes profile verification on token refresh and fails closed on inactive state', async () => {
    vi.spyOn(api, 'me').mockResolvedValueOnce(profile('A')).mockRejectedValueOnce(new ApiError(403, 'forbidden'))
    render(<AuthProvider><Observer /></AuthProvider>); await act(async () => driver.listener?.('SIGNED_IN', session('A', 'token-A'))); await screen.findByText('A', { selector: '[data-testid="profile"]' })
    await act(async () => driver.listener?.('TOKEN_REFRESHED', session('A', 'token-refreshed'))); await screen.findByText(/account may be inactive/)
    expect(screen.getByTestId('profile')).toHaveTextContent('No active profile'); expect(vi.mocked(api.me).mock.calls[1][0].token).toBe('token-refreshed')
  })
  it('provisions profile with verified token and actual form fields, not ownership fields', async () => {
    vi.spyOn(api, 'me').mockRejectedValueOnce(new ApiError(403, 'forbidden')).mockResolvedValue(profile('New user')); const provision = vi.spyOn(api, 'provision').mockResolvedValue(profile('New user'))
    render(<AuthProvider><MemoryRouter><AccountPage /></MemoryRouter></AuthProvider>); await act(async () => driver.listener?.('SIGNED_IN', session('A', 'token-A')))
    await userEvent.type(await screen.findByLabelText('Username'), 'new_user'); await userEvent.type(screen.getByLabelText('Public display name'), 'New user'); await userEvent.click(screen.getByRole('button', { name: 'Create my profile' }))
    await screen.findByRole('heading', { name: 'Hi, New' }); expect(provision).toHaveBeenCalledWith('new_user', 'New user', expect.objectContaining({ token: 'token-A' }))
  })
  it('saves multiple account interests and isolates analytics and choices when switching accounts', async () => {
    vi.spyOn(api, 'me').mockResolvedValue(profile('Test account'))
    vi.spyOn(api, 'geographies').mockResolvedValue({ items: [], next: null })
    const request = vi.spyOn(api, 'request').mockImplementation(async (path, access, method, body) => {
      if (path === '/me/preferences') {
        if (method === 'PUT') return body as never
        return { area: null, topics: access?.token === 'token-A' ? ['housing'] : ['road_safety'] } as never
      }
      return { items: [] } as never
    })
    render(<AuthProvider><MemoryRouter><PersonalizedForYou /></MemoryRouter></AuthProvider>)
    await act(async () => driver.listener?.('SIGNED_IN', session('A', 'token-A')))
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(screen.getByRole('button', { name: 'Housing' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Health' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Preferences saved.')).toBeInTheDocument()
    expect(request).toHaveBeenCalledWith('/me/preferences', expect.objectContaining({ token: 'token-A' }), 'PUT', { area: null, topics: ['housing', 'health'] })
    expect(screen.getByRole('link', { name: /SAMHSA/ })).toBeInTheDocument()
    await act(async () => driver.listener?.('SIGNED_IN', session('B', 'token-B')))
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(screen.getByRole('button', { name: 'Road safety' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Health' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByRole('link', { name: /SAMHSA/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /INDOT/ })).toBeInTheDocument()
  })
  it('clears identity on current-token 401 and preserves the expiry explanation', async () => {
    vi.spyOn(api, 'me').mockRejectedValue(new ApiError(401, 'invalid_token'))
    render(<AuthProvider><Observer /></AuthProvider>); await act(async () => driver.listener?.('SIGNED_IN', session('A', 'token-A')))
    await screen.findByText('Session expired. Please sign in again.'); expect(screen.getByTestId('identity')).toHaveTextContent('anonymous'); expect(screen.getByTestId('profile')).toHaveTextContent('No active profile')
  })
})
