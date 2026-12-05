import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import type { Comment, Issue, IssueDetail } from '../../src/api/types'
import { displayTitle, publishedDate } from '../../src/features/issues/format'
import ConversationPage from '../../src/pages/Conversation'
import IssuesPage from '../../src/pages/Issues'
import { authState, issue as issueFixture } from './fixtures'

const auth = vi.hoisted(() => ({ current: null as unknown }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => auth.current }))

const signedOut = () => ({ ...authState(), session: null, identity: 'anonymous', profile: null, profileStatus: 'unavailable' as const })
const row = (id: string, title: string, description = ''): Issue => ({ issue_id: id, title, description, created_at: '', published_at: '2026-11-30T01:34:45Z' })
const ISSUES: Record<string, { issue: Issue; topic: string; scope: string; citations: number; comments: number }> = {
  rent: { issue: row('rent', 'Rising rent in Census Tract 1.00 (18141000100)', 'Rent burden'), topic: 'housing', scope: 'geo:2020:tract:18141000100', citations: 2, comments: 3 },
  marion: { issue: row('marion', 'Housing insecurity in Marion County', 'Bills'), topic: 'housing', scope: 'geo:2020:county:18097', citations: 1, comments: 0 },
  distress: { issue: row('distress', 'Frequent mental distress', 'Mental health'), topic: 'health', scope: 'geo:2020:tract:18141000200', citations: 1, comments: 1 },
  crashes: { issue: row('crashes', 'Fatal crashes in 2023', 'Crashes'), topic: 'road_safety', scope: 'geo:2020:county:18141', citations: 3, comments: 0 },
}
const ids = Object.keys(ISSUES)
const matches = (id: string, q: string) => !q || `${ISSUES[id].issue.title} ${ISSUES[id].issue.description}`.toLowerCase().includes(q.toLowerCase())

let ranking: { items: unknown[]; fallback: boolean }

beforeEach(() => {
  auth.current = authState()
  ranking = { items: [{ ...ISSUES.distress.issue, score: 9 }, { ...ISSUES.rent.issue, score: 3 }, { ...ISSUES.crashes.issue, score: 0 }], fallback: false }
  vi.spyOn(api, 'issues').mockImplementation(async (q, _after, _signal, category) =>
    ({ items: ids.filter(id => (!category || ISSUES[id].topic === category) && matches(id, q)).map(id => ISSUES[id].issue), next: null }))
  vi.spyOn(api, 'issueCount').mockImplementation(async category => ids.filter(id => !category || ISSUES[id].topic === category).length)
  vi.spyOn(api, 'issue').mockImplementation(async id => ({
    ...issueFixture, ...ISSUES[id].issue, categories: [{ category_id: ISSUES[id].topic, name: ISSUES[id].topic }], scope: [{ geography_id: ISSUES[id].scope }],
    citations: Array.from({ length: ISSUES[id].citations }, (_, i) => ({ ...issueFixture.citations[0], evidence_id: `e${i}` })), citations_next: null,
  }) as IssueDetail)
  vi.spyOn(api, 'list').mockImplementation(async (path, query, access) => {
    if (path === '/issues') return api.issues('', String(query.after ?? ''), access?.signal, query.category as string | undefined) as never
    const id = path.split('/')[2]
    const items: Comment[] = Array.from({ length: ISSUES[id]?.comments ?? 0 }, (_, i) => ({ comment_id: `${id}-${i}`, issue_id: id, body: 'Hi', created_at: '2026-12-01T00:00:00Z', revision: 1, author_display_name: 'Pat', is_owner: false }))
    return { items, next: null } as never
  })
  vi.spyOn(api, 'request').mockImplementation(async path => {
    if (path === '/me/recommendations') return ranking
    if (path.startsWith('/for-you?')) {
      const area = new URLSearchParams(path.split('?')[1]).get('area') ?? ''
      return { items: ids.map(id => ({ issue_id: id, title: ISSUES[id].issue.title, score: 3, topic_match: false, area_match: ISSUES[id].scope.includes(area), evidence_match: false, support: [] })) }
    }
    if (path === '/me/preferences') return { area: null, topics: [] }
    throw new Error(`unexpected ${path}`)
  })
})

