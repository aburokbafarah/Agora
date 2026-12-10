import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter } from 'react-router-dom'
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
  expect(within(panel).getByText('Get started')).toBeInTheDocument()
  expect(within(panel).queryByText('GET STARTED')).toBeNull()
  expect(open).not.toHaveBeenCalled()
})

// The panel has the same two choices in its top bar and in its body (both in sentence case now).
it.each([['top bar', 'Sign up', 0, 'signup'], ['body', 'Sign up', 1, 'signup'], ['top bar', 'Log in', 0, 'login'], ['body', 'Log in', 1, 'login']] as const)('panel %s "%s" opens the existing form', async (_where, name, index, mode) => {
  const open = show()
  await userEvent.click(within(await openPanel()).getAllByRole('button', { name })[index])
  expect(open).toHaveBeenCalledOnce(); expect(open).toHaveBeenCalledWith(mode)
})

it('renders and plays the background video only while the panel is open, and pauses it on close', async () => {
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  show()
  expect(document.querySelector('video')).toBeNull()
  expect(document.querySelector('source[src="/videos/get-started-trees.mp4"]')).toBeNull()
  const panel = await openPanel()
  const video = panel.querySelector('video') as HTMLVideoElement
  expect(video.querySelector('source')).toHaveAttribute('src', '/videos/get-started-trees.mp4')
  expect(video).toHaveAttribute('poster', '/videos/get-started-trees-poster.jpg')
  expect(video.autoplay).toBe(true); expect(video.muted).toBe(true); expect(video).toHaveAttribute('loop'); expect(video).toHaveAttribute('playsinline')
  expect(video).not.toHaveAttribute('controls')
  // Video, then the overlay, then the panel content on top.
  const layers = [...(video.parentElement as HTMLElement).children].map(child => child.className)
  expect(layers.slice(0, 4)).toEqual(['get-started-media', 'get-started-overlay', 'get-started-bar', 'get-started-body'])
  await userEvent.keyboard('{Escape}')
  expect(pause).toHaveBeenCalled()
  await waitFor(() => expect(document.querySelector('video')).toBeNull())
})

it('shows the still poster instead of the video for reduced motion', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  show()
  const panel = await openPanel()
  expect(panel.querySelector('video')).toBeNull()
  expect(panel.querySelector('img.get-started-media')).toHaveAttribute('src', '/videos/get-started-trees-poster.jpg')
  expect(within(panel).getByRole('heading', { name: 'Ready to help your community?' })).toBeInTheDocument()
})

it('closes the panel with the X button and with Escape', async () => {
  show()
  await userEvent.click(within(await openPanel()).getByRole('button', { name: 'Close' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await openPanel(); await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

it('closes the panel when the route changes, as with the browser Back button', async () => {
  render(<MemoryRouter><Navbar onOpenAuth={vi.fn()} /><Link to="/issues">Elsewhere</Link></MemoryRouter>)
  await openPanel()
  fireEvent.click(screen.getByText('Elsewhere'))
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

it('an "Explore data" icon sits next to For You, links to /explore and is marked active there', () => {
  show('/explore')
  const icons = [...bar().querySelectorAll('.nav-actions > a')].map(a => a.getAttribute('aria-label'))
  expect(icons.slice(0, 3)).toEqual(['For you', 'Explore data', 'Issue search'])
  const explore = within(bar()).getByRole('link', { name: 'Explore data' })
  expect(explore).toHaveAttribute('href', '/explore')
  expect(explore).toHaveAttribute('aria-current', 'page')
  expect(explore).toHaveClass('nav-icon-button', 'is-active')
  expect(within(bar()).getByRole('link', { name: 'For you' })).not.toHaveAttribute('aria-current')
})

it('"Explore data" is not marked active on other pages', () => {
  show('/issues')
  expect(within(bar()).getByRole('link', { name: 'Explore data' })).not.toHaveAttribute('aria-current')
})

it('search goes to the existing issues search', () => {
  show()
  expect(within(bar()).getByRole('link', { name: 'Issue search' })).toHaveAttribute('href', '/issues')
})

it('the menu holds every page link and the logged-out auth actions', async () => {
  const open = show()
  await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
  const paths = { Home: '/', 'Community issues': '/issues', 'Explore data': '/explore', 'Community facts': '/evidence', 'Development Plan': '/devplan' }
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
