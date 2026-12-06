import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { api } from '../../src/api/client'
import { ProfileInsights } from '../../src/features/ProfileInsights'

it('uses the signed-in route and explains a ranked community score', async () => {
  const query = vi.spyOn(api, 'request').mockResolvedValueOnce({ items: [{
    topic: 'housing', label: 'Housing insecurity', value: 24.7, percentile: 83.5,
    median: 14, median_gap: 10.7, area_rank_first: 14, area_rank_last: 14, comparison_count: 82, low: '21.6', high: '28.2', period: 2023, interval_peers: 81,
    clearly_lower_peers: 50, source_url: 'https://www.cdc.gov/places/', score: 77,
  }] })
  try {
    render(<ProfileInsights area="18141000100" topics={['housing']} token="fixture-token" />)
    expect(await screen.findByText('About 24.7% of adults')).toBeVisible()
    expect(screen.getByText('68 had a lower estimate')).toBeVisible()
    expect(screen.getByRole('link', { name: 'See your selected area on a map' })).toHaveAttribute('href', 'https://censusreporter.org/profiles/14000US18141000100/')
    expect(screen.getByRole('link', { name: /apply at REAL Services/ })).toBeVisible()
    await userEvent.click(screen.getByText('Set a community target'))
    expect(screen.getByText('10.7 percentage points above')).toBeVisible()
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Target (% of adults)' }), '20')
    expect(screen.getByText('4.7 percentage points above')).toBeVisible()
    expect(query).toHaveBeenCalledWith('/me/insights', expect.objectContaining({ token: 'fixture-token' }))
  } finally { query.mockRestore() }
})