let navigateTo: ReturnType<typeof useNavigate>
function Where() { const location = useLocation(); navigateTo = useNavigate(); return <output data-testid="where">{location.pathname + location.search}</output> }
const where = () => screen.getByTestId('where').textContent
const renderPage = (url = '/issues', onOpenAuth = vi.fn()) => ({
  onOpenAuth,
  ...render(<MemoryRouter initialEntries={[url]}><Routes>
    <Route path="/issues" element={<IssuesPage onOpenAuth={onOpenAuth} />} />
    <Route path="/conversation" element={<ConversationPage onOpenAuth={onOpenAuth} />} />
  </Routes><Where /></MemoryRouter>),
})
const titles = () => screen.getAllByRole('article').map(card => within(card).getByRole('heading').textContent)
const tile = (name: RegExp) => within(screen.getByRole('group', { name: 'Filter by topic' })).getByRole('button', { name })

it('shows the script heading and intro, and none of the removed helper text', async () => {
  renderPage()
  expect(screen.getByRole('heading', { level: 1, name: 'What matters to your community?' })).toHaveClass('script-heading')
  expect(screen.getByText('Pick a topic or search to find an issue, then read the facts or join the conversation.')).toBeInTheDocument()
  await screen.findAllByRole('article')
  for (const gone of [/COMMUNITY ISSUES/, /Not sure what to search for/, /Choose a topic\. These are starting points/, /Type at least two letters/, /This is not a search for organizations/, /Browse all issues/, /See issues matched to your interests/, /REVIEWED COMMUNITY ISSUE/])
    expect(document.body).not.toHaveTextContent(gone)
})

it('topic tiles show counts, All is selected, and clicking a topic filters results and updates the URL', async () => {
  renderPage()
  expect(await within(tile(/^All/)).findByText('4 issues')).toBeInTheDocument()
  expect(within(tile(/^Housing/)).getByText('2 issues')).toBeInTheDocument()
  expect(within(tile(/^Road safety/)).getByText('1 issue')).toBeInTheDocument()
  expect(tile(/^All/)).toHaveAttribute('aria-pressed', 'true')
  await screen.findAllByRole('article')
  expect(titles()).toHaveLength(4)

  await userEvent.click(tile(/^Housing/))
  expect(where()).toBe('/issues?topic=housing')
  expect(tile(/^Housing/)).toHaveAttribute('aria-pressed', 'true')
  await waitFor(() => expect(titles()).toEqual(['Rising rent in Census Tract 1.00', 'Housing insecurity in Marion County']))
  expect(api.issues).toHaveBeenLastCalledWith('', '', expect.any(AbortSignal), 'housing')
  expect(screen.getByText(/Showing 2 housing issues/)).toBeInTheDocument()

  await userEvent.click(tile(/^Health/))
  await waitFor(() => expect(titles()).toEqual(['Frequent mental distress']))
  act(() => navigateTo(-1)) // browser back
  await waitFor(() => expect(tile(/^Housing/)).toHaveAttribute('aria-pressed', 'true'))
  await waitFor(() => expect(titles()).toHaveLength(2))
})

it('search narrows within the selected topic as you type (debounced, two letters minimum) and clears with ×', async () => {
  renderPage('/issues?topic=housing')
  await waitFor(() => expect(titles()).toHaveLength(2))
  const box = screen.getByLabelText('Search community issues')
  expect(box).toHaveAttribute('placeholder', 'Or search by keyword…')
  await userEvent.type(box, 'r')
  await new Promise(resolve => setTimeout(resolve, 400))
  expect(api.issues).not.toHaveBeenCalledWith('r', '', expect.anything(), 'housing') // one letter is not a search
  await userEvent.type(box, 'ent')
  await waitFor(() => expect(api.issues).toHaveBeenLastCalledWith('rent', '', expect.any(AbortSignal), 'housing'))
  expect(where()).toBe('/issues?topic=housing&q=rent')
  await waitFor(() => expect(titles()).toEqual(['Rising rent in Census Tract 1.00']))
  expect(screen.getByText(/Showing 1 housing issue matching “rent”/)).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
  expect(box).toHaveValue('')
  await waitFor(() => expect(where()).toBe('/issues?topic=housing'))
  await waitFor(() => expect(titles()).toHaveLength(2))
})

