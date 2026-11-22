import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import { findLocalActions } from '../../src/features/localActions'
import { NextSteps } from '../../src/features/NextSteps'

it('matches local actions by both topic and county regardless of tract or repeated issue scopes', () => {
  expect(findLocalActions(['housing', 'health'], ['18141', '18141000100']).map(action => action.topic)).toEqual(['housing', 'health'])
  expect(findLocalActions(['housing'], ['18097', '18141bad', '18'])).toEqual([])
  expect(findLocalActions([], ['18141'])).toEqual([])
})

it('shows local eligibility, instructions and verification provenance alongside broad options', () => {
  render(<MemoryRouter><NextSteps topics={['housing']} areas={['18141000100']} /></MemoryRouter>)
  expect(screen.getByText(/households must meet/i)).toBeInTheDocument()
  expect(screen.getByText(/gather recent utility bills/i)).toBeInTheDocument()
  expect(screen.getByText('November 18, 2026')).toHaveAttribute('datetime', '2026-11-18')
  expect(screen.getByRole('link', { name: /apply at REAL Services/ })).toHaveAttribute('href', 'https://realservices.org/services/energy-assistance/')
  expect(screen.getByRole('link', { name: /Indiana 211/ })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: /Oaklawn/ })).toBeNull()
})
