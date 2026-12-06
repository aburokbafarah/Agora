import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api } from '../../src/api/client'
import type { IssueDetail } from '../../src/api/types'
import Navbar from '../../src/Navbar'
import PersonalizedForYou from '../../src/pages/PersonalizedForYou'
import { authState, issue as issueFixture } from './fixtures'

const auth = vi.hoisted(() => ({ current: null as unknown }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => auth.current }))

type Prefs = { area: string | null; topics: string[] }
let prefs: Prefs
const ranked = (id: string, flags: { topic_match?: boolean; area_match?: boolean; evidence_match?: boolean }) =>
  ({ issue_id: id, title: `Issue ${id}`, score: 5, topic_match: false, area_match: false, evidence_match: false, support: [{ evidence_id: `e-${id}` }], ...flags })
const scope: Record<string, string> = { a: 'geo:2020:tract:18141000100', b: 'geo:2020:county:18141', c: 'geo:2020:tract:18141002200', d: 'geo:2020:tract:18141000200', e: 'geo:2020:county:18141', m: 'geo:2020:county:18097' }

beforeEach(() => {
  prefs = { area: '18141', topics: ['housing', 'health'] }
  const base = authState()
  auth.current = { ...base, profile: { ...base.profile!, display_name: 'Farah Example', username: 'farah_a' } }
  vi.spyOn(api, 'geographies').mockResolvedValue({ items: [{ geography_id: 'geo:2020:county:18141', geoid: '18141', geo_type: 'county', definition_vintage: '2020', parent_geography_id: 'geo:2020:state:18' }], next: null })
  vi.spyOn(api, 'issue').mockImplementation(async id => ({ ...issueFixture, issue_id: id, categories: [{ category_id: 'housing', name: 'Housing' }], scope: [{ geography_id: scope[id] }], citations: [issueFixture.citations[0], issueFixture.citations[0]] }) as IssueDetail)
  vi.spyOn(api, 'request').mockImplementation(async (path, _access, method = 'GET', body) => {
    if (path === '/me/preferences') { if (method === 'PUT') prefs = body as Prefs; return prefs }
    if (path === '/me/insights') return { items: [
      { topic: 'housing', label: 'Housing insecurity in the past 12 months among adults', value: 12.0, median: 10.6, low: '9.9', high: '14.3', period: 2023, comparison_count: 92, area_rank_last: 20, score: 58.1, source_url: 'https://data.cdc.gov/x' },
      { topic: 'health', label: 'Frequent mental distress among adults', value: 18.6, median: 17.9, low: '16.5', high: '21.0', period: 2023, comparison_count: 92, area_rank_last: 24, score: 54.4, source_url: 'https://data.cdc.gov/y' },
    ] }
    if (path === '/me/recommendations') return { items: [
      ranked('a', { topic_match: true, area_match: true, evidence_match: true }), ranked('b', { area_match: true }), ranked('c', { area_match: true }),
      ranked('d', { area_match: true }), ranked('e', { area_match: true }), ranked('m', { topic_match: true }), ranked('z', {}),
    ] }
    if (path === '/me/road-safety') return { items: [] }
    throw new Error(`unexpected ${path}`)
  })
})

const renderPage = () => render(<MemoryRouter initialEntries={['/for-you']}><PersonalizedForYou /></MemoryRouter>)

it('shows the saved area and topics in the heading and preference bar', async () => {
  renderPage()
  expect(await screen.findByRole('heading', { level: 1, name: "Here's what matters in St. Joseph County" })).toBeInTheDocument()
  const bar = document.querySelector('.fy-bar') as HTMLElement
  expect([...bar.querySelectorAll('.fy-tag')].map(tag => tag.textContent)).toEqual(['St. Joseph County', 'Housing', 'Health'])
  expect(within(bar).getByRole('button', { name: 'Edit' })).toBeInTheDocument()
  expect(within(bar).getByRole('link', { name: 'See your area on a map' })).toBeInTheDocument()
})

