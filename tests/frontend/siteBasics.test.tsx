import { render, screen, waitFor } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import type { IssueDetail } from '../../src/api/types'
import App from '../../src/App'
import { issue as issueFixture } from './fixtures'

// The whole app at a URL (real routes), with every API call answered locally. Auth is unconfigured in tests.
beforeEach(() => {
  vi.spyOn(api, 'request').mockRejectedValue(new ApiError(503, 'service_unavailable'))
  vi.spyOn(api, 'list').mockResolvedValue({ items: [], next: null } as never)
  vi.spyOn(api, 'issues').mockResolvedValue({ items: [], next: null })
  vi.spyOn(api, 'issue').mockResolvedValue({ ...issueFixture, title: 'Rising rent on the west side' } as IssueDetail)
  vi.spyOn(api, 'comments').mockResolvedValue({ items: [], next: null })
  vi.spyOn(api, 'indicators').mockResolvedValue({ items: [], next: null })
  vi.spyOn(api, 'geographies').mockResolvedValue({ items: [], next: null })
  vi.spyOn(api, 'evidence').mockResolvedValue({ items: [], next: null })
  vi.spyOn(api, 'fars').mockResolvedValue({ items: [] })
})
const openAt = (path: string) => { window.history.replaceState(null, '', path); return render(<App />) }

it.each([
  ['/', 'Agora'],
  ['/issues', 'Issues · Agora'],
  ['/issues/fixture-issue', 'Rising rent on the west side · Agora'],
  ['/for-you', 'For you · Agora'],
  ['/account', 'My Agora · Agora'],
  ['/conversation', 'Conversation · Agora'],
  ['/explore', 'Explore data · Agora'],
  ['/evidence', 'Community facts · Agora'],
  ['/devplan', 'Development plan · Agora'],
  ['/no-such-page', 'Page not found · Agora'],
])('%s has the title "%s"', async (path, title) => {
  openAt(path)
  await waitFor(() => expect(document.title).toBe(title))
})

it('unknown URLs show a "Page not found" page with one h1, links home and to issues, and the back button', async () => {
  openAt('/this/does/not/exist')
  expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/')
  expect(screen.getByRole('link', { name: 'Browse issues' })).toHaveAttribute('href', '/issues')
  expect(screen.getByRole('button', { name: 'Go back' })).toBeInTheDocument()
})

it('index.html has the Agora title, a description, theme color and the Agora icons', () => {
  const html = readFileSync('index.html', 'utf8')
  expect(html).toContain('<title>Agora</title>')
  expect(html).toContain('content="Agora helps Indiana communities see local issues, check the public data behind them, and join the conversation."')
  expect(html).toMatch(/<meta name="theme-color" content="#8A3B1F"/)
  expect(html).toContain('href="/apple-touch-icon.png"')
  const icon = readFileSync('public/favicon.svg', 'utf8')
  expect(icon).toContain('#8A3B1F')
  expect(icon).not.toMatch(/863bff/i) // not the Vite logo
})
