import { render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import { formatMeasure, formatNumber, formatPercent } from '../../src/features/numbers'
import { NextSteps } from '../../src/features/NextSteps'
import DevPlan from '../../src/pages/DevPlan'

it('one number format: percentages with at most one decimal, dollars, counts', () => {
  expect(formatPercent('12.0')).toBe('12%')
  expect(formatPercent(18.6)).toBe('18.6%')
  expect(formatPercent('12.340000000')).toBe('12.3%')
  expect(formatNumber(1234)).toBe('1,234')
  expect(formatMeasure('1268', 'USD_per_month')).toBe('$1,268/month')
  expect(formatMeasure('54000.4', 'USD_2024')).toBe('$54,000')
  expect(formatMeasure('9.5', 'percent')).toBe('9.5%')
})

it('"What you can do" uses the shared topic names, so health issues say Health', () => {
  render(<MemoryRouter><NextSteps topics={['health', 'housing']} areas={['18141']} /></MemoryRouter>)
  const section = screen.getByRole('region', { name: 'What you can do' })
  const headings = within(section).getAllByRole('heading', { level: 3 }).map(h => h.textContent)
  expect(headings).toContain('Health')
  expect(headings).not.toContain('Mental health')
  expect(section).not.toHaveTextContent('Bring the evidence to a local discussion')
})

it('the Development plan opens with "What we built", keeping the original plan below as history', () => {
  render(<MemoryRouter><DevPlan /></MemoryRouter>)
  const built = screen.getByRole('region', { name: 'What we built (December 2026)' })
  expect(within(built).getAllByRole('heading', { level: 3 }).map(h => h.textContent)).toEqual(['Built as planned', 'Built differently', 'Not built'])
  expect(built).toHaveTextContent('about 35,000 evidence rows, well past the 10,000+ target')
  expect(built).toHaveTextContent('rather than distance or nearby users')
  expect(screen.getByRole('heading', { level: 1, name: 'Stage 2: Development Plan' })).toBeInTheDocument()
})

it('About and Get started copy is current and in sentence case', () => {
  const home = readFileSync('src/pages/Home.tsx', 'utf8')
  expect(home).toContain('Indiana-wide data, with local issues starting in St. Joseph and Marion counties.')
  expect(home).not.toContain('starts with St. Joseph County')
  expect(home).not.toContain('ABOUT AGORA')
  const panel = readFileSync('src/components/GetStartedPanel.tsx', 'utf8')
  for (const caps of ['GET STARTED', 'SIGN UP', 'LOG IN']) expect(panel).not.toContain(caps)
  expect(readFileSync('src/components/auth/LoginSignupDrawer.tsx', 'utf8')).not.toMatch(/ACCOUNT ACCESS|variant="overline"/)
})
