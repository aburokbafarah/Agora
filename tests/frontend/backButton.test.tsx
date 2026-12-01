import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { expect, it } from 'vitest'
import { BackButtonBar } from '../../src/components/BackButton'
import { backFallback } from '../../src/components/backNavigation'

function CurrentPath() { return <p data-testid="path">{useLocation().pathname}</p> }
// MemoryRouter gives its first entry the key "default", like a direct landing in the browser.
const renderAt = (entries: string[]) => render(<MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}><BackButtonBar /><CurrentPath /></MemoryRouter>)

it('does not render on Home', () => {
  renderAt(['/'])
  expect(screen.queryByRole('button', { name: 'Go back' })).toBeNull()
})

it('renders an accessible Back button on other pages', () => {
  renderAt(['/issues'])
  const button = screen.getByRole('button', { name: 'Go back' })
  expect(button.tagName).toBe('BUTTON')
  expect(button).toHaveTextContent('Back')
})

it('goes to the issues list on a direct landing on an issue page', async () => {
  renderAt(['/issues/some-issue'])
  await userEvent.click(screen.getByRole('button', { name: 'Go back' }))
  expect(screen.getByTestId('path')).toHaveTextContent('/issues')
})

it('goes Home on a direct landing on any other page', async () => {
  renderAt(['/evidence'])
  await userEvent.click(screen.getByRole('button', { name: 'Go back' }))
  expect(screen.getByTestId('path')).toHaveTextContent(/^\/$/)
})

it('goes back to the previous page when the user navigated within the app', async () => {
  renderAt(['/evidence', '/issues/some-issue'])
  await userEvent.click(screen.getByRole('button', { name: 'Go back' }))
  // navigate(-1), not the /issues fallback
  expect(screen.getByTestId('path')).toHaveTextContent('/evidence')
})

it('maps every route to its logical parent', () => {
  expect(backFallback('/issues/abc')).toBe('/issues')
  for (const path of ['/issues', '/evidence', '/for-you', '/account', '/auth/callback', '/devplan', '/devplan.html', '/unknown']) expect(backFallback(path)).toBe('/')
})
