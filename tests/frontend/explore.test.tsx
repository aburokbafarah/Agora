import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import type { IssueDetail } from '../../src/api/types'
import { exploreLink, prefillQuestion, strengthWords, trendAlternative } from '../../src/features/explore/questions'
import ExplorePage from '../../src/pages/Explore'
import IssueDetailPage from '../../src/pages/IssueDetail'
import fixtures from './analyticsFixtures.json'
import { issue as issueFixture } from './fixtures'

// Real engine responses (synthetic data) from tests/analytics/export_contract.py.
const A = fixtures.analyses
const clarification = (code: string, message = 'Engine message.') => ({ status: 'needs_clarification', code, message, examples: [], plan: null, result: null })

vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => ({ session: null, available: true, identity: 'anonymous', profile: null, profileStatus: 'unavailable', expire: () => {} }) }))

let answers: (question: string) => unknown
beforeEach(() => {
  answers = question => /correlated/i.test(question) ? A.correlation : /highest/i.test(question) ? A.ranking : /^compare/i.test(question) ? A.comparison : clarification('unknown_measure')
  vi.spyOn(api, 'request').mockImplementation(async (path, _access, _method, body) => {
    if (path === '/analytics/query') return answers((body as { question: string }).question)
    throw new Error(`unexpected ${path}`)
  })
})

function Where() { const l = useLocation(); return <output data-testid="where">{l.pathname + l.search}</output> }
const renderAt = (url = '/explore') => render(<MemoryRouter initialEntries={[url]}><Routes><Route path="/explore" element={<ExplorePage />} /></Routes><Where /></MemoryRouter>)
const box = () => screen.getByLabelText('Your question') as HTMLTextAreaElement
const ask = async (question?: string) => {
  if (question !== undefined) { await userEvent.clear(box()); await userEvent.type(box(), question) }
  await userEvent.click(screen.getByRole('button', { name: 'Ask' }))
}
const queries = () => vi.mocked(api.request).mock.calls.filter(call => call[0] === '/analytics/query').map(call => call[3])

it('renders the heading, the question box and example chips, open to signed-out visitors', () => {
  renderAt()
  expect(screen.getByRole('heading', { level: 1, name: 'Ask the data' })).toHaveClass('ex-script')
  expect(screen.getByText('Ask a question about Indiana communities and get an answer built from public data, with sources.')).toBeInTheDocument()
  expect(box()).toHaveValue('')
  const chips = within(screen.getByRole('group', { name: 'Try an example' })).getAllByRole('button').map(b => b.textContent)
  expect(chips).toEqual([
    'Compare housing insecurity in St. Joseph County with other Indiana counties',
    'Which 5 Indiana counties have the highest uninsured rate?',
    'Is housing insecurity correlated with frequent mental distress across Indiana counties?',
  ])
  expect(screen.getByText(/Pick an example above or type your own question/)).toBeInTheDocument()
  // No sign-in gate: Ray's engine has no member-only features.
  expect(screen.queryByRole('button', { name: /Log in|Sign up/ })).toBeNull()
})

it('clicking a chip fills the box without asking', async () => {
  renderAt()
  await userEvent.click(screen.getByRole('button', { name: 'Which 5 Indiana counties have the highest uninsured rate?' }))
  expect(box()).toHaveValue('Which 5 Indiana counties have the highest uninsured rate?')
  expect(queries()).toHaveLength(0)
})

it('prefills a matching question from ?topic=&area= without submitting', () => {
  renderAt('/explore?topic=housing&area=18141')
  expect(box()).toHaveValue('Compare housing insecurity in St. Joseph County with other Indiana counties')
  expect(queries()).toHaveLength(0)
})

it('a tract area is kept as a chip and sent separately, so the question never shows its code', async () => {
  renderAt('/explore?topic=health&area=18141000200')
  expect(box()).toHaveValue('Compare frequent mental distress with other tracts')
  expect(screen.getByText('Area: Census tract 2.00, St. Joseph County')).toBeInTheDocument()
  expect(screen.getByRole('main')).not.toHaveTextContent('18141000200')
  await ask()
  expect(queries()[0]).toEqual({ question: 'Compare frequent mental distress with other tracts', area: '18141000200' })
})

