import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import AccountPage from '../../src/pages/Account'
import { authState } from './fixtures'

const sdk = vi.hoisted(() => ({ resetPasswordForEmail: vi.fn(), updateUser: vi.fn() }))
const auth = vi.hoisted(() => ({ current: null as unknown }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => auth.current }))
vi.mock('../../src/auth/provider', () => ({ authRedirect: 'http://localhost:5173/auth/callback', supabase: { auth: sdk } }))

type Prefs = { area: string | null; topics: string[] }
let prefs: Prefs
let failPut = false
let failPrefsOnce = false
const ranked = (id: string, score: number, flags: Partial<{ topic_match: boolean; area_match: boolean; evidence_match: boolean }> = {}) =>
  ({ issue_id: id, title: `Issue ${id}`, score, topic_match: false, area_match: false, evidence_match: false, support: [], ...flags })

function signedIn({ admin = false, recovery = false } = {}) {
  const base = authState()
  auth.current = { ...base, recovery, logout: vi.fn(async () => {}), session: { ...base.session, user: { ...base.session!.user, email: 'member@example.test' } },
    profile: { ...base.profile!, display_name: 'Farah Example', username: 'farah_a', joined_on: '2026-09-14', is_admin: admin } }
}
const renderPage = () => render(<MemoryRouter><AccountPage /></MemoryRouter>)

beforeEach(() => {
  prefs = { area: null, topics: [] }; failPut = false; failPrefsOnce = false
  for (const f of Object.values(sdk)) f.mockReset()
  signedIn()
  vi.spyOn(api, 'request').mockImplementation(async (path, _access, method = 'GET', body) => {
    if (path === '/me/preferences') {
      if (failPrefsOnce && method === 'GET') { failPrefsOnce = false; throw new ApiError(503, 'service_unavailable') }
      if (method === 'PUT') { if (failPut) throw new ApiError(503, 'service_unavailable'); prefs = body as Prefs }
      return prefs
    }
    if (path === '/me/insights') return { items: prefs.topics.map(topic => ({ topic, score: 58.1 })) }
    if (path === '/me/recommendations') return { items: [ranked('a', 11, { topic_match: true, area_match: true, evidence_match: true }), ranked('b', 5, { area_match: true }), ranked('c', 3, { topic_match: true }), ranked('d', 2), ranked('e', 0)] }
    throw new Error(`unexpected ${path}`)
  })
})

it('greets the member and drops the old account page text', async () => {
  renderPage()
  expect(screen.getByRole('heading', { level: 1, name: 'Hi, Farah' })).toBeInTheDocument()
  expect(screen.getByText('@farah_a')).toBeInTheDocument()
  expect(screen.getByText('Member since September 2026')).toBeInTheDocument()
  expect(screen.getByText('FE')).toBeInTheDocument()
  for (const old of ['YOUR ACCOUNT', 'A profile you control.', /Administrator status is not assigned/]) expect(screen.queryByText(old)).toBeNull()
  expect(screen.queryByRole('button', { name: 'Refresh profile' })).toBeNull()
  expect(await screen.findByText('Your comments will appear here.')).toBeInTheDocument()
  expect(screen.getByText('Others see your display name on your comments. Nothing else is public.')).toBeInTheDocument()
  expect(screen.getByText('member@example.test')).toBeInTheDocument()
})

it('shows the setup checklist until the area and topics are set, then hides it', async () => {
  renderPage()
  const progress = await screen.findByRole('progressbar', { name: 'Setup progress' })
  expect(progress).toHaveAttribute('aria-valuenow', '0')
  const checklist = screen.getByRole('region', { name: 'Get set up' })
  expect(within(checklist).getByText('0 of 2 done')).toBeInTheDocument()

  await userEvent.type(screen.getByLabelText('Enter your ZIP code'), '46556')
  await userEvent.click(screen.getByRole('button', { name: 'Save my area' }))
  await waitFor(() => expect(prefs).toEqual({ area: '18141', topics: [] }))
  expect(await screen.findByText('1 of 2 done')).toBeInTheDocument()
  expect(screen.getAllByText('St. Joseph County').length).toBeGreaterThan(0)

  await userEvent.click(screen.getByRole('button', { name: 'Housing' }))
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Get set up' })).toBeNull())
})

it('hides the checklist for a member who has already set everything up', async () => {
  prefs = { area: '18141', topics: ['health'] }
  renderPage()
  expect(await screen.findByRole('link', { name: 'See your area →' })).toHaveAttribute('href', '/for-you')
  expect(screen.queryByRole('region', { name: 'Get set up' })).toBeNull()
})

it('saves a topic chip immediately and confirms it, and reports a failed save', async () => {
  prefs = { area: '18141', topics: [] }
  renderPage()
  const housing = await screen.findByRole('button', { name: 'Housing' })
  expect(housing).toHaveAttribute('aria-pressed', 'false')
  await userEvent.click(housing)
  await waitFor(() => expect(api.request).toHaveBeenCalledWith('/me/preferences', expect.objectContaining({ token: expect.any(String) }), 'PUT', { area: '18141', topics: ['housing'] }))
  expect(await screen.findByText('Saved')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Housing' })).toHaveAttribute('aria-pressed', 'true')

  failPut = true
  await userEvent.click(screen.getByRole('button', { name: 'Health' }))
  expect(await screen.findByText(/Your topics could not be saved/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Health' })).toHaveAttribute('aria-pressed', 'false')
})

it('shows the publish card only to administrators', async () => {
  const first = renderPage()
  await screen.findByRole('region', { name: 'My topics' })
  expect(screen.queryByRole('region', { name: 'Publish an issue' })).toBeNull()
  first.unmount()
  signedIn({ admin: true })
  renderPage()
  const card = await screen.findByRole('region', { name: 'Publish an issue' })
  expect(within(card).getByRole('link', { name: 'Go to publishing →' })).toHaveAttribute('href', '/issues')
})

it('lists the top three ranked issues with why they match', async () => {
  renderPage()
  const section = await screen.findByRole('region', { name: 'Ranked for you' })
  const links = await within(section).findAllByRole('link', { name: /^Issue / })
  expect(links.map(link => link.getAttribute('href'))).toEqual(['/issues/a', '/issues/b', '/issues/c'])
  expect(within(links[0].closest('li') as HTMLElement).getAllByText(/Your topic|Your area|Evidence for your area/)).toHaveLength(3)
  expect(within(section).getByRole('link', { name: 'See all →' })).toHaveAttribute('href', '/for-you')
})

it('shows an inline error with Retry when the saved choices cannot load', async () => {
  failPrefsOnce = true
  renderPage()
  const area = await screen.findByRole('region', { name: 'My area' })
  await userEvent.click(await within(area).findByRole('button', { name: 'Retry' }))
  expect(await screen.findByLabelText('Enter your ZIP code')).toBeInTheDocument()
})

it('sends the existing password reset email and signs out', async () => {
  sdk.resetPasswordForEmail.mockResolvedValue({ error: null })
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }))
  expect(sdk.resetPasswordForEmail).toHaveBeenCalledWith('member@example.test', { redirectTo: 'http://localhost:5173/auth/callback' })
  expect(await screen.findByText('Check your email for a link to change your password.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  expect((auth.current as { logout: () => void }).logout).toHaveBeenCalled()
})
