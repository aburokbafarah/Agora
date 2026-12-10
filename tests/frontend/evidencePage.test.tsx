import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { api } from '../../src/api/client'
import EvidencePage from '../../src/pages/Evidence'
import { county, evidence, indicator } from './fixtures'

vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => ({ session: null, profile: null }) }))

it('Community facts: names not codes, years not ISO dates, the caveat once, and source links as text links', async () => {
  vi.spyOn(api, 'indicators').mockResolvedValue({ items: [indicator], next: null })
  vi.spyOn(api, 'geographies').mockImplementation(async query => query.kind === 'county'
    ? { items: [county('18141'), county('18097'), county('18001')], next: null }
    : { items: [{ ...county('18141'), geography_id: 'geo:2020:tract:18141000100', geoid: '18141000100', geo_type: 'tract' }], next: null })
  vi.spyOn(api, 'evidence').mockResolvedValue({ items: [evidence('a'), { ...evidence('b'), geoid: '18141000200' }, { ...evidence('c'), geoid: '18141000300' }], next: null })
  vi.spyOn(api, 'fars').mockResolvedValue({ items: [{ county_geoid: '18141', version_id: 'v2023', crash_year: 2023, crashes: 28, fatalities: 31 }] })
  render(<MemoryRouter><EvidencePage /></MemoryRouter>)
  expect(screen.getByRole('heading', { level: 1, name: 'Understand your community' })).toHaveClass('script-page-title')
  expect(screen.getByText(/Indiana-wide data, with local issues starting in St\. Joseph and Marion counties\./)).toBeInTheDocument()
  expect(await screen.findByRole('option', { name: 'Marion County' })).toBeInTheDocument()
  await screen.findAllByRole('button', { name: 'Where does this information come from?' })
  const main = screen.getByRole('main')
  expect(main).not.toHaveTextContent(/\b18\d{3}(\d{6})?\b/)
  expect(main).not.toHaveTextContent(/\b20\d{2}-\d{2}-\d{2}\b/)
  expect(main).not.toHaveTextContent(/COMMUNITY FACTS|\(pilot\)|Indiana county \d/)
  expect(screen.getAllByText(/the range is not a count of people/)).toHaveLength(1)
  for (const link of screen.getAllByRole('button', { name: 'Where does this information come from?' })) expect(link).toHaveClass('link-button')
})
