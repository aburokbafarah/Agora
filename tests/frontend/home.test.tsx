import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import type { Issue, IssueDetail } from '../../src/api/types'
import Home from '../../src/pages/Home'
import { deferred, issue as issueFixture } from './fixtures'

const auth = vi.hoisted(() => ({ session: null as unknown }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => ({ session: auth.session }) }))

const renderHome = (onOpenAuth = vi.fn()) => ({ onOpenAuth, ...render(<MemoryRouter><Home onOpenAuth={onOpenAuth} /></MemoryRouter>) })
const listItem = (id: string, publishedAt: string): Issue => ({ issue_id: id, title: `Issue ${id}`, description: 'Fixture', created_at: publishedAt, published_at: publishedAt })
const detail = (item: Issue, overrides: Partial<IssueDetail> = {}): IssueDetail => ({ ...issueFixture, ...item, ...overrides })

beforeEach(() => {
  auth.session = null
  // Sections that do not test Latest issues keep it hidden instead of calling the network.
  vi.spyOn(api, 'issues').mockRejectedValue(new ApiError(503, 'service_unavailable'))
})

it('orders the page below the map: The bigger picture → Latest issues → How Agora works (all on the trees video) → footer', async () => {
  vi.mocked(api.issues).mockReset().mockResolvedValue({ items: [listItem('a', '2026-11-01T00:00:00Z')], next: null })
  vi.spyOn(api, 'issue').mockImplementation(async id => detail(listItem(id, '2026-11-01T00:00:00Z')))
  vi.spyOn(api, 'list').mockResolvedValue({ items: [], next: null } as never)
  const { container } = renderHome()
  await screen.findByRole('region', { name: 'Latest issues' })
  const panel = container.querySelector('.home-panel') as HTMLElement
  expect(container.querySelector('.home-hero')?.nextElementSibling).toBe(panel)
  const backdrop = container.querySelector('.trees-backdrop') as HTMLElement
  const sections = [...backdrop.querySelectorAll('section')].filter(section => section.parentElement?.closest('section') === null).map(section => section.querySelector('h2')?.textContent)
  expect(sections).toEqual(["These aren't just local problems.", 'Latest issues', 'From your street to the public square'])
  const footer = screen.getByRole('contentinfo')
  expect(backdrop).not.toContainElement(footer)
  expect(backdrop.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})

it('no longer renders the old "How it works" section or the dark closing band', () => {
  const { container } = renderHome()
  expect(screen.queryByRole('region', { name: 'How it works' })).toBeNull()
  expect(screen.queryByRole('heading', { name: 'How it works' })).toBeNull()
  expect(screen.queryByText(/Check the facts|Speak up/)).toBeNull()
  expect(screen.queryByRole('region', { name: 'See what matters most in your area.' })).toBeNull()
  expect(screen.queryByText(/Now covering Indiana/)).toBeNull()
  expect(container.querySelector('.home-cta, .how-it-works')).toBeNull()
  // "How Agora works" is the closing call to action, right before the footer.
  const closing = screen.getByRole('region', { name: 'From your street to the public square' })
  expect(within(closing).getByRole('button', { name: 'Find your community' })).toBeInTheDocument()
  expect(within(closing).getByRole('button', { name: 'Join Agora' })).toBeInTheDocument()
})

it('removes the old "What matters to you?" cards, county figures and keyword search', () => {
  renderHome()
  expect(screen.queryByRole('heading', { name: 'What matters to you?' })).toBeNull()
  expect(screen.queryByLabelText('Or search issues')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Find an issue' })).toBeNull()
  expect(document.querySelector('form[action="/issues"]')).toBeNull()
  expect(screen.queryByText(/St\. Joseph County couldn't pay/)).toBeNull()
  // Still gone from earlier redesigns.
  expect(screen.getAllByRole('button', { name: 'About Agora' })).toHaveLength(1)
  expect(screen.queryByText('Not sure what to search for?')).toBeNull()
  expect(screen.queryByRole('link', { name: /Browse all issues/ })).toBeNull()
})

it('ends with a footer whose About link opens the overlay', async () => {
  const { container } = renderHome()
  const footer = screen.getByRole('contentinfo')
  expect(within(footer).getByRole('link', { name: 'Data sources' })).toHaveAttribute('href', '/evidence')
  expect(within(footer).getByRole('link', { name: 'Development Plan' })).toHaveAttribute('href', '/devplan')
  const overlay = container.querySelector('.about-overlay') as HTMLElement
  expect(overlay).not.toHaveClass('is-open')
  await userEvent.click(within(footer).getByRole('button', { name: 'About Agora' }))
  expect(overlay).toHaveClass('is-open')
  expect(screen.getByRole('button', { name: 'Close overlay' })).toHaveFocus()
})

describe('Latest issues', () => {
  it('shows skeleton cards, then the three most recent issues as the shared issue cards with both buttons', async () => {
    const items = [listItem('a', '2026-11-01T00:00:00Z'), listItem('b', '2026-11-29T00:00:00Z'), listItem('c', '2026-11-20T00:00:00Z'), listItem('d', '2026-11-25T00:00:00Z')]
    const page = deferred<{ items: Issue[]; next: string | null }>()
    vi.mocked(api.issues).mockReset().mockReturnValueOnce(page.promise)
    vi.spyOn(api, 'issue').mockImplementation(async id => {
      const item = items.find(entry => entry.issue_id === id) as Issue
      if (id === 'b') return detail(item, { categories: [{ category_id: 'road_safety', name: 'Road safety' }], scope: [{ geography_id: 'geo:2020:county:18141' }] })
      if (id === 'd') return detail(item, { categories: [{ category_id: 'health', name: 'Health' }], scope: [{ geography_id: 'geo:2020:tract:18141000200' }] })
      return detail(item, { categories: [{ category_id: 'housing', name: 'Housing' }], scope: [{ geography_id: 'geo:2020:county:18097' }], citations: [] })
    })
    vi.spyOn(api, 'list').mockImplementation(async path => ({ items: path.includes('/issues/b/') ? [{ comment_id: 'x', issue_id: 'b', body: 'Hi', created_at: '2026-12-01T00:00:00Z', revision: 1, author_display_name: 'Pat' }] : [], next: null }) as never)
    const { container } = renderHome()

    const section = screen.getByRole('region', { name: 'Latest issues' })
    expect(section).toHaveAttribute('aria-busy', 'true')
    expect(section.querySelectorAll('.iss-card.iss-skeleton')).toHaveLength(3)
    expect(container.querySelector('.trees-backdrop')).toContainElement(section)
    page.resolve({ items, next: null })

    const cards = await within(section).findAllByRole('article')
    expect(cards.map(card => within(card).getByRole('heading', { level: 3 }).textContent)).toEqual(['Issue b', 'Issue d', 'Issue c'])
    expect(cards.every(card => card.classList.contains('iss-card'))).toBe(true)
    // Topic band, area, date and counts from the shared card.
    expect(cards[0].querySelector('.iss-band')).toHaveTextContent('Road safety')
    expect(cards[0]).toHaveTextContent('St. Joseph County')
    expect(cards[0]).toHaveTextContent(/Published \w{3} \d{1,2}, 2026/)
    expect(cards[0]).toHaveTextContent('1 source')
    expect(await within(cards[0]).findByText('1 comment')).toBeInTheDocument()
    expect(cards[1].querySelector('.iss-band')).toHaveTextContent('Health')
    expect(cards[1]).toHaveTextContent('Census tract 2.00, St. Joseph County')
    expect(cards[2]).toHaveTextContent('Marion County')
    expect(cards[2]).toHaveTextContent('0 sources')
    expect(section).not.toHaveTextContent(/Evidence/)
    // Both buttons on every card.
    expect(within(cards[0]).getByRole('link', { name: /^Read more/ })).toHaveAttribute('href', '/issues/b')
    await waitFor(() => expect(within(cards[0]).getByRole('link', { name: /^Join the conversation/ })).toHaveAttribute('href', '/conversation?area=18141&issue=b'))
    expect(within(cards[2]).getByRole('link', { name: /^Read more/ })).toHaveAttribute('href', '/issues/c')
    await waitFor(() => expect(within(cards[2]).getByRole('link', { name: /^Join the conversation/ })).toHaveAttribute('href', '/conversation?area=18097&issue=c'))
    expect(within(section).queryByRole('link', { name: /Issue a/ })).toBeNull()
    expect(section).toHaveAttribute('aria-busy', 'false')
    expect(within(section).getByRole('link', { name: 'See all issues →' })).toHaveAttribute('href', '/issues')
    expect(within(section).getByRole('link', { name: 'See all issues →' })).toHaveClass('trees-outline-button')
  })

  it('hides the section when the issues request fails', async () => {
    renderHome()
    expect(screen.getByRole('region', { name: 'Latest issues' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Latest issues' })).toBeNull())
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('hides the section when there are no published issues', async () => {
    vi.mocked(api.issues).mockReset().mockResolvedValue({ items: [], next: null })
    renderHome()
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Latest issues' })).toBeNull())
  })
})
