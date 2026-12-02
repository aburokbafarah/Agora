import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import type { Issue, IssueDetail } from '../../src/api/types'
import Home from '../../src/pages/Home'
import { deferred, issue as issueFixture, session } from './fixtures'

const auth = vi.hoisted(() => ({ session: null as unknown }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => ({ session: auth.session }) }))

const renderHome = (onOpenAuth = vi.fn()) => ({ onOpenAuth, ...render(<MemoryRouter><Home onOpenAuth={onOpenAuth} /></MemoryRouter>) })
const listItem = (id: string, publishedAt: string): Issue => ({ issue_id: id, title: `Issue ${id}`, description: 'Fixture', created_at: publishedAt, published_at: publishedAt })
const detail = (item: Issue, overrides: Partial<IssueDetail> = {}): IssueDetail => ({ ...issueFixture, ...item, ...overrides })

beforeEach(() => {
  auth.session = null
  // Sections that do not test Latest issues keep it hidden instead of calling the network.
  vi.spyOn(api, 'issues').mockRejectedValue(new ApiError(503, 'service_unavailable'))
  // Topic cards: no figures or counts unless a test provides them (cards still render without them).
  vi.spyOn(api, 'evidence').mockRejectedValue(new ApiError(503, 'service_unavailable'))
  vi.spyOn(api, 'fars').mockRejectedValue(new ApiError(503, 'service_unavailable'))
  vi.spyOn(api, 'issueCount').mockRejectedValue(new ApiError(503, 'service_unavailable'))
})

it('keeps the search panel right after the hero, then the sections and footer in order', () => {
  const { container } = renderHome()
  const panel = container.querySelector('.home-panel') as HTMLElement
  expect(container.querySelector('.home-hero')?.nextElementSibling).toBe(panel)
  expect(screen.getByRole('heading', { level: 2, name: 'What matters to you?' })).toBeInTheDocument()
  expect(screen.getByText('Real numbers from public data. Pick a topic to see the issues behind them.')).toBeInTheDocument()
  expect(screen.getByLabelText('Or search issues')).toHaveAttribute('name', 'q')
  expect(screen.getByRole('button', { name: 'Find an issue' })).toHaveAttribute('type', 'submit')
  expect(panel.querySelector('form')).toHaveAttribute('action', '/issues')
  const text = panel.textContent ?? ''
  const order = ['What matters to you?', 'Road safety', 'Or search issues', 'Find an issue', 'How it works', 'See what matters most in your area.', 'About Agora', 'Data sources', 'Development Plan'].map(label => text.indexOf(label))
  expect(order.every(index => index >= 0)).toBe(true)
  expect(order).toEqual([...order].sort((a, b) => a - b))
})

it('removes the old About button, quick links, browse-all card, starting-points line and county callout', () => {
  renderHome()
  expect(screen.getAllByRole('button', { name: 'About Agora' })).toHaveLength(1)
  expect(within(screen.getByRole('contentinfo')).getByRole('button', { name: 'About Agora' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Explore community facts/ })).toBeNull()
  expect(screen.queryByRole('link', { name: /Find community issues/ })).toBeNull()
  expect(screen.queryByRole('link', { name: /Browse all issues/ })).toBeNull()
  expect(screen.queryByText(/These are starting points/)).toBeNull()
  expect(screen.queryByText('Start in St. Joseph County')).toBeNull()
  expect(screen.queryByText('Not sure what to search for?')).toBeNull()
  expect(screen.queryByText(/or browse a topic below/)).toBeNull()
  expect(screen.getByRole('link', { name: /Housing/ })).toHaveAttribute('href', '/issues?q=housing')
})

it('still searches issues from the row under the topic cards', async () => {
  vi.mocked(api.issues).mockReset().mockResolvedValue({ items: [listItem('x', '2026-11-01T00:00:00Z')], next: null })
  renderHome()
  const input = screen.getByLabelText('Or search issues')
  await userEvent.type(input, 'h')
  expect(api.issues).not.toHaveBeenCalledWith('h', '', expect.anything())
  await userEvent.type(input, 'o')
  await waitFor(() => expect(api.issues).toHaveBeenCalledWith('ho', '', expect.any(AbortSignal)))
  await waitFor(() => expect(document.querySelector('datalist option')).toHaveAttribute('value', 'Issue x'))
  const form = input.closest('form') as HTMLFormElement
  expect(form).toHaveAttribute('action', '/issues')
  expect(within(form).getByRole('button', { name: 'Find an issue' })).toHaveAttribute('type', 'submit')
})

