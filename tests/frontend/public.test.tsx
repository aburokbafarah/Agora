import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import EvidencePage from '../../src/pages/Evidence'
import IssuesPage from '../../src/pages/Issues'
import IssueDetailPage from '../../src/pages/IssueDetail'
import LoginSignupDrawer from '../../src/components/auth/LoginSignupDrawer'
import { api, ApiError } from '../../src/api/client'
import { authState, county, deferred, evidence, indicator, issue, provenance } from './fixtures'
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => ({ ...authState(), available: false, session: null, identity: 'anonymous', profile: null, profileStatus: 'unavailable' }) }))
function publicData() {
  vi.spyOn(api, 'fars').mockResolvedValue({ items: [{ county_geoid: '18141', version_id: 'fixture-fars', crash_year: 2023, crashes: 28, fatalities: 30 }] })
  vi.spyOn(api, 'indicators').mockResolvedValue({ items: [indicator, { ...indicator, indicator_id: 'fixture:DIABETES', code: 'DIABETES', label: 'Diabetes' }], next: null })
  vi.spyOn(api, 'geographies').mockResolvedValue({ items: [county(), county('18001')], next: null })
}
describe('Public interface fixtures', () => {
  it('browses exact values, missing/censored status, definitions and provenance', async () => {
    publicData(); vi.spyOn(api, 'evidence').mockResolvedValue({ items: [evidence(), { ...evidence('missing'), value: null, quality_status: 'unavailable', ci_low: null, ci_high: null }, { ...evidence('censored'), value: null, quality_status: 'top_coded', censor_threshold: '250000', ci_low: null, ci_high: null }, { ...evidence('zero'), value: '0', ci_low: '0', ci_high: '2' }], next: null })
    vi.spyOn(api, 'provenance').mockResolvedValue(provenance); render(<EvidencePage />)
    await screen.findByText(/12.340000000/); expect(screen.getAllByText('Unavailable').length).toBeGreaterThan(0); expect(screen.getByText(/250000\+ \(top-coded\)/)).toBeInTheDocument()
    expect(screen.getAllByText(/95% confidence interval/).length).toBe(2); expect(screen.getByText(/not the whole county/)).toBeInTheDocument(); expect(await screen.findByText('2023: 28 crashes · 30 people killed')).toBeInTheDocument(); expect(screen.getByText(/not all crashes, injuries or near misses/)).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: 'Where does this information come from?' })[0]); expect(await screen.findByText('Original record identifier')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Publisher source/ })).toHaveAttribute('href', provenance.source_url)
  })
  it('paginates then resets cursor on changed filters and ignores late old responses', async () => {
    publicData(); const late = deferred<{ items: ReturnType<typeof evidence>[]; next: string | null }>()
    const search = vi.spyOn(api, 'evidence').mockResolvedValueOnce({ items: [evidence('first')], next: 'cursor-one' }).mockImplementationOnce(() => late.promise).mockResolvedValue({ items: [{ ...evidence('new'), label: 'New filter fact' }], next: null })
    render(<EvidencePage />); await screen.findByText(/12.340000000/)
    await userEvent.click(screen.getByRole('button', { name: 'Show more results' })); expect(search.mock.calls[1][2]).toBe('cursor-one')
    await userEvent.selectOptions(screen.getByLabelText('What do you want to understand?'), 'DIABETES'); await screen.findByText('New filter fact')
    expect(search.mock.calls[2][2]).toBe(''); late.resolve({ items: [{ ...evidence('late'), label: 'Stale old fact' }], next: null })
    await waitFor(() => expect(screen.queryByText('Stale old fact')).not.toBeInTheDocument())
  })
  it('shows recoverable errors and honest empty source sets', async () => {
    publicData(); vi.spyOn(api, 'evidence').mockRejectedValueOnce(new ApiError(503, 'service_unavailable')).mockResolvedValue({ items: [], next: null })
    render(<EvidencePage />); await screen.findByRole('alert'); await userEvent.click(screen.getByRole('button', { name: 'Try again' })); await screen.findByText(/No information is available for this topic/)
  })
  it('shows real empty issue contract without generated content', async () => {
    vi.spyOn(api, 'issues').mockResolvedValue({ items: [], next: null }); vi.spyOn(api, 'issueCount').mockResolvedValue(0); render(<MemoryRouter><IssuesPage /></MemoryRouter>)
    expect(await screen.findByText(/No community issues have been published yet\./)).toBeInTheDocument(); expect(screen.getByRole('link', { name: 'Explore community facts →' })).toHaveAttribute('href', '/evidence')
    await userEvent.type(screen.getByLabelText('Search community issues'), 'housing'); await waitFor(() => expect(api.issues).toHaveBeenLastCalledWith('housing', '', expect.any(AbortSignal), undefined))
    expect(await screen.findByText('No issues match “housing”. Try another topic or clear the search.')).toBeInTheDocument()
  })
  it('displays published scope/categories/citations as text, never untrusted HTML', async () => {
    vi.spyOn(api, 'issue').mockResolvedValue(issue); vi.spyOn(api, 'comments').mockResolvedValue({ items: [], next: null })
    const { container } = render(<MemoryRouter initialEntries={['/issues/fixture-issue']}><Routes><Route path="/issues/:issueId" element={<IssueDetailPage />} /></Routes></MemoryRouter>)
    await screen.findByRole('heading', { name: issue.title }); expect(screen.getByText(issue.description)).toBeInTheDocument(); expect(container.querySelector('script')).toBeNull()
    expect(screen.getByText('Fixture housing')).toBeInTheDocument(); expect(screen.getByText(/Area covered: St. Joseph County/)).toBeInTheDocument(); expect(screen.getByText('Fixture rationale')).toBeInTheDocument()
  })
  it('makes unavailable auth explicit without fake forms or success', async () => {
    render(<LoginSignupDrawer open onClose={() => {}} />)
    expect(await screen.findByText(/Sign-in is unavailable/)).toBeInTheDocument(); expect(screen.queryByLabelText('Password')).not.toBeInTheDocument(); expect(screen.queryByText(/confirmation sent/i)).not.toBeInTheDocument()
    await userEvent.tab(); expect(document.activeElement).not.toBe(document.body)
  })
  it('shows a long selected indicator in full outside the native dropdown', async () => {
    publicData(); const long = 'Housing insecurity among eligible adults: a deliberately long source definition for checking readable selected-indicator presentation'
    vi.mocked(api.indicators).mockResolvedValue({ items: [{ ...indicator, label: long }], next: null }); vi.spyOn(api, 'evidence').mockResolvedValue({ items: [], next: null })
    const { container } = render(<EvidencePage />)
    await waitFor(() => expect(container.querySelector('.selected-indicator')).toHaveTextContent(long))
    expect(container.querySelector('.selected-indicator')?.tagName).toBe('P'); expect(container.querySelector('.selected-indicator')?.closest('select')).toBeNull()
  })
})

it('starts issue search from the home-page query without inventing results', async () => {
  vi.spyOn(api, 'issues').mockResolvedValue({ items: [], next: null }); vi.spyOn(api, 'issueCount').mockResolvedValue(0)
  render(<MemoryRouter initialEntries={['/issues?q=housing']}><IssuesPage /></MemoryRouter>)
  expect(screen.getByLabelText('Search community issues')).toHaveValue('housing')
  await waitFor(() => expect(api.issues).toHaveBeenCalledWith('housing', '', expect.any(AbortSignal), undefined))
  expect(await screen.findByText('No issues match “housing”. Try another topic or clear the search.')).toBeInTheDocument()
})