it('cards show the topic band, a clean title, info row and two buttons that link correctly', async () => {
  renderPage('/issues?topic=housing')
  const card = (await screen.findByRole('heading', { name: 'Rising rent in Census Tract 1.00' })).closest('article') as HTMLElement
  expect(card.querySelector('.iss-band')).toHaveTextContent('Housing')
  expect(within(card).getByRole('link', { name: 'Rising rent in Census Tract 1.00' })).toHaveAttribute('href', '/issues/rent')
  expect(card).not.toHaveTextContent('18141000100')
  expect(card).not.toHaveTextContent('Rent burden') // no summary paragraph
  expect(await within(card).findByText('Census tract 1.00, St. Joseph County')).toBeInTheDocument()
  expect(within(card).getByText('Published Nov 30, 2026')).toBeInTheDocument()
  expect(within(card).getByText('2 sources')).toBeInTheDocument()
  expect(await within(card).findByText('3 comments')).toBeInTheDocument()
  await waitFor(() => expect(within(card).getByRole('link', { name: /^Join the conversation/ })).toHaveAttribute('href', '/conversation?area=18141&issue=rent'))
  expect(within(card).getByRole('link', { name: /^Read more/ })).toHaveAttribute('href', '/issues/rent')

  const marion = screen.getByRole('heading', { name: 'Housing insecurity in Marion County' }).closest('article') as HTMLElement
  await waitFor(() => expect(within(marion).getByRole('link', { name: /^Join the conversation/ })).toHaveAttribute('href', '/conversation?area=18097&issue=marion'))
  expect(await within(marion).findByText('0 comments')).toBeInTheDocument()
})

it('"Join the conversation" opens the conversation with that issue selected', async () => {
  renderPage('/issues?topic=health')
  const card = (await screen.findByRole('heading', { name: 'Frequent mental distress' })).closest('article') as HTMLElement
  const join = within(card).getByRole('link', { name: /^Join the conversation/ })
  await waitFor(() => expect(join).toHaveAttribute('href', '/conversation?area=18141&issue=distress'))
  await userEvent.click(join)
  expect(await screen.findByRole('heading', { level: 1, name: 'Conversation in St. Joseph County' })).toBeInTheDocument()
  await waitFor(() => expect(screen.getByLabelText('Issue')).toHaveValue('distress'))
  const thread = (await screen.findByRole('heading', { name: 'Frequent mental distress', level: 3 })).closest('article')
  expect(thread).toHaveClass('is-focused')
})

it('a conversation link with only ?issue= finds the area from the issue', async () => {
  renderPage('/conversation?issue=marion')
  await waitFor(() => expect(where()).toBe('/conversation?area=18097&issue=marion'))
  expect(await screen.findByRole('heading', { level: 1, name: 'Conversation in Marion County' })).toBeInTheDocument()
})

it('signed out, the interests toggle opens the sign-in drawer', async () => {
  auth.current = signedOut()
  const { onOpenAuth } = renderPage()
  await screen.findAllByRole('article')
  const toggle = screen.getByRole('button', { name: 'Matched to your interests' })
  await userEvent.click(toggle)
  expect(onOpenAuth).toHaveBeenCalledWith('login')
  expect(api.request).not.toHaveBeenCalledWith('/me/recommendations', expect.anything())
  expect(where()).toBe('/issues') // no filter turned on while signed out
  expect(toggle).toHaveAttribute('aria-pressed', 'false')
  expect(titles()).toHaveLength(4)
})

it('signed out with a shared ?matched=1 link: asks to log in and still shows all issues', async () => {
  auth.current = signedOut()
  const { onOpenAuth } = renderPage('/issues?matched=1')
  const note = await screen.findByText(/Log in to see issues matched to your interests/)
  await waitFor(() => expect(titles()).toHaveLength(4))
  await userEvent.click(within(note).getByRole('button', { name: 'Log in' }))
  expect(onOpenAuth).toHaveBeenCalledWith('login')
})

it('starting a search adds one history entry, so Back returns to the unsearched list', async () => {
  renderPage('/issues?topic=housing')
  await waitFor(() => expect(titles()).toHaveLength(2))
  const box = screen.getByLabelText('Search community issues')
  await userEvent.type(box, 'ren')
  await waitFor(() => expect(where()).toBe('/issues?topic=housing&q=ren'))
  await userEvent.type(box, 't')
  await waitFor(() => expect(where()).toBe('/issues?topic=housing&q=rent'))
  act(() => navigateTo(-1))
  await waitFor(() => expect(where()).toBe('/issues?topic=housing'))
  await waitFor(() => expect(box).toHaveValue(''))
  await waitFor(() => expect(titles()).toHaveLength(2))
})

it('matched list leaves out an issue that fails to load instead of failing', async () => {
  const original = vi.mocked(api.issue).getMockImplementation()!
  vi.mocked(api.issue).mockImplementation(async (id, signal) => { if (id === 'rent') throw new ApiError(404, 'not_found'); return original(id, signal) })
  renderPage('/issues?matched=1')
  await waitFor(() => expect(titles()).toEqual(['Frequent mental distress']))
  expect(screen.queryByRole('alert')).toBeNull()
})

