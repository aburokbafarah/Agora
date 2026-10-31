import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { IssueSearchInput, TopicLinks } from '../../src/features/IssueDiscovery'
import { api } from '../../src/api/client'
import { deferred } from './fixtures'
import type { Issue, Page } from '../../src/api/types'
const issue = { issue_id: 'test-only', title: 'Housing costs in our area', description: 'Fixture only', created_at: '', published_at: '' }
it('offers published titles without requiring a typed exact title', async () => {
  const search = vi.spyOn(api, 'issues').mockResolvedValue({ items: [issue], next: null })
  render(<IssueSearchInput value="hou" onChange={() => {}} label="Search" />)
  await waitFor(() => expect(search).toHaveBeenCalledWith('hou', '', expect.any(AbortSignal)))
  await waitFor(() => expect(document.querySelector('option')).toHaveAttribute('value', issue.title))
  expect(screen.getByLabelText('Search')).toHaveAttribute('list')
})
it('clears old suggestions and rejects late responses after a changed search', async () => {
  const late = deferred<Page<Issue>>()
  const search = vi.spyOn(api, 'issues').mockImplementationOnce(() => late.promise).mockResolvedValue({ items: [], next: null })
  const { rerender } = render(<IssueSearchInput value="housing" onChange={() => {}} label="Search" />)
  await waitFor(() => expect(search).toHaveBeenCalledTimes(1))
  rerender(<IssueSearchInput value="health" onChange={() => {}} label="Search" />)
  late.resolve({ items: [issue], next: null })
  await screen.findByText(/No matching published titles yet/)
  expect(document.querySelector('option')).toBeNull()
})
it('keeps search usable on suggestion failure and provides topics without inventing content', async () => {
  vi.spyOn(api, 'issues').mockRejectedValue(new Error('offline'))
  const change = vi.fn()
  render(<MemoryRouter><IssueSearchInput value="health" onChange={change} label="Search" /><TopicLinks /></MemoryRouter>)
  await screen.findByText(/Suggestions are unavailable/)
  fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'housing' } })
  expect(change).toHaveBeenCalledWith('housing')
  expect(screen.getByRole('link', { name: /Browse all issues/ })).toHaveAttribute('href', '/issues')
  expect(screen.getByText(/not a list of published issues/)).toBeInTheDocument()
})
