import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import type { Comment, IssueDetail } from '../../src/api/types'
import { FindCommunity } from '../../src/features/map/FindCommunity'
import { issue as issueFixture } from './fixtures'

const auth = vi.hoisted(() => ({ session: null as { access_token: string } | null }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => auth }))

const ranked = (id: string, title: string, areaMatch = true) => ({ issue_id: id, title, score: areaMatch ? 5 : 0, topic_match: false, area_match: areaMatch, evidence_match: areaMatch, support: [] })
const ranking = [ranked('a', 'Adults without health insurance'), ranked('b', 'Fatal crashes in 2023'), ranked('elsewhere', 'Housing in Marion County', false), ranked('c', 'Frequent mental distress')]
const comparison = (label: string, value: string) => ({ result: { label, value, unit: 'percent', peer_median: 10.6, midrank_percentile: '81.5' }, reason: null })
let saved: { area: string | null; topics: string[] }

function mockApi({ issues = ranking, fail = false }: { issues?: typeof ranking; fail?: boolean } = {}) {
  vi.spyOn(api, 'request').mockImplementation(async (path, _access, method = 'GET', body) => {
    if (fail && !path.startsWith('/me')) throw new ApiError(503, 'service_unavailable')
    if (path.startsWith('/for-you?')) return { items: issues, weights: {}, limit: 50, fallback: false }
    if (path.startsWith('/insights?')) return { items: [{ topic: 'housing', score: 58.1 }, { topic: 'health', score: 54.4 }] }
    if (path.includes('measure=HOUSINSECU')) return comparison('Housing insecurity among adults', '12.0')
    if (path.includes('measure=MHLTH')) return comparison('Frequent mental distress among adults', '18.6')
    if (path === '/me/preferences') { if (method === 'PUT') saved = body as typeof saved; return saved }
    throw new Error(`unexpected ${path}`)
  })
  vi.spyOn(api, 'issue').mockImplementation(async id => ({ ...issueFixture, issue_id: id, categories: [{ category_id: id === 'b' ? 'road_safety' : 'health', name: id === 'b' ? 'Road safety' : 'Health' }] }) as IssueDetail)
  const comment = (id: string, daysAgo: number): Comment => ({ comment_id: id, issue_id: 'a', body: 'Private words', created_at: new Date(Date.now() - daysAgo * 86400000).toISOString(), revision: 1, author_display_name: 'Pat Neighbor' })
  vi.spyOn(api, 'list').mockImplementation(async path => ({ items: path.includes('/issues/a/') ? [comment('1', 2), comment('2', 90)] : [], next: null }) as never)
}

const renderSection = (onOpenAuth = vi.fn()) => ({ onOpenAuth, ...render(<MemoryRouter><FindCommunity onOpenAuth={onOpenAuth} /></MemoryRouter>) })
const state = async (name: string) => screen.findByRole('button', { name: new RegExp(`^${name},`) })
const openIndiana = async () => { await userEvent.click(await state('Indiana')); return screen.findByRole('dialog', { name: /Indiana/ }) }
const showArea = async (zip = '46556') => {
  const card = await openIndiana()
  await userEvent.type(within(card).getByLabelText('Enter your ZIP code'), zip)
  await userEvent.click(within(card).getByRole('button', { name: 'Show my area' }))
  return card
}

beforeEach(() => { auth.session = null; saved = { area: null, topics: ['housing'] }; mockApi() })

it('shows the heading and a map where Indiana is live and every state is a focusable button', async () => {
  renderSection()
  expect(screen.getByRole('heading', { level: 2, name: 'Find your community' })).toBeInTheDocument()
  expect(screen.getByText("Pick your state or enter your ZIP code to see what's happening near you.")).toBeInTheDocument()
  expect(await state('Indiana')).toHaveAccessibleName('Indiana, live on Agora')
  expect(await state('Ohio')).toHaveAccessibleName('Ohio, coming soon')
  expect(document.querySelectorAll('.map-state')).toHaveLength(51)
  for (const path of document.querySelectorAll('.map-state')) expect(path).toHaveAttribute('tabindex', '0')
  expect(screen.getByLabelText('Choose a state')).toBeInTheDocument()
})

