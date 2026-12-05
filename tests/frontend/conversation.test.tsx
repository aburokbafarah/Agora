import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import type { Comment, CreatedComment, IssueDetail } from '../../src/api/types'
import { relativeTime } from '../../src/features/conversation/data'
import { AreaResults } from '../../src/features/map/AreaResults'
import ConversationPage from '../../src/pages/Conversation'
import { authState, county, deferred, issue as issueFixture } from './fixtures'

const auth = vi.hoisted(() => ({ current: null as unknown }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => auth.current }))

const signedOut = () => ({ ...authState(), session: null, identity: 'anonymous', profile: null, profileStatus: 'unavailable' as const })
const ranked = (id: string, title: string, areaMatch = true) => ({ issue_id: id, title, score: 5, topic_match: false, area_match: areaMatch, evidence_match: false, support: [] })
const topics: Record<string, string> = { a: 'housing', b: 'health', c: 'road_safety' }
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString()
const row = (id: string, issue: string, hours: number, owner = false, body = `Comment ${id}`): Comment =>
  ({ comment_id: id, issue_id: issue, body, created_at: hoursAgo(hours), revision: 1, author_display_name: owner ? 'Same name' : 'Pat Neighbor', is_owner: owner })

let comments: Record<string, Comment[]>
let preferences: { area: string | null; topics: string[] }

beforeEach(() => {
  auth.current = authState()
  preferences = { area: '18141', topics: [] }
  // Returned in id order, not time order, as the real endpoint does.
  comments = {
    a: [row('a1', 'a', 5), row('a2', 'a', 1, true), row('a3', 'a', 30), row('a4', 'a', 3)],
    b: [row('b1', 'b', 0.5, false, '<b>not bold</b>')],
    c: [],
  }
  vi.spyOn(api, 'request').mockImplementation(async (path, _access, method = 'GET', body) => {
    if (path.startsWith('/for-you?')) return { items: [ranked('a', 'Housing costs'), ranked('b', 'Mental distress'), ranked('c', 'Crashes on Main St'), ranked('far', 'Elsewhere', false)] }
    if (path.startsWith('/insights?')) return { items: [] }
    if (path.startsWith('/relates?')) return { result: null, reason: 'No comparison.' }
    if (path === '/me/preferences') { if (method === 'PUT') preferences = body as typeof preferences; return preferences }
    throw new Error(`unexpected ${path}`)
  })
  vi.spyOn(api, 'issue').mockImplementation(async id => ({ ...issueFixture, issue_id: id, categories: [{ category_id: topics[id], name: topics[id] }] }) as IssueDetail)
  vi.spyOn(api, 'list').mockImplementation(async path => {
    const id = path.split('/')[2]
    return { items: comments[id] ?? [], next: null } as never
  })
  vi.spyOn(api, 'geographies').mockResolvedValue({ items: [county('18141'), county('18097')], next: null })
})

const renderPage = (url = '/conversation?area=18141', onOpenAuth = vi.fn()) => ({
  onOpenAuth,
  ...render(<MemoryRouter initialEntries={[url]}><Routes><Route path="/conversation" element={<ConversationPage onOpenAuth={onOpenAuth} />} /></Routes></MemoryRouter>),
})
const thread = async (title: string) => (await screen.findByRole('heading', { name: title })).closest('article') as HTMLElement

// ---- Map card button ----