it('signed in, the interests toggle shows the For You ranking (score above 0), filtered by topic and in the URL', async () => {
  renderPage()
  await screen.findAllByRole('article')
  await userEvent.click(screen.getByRole('button', { name: 'Matched to your interests' }))
  expect(where()).toBe('/issues?matched=1')
  expect(screen.getByRole('button', { name: 'Matched to your interests' })).toHaveAttribute('aria-pressed', 'true')
  await waitFor(() => expect(titles()).toEqual(['Frequent mental distress', 'Rising rent in Census Tract 1.00']))
  expect(api.request).toHaveBeenCalledWith('/me/recommendations', expect.objectContaining({ token: 'token-fixture-A' }))
  expect(screen.getByText(/Showing 2 issues matched to your interests/)).toBeInTheDocument()
  await userEvent.click(tile(/^Housing/))
  await waitFor(() => expect(titles()).toEqual(['Rising rent in Census Tract 1.00']))
  expect(where()).toBe('/issues?matched=1&topic=housing')
})

it('signed in without saved interests, the toggle points to For You', async () => {
  ranking = { items: [], fallback: true }
  renderPage('/issues?matched=1')
  expect(await screen.findByRole('link', { name: 'Choose them on For You' })).toHaveAttribute('href', '/for-you')
})

it('empty state names the topic and query, and Clear filters resets everything', async () => {
  renderPage('/issues?topic=road_safety&q=rent')
  expect(await screen.findByText('No road safety issues match “rent”. Try another topic or clear the search.')).toBeInTheDocument()
  const clearButtons = screen.getAllByRole('button', { name: 'Clear filters' })
  await userEvent.click(clearButtons[clearButtons.length - 1])
  expect(where()).toBe('/issues')
  expect(screen.getByLabelText('Search community issues')).toHaveValue('')
  await waitFor(() => expect(titles()).toHaveLength(4))
})

it('shows loading skeletons, then an inline error with Retry', async () => {
  const original = vi.mocked(api.issues).getMockImplementation()!
  // Tile counts read the same route, so fail every call until Retry.
  vi.mocked(api.issues).mockRejectedValue(new ApiError(503, 'service_unavailable', true))
  renderPage()
  expect(screen.getByLabelText('Loading issues')).toBeInTheDocument()
  const alert = await screen.findByRole('alert')
  vi.mocked(api.issues).mockImplementation(original)
  await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
  await waitFor(() => expect(titles()).toHaveLength(4))
})

it('formats titles and dates for display', () => {
  expect(displayTitle('Housing in Area (18141000100)')).toBe('Housing in Area')
  expect(displayTitle('Crashes (geo:2020:county:18141) in 2023')).toBe('Crashes in 2023')
  expect(displayTitle('Rent (and utilities) in 2023')).toBe('Rent (and utilities) in 2023')
  expect(publishedDate('2026-11-03T15:44:10Z')).toBe('Nov 3, 2026')
})

it('matched list shows an error with Retry when no matched issue can be loaded', async () => {
  const original = vi.mocked(api.issue).getMockImplementation()!
  vi.mocked(api.issue).mockRejectedValue(new ApiError(0, 'network_unavailable', true))
  renderPage('/issues?matched=1')
  const alert = await screen.findByRole('alert')
  vi.mocked(api.issue).mockImplementation(original)
  await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
  await waitFor(() => expect(titles()).toEqual(['Frequent mental distress', 'Rising rent in Census Tract 1.00']))
})

it('a shared ?matched=1 link says it is checking the account while the session loads', () => {
  auth.current = { ...signedOut(), loading: true }
  renderPage('/issues?matched=1')
  expect(screen.getByText('Checking your account…')).toBeInTheDocument()
  expect(screen.queryByText(/Set up your profile/)).toBeNull()
})

it('area filter: picking a county shows its issues (including its census tracts), updates the URL and the tile counts', async () => {
  renderPage()
  await waitFor(() => expect(titles()).toHaveLength(4))
  const select = screen.getByLabelText('Filter by area')
  expect(select).toHaveValue('')
  expect(within(select).getByRole('option', { name: 'All areas' })).toBeInTheDocument()
  await userEvent.selectOptions(select, '18141')
  expect(where()).toBe('/issues?area=18141')
  expect(api.request).toHaveBeenCalledWith('/for-you?area=18141', expect.anything())
  await waitFor(() => expect(titles()).toEqual(['Rising rent in Census Tract 1.00', 'Frequent mental distress', 'Fatal crashes in 2023']))
  expect(screen.getByText(/Showing 3 issues in St. Joseph County/)).toBeInTheDocument()
  await waitFor(() => expect(within(tile(/^All/)).getByText('3 issues')).toBeInTheDocument())
  expect(within(tile(/^Housing/)).getByText('1 issue')).toBeInTheDocument()

  await userEvent.click(tile(/^Housing/))
  expect(where()).toBe('/issues?area=18141&topic=housing')
  await waitFor(() => expect(titles()).toEqual(['Rising rent in Census Tract 1.00']))
  expect(screen.getByText(/Showing 1 housing issue in St. Joseph County/)).toBeInTheDocument()
})

