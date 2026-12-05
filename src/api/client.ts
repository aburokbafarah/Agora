import type { Citation, Comment, CrashSummary, CreatedComment, Evidence, Geography, Indicator, Issue, IssueDetail, NewIssue, Page, Profile, Provenance } from './types'

export class ApiError extends Error {
  status: number; code: string; retryable: boolean
  constructor(status: number, code: string, retryable = false) {
    const messages: Record<string, string> = {
      stale_revision: 'This comment changed. Reload comments before deciding whether to edit again.',
      civic_write_busy: 'Another civic update is in progress. Your text is saved; retry shortly.',
      forbidden: 'Your profile cannot perform this action. Check your account or profile setup.',
      not_found: 'This content is no longer available.',
      conflict: 'This submission conflicts with an existing request. Reload comments to check the result.',
      invalid_token: 'Your session is no longer accepted. Sign in again.',
      auth_unavailable: 'Sign-in verification is temporarily unavailable.',
      network_unavailable: 'The request could not be confirmed. Your text is saved. Retry the same submission.',
    }
    super(messages[code] ?? (status === 422 ? 'Check the form fields and try again.' : 'The service could not complete this request. Please try again.'))
    this.status = status; this.code = code; this.retryable = retryable
  }
}
export const errorMessage = (e: unknown) => e instanceof Error ? e.message : 'Something went wrong. Please try again.'
export const aborted = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'
export type Access = { token?: string | null; signal?: AbortSignal }
export class ApiClient {
  readonly base: URL; readonly trustedOrigin: string
  constructor(base = '/api/v1', origin = window.location.origin, trustedOrigin = origin) {
    this.base = new URL(base.replace(/\/$/, ''), origin); this.trustedOrigin = new URL(trustedOrigin).origin
    if (this.base.username || this.base.password || this.base.search || this.base.hash || !this.base.pathname.endsWith('/api/v1')) throw new Error('Invalid API base configuration')
    if (this.base.protocol !== 'https:' && !(this.base.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(this.base.hostname))) throw new Error('API requires HTTPS or local development')
  }
  async request<T>(path: string, access: Access = {}, method = 'GET', body?: unknown, extra?: Record<string, string>): Promise<T> {
    if (!path.startsWith('/') || path.startsWith('//')) throw new Error('API paths must be relative')
    const url = new URL(this.base.href + path)
    if (url.origin !== this.base.origin || !url.pathname.startsWith(this.base.pathname + '/')) throw new Error('Untrusted API path')
    if (Object.keys(extra ?? {}).some(key => !['if-match', 'idempotency-key'].includes(key.toLowerCase()))) throw new Error('Unsupported API header; bearer tokens must use the scoped access option')
    const headers: Record<string, string> = { Accept: 'application/json', ...extra }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (access.token) {
      if (url.origin !== this.trustedOrigin) throw new Error('Refusing to send a token to an unapproved API origin')
      headers.Authorization = `Bearer ${access.token}`
    }
    let r: Response
    try { r = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: access.signal, credentials: 'omit', cache: 'no-store', redirect: 'error' }) }
    catch (e) { if (aborted(e)) throw e; throw new ApiError(0, 'network_unavailable', true) }
    if (!r.ok) {
      const payload = await r.json().catch(() => null)
      throw new ApiError(r.status, typeof payload?.error?.code === 'string' ? payload.error.code : 'service_unavailable', payload?.error?.retryable === true)
    }
    try { return await r.json() as T } catch (e) { if (aborted(e)) throw e; throw new ApiError(0, 'network_unavailable', true) }
  }
  async list<T>(path: string, query: Record<string, string | number | undefined>, access: Access = {}) {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) if (value !== undefined && value !== '') params.set(key, String(value))
    const result = await this.request<Page<T>>(`${path}?${params}`, access)
    if (!Array.isArray(result.items) || (result.next !== null && typeof result.next !== 'string')) throw new ApiError(502, 'malformed_response')
    return result
  }
  indicators(signal?: AbortSignal) { return this.list<Indicator>('/indicators', { limit: 100 }, { signal }) }
  geographies(query: Record<string, string | number | undefined>, signal?: AbortSignal) { return this.list<Geography>('/geographies', query, { signal }) }
  async evidence(geography: string, indicator: string, after: string, signal?: AbortSignal, limit = 20) {
    const result = await this.list<Evidence>('/evidence', { geography, indicator, after, limit }, { signal })
    for (const row of result.items) for (const key of ['value', 'censor_threshold', 'moe', 'ci_low', 'ci_high'] as const) {
      const value = row[key]
      if (value !== null && (typeof value !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(value))) throw new ApiError(502, 'malformed_response')
    }
    return result
  }
  fars(county: string, signal?: AbortSignal) { return this.request<{ items: CrashSummary[] }>(`/fars?${new URLSearchParams({ county })}`, { signal }) }
  provenance(id: string, signal?: AbortSignal) { return this.request<Provenance>(`/evidence/${encodeURIComponent(id)}/provenance`, { signal }) }
  // category narrows to one topic (the issue's category id); the backend combines it with q.
  issues(q: string, after: string, signal?: AbortSignal, category?: string) { return this.list<Issue>('/issues', category ? { q, after, limit: 20, category } : { q, after, limit: 20 }, { signal }) }
  // Number of published issues tagged with a category, read page by page (100 per page).
  async issueCount(category: string, signal?: AbortSignal) {
    let count = 0; let after = ''
    for (;;) {
      const page = await this.list<Issue>('/issues', { category, after, limit: 100 }, { signal })
      count += page.items.length
      if (!page.next) return count
      after = page.next
    }
  }
  issue(id: string, signal?: AbortSignal) { return this.request<IssueDetail>(`/issues/${encodeURIComponent(id)}`, { signal }) }
  citations(id: string, after: string, signal?: AbortSignal) { return this.list<Citation>(`/issues/${encodeURIComponent(id)}/citations`, { after, limit: 100 }, { signal }) }
  comments(id: string, after: string, access: Access) { return this.list<Comment>(`/issues/${encodeURIComponent(id)}/comments`, { after, limit: 20 }, access) }
  publishIssue(issue: NewIssue, access: Access) { return this.request<{ issue_id: string }>('/issues', access, 'POST', issue) }
  me(access: Access) { return this.request<Profile>('/me', access) }
  provision(username: string, display_name: string, access: Access) { return this.request<Profile>('/me', access, 'PUT', { username, display_name }) }
  createComment(id: string, body: string, key: string, access: Access) { return this.request<CreatedComment>(`/issues/${encodeURIComponent(id)}/comments`, access, 'POST', { body }, { 'Idempotency-Key': key }) }
  changeComment(id: string, body: string | undefined, revision: number, access: Access) {
    if (!Number.isSafeInteger(revision) || revision < 1) throw new Error('Invalid revision')
    return this.request<Comment | { deleted: true; comment_id: string }>(`/comments/${encodeURIComponent(id)}`, access, body === undefined ? 'DELETE' : 'PATCH', body === undefined ? undefined : { body }, { 'If-Match': `"${revision}"` })
  }
}
export const api = new ApiClient(import.meta.env.VITE_API_BASE_URL || '/api/v1', window.location.origin, import.meta.env.VITE_API_TRUSTED_ORIGIN || window.location.origin)