it('saves from the Edit panel with the Save button, and asks before clearing', async () => {
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
  expect(screen.getByRole('button', { name: 'Health' })).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(screen.getByRole('button', { name: 'Road safety' }))
  expect(api.request).not.toHaveBeenCalledWith('/me/preferences', expect.anything(), 'PUT', expect.anything())
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(api.request).toHaveBeenCalledWith('/me/preferences', expect.objectContaining({ token: expect.any(String) }), 'PUT', { area: '18141', topics: ['housing', 'health', 'road_safety'] }))
  expect(await screen.findByText('Preferences saved.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()

  await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
  await userEvent.click(screen.getByRole('button', { name: 'Clear saved preferences' }))
  expect(screen.getByText('Clear your saved area and topics?')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Yes, clear' }))
  await waitFor(() => expect(prefs).toEqual({ area: null, topics: [] }))
})

it('opens the panel by default and hides the area sections when nothing is saved', async () => {
  prefs = { area: null, topics: [] }
  renderPage()
  expect(await screen.findByRole('heading', { name: 'Tell us what to show you' })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Your area at a glance' })).toBeNull()
  expect(screen.queryByRole('heading', { name: 'Issues for you' })).toBeNull()
})

it('merges the area summary into one card per topic, in priority order', async () => {
  renderPage()
  await screen.findByText('12%')
  const cards = [...document.querySelectorAll('.fy-topic-card')] as HTMLElement[]
  expect(cards.map(card => card.querySelector('h3')?.textContent)).toEqual(['Housing', 'Health'])
  expect(cards[0]).toHaveTextContent('12%')
  expect(cards[0]).toHaveTextContent('Higher than 72 of 91 Indiana counties')
  expect(within(cards[0]).getByText('Your #1 priority')).toBeInTheDocument()
  expect(within(cards[1]).queryByText('Your #1 priority')).toBeNull()
  expect(cards[0]).toHaveTextContent('Likely between 9.9% and 14.3%')
  expect(cards[0]).not.toHaveTextContent('in 100 adults')
  expect(screen.queryByText('How does your area compare?')).toBeNull()
  expect(screen.queryByLabelText('Community measure')).toBeNull()
})

it('each area card links to Ask the data with its topic and the saved area', async () => {
  renderPage()
  await screen.findByText('12%')
  const cards = [...document.querySelectorAll('.fy-topic-card')] as HTMLElement[]
  expect(within(cards[0]).getByRole('link', { name: 'Explore this data →' })).toHaveAttribute('href', '/explore?topic=housing&area=18141')
  expect(within(cards[1]).getByRole('link', { name: 'Explore this data →' })).toHaveAttribute('href', '/explore?topic=health&area=18141')
})

it('splits issues into "In your area" and "Related across Indiana", four at a time', async () => {
  renderPage()
  const section = (await screen.findByRole('heading', { name: 'Issues for you' })).closest('section') as HTMLElement
  const local = (await within(section).findByRole('heading', { name: 'In your area' })).parentElement as HTMLElement
  const related = within(section).getByRole('heading', { name: 'Related across Indiana' }).parentElement as HTMLElement
  expect(within(local).getAllByRole('link', { name: /^Issue / }).map(link => link.textContent)).toEqual(['Issue a', 'Issue b', 'Issue c', 'Issue d'])
  await userEvent.click(within(local).getByRole('button', { name: 'Show more (1)' }))
  expect(within(local).getAllByRole('link', { name: /^Issue / })).toHaveLength(5)
  expect(within(related).getAllByRole('link', { name: /^Issue / }).map(link => link.textContent)).toEqual(['Issue m'])
  expect(section).not.toHaveTextContent('Issue z')
  const first = within(local).getByRole('link', { name: 'Issue a' }).closest('article') as HTMLElement
  for (const tag of ['Your topic', 'Your area', 'Has evidence']) expect(within(first).getByText(tag)).toBeInTheDocument()
  expect(await within(first).findByText('Census tract 1.00, St. Joseph County')).toBeInTheDocument()
  expect(within(first).getByText('2 sources')).toBeInTheDocument()
  // The shared issue card (same as Issues and the homepage).
  expect(first).toHaveClass('iss-card')
  expect(within(first).getByRole('link', { name: 'Read more about Issue a' })).toHaveAttribute('href', '/issues/a')
  expect(within(first).getByRole('link', { name: /^Join the conversation/ })).toBeInTheDocument()
  expect(within(related).getByText('Marion County')).toBeInTheDocument()
})

it('renders each resource once, in a single "What you can do" section', async () => {
  renderPage()
  await screen.findByRole('heading', { name: 'Issues for you' })
  expect(screen.getAllByRole('heading', { name: 'What you can do' })).toHaveLength(1)
  expect(screen.getAllByRole('link', { name: /SAMHSA/ })).toHaveLength(1)
  expect(screen.getAllByRole('link', { name: /Indiana 211/ })).toHaveLength(1)
  const providers = [...document.querySelectorAll('.fy-provider h4')].map(h => h.textContent)
  expect(new Set(providers).size).toBe(providers.length)
  expect(screen.queryByText('What you can do next')).toBeNull()
  expect(screen.getByRole('link', { name: 'Browse issues →' })).toHaveAttribute('href', '/issues')
})

it('never shows raw area codes or ISO date ranges', async () => {
  const { container } = renderPage()
  await screen.findByText('Issue a')
  await screen.findAllByText('Census tract 1.00, St. Joseph County')
  for (const details of container.querySelectorAll('details')) details.open = true
  expect(container.textContent).not.toMatch(/\b18\d{3}(\d{6})?\b/)
  expect(container.textContent).not.toMatch(/\b20\d\d-\d\d-\d\d\b/)
  for (const option of container.querySelectorAll('option')) expect(option.textContent).not.toMatch(/\d{5}/)
})

it('navbar: For You icon for everyone, initials avatar when signed in, and the active page marked', async () => {
  const navbar = (path: string) => render(<MemoryRouter initialEntries={[path]}><Navbar onOpenAuth={vi.fn()} /></MemoryRouter>)
  const first = navbar('/for-you')
  const bar = screen.getByRole('navigation', { name: 'Main navigation' })
  const actions = [...(bar.querySelector('.nav-actions') as HTMLElement).children].map(el => el.getAttribute('aria-label') ?? el.textContent)
  expect(actions).toEqual(['For you', 'Explore data', 'Issue search', 'My account', 'Open navigation'])
  expect(within(bar).getByRole('link', { name: 'For you' })).toHaveAttribute('aria-current', 'page')
  const avatar = within(bar).getByRole('link', { name: 'My account' })
  expect(avatar).toHaveAttribute('href', '/account'); expect(avatar).toHaveTextContent('FE'); expect(avatar).not.toHaveAttribute('aria-current')
  first.unmount()

  navbar('/account')
  expect(screen.getByRole('link', { name: 'My account' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'For you' })).not.toHaveAttribute('aria-current')
})

it('navbar: signed out keeps Get started, and a loading profile shows a person icon', () => {
  const base = authState()
  auth.current = { ...base, session: null, profile: null }
  const out = render(<MemoryRouter><Navbar onOpenAuth={vi.fn()} /></MemoryRouter>)
  expect(screen.getByRole('link', { name: 'For you' })).toHaveAttribute('href', '/for-you')
  expect(screen.getByRole('button', { name: 'Get started' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'My account' })).toBeNull()
  out.unmount()
  auth.current = { ...base, profile: null }
  render(<MemoryRouter><Navbar onOpenAuth={vi.fn()} /></MemoryRouter>)
  expect(screen.getByRole('link', { name: 'My account' }).querySelector('svg[data-testid="PersonIcon"]')).not.toBeNull()
})
