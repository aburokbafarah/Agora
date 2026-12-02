import { describe, it, expect, vi } from 'vitest'
import { ApiClient, ApiError } from '../../src/api/client'
import { evidence } from './fixtures'
const client = () => new ApiClient('/api/v1', 'http://localhost:5173')
describe('Typed API contract', () => {
  it('reads up to 100 evidence rows when asked and counts issues in a category across pages', async () => {
    const page = (n: number, next: string | null) => new Response(JSON.stringify({ items: Array.from({ length: n }, (_, i) => ({ issue_id: `i${i}` })), next }))
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ items: [evidence()], next: null }))).mockResolvedValueOnce(page(100, 'i99')).mockResolvedValueOnce(page(3, null))
    vi.stubGlobal('fetch', fetcher)
    await client().evidence('18141', 'ACCESS2', '', undefined, 100)
    expect(String(fetcher.mock.calls[0][0])).toContain('limit=100')
    expect(await client().issueCount('road_safety')).toBe(103)
    expect(String(fetcher.mock.calls[1][0])).toContain('category=road_safety'); expect(String(fetcher.mock.calls[2][0])).toContain('after=i99')
  })
  it('preserves decimal strings, nulls and structured cursor parameters', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [evidence(), { ...evidence('missing'), value: null }], next: 'a:b' })))
    vi.stubGlobal('fetch', fetcher)
    const page = await client().evidence('18141', 'HOUSINSECU', 'a:b')
    expect(page.items[0].value).toBe('12.340000000'); expect(page.items[1].value).toBeNull(); expect(page.items[0].ci_low).toBe('10.10')
    expect(String(fetcher.mock.calls[0][0])).toContain('after=a%3Ab'); expect(fetcher.mock.calls[0][1].cache).toBe('no-store')
  })
  it('refuses bearer tokens to an unapproved origin without any fetch', async () => {
    const f = vi.fn(); vi.stubGlobal('fetch', f)
    await expect(new ApiClient('https://other.example/api/v1', 'http://localhost:5173').me({ token: 'fixture-token' })).rejects.toThrow('unapproved')
    await expect(new ApiClient('https://other.example/api/v1', 'http://localhost:5173').request('/me', {}, 'GET', undefined, { Authorization: 'fixture-token' })).rejects.toThrow('scoped access')
    expect(f).not.toHaveBeenCalled()
  })
  it('sends bearer only to explicitly trusted base, rejecting redirects and cookies', async () => {
    const f = vi.fn().mockResolvedValue(new Response('{}')); vi.stubGlobal('fetch', f)
    await new ApiClient('https://api.example/api/v1', 'http://localhost:5173', 'https://api.example').me({ token: 'fixture-token' })
    expect(f.mock.calls[0][1]).toMatchObject({ credentials: 'omit', redirect: 'error', headers: { Authorization: 'Bearer fixture-token' } })
  })
  it('binds comment create/update/delete contract and revision precondition', async () => {
    const f = vi.fn().mockImplementation(() => Promise.resolve(new Response('{}'))); vi.stubGlobal('fetch', f); const api = client()
    await api.createComment('fixture-issue', 'Exact user text', 'fixture-uuid', { token: 'fixture-token' })
    expect(f.mock.calls[0][1]).toMatchObject({ method: 'POST', body: JSON.stringify({ body: 'Exact user text' }), headers: { 'Idempotency-Key': 'fixture-uuid' } })
    await api.changeComment('fixture-comment', 'New text', 2, { token: 'fixture-token' })
    expect(f.mock.calls[1][1]).toMatchObject({ method: 'PATCH', headers: { 'If-Match': '"2"' } })
    await api.changeComment('fixture-comment', undefined, 3, { token: 'fixture-token' })
    expect(f.mock.calls[2][1]).toMatchObject({ method: 'DELETE', body: undefined, headers: { 'If-Match': '"3"' } })
  })
  it('does not retry failures, preserves structured status and cancellation', async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { code: 'stale_revision' } }), { status: 412 })); vi.stubGlobal('fetch', f)
    await expect(client().changeComment('x', 'text', 1, {})).rejects.toMatchObject({ status: 412, code: 'stale_revision' }); expect(f).toHaveBeenCalledTimes(1)
    f.mockRejectedValue(new DOMException('Cancelled', 'AbortError')); await expect(client().me({})).rejects.toMatchObject({ name: 'AbortError' })
  })
  it('classifies uncertain network errors without revealing server text', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('private infrastructure detail')))
    await expect(client().me({})).rejects.toEqual(expect.any(ApiError))
    await expect(client().me({})).rejects.toMatchObject({ status: 0, code: 'network_unavailable' })
  })
  it('rejects numeric measurements and treats an unreadable successful write as uncertain', async () => {
    const f = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ items: [{ ...evidence(), value: 12.34 }], next: null }))).mockResolvedValueOnce(new Response('invalid json'))
    vi.stubGlobal('fetch', f)
    await expect(client().evidence('18141', 'HOUSINSECU', '')).rejects.toMatchObject({ status: 502, code: 'malformed_response' })
    await expect(client().createComment('issue', 'text', 'fixture-key', {})).rejects.toMatchObject({ status: 0, code: 'network_unavailable', retryable: true })
  })
})