it('area filter works from a shared link, names the area in the empty state, and Clear filters resets it', async () => {
  renderPage('/issues?area=18097&topic=health')
  expect(screen.getByLabelText('Filter by area')).toHaveValue('18097')
  expect(await screen.findByText('No health issues in Marion County yet. Try another topic or area.')).toBeInTheDocument()
  await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' }).at(-1)!)
  expect(where()).toBe('/issues')
  expect(screen.getByLabelText('Filter by area')).toHaveValue('')
  await waitFor(() => expect(titles()).toHaveLength(4))
})

it('area filter also narrows the matched-to-your-interests list', async () => {
  renderPage('/issues?matched=1&area=18141')
  await waitFor(() => expect(titles()).toEqual(['Frequent mental distress', 'Rising rent in Census Tract 1.00']))
  await userEvent.selectOptions(screen.getByLabelText('Filter by area'), '18097')
  expect(await screen.findByText(/No issues in Marion County matched to your interests yet/)).toBeInTheDocument()
})

it('an unknown or malformed ?area= is ignored and dropped from the URL', async () => {
  renderPage('/issues?area=99999&topic=housing')
  await waitFor(() => expect(where()).toBe('/issues?topic=housing'))
  await waitFor(() => expect(titles()).toHaveLength(2))
  expect(screen.getByLabelText('Filter by area')).toHaveValue('')
})

it('area lookup failure shows an error with Retry', async () => {
  const original = vi.mocked(api.request).getMockImplementation()!
  vi.mocked(api.request).mockImplementation(async (path, ...rest) => {
    if (path.startsWith('/for-you?')) throw new ApiError(503, 'service_unavailable', true)
    return original(path, ...rest)
  })
  renderPage('/issues?area=18141')
  expect(screen.getByLabelText('Loading issues')).toBeInTheDocument()
  const alert = await screen.findByRole('alert')
  vi.mocked(api.request).mockImplementation(original)
  await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
  await waitFor(() => expect(titles()).toHaveLength(3))
})

it('with an area chosen, every page is read before filtering (matches on later pages are found)', async () => {
  const many = Array.from({ length: 25 }, (_, i) => row(`x${i}`, `Other issue ${i}`))
  const pages = [[...many.slice(0, 20)], [...many.slice(20), ISSUES.marion.issue]]
  vi.mocked(api.issues).mockImplementation(async (_q, after) => ({ items: pages[after ? 1 : 0], next: after ? null : 'page-2' }))
  renderPage('/issues?area=18097')
  await waitFor(() => expect(titles()).toEqual(['Housing insecurity in Marion County']))
  expect(screen.getByText(/Showing 1 issue in Marion County/)).not.toHaveTextContent('+')
  expect(screen.queryByText(/No issues in Marion County/)).toBeNull()
  expect(screen.queryByRole('button', { name: 'Load more issues' })).toBeNull()
})

it('with an area chosen, a failing later page shows Retry once instead of retrying in a loop', async () => {
  const many = Array.from({ length: 20 }, (_, i) => row(`x${i}`, `Other issue ${i}`))
  let fail = true
  vi.mocked(api.issues).mockImplementation(async (_q, after) => {
    if (after && fail) throw new ApiError(503, 'service_unavailable', true)
    return after ? { items: [ISSUES.marion.issue], next: null } : { items: many, next: 'page-2' }
  })
  renderPage('/issues?area=18097')
  const alert = await screen.findByRole('alert')
  await new Promise(resolve => setTimeout(resolve, 200))
  const laterPageCalls = vi.mocked(api.issues).mock.calls.filter(call => call[1] === 'page-2' && call[3] === undefined)
  expect(laterPageCalls.length).toBeLessThanOrEqual(2) // results + the All tile count, not a loop
  fail = false
  await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
  await waitFor(() => expect(titles()).toEqual(['Housing insecurity in Marion County']))
})
