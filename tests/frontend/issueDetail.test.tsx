import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import type { IssueDetail } from '../../src/api/types'
import { geographyLabel } from '../../src/features/labels'
import IssueDetailPage from '../../src/pages/IssueDetail'
import { authState, issue as issueFixture, provenance } from './fixtures'

const auth = vi.hoisted(() => ({ current: null as unknown }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => auth.current }))
const signedOut = () => ({ ...authState(), session: null, identity: 'anonymous', profile: null, profileStatus: 'unavailable' as const })

beforeEach(() => {
  auth.current = signedOut()
  vi.spyOn(api, 'issue').mockResolvedValue({
    ...issueFixture, title: 'Adults without health insurance', description: 'Plain description.',
    categories: [{ category_id: 'health', name: 'Health' }],
    scope: [{ geography_id: 'geo:2020:tract:18141002200' }, { geography_id: 'geo:2020:county:18097' }],
    citations: [{ ...provenance, rationale: 'Modeled 2023 estimate for this tract.', linked_at: '2026-11-30T01:34:45Z' }],
  } as IssueDetail)
  vi.spyOn(api, 'comments').mockResolvedValue({ items: [], next: null })
})

const renderPage = (onOpenAuth = vi.fn()) => ({ onOpenAuth, ...render(<MemoryRouter initialEntries={['/issues/fixture-issue']}><Routes><Route path="/issues/:issueId" element={<IssueDetailPage onOpenAuth={onOpenAuth} />} /></Routes></MemoryRouter>) })

it('shows area names, never codes or ISO dates, and none of the removed labels or links', async () => {
  renderPage()
  await screen.findByRole('heading', { level: 1, name: 'Adults without health insurance' })
  const main = screen.getByRole('main')
  expect(main).toHaveTextContent('Area covered: Census tract 22.00, St. Joseph County, Marion County')
  expect(main).not.toHaveTextContent(/\b18\d{3}(\d{6})?\b/)
  expect(main).not.toHaveTextContent(/\b20\d{2}-\d{2}-\d{2}\b/)
  for (const gone of [/PUBLISHED · ADMINISTRATOR REVIEWED/, /← Community issues/, /Compare how this issue affects different areas/, /Bring the evidence to a local discussion/, /\(pilot\)/])
    expect(main).not.toHaveTextContent(gone)
  expect(screen.getByRole('link', { name: 'Explore this data →' })).toBeInTheDocument()
})

it('keeps the publisher link visible and folds record ids and fingerprints into "Technical details"', async () => {
  renderPage()
  await screen.findByRole('heading', { level: 1 })
  const source = screen.getByRole('link', { name: 'Publisher source ↗' })
  expect(source).toHaveAttribute('target', '_blank')
  expect(source).toHaveAttribute('rel', 'noopener noreferrer')
  const details = screen.getByText('Technical details').closest('details') as HTMLDetailsElement
  expect(details.open).toBe(false)
  expect(within(details).getByText('File fingerprint (SHA-256)')).toBeInTheDocument()
  expect(within(details).getByText('Original record identifier')).toBeInTheDocument()
})

it('comments: a primary Join the conversation button, a small Refresh link, and Log in / Sign up for signed-out visitors', async () => {
  const { onOpenAuth } = renderPage()
  await screen.findByRole('heading', { name: 'Community comments' })
  expect(screen.getByRole('link', { name: 'Join the conversation' })).toHaveAttribute('href', '/conversation?area=18141&issue=fixture-issue')
  expect(screen.getByRole('button', { name: 'Refresh' })).toHaveClass('link-button')
  expect(screen.queryByRole('button', { name: 'Refresh comments' })).toBeNull()
  const prompt = screen.getByRole('group', { name: 'Log in to join the conversation' })
  await userEvent.click(within(prompt).getByRole('button', { name: 'Log in' }))
  await userEvent.click(within(prompt).getByRole('button', { name: 'Sign up' }))
  expect(onOpenAuth.mock.calls).toEqual([['login'], ['signup']])
  expect(screen.queryByText(/using the navigation above/)).toBeNull()
})

it('when sign-in is unavailable the wording is plain', async () => {
  auth.current = { ...signedOut(), available: false }
  renderPage()
  expect(await screen.findByText("Sign-in isn't available right now. You can still read everything.")).toBeInTheDocument()
})

it('names any county or tract, with or without the geo prefix, and the state', () => {
  expect(geographyLabel('18141')).toBe('St. Joseph County')
  expect(geographyLabel('geo:2020:county:18097')).toBe('Marion County')
  expect(geographyLabel('geo:2020:tract:18141000100')).toBe('Census tract 1.00, St. Joseph County')
  expect(geographyLabel('geo:2020:state:18')).toBe('Indiana')
  expect(geographyLabel('99999')).toBe('this area')
})