it('asks the engine and shows a comparison in plain language with names, not codes, and sources', async () => {
  renderAt()
  await ask('Compare housing insecurity in St. Joseph County with other Indiana counties')
  expect(queries()[0]).toEqual({ question: 'Compare housing insecurity in St. Joseph County with other Indiana counties', area: null })
  const card = (await screen.findByText(/housing insecurity is/)).closest('article') as HTMLElement
  expect(card).toHaveTextContent('In Adams County, housing insecurity is 10%. The median across Indiana counties is 20%')
  expect(within(card).getByRole('link', { name: 'Adams County' })).toHaveAttribute('href', '/issues?area=18001&topic=housing')
  expect(card).not.toHaveTextContent('18001')
  expect(card.querySelectorAll('.ex-bars li')).toHaveLength(2)
  const source = within(card).getByRole('link', { name: /Housing insecurity — CDC PLACES, 2023/ })
  expect(source).toHaveAttribute('target', '_blank')
  expect(source).toHaveAttribute('rel', 'noopener noreferrer')
})

it('correlation results say the strength in words, how many counties, and that related is not cause', async () => {
  renderAt()
  await ask('Is housing insecurity correlated with frequent mental distress across Indiana counties?')
  const card = (await screen.findByText(/have a/)).closest('article') as HTMLElement
  expect(card).toHaveTextContent('Across 5 Indiana counties, housing insecurity and frequent mental distress have a strong positive relationship')
  expect(within(card).getByText('5 counties compared')).toBeInTheDocument()
  expect(within(card).getByText("Related doesn't mean one causes the other.")).toBeInTheDocument()
  expect(within(card).getByRole('img', { name: /Scatter chart of 5 areas/ })).toBeInTheDocument()
  expect(card.querySelectorAll('circle')).toHaveLength(5)
  // Tick values (lowest, middle, highest) on both axes, plus the axis labels.
  const ticks = [...card.querySelectorAll('.ex-tick')].map(t => t.textContent)
  expect(ticks).toEqual(['10%', '30%', '50%', '20%', '60%', '100%'])
  const labels = [...card.querySelectorAll('.ex-axis-label')].map(t => t.textContent)
  expect(labels).toEqual(['Housing insecurity →', '↑ Frequent mental distress'])
})

