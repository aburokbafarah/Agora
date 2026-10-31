import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Comments } from '../../src/features/Comments'
import { api, ApiError } from '../../src/api/client'
import { authState, comment, deferred } from './fixtures'
let auth = authState()
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => auth }))
beforeEach(() => { auth = authState(); vi.spyOn(api, 'comments').mockResolvedValue({ items: [comment('owned'), comment('other', false)], next: null }) })
const view = () => <MemoryRouter><Comments issueId="fixture-issue" /></MemoryRouter>
describe('Root-comment UI contracts (isolated mocks)', () => {
  it('uses only server ownership flags for same-name users', async () => {
    render(view()); await screen.findAllByText('Same name', { exact: false }); expect(screen.getAllByRole('button', { name: 'Edit comment' })).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: 'Delete comment' })).toHaveLength(1)
  })
  it('deduplicates pending clicks and retains the same idempotency key after uncertain failure', async () => {
    const first = deferred<ReturnType<typeof comment> & { replayed: boolean }>(); const create = vi.spyOn(api, 'createComment').mockImplementationOnce(() => first.promise).mockResolvedValue({ ...comment('new'), replayed: true })
    render(view()); await userEvent.type(await screen.findByLabelText('Your comment'), 'My genuine intent in this isolated test')
    await userEvent.dblClick(screen.getByRole('button', { name: 'Post comment' })); expect(create).toHaveBeenCalledTimes(1)
    first.reject(new ApiError(0, 'network_unavailable', true)); await screen.findByRole('button', { name: 'Retry same submission' }); expect(screen.getByLabelText('Your comment')).toHaveValue('My genuine intent in this isolated test')
    expect(create).toHaveBeenCalledTimes(1); await userEvent.click(screen.getByRole('button', { name: 'Retry same submission' })); await screen.findByText('Comment posted.')
    expect(create.mock.calls[0][2]).toBe(create.mock.calls[1][2]); expect(create.mock.calls[0][3].token).toBe('token-fixture-A')
  })
  it('preserves stale edits, requires reload and never silently overwrites a newer revision', async () => {
    const change = vi.spyOn(api, 'changeComment').mockRejectedValueOnce(new ApiError(412, 'stale_revision')).mockResolvedValue(comment('owned', true, 3))
    render(view()); await userEvent.click((await screen.findAllByRole('button', { name: 'Edit comment' }))[0]); const input = screen.getByLabelText('Edit your comment'); await userEvent.clear(input); await userEvent.type(input, 'Retain this edit')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' })); await screen.findByText(/This comment changed/); expect(screen.getByLabelText('Edit your comment')).toHaveValue('Retain this edit')
    vi.mocked(api.comments).mockResolvedValue({ items: [{ ...comment('owned', true, 2), body: 'Newer saved text' }], next: null })
    await userEvent.click(screen.getByRole('button', { name: /Reload latest comments/ })); await waitFor(() => expect(screen.getByLabelText('Edit your comment')).toHaveValue('Retain this edit'))
    expect(change).toHaveBeenCalledTimes(1); await userEvent.click(screen.getByRole('button', { name: 'Save changes' })); await waitFor(() => expect(change).toHaveBeenCalledTimes(2)); expect(change.mock.calls[1][2]).toBe(2)
  })
  it('requires deletion confirmation and sends current revision', async () => {
    const change = vi.spyOn(api, 'changeComment').mockResolvedValue({ deleted: true, comment_id: 'owned' }); render(view())
    await userEvent.click((await screen.findAllByRole('button', { name: 'Delete comment' }))[0]); expect(change).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete' })); await waitFor(() => expect(change).toHaveBeenCalledWith('owned', undefined, 1, expect.objectContaining({ token: 'token-fixture-A' })))
  })
  it('clears private drafts on account switch and ignores a late old-user write response', async () => {
    const old = deferred<ReturnType<typeof comment> & { replayed: boolean }>(); vi.spyOn(api, 'createComment').mockImplementation(() => old.promise)
    const { rerender } = render(view()); await userEvent.type(await screen.findByLabelText('Your comment'), 'Account A private draft'); await userEvent.click(screen.getByRole('button', { name: 'Post comment' }))
    auth = authState('fixture-B'); rerender(view()); await waitFor(() => expect(screen.getByLabelText('Your comment')).toHaveValue(''))
    await userEvent.type(screen.getByLabelText('Your comment'), 'Account B draft'); old.resolve({ ...comment(), replayed: false }); await waitFor(() => expect(screen.getByLabelText('Your comment')).toHaveValue('Account B draft'))
    expect(screen.queryByText('Comment posted.')).not.toBeInTheDocument()
    auth = { ...authState(), session: null, identity: 'anonymous', profile: null, profileStatus: 'unavailable' }; rerender(view()); expect(screen.queryByLabelText('Your comment')).not.toBeInTheDocument()
  })
  it('hides controls for inactive profiles and expires identity on 401 without losing it to another user', async () => {
    auth = { ...authState(), profile: null, profileStatus: 'unavailable' }; render(view()); await screen.findByText(/An active profile is required/); expect(screen.queryByRole('button', { name: 'Edit comment' })).not.toBeInTheDocument(); expect(screen.queryByLabelText('Your comment')).not.toBeInTheDocument()
  })
  it('requests session expiry after a rejected authenticated write, without retrying it', async () => {
    auth = { ...authState(), expire: vi.fn() }; const create = vi.spyOn(api, 'createComment').mockRejectedValue(new ApiError(401, 'invalid_token'))
    render(view()); await userEvent.type(await screen.findByLabelText('Your comment'), 'Pending private question'); await userEvent.click(screen.getByRole('button', { name: 'Post comment' }))
    await screen.findByText(/Your session is no longer accepted/); expect(auth.expire).toHaveBeenCalledTimes(1); expect(create).toHaveBeenCalledTimes(1)
  })
})