it('puts the two-line heading, picker, subtitle and legend in the side column', async () => {
  renderSection()
  const picker = await screen.findByLabelText('Choose a state')
  const heading = screen.getByRole('heading', { level: 2, name: 'Find your community' })
  expect(heading).toHaveClass('script-heading')
  expect([...heading.querySelectorAll('.script-line')].map(line => line.textContent)).toEqual(['Find your', 'community'])
  const side = document.querySelector('.find-community-side-content') as HTMLElement
  const intro = screen.getByText("Pick your state or enter your ZIP code to see what's happening near you.")
  const legend = await waitFor(() => side.querySelector('.map-legend') as HTMLElement)
  for (const element of [heading, intro, picker, legend]) expect(side).toContainElement(element)
  // The subtitle comes after the picker (the legend's place at the bottom is set in CSS).
  const order = [heading, picker, intro]
  for (let i = 1; i < order.length; i++) expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect([...legend.querySelectorAll('.map-legend-item')].map(item => item.textContent)).toEqual(['Live', 'Coming soon'])
  expect(document.querySelector(`label[for="${picker.id}"]`)).toHaveClass('visually-hidden')
  expect(document.querySelector('.us-map-frame')?.querySelector('select, .map-legend')).toBeNull()
})

const screenWidth = (twoColumns: boolean) => vi.stubGlobal('matchMedia', (query: string) => ({ matches: twoColumns && query === '(min-width: 1024px)', addEventListener: vi.fn(), removeEventListener: vi.fn() }))

it('opens the card in the side column, over the heading and picker, and returns focus to the picker on close', async () => {
  screenWidth(true)
  renderSection()
  const picker = await screen.findByLabelText('Choose a state')
  await userEvent.selectOptions(picker, 'Indiana (live)')
  const card = await screen.findByRole('dialog', { name: /Indiana/ })
  expect(document.querySelector('.find-community-card-slot')).toContainElement(card)
  expect(document.querySelector('.us-map-frame')).not.toContainElement(card)
  // The glass card lets the column show through, so the covered heading and picker are made inert.
  const side = document.querySelector('.find-community-side-content') as HTMLElement
  expect(side).toHaveAttribute('inert')
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(side).not.toHaveAttribute('inert')
  expect(picker).toHaveFocus()
})

it('keeps the picker usable under 1024px while the bottom sheet is open', async () => {
  screenWidth(false)
  renderSection()
  const picker = await screen.findByLabelText('Choose a state')
  await userEvent.click(await state('Ohio'))
  expect(await screen.findByRole('dialog', { name: 'Ohio' })).toBeInTheDocument()
  expect(document.querySelector('.find-community-side-content')).not.toHaveAttribute('inert')
  await userEvent.selectOptions(picker, 'Indiana (live)')
  expect(await screen.findByRole('dialog', { name: /Indiana/ })).toBeInTheDocument()
})

it('shows the hand-drawn hint and arrow, and keeps them after a state is clicked or picked', async () => {
  renderSection()
  await state('Ohio')
  const layer = document.querySelector('.map-note-layer') as HTMLElement
  const inline = document.querySelector('.map-note-inline') as HTMLElement
  expect(layer).toHaveAttribute('aria-hidden', 'true')
  expect(layer.querySelector('.map-note')).toHaveTextContent('Click on your stateto get connected')
  expect(layer.querySelectorAll('svg.map-note-arrow path')).toHaveLength(2)
  expect(inline).toHaveTextContent('Tap your state to get connected')
  expect(inline).toHaveAttribute('aria-hidden', 'true')

  await userEvent.click(await state('Ohio'))
  expect(await screen.findByRole('dialog', { name: 'Ohio' })).toBeInTheDocument()
  await userEvent.selectOptions(screen.getByLabelText('Choose a state'), 'Indiana (live)')
  expect(await screen.findByRole('dialog', { name: /Indiana/ })).toBeInTheDocument()
  expect(document.querySelector('.map-note-layer')).toBe(layer)
  expect(layer.querySelector('svg.map-note-arrow')).toBeInTheDocument()
  expect(layer).not.toHaveClass('is-hidden')
  expect(document.querySelector('.map-note-inline')).toBe(inline)
})

