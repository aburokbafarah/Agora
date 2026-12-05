import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api } from '../../src/api/client'
import type { Comment, Issue, IssueDetail } from '../../src/api/types'
import { BackButtonBar } from '../../src/components/BackButton'
import ConversationPage from '../../src/pages/Conversation'
import IssuesPage from '../../src/pages/Issues'
import { authState, county, issue as issueFixture } from './fixtures'

// Filters replace the current history entry, so one Back leaves the page. These use BrowserRouter
// over jsdom's real window.history (as in the browser), not MemoryRouter.

const auth = vi.hoisted(() => ({ current: null as unknown }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => auth.current }))

const row = (id: string, title: string): Issue => ({ issue_id: id, title, description: '', created_at: '', published_at: '2026-11-30T00:00:00Z' })
const ISSUES: Record<string, { issue: Issue; topic: string; scope: string }> = {
  rent: { issue: row('rent', 'Rising rent'), topic: 'housing', scope: 'geo:2020:tract:18141000100' },
  marion: { issue: row('marion', 'Housing in Marion County'), topic: 'housing', scope: 'geo:2020:county:18097' },
  distress: { issue: row('distress', 'Mental distress'), topic: 'health', scope: 'geo:2020:tract:18141000200' },
  crashes: { issue: row('crashes', 'Fatal crashes'), topic: 'road_safety', scope: 'geo:2020:county:18141' },
}
const ids = Object.keys(ISSUES)

beforeEach(() => {
  auth.current = { ...authState(), session: null, identity: 'anonymous', profile: null, profileStatus: 'unavailable' }
  vi.spyOn(api, 'issues').mockImplementation(async (q, _after, _signal, category) =>
    ({ items: ids.filter(id => (!category || ISSUES[id].topic === category) && (!q || ISSUES[id].issue.title.toLowerCase().includes(q.toLowerCase()))).map(id => ISSUES[id].issue), next: null }))
  vi.spyOn(api, 'list').mockImplementation(async (path, query) => {
    if (path === '/issues') return { items: ids.filter(id => !query.category || ISSUES[id].topic === query.category).map(id => ISSUES[id].issue), next: null } as never
    return { items: [] as Comment[], next: null } as never
  })
  vi.spyOn(api, 'issue').mockImplementation(async id => ({ ...issueFixture, ...ISSUES[id].issue, categories: [{ category_id: ISSUES[id].topic, name: ISSUES[id].topic }], scope: [{ geography_id: ISSUES[id].scope }], citations: [], citations_next: null }) as IssueDetail)
  vi.spyOn(api, 'geographies').mockResolvedValue({ items: [county('18141'), county('18097')], next: null })
  vi.spyOn(api, 'request').mockImplementation(async path => {
    if (path.startsWith('/for-you?')) {
      const area = new URLSearchParams(path.split('?')[1]).get('area') ?? ''
      return { items: ids.map(id => ({ issue_id: id, title: ISSUES[id].issue.title, score: 1, topic_match: false, area_match: ISSUES[id].scope.includes(area), evidence_match: false, support: [] })) }
    }
    if (path === '/me/recommendations') return { items: [{ ...ISSUES.distress.issue, score: 9 }], fallback: false }
    throw new Error(`unexpected ${path}`)
  })
})

function Where() { const location = useLocation(); return <output data-testid="where">{location.pathname + location.search}</output> }
const HomeStub = () => <main><h1>Home</h1><Link to="/issues">Community issues</Link> <Link to="/conversation">Conversation</Link></main>

/** Starts the app at `url` as a fresh landing (no React Router state yet, like opening a link). */
function renderAppAt(url: string) {
  window.history.replaceState(null, '', url)
  return render(<BrowserRouter>
    <BackButtonBar />
    <Routes>
      <Route path="/" element={<HomeStub />} />
      <Route path="/issues" element={<IssuesPage />} />
      <Route path="/conversation" element={<ConversationPage onOpenAuth={() => {}} />} />
    </Routes>
    <Where />
  </BrowserRouter>)
}
const where = () => screen.getByTestId('where').textContent
const titles = () => screen.getAllByRole('article').map(card => within(card).getByRole('heading').textContent)
const tile = (name: RegExp) => within(screen.getByRole('group', { name: 'Filter by topic' })).getByRole('button', { name })

async function changeManyIssueFilters() {
  await waitFor(() => expect(titles()).toHaveLength(4))
  await userEvent.click(tile(/^Housing/))
  await userEvent.click(tile(/^Health/))
  await userEvent.click(tile(/^Road safety/))
  await userEvent.selectOptions(screen.getByLabelText('Filter by area'), '18141')
  await userEvent.type(screen.getByLabelText('Search community issues'), 'crash')
  await waitFor(() => expect(where()).toBe('/issues?topic=road_safety&area=18141&q=crash'))
  await waitFor(() => expect(titles()).toEqual(['Fatal crashes']))
}

