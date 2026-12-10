import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import type { IssueDetail } from '../../src/api/types'
import ForYou from '../../src/pages/ForYou'
import { issue as issueFixture } from './fixtures'

// Signed-out For You preview: county + topic filters over the public /for-you ranking, shared issue cards.
const ranked = (id: string, title: string, flags: { area_match?: boolean; topic_match?: boolean } = {}) =>
  ({ issue_id: id, title, description: '', created_at: '', published_at: '2026-11-30T01:34:45Z', score: 3, topic_match: false, area_match: false, evidence_match: false, support: [], ...flags })

beforeEach(() => {
  vi.spyOn(api, 'request').mockImplementation(async path => {
    const params = new URLSearchParams(path.split('?')[1])
    const area = params.get('area'), topic = params.get('topic')
    return { items: [
      ranked('rent', 'Housing insecurity in Census Tract 1.00, St. Joseph County', { area_match: area === '18141', topic_match: topic === 'housing' }),
      ranked('marion', 'Housing insecurity in Marion County', { area_match: area === '18097', topic_match: topic === 'housing' }),
      ranked('crashes', 'Fatal crashes in St. Joseph County in 2023', { area_match: area === '18141', topic_match: topic === 'road_safety' }),
    ] }
  })
  vi.spyOn(api, 'issue').mockImplementation(async id => ({ ...issueFixture, issue_id: id, categories: [{ category_id: id === 'crashes' ? 'road_safety' : 'housing', name: 'x' }], scope: [{ geography_id: id === 'marion' ? 'geo:2020:county:18097' : 'geo:2020:tract:18141000100' }], citations: [] }) as IssueDetail)
  vi.spyOn(api, 'list').mockResolvedValue({ items: [], next: null } as never)
})

function Where() { const l = useLocation(); return <output data-testid="where">{l.pathname + l.search}</output> }
const renderAt = (url = '/for-you', onOpenAuth = vi.fn()) => ({ onOpenAuth, ...render(<MemoryRouter initialEntries={[url]}><Routes><Route path="/for-you" element={<ForYou onOpenAuth={onOpenAuth} />} /></Routes><Where /></MemoryRouter>) })
const titles = () => screen.getAllByRole('article').map(a => within(a).getByRole('heading').textContent)

it('default state: all Indiana issues as shared cards, the sign-in banner, and no error', async () => {
  renderAt()
  expect(screen.getByRole('heading', { level: 1, name: "Here's what matters in Indiana" })).toBeInTheDocument()
  expect(screen.getByLabelText('County')).toHaveValue('')
  expect(within(screen.getByLabelText('County')).getByRole('option', { name: 'All Indiana' })).toBeInTheDocument()
  await waitFor(() => expect(titles()).toHaveLength(3))
  expect(api.request).toHaveBeenCalledWith('/for-you?area=&topic=', expect.anything())
  expect(screen.getAllByRole('article').every(a => a.classList.contains('iss-card'))).toBe(true)
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByText('Sign in to save your area and get issues ranked for you')).toBeInTheDocument()
})

it('the banner opens the existing sign-in drawer', async () => {
  const { onOpenAuth } = renderAt()
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
  await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))
  expect(onOpenAuth.mock.calls).toEqual([['login'], ['signup']])
})

it('a signed-in person exploring the preview sees no sign-in banner', async () => {
  render(<MemoryRouter initialEntries={['/for-you?explore=1']}><Routes><Route path="/for-you" element={<ForYou signedIn />} /></Routes></MemoryRouter>)
  expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
  expect(screen.queryByRole('group', { name: 'Sign in' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Log in' })).not.toBeInTheDocument()
})

it('county and topic narrow the issues, name the county in the heading, and replace the URL', async () => {
  renderAt()
  await waitFor(() => expect(titles()).toHaveLength(3))
  await userEvent.selectOptions(screen.getByLabelText('County'), '18141')
  expect(await screen.findByRole('heading', { level: 1, name: "Here's what matters in St. Joseph County" })).toBeInTheDocument()
  await waitFor(() => expect(titles()).toEqual(['Housing insecurity in Census Tract 1.00, St. Joseph County', 'Fatal crashes in St. Joseph County in 2023']))
  expect(api.request).toHaveBeenCalledWith('/for-you?area=18141&topic=', expect.anything())
  await userEvent.click(within(screen.getByRole('group', { name: 'Filter by topic' })).getByRole('button', { name: /Road safety/ }))
  await waitFor(() => expect(titles()).toEqual(['Fatal crashes in St. Joseph County in 2023']))
  expect(screen.getByTestId('where')).toHaveTextContent('/for-you?area=18141&topic=road_safety')
})

it('never shows raw area codes, ISO dates or the old demo controls', async () => {
  renderAt('/for-you?area=18141&topic=housing')
  await waitFor(() => expect(titles()).toHaveLength(1))
  const main = screen.getByRole('main')
  expect(main).not.toHaveTextContent(/\b18\d{3}(\d{6})?\b/)
  expect(main).not.toHaveTextContent(/\b20\d{2}-\d{2}-\d{2}\b/)
  for (const gone of [/Example profiles/, /Estimate!!/, /using half of equal/, /Community perspectives/, /\(pilot\)/]) expect(main).not.toHaveTextContent(gone)
})

it('shows a friendly empty message, and a Retry only when the request fails', async () => {
  renderAt('/for-you?area=18001')
  expect(await screen.findByText(/No published issues match yet/)).toBeInTheDocument()
  expect(screen.queryByRole('alert')).toBeNull()

  vi.mocked(api.request).mockRejectedValueOnce(new ApiError(503, 'service_unavailable', true))
  await userEvent.selectOptions(screen.getByLabelText('County'), '18003')
  const alert = await screen.findByRole('alert')
  await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
  expect(await screen.findByText(/No published issues match yet/)).toBeInTheDocument()
})