it('map card: "Join the conversation" links to the area, with and without comments, and For You link stays', async () => {
  preferences = { area: '18141', topics: [] }
  const { unmount } = render(<MemoryRouter><AreaResults county="18141" onChange={vi.fn()} onOpenAuth={vi.fn()} /></MemoryRouter>)
  const link = await screen.findByRole('link', { name: 'Join the conversation' })
  expect(link).toHaveAttribute('href', '/conversation?area=18141')
  expect(link).toHaveClass('map-button')
  expect(await screen.findByRole('link', { name: 'Go to For You' })).toHaveAttribute('href', '/for-you')
  unmount()

  comments = { a: [], b: [], c: [] }
  render(<MemoryRouter><AreaResults county="18097" onChange={vi.fn()} onOpenAuth={vi.fn()} /></MemoryRouter>)
  expect(await screen.findByText(/No comments yet on this area/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Join the conversation' })).toHaveAttribute('href', '/conversation?area=18097')
})

it('map card: signed out, the locked preview also links to the conversation without loading comments', async () => {
  auth.current = signedOut()
  render(<MemoryRouter><AreaResults county="18141" onChange={vi.fn()} onOpenAuth={vi.fn()} /></MemoryRouter>)
  expect(await screen.findByRole('link', { name: 'Join the conversation' })).toHaveAttribute('href', '/conversation?area=18141')
  expect(api.list).not.toHaveBeenCalled()
})

// ---- Conversation page ----

it('names the area (never the code) and shows the guidelines and the area issues', async () => {
  renderPage()
  expect(await screen.findByRole('heading', { level: 1, name: 'Conversation in St. Joseph County' })).toBeInTheDocument()
  expect(document.body).not.toHaveTextContent('18141')
  expect(screen.getByRole('heading', { name: 'Community guidelines' })).toBeInTheDocument()
  const box = (await screen.findByRole('heading', { name: 'Issues in this area' })).closest('section') as HTMLElement
  await waitFor(() => expect(within(box).getAllByRole('link').map(link => link.textContent)).toEqual(['Housing costs', 'Mental distress', 'Crashes on Main St']))
  expect(box).not.toHaveTextContent('Elsewhere')
})

it('signed out: comments are readable, the composer is locked and Log in / Sign up open the auth drawer', async () => {
  auth.current = signedOut()
  const { onOpenAuth } = renderPage()
  const composer = (await screen.findByRole('heading', { name: 'Start a conversation' })).closest('section') as HTMLElement
  expect(within(composer).getByText('Log in to join the conversation')).toBeInTheDocument()
  expect(within(composer).getByLabelText('Your comment')).toBeDisabled()
  expect(within(composer).getByLabelText('Issue')).toBeDisabled()
  expect(within(composer).queryByRole('button', { name: 'Post' })).toBeNull()
  await userEvent.click(within(composer).getByRole('button', { name: 'Log in' }))
  await userEvent.click(within(composer).getByRole('button', { name: 'Sign up' }))
  expect(onOpenAuth.mock.calls).toEqual([['login'], ['signup']])
  expect(await thread('Housing costs')).toHaveTextContent('Comment a2')
  expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
  expect(api.list).toHaveBeenCalledWith('/issues/a/comments', { after: '', limit: 100 }, expect.objectContaining({ token: null }))
})

it('feed: newest activity first, 3 latest comments with names and relative times, then Show all', async () => {
  renderPage()
  await screen.findByRole('heading', { name: 'Housing costs' })
  const titles = screen.getAllByRole('article').map(card => within(card).getByRole('heading').textContent)
  expect(titles).toEqual(['Mental distress', 'Housing costs'])  // road safety issue has no comments, so no card
  const housing = await thread('Housing costs')
  expect(within(housing).getByText('4 comments')).toBeInTheDocument()
  expect(within(housing).getByText('Housing')).toBeInTheDocument()
  expect(within(housing).getAllByRole('listitem').map(item => item.querySelector('.cv-comment-body')?.textContent)).toEqual(['Comment a2', 'Comment a4', 'Comment a1'])
  expect(within(housing).getByText('1 hour ago')).toBeInTheDocument()
  expect(within(housing).getByRole('link', { name: 'Housing costs' })).toHaveAttribute('href', '/issues/a')
  expect(within(housing).getByRole('link', { name: 'Open issue →' })).toHaveAttribute('href', '/issues/a')
  expect(within(housing).queryByRole('button', { name: /Reply/ })).toBeNull()
  await userEvent.click(within(housing).getByRole('button', { name: 'Show all 4 comments' }))
  expect(within(housing).getAllByRole('listitem')).toHaveLength(4)
})

it('renders comment text as plain text and shows only display names', async () => {
  renderPage()
  const health = await thread('Mental distress')
  expect(within(health).getByText('<b>not bold</b>')).toBeInTheDocument()
  expect(health.querySelector('b')).toBeNull()
  expect(health).toHaveTextContent('Pat Neighbor')
  expect(document.body).not.toHaveTextContent('profile-fixture-A')
})

it('own comments show Edit and Delete, others do not; delete asks first and uses the revision', async () => {
  vi.spyOn(api, 'changeComment').mockResolvedValue({ deleted: true, comment_id: 'a2' })
  renderPage()
  const housing = await thread('Housing costs')
  const [mine, other] = within(housing).getAllByRole('listitem')
  expect(within(mine).getByRole('button', { name: 'Edit' })).toBeInTheDocument()
  expect(within(mine).getByRole('button', { name: 'Delete' })).toBeInTheDocument()
  expect(within(other).queryByRole('button', { name: 'Edit' })).toBeNull()
  expect(within(other).queryByRole('button', { name: 'Delete' })).toBeNull()
  expect(within(await thread('Mental distress')).queryByRole('button', { name: 'Edit' })).toBeNull()

  await userEvent.click(within(mine).getByRole('button', { name: 'Delete' }))
  expect(api.changeComment).not.toHaveBeenCalled()
  await userEvent.click(within(within(mine).getByRole('group', { name: 'Confirm comment deletion' })).getByRole('button', { name: 'Delete' }))
  expect(api.changeComment).toHaveBeenCalledWith('a2', undefined, 1, expect.objectContaining({ token: 'token-fixture-A' }))
  await waitFor(() => expect(housing).not.toHaveTextContent('Comment a2'))
})

it('editing an own comment saves through the revision check and updates the card', async () => {
  vi.spyOn(api, 'changeComment').mockImplementation(async (id, body) => ({ ...row(id, 'a', 1, true, body), revision: 2 }))
  renderPage()
  const [mine] = within(await thread('Housing costs')).getAllByRole('listitem')
  await userEvent.click(within(mine).getByRole('button', { name: 'Edit' }))
  const box = within(mine).getByLabelText('Edit your comment')
  await userEvent.clear(box); await userEvent.type(box, 'Updated text')
  await userEvent.click(within(mine).getByRole('button', { name: 'Save' }))
  expect(api.changeComment).toHaveBeenCalledWith('a2', 'Updated text', 1, expect.objectContaining({ token: 'token-fixture-A' }))
  expect(await within(await thread('Housing costs')).findByText('Updated text')).toBeInTheDocument()
})

it('posting shows the comment at once, disables Post while sending, then confirms with the server', async () => {
  const reply = deferred<CreatedComment>()
  vi.spyOn(api, 'createComment').mockReturnValue(reply.promise)
  renderPage()
  const composer = (await screen.findByRole('heading', { name: 'Start a conversation' })).closest('section') as HTMLElement
  await waitFor(() => expect(within(composer).getByLabelText('Issue')).toBeEnabled())
  await userEvent.selectOptions(within(composer).getByLabelText('Issue'), 'c')
  await userEvent.type(within(composer).getByLabelText('Your comment'), 'The crosswalk light is broken.')
  expect(within(composer).getByText('30 / 2,000')).toBeInTheDocument()
  await userEvent.click(within(composer).getByRole('button', { name: 'Post' }))

  expect(within(composer).getByRole('button', { name: 'Posting…' })).toBeDisabled()
  const pending = await thread('Crashes on Main St')
  expect(pending).toHaveTextContent('The crosswalk light is broken.')
  expect(pending).toHaveTextContent('Posting…')
  expect(screen.getAllByRole('article')[0]).toBe(pending)
  const [issueId, body, key, access] = vi.mocked(api.createComment).mock.calls[0]
  expect([issueId, body, access]).toEqual(['c', 'The crosswalk light is broken.', { token: 'token-fixture-A' }])
  expect(key).toMatch(/^[0-9a-f-]{36}$/)

  reply.resolve({ ...row('c1', 'c', 0, false, 'The crosswalk light is broken.'), is_owner: undefined, replayed: false })
  await waitFor(() => expect(pending).not.toHaveTextContent('Posting…'))
  expect(within(pending).getByText('just now')).toBeInTheDocument()
  expect(within(pending).getByRole('button', { name: 'Edit' })).toBeInTheDocument()
  expect(within(composer).getByLabelText('Your comment')).toHaveValue('')
})

it('a failed post shows an inline error with Retry, keeps the text, and retries with the same key', async () => {
  vi.spyOn(api, 'createComment')
    .mockRejectedValueOnce(new ApiError(503, 'service_unavailable', true))
    .mockResolvedValueOnce({ ...row('c1', 'c', 0, true, 'Hello'), replayed: false })
  renderPage()
  const composer = (await screen.findByRole('heading', { name: 'Start a conversation' })).closest('section') as HTMLElement
  await waitFor(() => expect(within(composer).getByLabelText('Issue')).toBeEnabled())
  await userEvent.selectOptions(within(composer).getByLabelText('Issue'), 'c')
  await userEvent.type(within(composer).getByLabelText('Your comment'), 'Hello')
  await userEvent.click(within(composer).getByRole('button', { name: 'Post' }))
  const alert = await within(composer).findByRole('alert')
  expect(alert).toHaveTextContent("Your comment wasn't posted.")
  expect(within(composer).getByLabelText('Your comment')).toHaveValue('Hello')
  expect(screen.queryByRole('heading', { name: 'Crashes on Main St', level: 3 })).toBeNull()
  await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
  expect(await thread('Crashes on Main St')).toHaveTextContent('Hello')
  const keys = vi.mocked(api.createComment).mock.calls.map(call => call[2])
  expect(keys[0]).toBe(keys[1])
})

it('topic filter shows only matching threads', async () => {
  renderPage()
  await screen.findByRole('heading', { name: 'Housing costs' })
  const filter = screen.getByRole('group', { name: 'Filter by topic' })
  expect(within(filter).getAllByRole('button').map(b => b.textContent)).toEqual(['All', 'Housing', 'Health', 'Road safety'])
  expect(within(filter).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(within(filter).getByRole('button', { name: 'Health' }))
  expect(screen.getAllByRole('article').map(card => within(card).getByRole('heading').textContent)).toEqual(['Mental distress'])
  await userEvent.click(within(filter).getByRole('button', { name: 'Road safety' }))
  expect(screen.queryAllByRole('article')).toHaveLength(0)
  expect(screen.getByText('No conversations about road safety here yet.')).toBeInTheDocument()
  await userEvent.click(within(filter).getByRole('button', { name: 'All' }))
  expect(screen.getAllByRole('article')).toHaveLength(2)
})

it('empty state invites the first comment and highlights the composer', async () => {
  comments = { a: [], b: [], c: [] }
  renderPage()
  expect(await screen.findByText('No one has started a conversation here yet. Be the first.')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Start a conversation' }).closest('section')).toHaveClass('is-highlighted')
})

it('shows an inline error with Retry when comments fail to load', async () => {
  vi.mocked(api.list).mockRejectedValueOnce(new ApiError(503, 'service_unavailable', true))
  renderPage()
  const feed = (await screen.findByRole('heading', { name: 'Discussions' })).closest('section') as HTMLElement
  const alert = await within(feed).findByRole('alert')
  await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
  expect(await screen.findByRole('heading', { name: 'Housing costs' })).toBeInTheDocument()
})

it('without ?area= uses the saved area, otherwise asks for a county', async () => {
  const { unmount } = renderPage('/conversation')
  expect(await screen.findByRole('heading', { level: 1, name: 'Conversation in St. Joseph County' })).toBeInTheDocument()
  unmount()

  auth.current = signedOut()
  renderPage('/conversation')
  expect(await screen.findByRole('heading', { level: 1, name: 'Join the conversation' })).toBeInTheDocument()
  await waitFor(() => expect(screen.getByRole('option', { name: 'Marion County' })).toBeInTheDocument())
  await userEvent.selectOptions(screen.getByLabelText('County'), '18097')
  expect(await screen.findByRole('heading', { level: 1, name: /^Conversation in / })).not.toHaveTextContent('18097')
})

it('relative time reads naturally', () => {
  const now = Date.parse('2026-12-04T12:00:00Z')
  expect(relativeTime('2026-12-04T11:59:30Z', now)).toBe('just now')
  expect(relativeTime('2026-12-04T10:00:00Z', now)).toBe('2 hours ago')
  expect(relativeTime('2026-12-03T12:00:00Z', now)).toBe('yesterday')
  expect(relativeTime('2026-11-13T12:00:00Z', now)).toBe('3 weeks ago')
})

it('keeps Post disabled until the feed has loaded, so a new comment always has somewhere to appear', async () => {
  const slow = deferred<never>()
  vi.mocked(api.list).mockReturnValue(slow.promise)
  renderPage()
  const composer = (await screen.findByRole('heading', { name: 'Start a conversation' })).closest('section') as HTMLElement
  await waitFor(() => expect(within(composer).getByLabelText('Issue')).toBeEnabled())
  await userEvent.selectOptions(within(composer).getByLabelText('Issue'), 'a')
  await userEvent.type(within(composer).getByLabelText('Your comment'), 'Early post')
  expect(within(composer).getByRole('button', { name: 'Post' })).toBeDisabled()
})

it('an area with no published issues says so instead of inviting a first comment', async () => {
  vi.mocked(api.request).mockImplementation(async path => {
    if (path.startsWith('/for-you?')) return { items: [ranked('far', 'Elsewhere', false)] }
    throw new Error(`unexpected ${path}`)
  })
  renderPage()
  expect(await screen.findByText(/No issues have been published for this area yet, so there's nothing to discuss here\./)).toBeInTheDocument()
  expect(screen.queryByText(/Be the first/)).toBeNull()
  expect(screen.queryByText(/No conversations about/)).toBeNull()
  expect(screen.getByRole('heading', { name: 'Start a conversation' }).closest('section')).not.toHaveClass('is-highlighted')
})
