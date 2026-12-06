import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import { NATIONAL_STATS, splitStatValue } from '../../src/content/nationalStats'
import { AgoraSteps } from '../../src/features/home/AgoraSteps'
import { NationalStats } from '../../src/features/home/NationalStats'
import Home from '../../src/pages/Home'
import { session } from './fixtures'

const auth = vi.hoisted(() => ({ session: null as unknown }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => ({ session: auth.session }) }))
const motion = (reduce: boolean) => vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce'), addEventListener: vi.fn(), removeEventListener: vi.fn() }))

beforeEach(() => {
  auth.session = null
  motion(true)
  vi.spyOn(api, 'issues').mockRejectedValue(new ApiError(503, 'service_unavailable'))
})

const card = (topic: string) => document.querySelector(`.national-card[data-topic="${topic}"]`) as HTMLElement

it('"The bigger picture" shows the heading, subheading and one card per national figure from the config', () => {
  render(<MemoryRouter><NationalStats /></MemoryRouter>)
  const section = screen.getByRole('region', { name: "These aren't just local problems." })
  expect(within(section).getByText('Across the U.S., millions face the same issues Agora tracks.')).toBeInTheDocument()
  expect(within(section).getAllByRole('article')).toHaveLength(NATIONAL_STATS.length)
  for (const stat of NATIONAL_STATS) {
    const article = card(stat.topic)
    expect(article).toHaveTextContent(stat.value)
    expect(article).toHaveTextContent(stat.label)
    const source = within(article).getByRole('link', { name: new RegExp(`^Source: ${stat.sourceName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) })
    expect(source).toHaveAttribute('href', stat.sourceUrl)
    expect(source).toHaveAttribute('target', '_blank')
    expect(source).toHaveAttribute('rel', 'noopener noreferrer')
    expect(source).toHaveTextContent(`(${stat.dataYear} data)`)
  }
})

it('the cards carry the requested figures and sources', () => {
  render(<MemoryRouter><NationalStats /></MemoryRouter>)
  expect(card('housing')).toHaveTextContent('22.7 million')
  expect(card('housing')).toHaveTextContent('renter households spent more than 30% of their income on housing')
  expect(within(card('housing')).getByRole('link', { name: /Harvard Joint Center/ })).toHaveAttribute('href', 'https://www.jchs.harvard.edu/state-nations-housing-2026')
  expect(card('health')).toHaveTextContent('26.7 million')
  expect(within(card('health')).getByRole('link', { name: /U\.S\. Census Bureau/ })).toHaveAttribute('href', 'https://www.census.gov/library/publications/2026/demo/p60-291.html')
  expect(card('road_safety')).toHaveTextContent('39,254')
  expect(within(card('road_safety')).getByRole('link', { name: /NHTSA/ })).toHaveAttribute('href', 'https://www.nhtsa.gov/press-releases/traffic-deaths-2025-early-estimates-2024-annual')
})

it('card footers link to the Issues page filtered by topic, and "Explore all issues" to /issues', () => {
  render(<MemoryRouter><NationalStats /></MemoryRouter>)
  for (const topic of ['housing', 'health', 'road_safety'])
    expect(within(card(topic)).getByRole('link', { name: 'See Indiana issues' })).toHaveAttribute('href', `/issues?topic=${topic}`)
  expect(screen.getByRole('link', { name: 'Explore all issues →' })).toHaveAttribute('href', '/issues')
})

it('counts up only the number part, keeps "million" still, and keeps the full value for screen readers', async () => {
  motion(false)
  render(<MemoryRouter><NationalStats /></MemoryRouter>)
  const number = card('housing').querySelector('.topic-card-number') as HTMLElement
  const visible = number.querySelector('[aria-hidden="true"]') as HTMLElement
  expect(within(number).getByText('22.7 million')).toHaveClass('visually-hidden')
  expect(visible.querySelector('.national-card-words')).toHaveTextContent('million')
  expect(visible.textContent).not.toBe('22.7 million')
  await waitFor(() => expect(visible).toHaveTextContent(/^22\.7 million$/), { timeout: 2000 })
  await waitFor(() => expect(card('road_safety').querySelector('.topic-card-number [aria-hidden="true"]')).toHaveTextContent(/^39,254$/), { timeout: 2000 })
})

it('splits values into the counting number and the still words', () => {
  expect(splitStatValue('22.7 million')).toEqual({ number: 22.7, decimals: 1, words: 'million' })
  expect(splitStatValue('39,254')).toEqual({ number: 39254, decimals: 0, words: '' })
  expect(splitStatValue('about half')).toBeNull()
})

it('"How Agora works" renders the heading, intro and four numbered steps in order', () => {
  render(<MemoryRouter><AgoraSteps signedIn={false} onOpenAuth={vi.fn()} /></MemoryRouter>)
  const section = screen.getByRole('region', { name: 'From your street to the public square' })
  expect(within(section).getByRole('heading', { level: 2 })).toHaveClass('script-heading')
  expect(within(section).getByText(/In ancient Athens, the agora was the public square/)).toBeInTheDocument()
  const steps = within(section).getAllByRole('listitem')
  expect(steps.map(step => within(step).getByRole('heading', { level: 3 }).textContent)).toEqual(['Find your community', 'See the facts', 'Join the conversation', 'Take action'])
  expect(steps.map(step => step.querySelector('.agora-step-badge')?.textContent)).toEqual(['1', '2', '3', '4'])
  expect(within(steps[1]).getByText('Public data, with every number linked to its source.')).toBeInTheDocument()
  expect(within(steps[1]).getByRole('link', { name: 'Ask the data →' })).toHaveAttribute('href', '/explore')
  expect(steps.every(step => step.querySelector('.agora-step-circle svg'))).toBe(true)
})

it('signed out: "Join Agora" opens the sign-up drawer; "Find your community" scrolls to the map', async () => {
  const onOpenAuth = vi.fn()
  const { container } = render(<MemoryRouter><Home onOpenAuth={onOpenAuth} /></MemoryRouter>)
  const section = screen.getByRole('region', { name: 'From your street to the public square' })
  const mapSection = container.querySelector('.find-community') as HTMLElement
  const scroll = vi.fn()
  mapSection.scrollIntoView = scroll
  await userEvent.click(within(section).getByRole('button', { name: 'Find your community' }))
  expect(scroll).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' }) // reduced motion here: no smooth scroll
  expect(document.getElementById('find-community-title')).toHaveFocus()
  await userEvent.click(within(section).getByRole('button', { name: 'Join Agora' }))
  expect(onOpenAuth).toHaveBeenCalledWith('signup')
  expect(within(section).queryByRole('link', { name: 'Go to For You' })).toBeNull()
})

it('"Find your community" scrolls smoothly when motion is allowed', async () => {
  motion(false)
  const { container } = render(<MemoryRouter><Home onOpenAuth={vi.fn()} /></MemoryRouter>)
  const scroll = vi.fn()
  ;(container.querySelector('.find-community') as HTMLElement).scrollIntoView = scroll
  await userEvent.click(within(screen.getByRole('region', { name: 'From your street to the public square' })).getByRole('button', { name: 'Find your community' }))
  expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
})

it('signed in: shows "Go to For You" instead of "Join Agora"', () => {
  auth.session = session()
  render(<MemoryRouter><AgoraSteps signedIn onOpenAuth={vi.fn()} /></MemoryRouter>)
  expect(screen.getByRole('link', { name: 'Go to For You' })).toHaveAttribute('href', '/for-you')
  expect(screen.queryByRole('button', { name: 'Join Agora' })).toBeNull()
})
