import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import ForYou from '../../src/pages/ForYou'
import { api } from '../../src/api/client'
afterEach(() => { cleanup(); vi.restoreAllMocks() })
it('changes only the interest in profile pair A/B and shows stable fallback', async () => {
 const call = vi.spyOn(api, 'request').mockResolvedValue({ items: [] })
 render(<MemoryRouter><ForYou /></MemoryRouter>)
 await screen.findByText(/No eligible published issues/)
 expect(call.mock.calls[0][0]).toBe('/for-you?area=&topic=')
 await userEvent.selectOptions(screen.getByLabelText('Example profiles'), 'A')
 await waitFor(() => expect(call).toHaveBeenCalledWith('/for-you?area=18141000100&topic=housing', expect.anything()))
 await userEvent.selectOptions(screen.getByLabelText('Interest'), 'road_safety')
 await waitFor(() => expect(call).toHaveBeenCalledWith('/for-you?area=18141000100&topic=road_safety', expect.anything()))
})
it('independent comparison changes scenario without overwriting profile, saves explicitly', async () => {
 const call = vi.spyOn(api, 'request').mockResolvedValue({ result: null, reason: 'No compatible observation' })
 render(<MemoryRouter initialEntries={['/for-you?view=compare']}><ForYou /></MemoryRouter>)
 await userEvent.selectOptions(screen.getByLabelText('Example profiles'), 'A')
 await userEvent.selectOptions(screen.getByLabelText('Scenario area'), '18141000200')
 expect(screen.getByLabelText('Profile area')).toHaveValue('18141000100')
 await waitFor(() => expect(call.mock.calls.at(-1)?.[0]).toContain('area=18141000200'))
 await userEvent.click(screen.getByRole('button', { name: /Use scenario/ }))
 expect(screen.getByLabelText('Profile area')).toHaveValue('18141000200')
 expect(screen.getByText('No compatible observation')).toBeInTheDocument()
})
it('displays network errors and retry', async () => {
 vi.spyOn(api, 'request').mockRejectedValue(new Error('Unavailable test service'))
 render(<MemoryRouter><ForYou /></MemoryRouter>)
 expect(await screen.findByRole('alert')).toHaveTextContent('Unavailable test service')
 expect(screen.getByRole('button', { name: 'Retry' })).toBeEnabled()
})
