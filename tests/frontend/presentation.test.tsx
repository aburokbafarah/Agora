import { it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { EvidenceCard } from '../../src/features/common'
import { evidence } from './fixtures'
it('labels exact quality as a source point estimate, retaining modeled type code and uncertainty', () => {
  render(<EvidenceCard row={evidence()} />)
  expect(screen.getByText('Source point estimate')).toBeInTheDocument()
  expect(screen.queryByText('exact', { exact: true })).not.toBeInTheDocument()
  expect(screen.getByText(/not a claim of error-free measurement/)).toBeInTheDocument()
  expect(screen.getByText('Estimated share of adults (modeled crude prevalence) (CrdPrv)')).toBeInTheDocument()
  expect(screen.getByText('95% confidence interval: 10.10 – 14.10')).toBeInTheDocument()
  expect(screen.getByText(/12.340000000/)).toBeInTheDocument()
})
it('labels ACS estimates readably beside the original code while keeping precision and MOE', () => {
  render(<EvidenceCard row={{ ...evidence(), code: 'B19013_001', value: '1234.500000000', unit: 'USD_2024', estimate_type: 'acs5_estimate', moe: '123.00', moe_status: 'exact', ci_low: null, ci_high: null, confidence_level: '0.9' }} />)
  expect(screen.getByText('ACS five-year survey estimate (acs5_estimate)')).toBeInTheDocument()
  expect(screen.getByText('90% margin of error: ±123.00')).toBeInTheDocument()
  expect(screen.getByText(/1234.500000000/)).toBeInTheDocument()
})