it('Home → Issues → several filters and a search → the Back button returns to Home in one step', async () => {
  renderAppAt('/')
  await userEvent.click(screen.getByRole('link', { name: 'Community issues' }))
  const length = window.history.length
  await changeManyIssueFilters()
  expect(window.history.length).toBe(length) // no entries added by filters
  await userEvent.click(screen.getByRole('button', { name: 'Go back' }))
  await waitFor(() => expect(where()).toBe('/'))
  expect(screen.getByRole('heading', { name: 'Home' })).toBeInTheDocument()
})

it('the browser Back button also returns to Home in one step', async () => {
  renderAppAt('/')
  await userEvent.click(screen.getByRole('link', { name: 'Community issues' }))
  await changeManyIssueFilters()
  window.history.back()
  await waitFor(() => expect(where()).toBe('/'))
})

it('Clear filters and the interests toggle do not add history entries either', async () => {
  renderAppAt('/')
  await userEvent.click(screen.getByRole('link', { name: 'Community issues' }))
  const length = window.history.length
  await changeManyIssueFilters()
  await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' }).at(-1)!)
  await waitFor(() => expect(where()).toBe('/issues'))
  await userEvent.click(screen.getByRole('button', { name: 'Matched to your interests' })) // signed out: opens sign-in only
  expect(window.history.length).toBe(length)
  await userEvent.click(screen.getByRole('button', { name: 'Go back' }))
  await waitFor(() => expect(where()).toBe('/'))
})

it('landing directly on /issues?topic=housing applies the filter, and Back after more changes goes to the fallback (Home)', async () => {
  renderAppAt('/issues?topic=housing')
  expect(tile(/^Housing/)).toHaveAttribute('aria-pressed', 'true')
  await waitFor(() => expect(titles()).toEqual(['Rising rent', 'Housing in Marion County']))
  await userEvent.click(tile(/^Health/))
  await userEvent.selectOptions(screen.getByLabelText('Filter by area'), '18141')
  await waitFor(() => expect(where()).toBe('/issues?topic=health&area=18141'))
  await userEvent.click(screen.getByRole('button', { name: 'Go back' }))
  await waitFor(() => expect(where()).toBe('/'))
})

it('a URL with every filter restores them all (shared link or refresh)', async () => {
  renderAppAt('/issues?topic=housing&q=rent&area=18141')
  expect(tile(/^Housing/)).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByLabelText('Search community issues')).toHaveValue('rent')
  expect(screen.getByLabelText('Filter by area')).toHaveValue('18141')
  await waitFor(() => expect(titles()).toEqual(['Rising rent']))
  expect(api.issues).toHaveBeenCalledWith('rent', '', expect.any(AbortSignal), 'housing')
})

it('Conversation page: choosing an area does not add a history entry', async () => {
  renderAppAt('/')
  await userEvent.click(screen.getByRole('link', { name: 'Conversation' }))
  const length = window.history.length
  const picker = await screen.findByLabelText('County')
  await waitFor(() => expect(within(picker).getByRole('option', { name: 'Marion County' })).toBeInTheDocument())
  await userEvent.selectOptions(picker, '18097')
  expect(await screen.findByRole('heading', { level: 1, name: 'Conversation in Marion County' })).toBeInTheDocument()
  expect(where()).toBe('/conversation?area=18097')
  expect(window.history.length).toBe(length)
  await userEvent.click(screen.getByRole('button', { name: 'Go back' }))
  await waitFor(() => expect(where()).toBe('/'))
})

it('signed in, turning "Matched to your interests" on and off does not add history entries', async () => {
  auth.current = authState()
  renderAppAt('/')
  await userEvent.click(screen.getByRole('link', { name: 'Community issues' }))
  const length = window.history.length
  await waitFor(() => expect(titles()).toHaveLength(4))
  await userEvent.click(screen.getByRole('button', { name: 'Matched to your interests' }))
  await waitFor(() => expect(where()).toBe('/issues?matched=1'))
  await waitFor(() => expect(titles()).toEqual(['Mental distress']))
  await userEvent.click(screen.getByRole('button', { name: 'Matched to your interests' }))
  await waitFor(() => expect(where()).toBe('/issues'))
  expect(window.history.length).toBe(length)
  await userEvent.click(screen.getByRole('button', { name: 'Go back' }))
  await waitFor(() => expect(where()).toBe('/'))
})