it('loads the map only once the section scrolls into view', async () => {
  let reveal: (entries: { isIntersecting: boolean }[]) => void = () => {}
  vi.stubGlobal('IntersectionObserver', class { constructor(callback: typeof reveal) { reveal = callback } observe() {} disconnect() {} })
  renderSection()
  expect(document.querySelector('.map-state')).toBeNull()
  reveal([{ isIntersecting: true }])
  expect(await state('Indiana')).toBeInTheDocument()
})

it('clicking Indiana opens its card with focus inside, and the X closes it and returns focus to Indiana', async () => {
  renderSection()
  const card = await openIndiana()
  expect(within(card).getByRole('heading', { name: 'Indiana · 92 counties' })).toBeInTheDocument()
  expect(card).toHaveFocus()
  expect(within(card).getByLabelText('Enter your ZIP code')).toBeInTheDocument()
  expect(within(card).getByRole('button', { name: 'Use my location' })).toBeInTheDocument()
  await userEvent.click(within(card).getByRole('button', { name: 'Close' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(await state('Indiana')).toHaveFocus()
})

it('Escape closes the card, and Enter on a focused state opens it', async () => {
  renderSection()
  ;(await state('Indiana')).focus()
  await userEvent.keyboard('{Enter}')
  expect(await screen.findByRole('dialog', { name: /Indiana/ })).toBeInTheDocument()
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(await state('Indiana')).toHaveFocus()
})

it('a state that is not live says it is coming soon and can jump to Indiana', async () => {
  renderSection()
  await userEvent.click(await state('Ohio'))
  const card = await screen.findByRole('dialog', { name: 'Ohio' })
  expect(card).toHaveTextContent('Ohio is coming soon. Agora currently covers Indiana.')
  await userEvent.click(within(card).getByRole('button', { name: 'See Indiana' }))
  expect(await screen.findByRole('heading', { name: 'Indiana · 92 counties' })).toBeInTheDocument()
})

it('the state picker opens the same card', async () => {
  renderSection()
  await userEvent.selectOptions(await screen.findByLabelText('Choose a state'), 'Ohio')
  expect(await screen.findByRole('dialog', { name: 'Ohio' })).toHaveTextContent('coming soon')
})

it.each([['123', 'Enter a 5-digit ZIP code.'], ['4655a', 'Enter a 5-digit ZIP code.'], ['60601', "That ZIP isn't in Indiana yet."]])('ZIP %s shows "%s"', async (zip, message) => {
  renderSection()
  const card = await showArea(zip)
  expect(await within(card).findByRole('alert')).toHaveTextContent(message)
  expect(within(card).getByLabelText('Enter your ZIP code')).toHaveAttribute('aria-invalid', 'true')
  expect(api.request).not.toHaveBeenCalled()
})

it('a ZIP in several counties defaults to the largest share and offers the others', async () => {
  // 46035: Clinton 47%, Montgomery 32%, Boone 22% of the ZIP's land area (Census 2020 relationship file).
  renderSection()
  const card = await showArea('46035')
  expect(await within(card).findByRole('heading', { level: 3, name: 'Clinton County' })).toBeInTheDocument()
  const also = within(card).getByText(/Also in:/)
  expect(within(also).getAllByRole('button').map(button => button.textContent)).toEqual(['Montgomery County', 'Boone County'])
  await userEvent.click(within(also).getByRole('button', { name: 'Boone County' }))
  expect(await within(card).findByRole('heading', { level: 3, name: 'Boone County' })).toBeInTheDocument()
  expect(within(within(card).getByText(/Also in:/)).getAllByRole('button').map(button => button.textContent)).toEqual(['Clinton County', 'Montgomery County'])
})

it('signed out: shows the area data and a locked conversation preview with placeholders only', async () => {
  const { onOpenAuth } = renderSection()
  const card = await showArea()
  expect(await within(card).findByRole('heading', { name: 'St. Joseph County' })).toBeInTheDocument()
  expect(await within(card).findByText('58')).toBeInTheDocument()
  expect(within(card).getByText('Mental health')).toBeInTheDocument()
  expect(within(card).getByText('3 published issues for this area')).toBeInTheDocument()
  const top = within(card).getAllByRole('link', { name: /Adults without|Fatal crashes|Frequent mental/ })
  expect(top.map(link => link.getAttribute('href'))).toEqual(['/issues/a', '/issues/b'])
  expect(card).not.toHaveTextContent('Housing in Marion County')
  await waitFor(() => expect(within(card).getByText('Road safety')).toBeInTheDocument())
  expect(card).toHaveTextContent('12.0% here · county median 10.6% · higher than about 82% of counties')

  const locked = card.querySelector('.area-locked') as HTMLElement
  expect(locked).toHaveTextContent('Log in to see what people in your area are discussing, save your area and join the conversation.')
  expect(locked.querySelector('.area-locked-rows')).toHaveAttribute('aria-hidden', 'true')
  expect(locked.querySelector('.area-locked-rows')?.textContent).toBe('')
  expect(api.list).not.toHaveBeenCalled()
  expect(card).not.toHaveTextContent('Pat Neighbor')
  await userEvent.click(within(locked).getByRole('button', { name: 'Log in' }))
  await userEvent.click(within(locked).getByRole('button', { name: 'Sign up' }))
  expect(onOpenAuth.mock.calls).toEqual([['login'], ['signup']])
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

it('signed in: shows the full ranked list, comment counts without names, and saves the area through /me/preferences', async () => {
  auth.session = { access_token: 'token-A' }
  renderSection()
  const card = await showArea()
  await userEvent.click(await within(card).findByRole('button', { name: 'Show all 3 issues' }))
  expect(within(card).getAllByRole('link', { name: /Adults without|Fatal crashes|Frequent mental/ }).filter(link => link.closest('.area-issues'))).toHaveLength(3)
  expect(await within(card).findByText("2 comments on this area's issues, 1 in the last 30 days")).toBeInTheDocument()
  expect(card).not.toHaveTextContent('Pat Neighbor')
  expect(card).not.toHaveTextContent('Private words')
  expect(card.querySelector('.area-locked')).toBeNull()
  await userEvent.click(await within(card).findByRole('button', { name: 'Save as my area' }))
  await waitFor(() => expect(api.request).toHaveBeenCalledWith('/me/preferences', { token: 'token-A' }, 'PUT', { area: '18141', topics: ['housing'] }))
  expect(await within(card).findByText('Saved as your area. You will find it on For You.')).toBeInTheDocument()
})

it('shows the empty message when the area has no published issues', async () => {
  mockApi({ issues: [ranked('elsewhere', 'Housing in Marion County', false)] })
  renderSection()
  const card = await showArea()
  expect(await within(card).findByText(/No issues have been published for this area yet\./)).toBeInTheDocument()
  expect(within(card).getByRole('link', { name: 'Browse issues across Indiana.' })).toHaveAttribute('href', '/issues')
})

it('shows errors inside the card with Retry', async () => {
  mockApi({ fail: true })
  renderSection()
  const card = await showArea()
  expect(await within(card).findByRole('alert')).toBeInTheDocument()
  mockApi()
  await userEvent.click(within(card).getByRole('button', { name: 'Retry' }))
  expect(await within(card).findByText('58')).toBeInTheDocument()
})

it('handles a denied location permission without leaving the card', async () => {
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: (_ok: unknown, fail: (error: { code: number }) => void) => fail({ code: 1 }) } })
  renderSection()
  const card = await openIndiana()
  await userEvent.click(within(card).getByRole('button', { name: 'Use my location' }))
  expect(await within(card).findByRole('alert')).toHaveTextContent('Location permission was denied. Enter your ZIP code instead.')
})

it('finds the county from the browser location', async () => {
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: (ok: (position: { coords: { latitude: number; longitude: number } }) => void) => ok({ coords: { latitude: 39.7684, longitude: -86.1581 } }) } })
  renderSection()
  const card = await openIndiana()
  await userEvent.click(within(card).getByRole('button', { name: 'Use my location' }))
  expect(await within(card).findByRole('heading', { name: 'Marion County' })).toBeInTheDocument()
})
