import { render, screen } from '@testing-library/react'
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
    expect(await screen.findByRole('meter', { name: 'Housing community priority score' })).toHaveAttribute('value', '77')
    expect(screen.getByText(/50 of 81 peers/)).toBeVisible()
    expect(screen.getByText('Priority 1 of 1 scored interests')).toBeVisible()
    expect(screen.getByText('10.7 percentage points above')).toBeVisible()
    expect(screen.getByText('14 of 82')).toBeVisible()
    expect(screen.getByRole('link', { name: /apply at REAL Services/ })).toBeVisible()
    expect(query).toHaveBeenCalledWith('/me/insights', expect.objectContaining({ token: 'fixture-token' }))
  } finally { query.mockRestore() }
})