it('a trend the data cannot support shows a friendly info card and a comparison instead', async () => {
  answers = question => /trend/i.test(question) ? clarification('cdc_trend_not_supported') : A.comparison
  renderAt()
  await ask('Show the trend in housing insecurity in St. Joseph County')
  const info = await screen.findByText("Trends need data from more than one year. Agora currently has 2023 data, so here's how this compares across counties instead.")
  expect(info.closest('.ex-info')).not.toHaveAttribute('role', 'alert')
  expect(queries()[1]).toEqual({ question: 'Compare housing insecurity in St. Joseph County with other Indiana counties', area: null })
  expect(await screen.findByRole('heading', { name: 'How this compares' })).toBeInTheDocument()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('an engine "unavailable" trend (one loaded window) also shows the info card', async () => {
  answers = question => /trend/i.test(question) ? A.unavailable : A.comparison
  renderAt()
  await ask('Show the trend in median income in tract 18001000100')
  expect(await screen.findByText(/Trends need data from more than one year/)).toBeInTheDocument()
  expect(queries()[1]).toEqual({ question: 'Compare median household income with other tracts', area: '18001000100' })
})

it('a question the interpreter cannot match shows the friendly message with the example chips again', async () => {
  renderAt()
  await ask("What's the weather?")
  const card = (await screen.findByText("I couldn't match that to Agora's data. Try one of these:")).closest('.ex-card') as HTMLElement
  const chips = within(card).getAllByRole('button')
  expect(chips).toHaveLength(3)
  await userEvent.click(chips[2])
  expect(box()).toHaveValue('Is housing insecurity correlated with frequent mental distress across Indiana counties?')
})

it('shows a skeleton while loading, then an inline error with Retry', async () => {
  let fail = true
  vi.mocked(api.request).mockImplementation(async () => { if (fail) throw new ApiError(503, 'service_unavailable', true); return A.ranking })
  renderAt()
  await userEvent.type(box(), 'Which 5 Indiana counties have the highest uninsured rate?')
  await userEvent.click(screen.getByRole('button', { name: 'Ask' }))
  const alert = await screen.findByRole('alert')
  fail = false
  await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
  expect(await screen.findByText(/Indiana counties with the highest housing insecurity/)).toBeInTheDocument()
})

it('keeps earlier questions from this visit so you can go back to their answers', async () => {
  renderAt()
  await ask('Compare housing insecurity in St. Joseph County with other Indiana counties')
  await screen.findByText(/housing insecurity is/)
  await ask('Which 5 Indiana counties have the highest uninsured rate?')
  await screen.findByText(/with the highest/)
  const history = screen.getByRole('complementary', { name: 'Earlier questions' })
  await userEvent.click(within(history).getByRole('button', { name: /^Compare housing insecurity/ }))
  expect(screen.getByText(/housing insecurity is/)).toBeInTheDocument()
  expect(box()).toHaveValue('Compare housing insecurity in St. Joseph County with other Indiana counties')
  expect(queries()).toHaveLength(2) // restored from memory, not asked again
})

it('question text goes into the URL by replacing the entry, so Back leaves the page in one click', async () => {
  window.history.replaceState(null, '', '/')
  render(<BrowserRouter><Routes><Route path="/" element={<a href="/explore">x</a>} /><Route path="/explore" element={<ExplorePage />} /></Routes><Where /></BrowserRouter>)
  window.history.pushState(null, '', '/explore'); window.dispatchEvent(new PopStateEvent('popstate'))
  await screen.findByRole('heading', { name: 'Ask the data' })
  const length = window.history.length
  await ask('Which 5 Indiana counties have the highest uninsured rate?')
  await ask('Compare housing insecurity in St. Joseph County with other Indiana counties')
  await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent('/explore?q=Compare+housing+insecurity'))
  expect(window.history.length).toBe(length)
})

it('issue pages link to Ask the data with the issue topic and area', async () => {
  vi.spyOn(api, 'issue').mockResolvedValue({ ...issueFixture, categories: [{ category_id: 'housing', name: 'Housing' }], scope: [{ geography_id: 'geo:2020:county:18141' }] } as IssueDetail)
  vi.spyOn(api, 'comments').mockResolvedValue({ items: [], next: null })
  render(<MemoryRouter initialEntries={['/issues/fixture-issue']}><Routes><Route path="/issues/:issueId" element={<IssueDetailPage />} /></Routes></MemoryRouter>)
  expect(await screen.findByRole('link', { name: 'Explore this data →' })).toHaveAttribute('href', '/explore?topic=housing&area=18141')
})

it('builds links, prefills, trend fallbacks and strength words', () => {
  expect(exploreLink('health', '18141000200')).toBe('/explore?topic=health&area=18141000200')
  expect(exploreLink('road_safety', '18141')).toBeNull()
  expect(prefillQuestion('housing', null)).toBe('Which 5 Indiana counties have the highest housing insecurity?')
  expect(trendAlternative('How has frequent mental distress changed over time in Marion County?', null, clarification('cdc_trend_not_supported') as never))
    .toEqual({ question: 'Compare frequent mental distress in Marion County with other Indiana counties', area: null })
  expect(strengthWords(0.15)).toEqual({ strength: 'weak', direction: 'positive' })
  expect(strengthWords(-0.45)).toEqual({ strength: 'moderate', direction: 'negative' })
  expect(strengthWords(0.8).strength).toBe('strong')
})

it('the trend card only promises a comparison it shows, and says tracts for tracts', async () => {
  answers = question => /trend/i.test(question) ? clarification('cdc_trend_not_supported') : clarification('unknown_measure')
  const { unmount } = renderAt()
  await ask('Show the trend in housing insecurity in St. Joseph County')
  expect(await screen.findByText("Trends need data from more than one year. Agora currently has 2023 data, so a trend can't be shown yet.")).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'How this compares' })).toBeNull()
  unmount()

  answers = question => /trend/i.test(question) ? A.unavailable : { ...A.comparison, plan: { ...A.comparison.plan, geography: 'tract' } }
  renderAt()
  await ask('Show the trend in median income in tract 18001000100')
  expect(await screen.findByText(/so here's how this compares across tracts instead\./)).toBeInTheDocument()
})

