import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import Navbar from '../../src/Navbar'

const auth = vi.hoisted(() => ({ session: null as object | null, logout: vi.fn(async () => {}) }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => auth }))
beforeEach(() => { auth.session = null; auth.logout.mockClear(); vi.stubGlobal('scrollY', 0) })
const show = (path = '/', onOpenAuth = vi.fn()) => { render(<MemoryRouter initialEntries={[path]}><Navbar onOpenAuth={onOpenAuth} /></MemoryRouter>); return onOpenAuth }
const bar = () => screen.getByRole('navigation', { name: 'Main navigation' })

it('shows a plain wordmark and sends logged-out visitors to the sign-in drawer', async () => {
  const open = show()
  expect(within(bar()).getByRole('link', { name: 'Agora' })).toHaveAttribute('href', '/')
  await userEvent.click(within(bar()).getByRole('button', { name: 'Get started' }))
  expect(open).toHaveBeenCalledWith('login')
})

it('links logged-in visitors to their account instead', () => {
  auth.session = {}; show()
  expect(within(bar()).getByRole('link', { name: 'My account' })).toHaveAttribute('href', '/account')
  expect(within(bar()).queryByRole('button', { name: 'Get started' })).toBeNull()
})

it('search goes to the existing issues search', () => {
  show()
  expect(within(bar()).getByRole('link', { name: 'Issue search' })).toHaveAttribute('href', '/issues')
})

it('the menu holds every page link and the logged-out auth actions', async () => {
  const open = show()
  await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
  const paths = { Home: '/', 'Community issues': '/issues', 'Community facts': '/evidence', 'Development Plan': '/devplan' }
  for (const [name, href] of Object.entries(paths)) expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
  await userEvent.click(screen.getByRole('button', { name: 'Sign Up' }))
  expect(open).toHaveBeenCalledWith('signup')
})

it('the menu logs out through the existing auth call', async () => {
  auth.session = {}; show()
  await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
  await userEvent.click(screen.getByRole('button', { name: 'Log out' }))
  expect(auth.logout).toHaveBeenCalledOnce()
})

it('is translucent over the hero and solid past it', () => {
  show()
  expect(bar()).not.toHaveClass('is-solid')
  vi.stubGlobal('scrollY', window.innerHeight)
  window.dispatchEvent(new Event('scroll'))
  return vi.waitFor(() => expect(bar()).toHaveClass('is-solid'))
})

it('is solid away from the homepage even at the top of the page', () => {
  show('/issues')
  expect(bar()).toHaveClass('is-solid')
})
