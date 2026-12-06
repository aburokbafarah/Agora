import { describe, expect, it, vi } from 'vitest'
import { ApiClient } from '../../src/api/client'
import { analyticsClient, AnalyticsContractError } from '../../src/api/analytics'

const plan = { operation: 'summary', measures: ['HOUSINSECU'], area: null,
  geography: 'county', year: null, direction: 'highest', limit: 5 }
const makeClient = () => analyticsClient(new ApiClient('/api/v1', 'http://localhost:5173'))

describe('Analytics integration with the existing HTTP client', () => {
  it('posts interpretation through the existing no-store, no-cookie transport', async () => {
    const payload = { status: 'ready', plan, interpretation: 'Summarize area estimates, not pooled residents.',
      message: 'Review the interpretation.', examples: ['Summarize housing across Indiana counties'] }
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(payload)))
    vi.stubGlobal('fetch', fetcher)
    const signal = new AbortController().signal
    const input = { question: 'Summarize housing across Indiana counties' }
    const answer = await makeClient().interpret(input, signal)
    expect(answer.status).toBe('ready')
    expect(String(fetcher.mock.calls[0][0])).toBe('http://localhost:5173/api/v1/analytics/interpret')
    expect(fetcher.mock.calls[0][1]).toMatchObject({ method: 'POST', body: JSON.stringify(input),
      credentials: 'omit', cache: 'no-store', redirect: 'error', signal })
    expect(fetcher.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })
  it('preserves clarification and does not turn unsupported wording into a numerical answer', async () => {
    const payload = { status: 'needs_clarification', plan: null, result: null,
      code: 'ambiguous_insurance_measure', message: 'Ask for the uninsured rate.', examples: ['Top 5 Indiana counties by uninsured rate'] }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(payload))))
    const answer = await makeClient().query({ question: 'Top 5 Indiana counties by health insurance' })
    expect(answer.status).toBe('needs_clarification'); expect(answer.result).toBeNull()
  })
  it('does not mistake an HTTP 200 from an incompatible backend for a valid analysis', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 'ok', result: { median: 20 } }))))
    await expect(makeClient().query({ question: 'Summarize housing across Indiana counties' }))
      .rejects.toBeInstanceOf(AnalyticsContractError)
  })
})