it('Retry asks again, and Ask is disabled while that answer is loading', async () => {
  let fail = true
  let release: () => void = () => {}
  vi.mocked(api.request).mockImplementation(async () => {
    if (fail) throw new ApiError(503, 'service_unavailable', true)
    await new Promise<void>(resolve => { release = resolve })
    return A.ranking
  })
  renderAt()
  await ask('Which 5 Indiana counties have the highest uninsured rate?')
  const retry = within(await screen.findByRole('alert')).getByRole('button', { name: 'Retry' })
  fail = false
  await userEvent.click(retry)
  expect(screen.getByRole('status', { name: 'Loading the answer' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Asking…' })).toBeDisabled()
  release()
  expect(await screen.findByText(/with the highest/)).toBeInTheDocument()
})

it('opening /explore again from the navbar starts over instead of keeping the old answer', async () => {
  window.history.replaceState(null, '', '/explore')
  render(<BrowserRouter><Routes><Route path="/explore" element={<><a href="/explore" onClick={e => { e.preventDefault(); window.history.pushState(null, '', '/explore'); window.dispatchEvent(new PopStateEvent('popstate')) }}>Explore data</a><ExplorePage /></>} /></Routes></BrowserRouter>)
  await ask('Which 5 Indiana counties have the highest uninsured rate?')
  await screen.findByText(/with the highest/)
  await userEvent.click(screen.getByRole('link', { name: 'Explore data' }))
  await waitFor(() => expect(screen.queryByText(/with the highest/)).toBeNull())
  expect(box()).toHaveValue('')
  expect(screen.getByText(/Pick an example above/)).toBeInTheDocument()
})

it('a trend question cancelled during its follow-up leaves no stuck entry in the history', async () => {
  let releaseFollowUp: () => void = () => {}
  vi.mocked(api.request).mockImplementation(async (_path, access, _method, body) => {
    const question = (body as { question: string }).question
    if (/trend/i.test(question)) return clarification('cdc_trend_not_supported')
    if (/^Compare housing insecurity in St\. Joseph County/.test(question) && access?.signal) {
      // The follow-up: hangs until released, and rejects if cancelled.
      return await new Promise((resolve, reject) => {
        releaseFollowUp = () => resolve(A.comparison)
        access.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
      })
    }
    return A.ranking
  })
  renderAt()
  await ask('Which 5 Indiana counties have the highest uninsured rate?')
  await screen.findByText(/with the highest/)
  await ask('Show the trend in housing insecurity in St. Joseph County')
  await waitFor(() => expect(queries()).toHaveLength(3)) // its follow-up is in flight
  // Go back to the earlier answer, then ask something new: this cancels the trend question mid-follow-up.
  const history = screen.getByRole('complementary', { name: 'Earlier questions' })
  await userEvent.click(within(history).getByRole('button', { name: /^Which 5 Indiana counties/ }))
  await ask('Compare housing insecurity with other Indiana counties')
  releaseFollowUp()
  await waitFor(() => expect(within(screen.getByRole('complementary', { name: 'Earlier questions' })).queryByRole('button', { name: /^Show the trend/ })).toBeNull())
  expect(screen.getByRole('button', { name: 'Ask' })).toBeEnabled()
})