describe('How it works', () => {
  it('links to issues and facts, and opens the sign-up drawer when signed out', async () => {
    const { onOpenAuth } = renderHome()
    const section = screen.getByRole('region', { name: 'How it works' })
    expect(within(section).getAllByRole('heading', { level: 3 }).map(h => h.textContent)).toEqual(['Find an issue', 'Check the facts', 'Speak up'])
    expect(within(section).getByRole('link', { name: 'Browse issues →' })).toHaveAttribute('href', '/issues')
    expect(within(section).getByRole('link', { name: 'Explore the facts →' })).toHaveAttribute('href', '/evidence')
    await userEvent.click(within(section).getByRole('button', { name: 'Sign up →' }))
    expect(onOpenAuth).toHaveBeenCalledWith('signup')
  })

  it('links to For You instead when signed in', () => {
    auth.session = session()
    renderHome()
    const section = screen.getByRole('region', { name: 'How it works' })
    expect(within(section).getByRole('link', { name: 'Go to For You →' })).toHaveAttribute('href', '/for-you')
    expect(within(section).queryByRole('button', { name: 'Sign up →' })).toBeNull()
  })
})

it('ends with the call to action and a footer whose About link opens the overlay', async () => {
  const { container } = renderHome()
  const cta = screen.getByRole('region', { name: 'See what matters most in your area.' })
  expect(within(cta).getByRole('link', { name: 'Find your area' })).toHaveAttribute('href', '/for-you')
  expect(within(cta).getByText('Now covering Indiana, starting with St. Joseph County.')).toBeInTheDocument()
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
  it('shows a skeleton, then the three most recent issues as cards linking to their pages', async () => {
    const items = [listItem('a', '2026-11-01T00:00:00Z'), listItem('b', '2026-11-29T00:00:00Z'), listItem('c', '2026-11-20T00:00:00Z'), listItem('d', '2026-11-25T00:00:00Z')]
    const page = deferred<{ items: Issue[]; next: string | null }>()
    vi.mocked(api.issues).mockReset().mockReturnValueOnce(page.promise)
    vi.spyOn(api, 'issue').mockImplementation(async id => {
      const item = items.find(entry => entry.issue_id === id) as Issue
      if (id === 'b') return detail(item, { categories: [{ category_id: 'road_safety', name: 'Road safety' }], scope: [{ geography_id: 'geo:2020:county:18141' }] })
      if (id === 'd') return detail(item, { categories: [{ category_id: 'health', name: 'Health' }], scope: [{ geography_id: 'geo:2020:tract:18141000200' }] })
      return detail(item, { categories: [{ category_id: 'housing', name: 'Housing' }], scope: [{ geography_id: 'geo:2020:county:18097' }], citations: [] })
    })
    const { container } = renderHome()

    const section = screen.getByRole('region', { name: 'Latest issues' })
    expect(section).toHaveAttribute('aria-busy', 'true')
    expect(container.querySelectorAll('.MuiSkeleton-root').length).toBeGreaterThan(0)
    page.resolve({ items, next: null })

    const cards = await within(section).findAllByRole('link', { name: /^Issue / })
    expect(cards.map(card => card.getAttribute('href'))).toEqual(['/issues/b', '/issues/d', '/issues/c'])
    expect(cards[0]).toHaveTextContent('Road safety'); expect(cards[0]).toHaveTextContent('St. Joseph County'); expect(cards[0]).toHaveTextContent('Evidence')
    expect(cards[1]).toHaveTextContent('Health'); expect(cards[1]).toHaveTextContent('Census tract 2.00, St. Joseph County')
    expect(cards[2]).toHaveTextContent('Marion County'); expect(cards[2]).not.toHaveTextContent('Evidence')
    expect(within(section).queryByRole('link', { name: /Issue a/ })).toBeNull()
    expect(section).toHaveAttribute('aria-busy', 'false')
    expect(within(section).getByRole('link', { name: 'See all issues →' })).toHaveAttribute('href', '/issues')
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
