import { it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { EvidenceCard } from '../../src/features/common'
import { evidence } from './fixtures'
it('labels exact quality as a source point estimate, with a readable method, year and uncertainty', () => {
  render(<EvidenceCard row={evidence()} />)
  expect(screen.getByText('Source point estimate')).toBeInTheDocument()
  expect(screen.queryByText('exact', { exact: true })).not.toBeInTheDocument()
  // The uncertainty caveat is shown once on the Community facts page, not on every card.
  expect(screen.queryByText(/not a claim of error-free measurement/)).toBeNull()
  expect(screen.getByText('Estimated share of adults (modeled crude prevalence)')).toBeInTheDocument()
  expect(screen.queryByText(/CrdPrv/)).toBeNull()
  expect(screen.getByText('2023')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Where does this information come from?' })).toHaveClass('link-button')
  expect(screen.getByText('95% confidence interval: 10.1% – 14.1%')).toBeInTheDocument()
  expect(screen.getByText('12.3%')).toBeInTheDocument()
  expect(screen.queryByText(/12\.340000000/)).toBeNull()
})
it('labels ACS estimates readably without the raw code, keeping the MOE', () => {
  render(<EvidenceCard row={{ ...evidence(), code: 'B19013_001', value: '1234.500000000', unit: 'USD_2024', estimate_type: 'acs5_estimate', moe: '123.00', moe_status: 'exact', ci_low: null, ci_high: null, confidence_level: '0.9' }} />)
  expect(screen.getByText('ACS five-year survey estimate')).toBeInTheDocument()
  expect(screen.queryByText(/acs5_estimate/)).toBeNull()
  expect(screen.getByText('90% margin of error: ±$123')).toBeInTheDocument()
  expect(screen.getByText('$1,235')).toBeInTheDocument()
})
