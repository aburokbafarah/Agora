import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api } from '../../src/api/client'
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