it('header matches the card: topic band, area links to its issues, published date and counts', async () => {
  const page = { items: [{ comment_id: 'c1', issue_id: 'fixture-issue', body: 'Seen it.', created_at: '2026-12-01T15:00:00Z', revision: 1, author_display_name: 'Dana' }], next: null }
  vi.spyOn(api, 'comments').mockResolvedValue(page)
  vi.spyOn(api, 'list').mockResolvedValue(page as never)
  renderPage()
  await screen.findByRole('heading', { level: 1 })
  expect(screen.getByText('Health', { selector: '.ip-band span' })).toBeInTheDocument()
  const meta = screen.getByRole('list', { name: 'About this issue' })
  expect(within(meta).getByRole('link', { name: 'Census tract 22.00, St. Joseph County' })).toHaveAttribute('href', '/issues?area=18141')
  expect(within(meta).getByRole('link', { name: 'Marion County' })).toHaveAttribute('href', '/issues?area=18097')
  expect(meta).toHaveTextContent('Published Jan 2, 2026')
  expect(within(meta).getByRole('link', { name: '1 source' })).toHaveAttribute('href', '#citations-title')
  expect(await within(meta).findByRole('link', { name: '1 comment' })).toHaveAttribute('href', '#comments-title')
  // Comment dates read like the cards, not ISO.
  expect(await screen.findByText('Dec 1, 2026')).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Where this issue applies' })).toBeNull()
})

it('"Take part" connects to the conversation, the data, more issues and For you for the same area and topic', async () => {
  renderPage()
  const panel = await screen.findByRole('complementary', { name: 'Take part' })
  expect(within(panel).getByRole('link', { name: 'Join the conversation' })).toHaveAttribute('href', '/conversation?area=18141&issue=fixture-issue')
  expect(within(panel).getByRole('link', { name: 'Explore this data →' }).getAttribute('href')).toMatch(/^\/explore\?topic=health/)
  expect(within(panel).getByRole('link', { name: 'More health issues in St. Joseph County →' })).toHaveAttribute('href', '/issues?area=18141&topic=health')
  expect(within(panel).getByRole('link', { name: 'See what matters in St. Joseph County →' })).toHaveAttribute('href', '/for-you?explore=1&area=18141&topic=health')
  expect(screen.getAllByRole('link', { name: 'Join the conversation' })).toHaveLength(1)
})

it('a statewide issue links to more issues on the topic, with no county links', async () => {
  vi.mocked(api.issue).mockResolvedValue({ ...issueFixture, categories: [{ category_id: 'housing', name: 'Housing' }], scope: [{ geography_id: 'geo:2020:state:18' }] } as IssueDetail)
  renderPage()
  const panel = await screen.findByRole('complementary', { name: 'Take part' })
  expect(within(panel).getByRole('link', { name: 'More housing issues →' })).toHaveAttribute('href', '/issues?topic=housing')
  expect(within(panel).queryByRole('link', { name: /See what matters/ })).toBeNull()
  expect(within(panel).getByRole('link', { name: 'Join the conversation' })).toHaveAttribute('href', '/conversation?issue=fixture-issue')
})

it('a missing issue says so and offers Browse issues; other errors keep Try again', async () => {
  vi.mocked(api.issue).mockRejectedValueOnce(new ApiError(404, 'not_found'))
  renderPage()
  expect(await screen.findByRole('heading', { level: 1, name: "This issue isn't available" })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Browse issues' })).toHaveAttribute('href', '/issues')
  expect(document.title).toBe('Issue not available · Agora')
})

it('shows a page-shaped skeleton while loading, and "Load more facts" for more citations', async () => {
  vi.mocked(api.issue).mockResolvedValue({ ...issueFixture, citations_next: 'next' } as IssueDetail)
  renderPage()
  expect(screen.getByRole('status', { name: 'Loading issue' })).toBeInTheDocument()
  expect(await screen.findByRole('button', { name: 'Load more facts' })).toBeInTheDocument()
  expect(screen.getByRole('list', { name: 'About this issue' })).toHaveTextContent('1+ sources')
})

it('uses the first county in the scope for links, even when the state is listed first', async () => {
  vi.mocked(api.issue).mockResolvedValue({ ...issueFixture, categories: [{ category_id: 'housing', name: 'Housing' }], scope: [{ geography_id: 'geo:2020:state:18' }, { geography_id: 'geo:2020:county:18097' }] } as IssueDetail)
  renderPage()
  const panel = await screen.findByRole('complementary', { name: 'Take part' })
  expect(within(panel).getByRole('link', { name: 'More housing issues in Marion County →' })).toHaveAttribute('href', '/issues?area=18097&topic=housing')
})

it('a failed load (not a 404) has a heading and Try again', async () => {
  vi.mocked(api.issue).mockRejectedValueOnce(new ApiError(503, 'unavailable', true))
  renderPage()
  expect(await screen.findByRole('heading', { level: 1, name: "We couldn't load this issue" })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
})
