import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import Home from '../../src/pages/Home'
it('explains the journey and offers a labelled issue search with honest availability', () => {
  render(<MemoryRouter><Home /></MemoryRouter>)
  expect(screen.getByLabelText('What matters to you?')).toHaveAttribute('name', 'q')
  expect(screen.getByRole('button', { name: 'Find an issue' })).toHaveAttribute('type', 'submit')
  expect(screen.getByRole('heading', { name: 'Join the conversation' })).toBeInTheDocument()
  expect(screen.getByText(/read published issues and explore public evidence without an account/i)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Find insights and local resources' })).toHaveAttribute('href', '/for-you')
})
