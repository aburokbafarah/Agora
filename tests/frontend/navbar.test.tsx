import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import Navbar from '../../src/Navbar'

const auth = vi.hoisted(() => ({ session: null as object | null, logout: vi.fn(async () => {}) }))
vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => auth }))
beforeEach(() => { auth.session = null; auth.logout.mockClear(); vi.stubGlobal('scrollY', 0) })
const show = (path = '/', onOpenAuth = vi.fn()) => { render(<MemoryRouter initialEntries={[path]}><Navbar onOpenAuth={onOpenAuth} /></MemoryRouter>); return onOpenAuth }
const bar = () => screen.getByRole('navigation', { name: 'Main navigation' })

const openPanel = async () => { await userEvent.click(within(bar()).getByRole('button', { name: 'Get started' })); return screen.findByRole('dialog', { name: 'Ready to help your community?' }) }

it('shows a plain wordmark and opens the Get started panel for logged-out visitors', async () => {
  const open = show()
  expect(within(bar()).getByRole('link', { name: 'Agora' })).toHaveAttribute('href', '/')
  const panel = await openPanel()
  expect(within(panel).getByText('GET STARTED')).toBeInTheDocument()
  expect(open).not.toHaveBeenCalled()
})

it.each([['SIGN UP', 'signup'], ['Sign up', 'signup'], ['LOG IN', 'login'], ['Log in', 'login']])('panel choice %s opens the existing %s form', async (name, mode) => {
  const open = show()
  await userEvent.click(within(await openPanel()).getByRole('button', { name }))
  expect(open).toHaveBeenCalledOnce(); expect(open).toHaveBeenCalledWith(mode)
})

it('closes the panel with the X button and with Escape', async () => {
  show()
  await userEvent.click(within(await openPanel()).getByRole('button', { name: 'Close' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await openPanel(); await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

it('closes the panel when the route changes, as with the browser Back button', async () => {
  let navigate = (_path: string) => {}
  const Grab = () => { navigate = useNavigate(); return null }
  render(<MemoryRouter><Navbar onOpenAuth={vi.fn()} /><Grab /></MemoryRouter>)
  await openPanel()
  act(() => navigate('/issues'))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

it('closes the panel after sign-in and does not reopen it after logout', async () => {
  const tree = () => <MemoryRouter><Navbar onOpenAuth={vi.fn()} /></MemoryRouter>
  const { rerender } = render(tree())
  await openPanel()
  auth.session = {}; rerender(tree())
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  auth.session = null; rerender(tree())
  expect(screen.queryByRole('dialog')).toBeNull()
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
