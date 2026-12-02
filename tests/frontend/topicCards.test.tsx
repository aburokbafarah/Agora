import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import type { CrashSummary, Evidence } from '../../src/api/types'
import { TopicCards } from '../../src/features/TopicCards'
import { deferred, evidence } from './fixtures'

const motionPreference = (reduce: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: reduce, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
const row = (code: string, geoid: string, value: string | null): Evidence => ({ ...evidence(`${code}-${geoid}`), code, geoid, value })
const crash = (year: number, fatalities: number): CrashSummary => ({ county_geoid: '18141', version_id: `v${year}`, crash_year: year, crashes: fatalities - 3, fatalities })
const counts: Record<string, number> = { housing: 2, health: 0, road_safety: 1 }
const renderCards = () => render(<MemoryRouter><TopicCards /></MemoryRouter>)
const card = (name: RegExp) => screen.getByRole('link', { name })

beforeEach(() => {
  motionPreference(true)
  // The county row comes after tract rows, as the live API returns them.
  vi.spyOn(api, 'evidence').mockImplementation(async (_geo, code) => ({ items: [row(code, '18141000100', '30.5'), row(code, '18141', code === 'HOUSINSECU' ? '12.0' : '9.0')], next: null }))
  vi.spyOn(api, 'fars').mockResolvedValue({ items: [crash(2022, 25), crash(2023, 31)] })
  vi.spyOn(api, 'issueCount').mockImplementation(async category => counts[category])
})

it('leads each card with the county figure from the API, its source and the issue count', async () => {
  renderCards()
  const road = await screen.findByRole('link', { name: /^31 people died in traffic crashes in St\. Joseph County in 2023\./ })
  expect(road).toHaveAttribute('href', '/issues?q=crash')
  expect(within(road).getByText('31')).toBeInTheDocument()
  expect(within(road).getByText('Source: NHTSA FARS, 2023')).toBeInTheDocument()
  await waitFor(() => expect(within(road).getByText('Road safety · 1 issue')).toBeInTheDocument())

  const housing = card(/couldn't pay their rent/)
  expect(within(housing).getByText('12.0%')).toBeInTheDocument()
  expect(within(housing).getByText('Source: CDC PLACES, 2023 estimate')).toBeInTheDocument()
  expect(within(housing).getByText('Housing · 2 issues')).toBeInTheDocument()
  expect(housing).toHaveAttribute('href', '/issues?q=housing')

  const health = card(/have no health insurance/)
  expect(within(health).getByText('9.0%')).toBeInTheDocument()
  expect(within(health).getByText('Health · No issues yet')).toBeInTheDocument()
  expect(health).toHaveAttribute('href', '/issues?q=health')

  expect(api.evidence).toHaveBeenCalledWith('18141', 'HOUSINSECU', '', expect.any(AbortSignal), 100)
  expect(api.evidence).toHaveBeenCalledWith('18141', 'ACCESS2', '', expect.any(AbortSignal), 100)
  expect(api.issueCount).toHaveBeenCalledWith('road_safety', expect.any(AbortSignal))
  // Tract values are never shown as the county figure.
  expect(screen.queryByText('30.5%')).toBeNull()
})

it('still renders and links a card whose figure is missing or fails, with no error inside', async () => {
  vi.mocked(api.fars).mockRejectedValue(new ApiError(503, 'service_unavailable'))
  vi.mocked(api.evidence).mockImplementation(async (_geo, code) => ({ items: code === 'ACCESS2' ? [row(code, '18141000100', '8.0')] : [row(code, '18141', null)], next: null }))
  vi.mocked(api.issueCount).mockRejectedValue(new ApiError(503, 'service_unavailable'))
  renderCards()
  const road = await screen.findByRole('link', { name: 'Road safety' })
  expect(road).toHaveAttribute('href', '/issues?q=crash')
  expect(within(road).getByText('Fatal traffic crashes')).toBeInTheDocument()
  await waitFor(() => expect(screen.getByRole('link', { name: 'Health' })).toHaveAttribute('href', '/issues?q=health'))
  expect(screen.getByRole('link', { name: 'Housing' })).toHaveTextContent('Housing insecurity and rent')
  expect(document.querySelector('.MuiSkeleton-root')).toBeNull()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(document.body).not.toHaveTextContent(/unavailable|error|try again/i)
})

it('shows skeletons for the number while loading, with the icon, topic and link already there', () => {
  const pending = deferred<never>()
  vi.mocked(api.evidence).mockReturnValue(pending.promise)
  vi.mocked(api.fars).mockReturnValue(pending.promise)
  vi.mocked(api.issueCount).mockReturnValue(pending.promise)
  const { container } = renderCards()
  expect(container.querySelectorAll('.topic-card')).toHaveLength(3)
  expect(container.querySelectorAll('.topic-card .MuiSkeleton-root').length).toBeGreaterThanOrEqual(3)
  expect(container.querySelectorAll('.topic-card-icon')).toHaveLength(3)
  expect(card(/^Road safety$/)).toHaveAttribute('href', '/issues?q=crash')
})

it('counts up visually while the link name keeps the final number for screen readers', async () => {
  motionPreference(false)
  vi.mocked(api.evidence).mockImplementation(() => new Promise(() => {}))
  renderCards()
  const road = await screen.findByRole('link', { name: /^31 people died/ })
  const number = road.querySelector('.topic-card-number') as HTMLElement
  expect(number.textContent).not.toBe('31')
  await waitFor(() => expect(number).toHaveTextContent(/^31$/), { timeout: 2000 })
  expect(road).toHaveAccessibleName(/^31 people died/)
})
