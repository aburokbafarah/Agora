import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import { BackgroundVideo } from '../../src/components/BackgroundVideo'
import { Reveal } from '../../src/components/Reveal'
import Home from '../../src/pages/Home'

vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => ({ session: null }) }))

const motion = (reduce: boolean) => vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce'), addEventListener: vi.fn(), removeEventListener: vi.fn() }))
beforeEach(() => motion(false))

it('shows a still poster and no video for reduced motion', () => {
  motion(true)
  const { container } = render(<BackgroundVideo src="/v.mp4" poster="/p.jpg" />)
  expect(container.querySelector('video')).toBeNull()
  expect(container.querySelector('img')).toHaveAttribute('src', '/p.jpg')
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
})

it('waits until the section is near before requesting the video, then plays only while on screen', () => {
  const observers: { callback: (entries: { isIntersecting: boolean }[]) => void; options?: IntersectionObserverInit }[] = []
  vi.stubGlobal('IntersectionObserver', class { constructor(callback: (entries: { isIntersecting: boolean }[]) => void, options?: IntersectionObserverInit) { observers.push({ callback, options }) } observe() {} disconnect() {} })
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  const { container } = render(<BackgroundVideo src="/v.mp4" poster="/p.jpg" />)
  expect(container.querySelector('video')).toBeNull()
  expect(container.querySelector('img')).toHaveAttribute('src', '/p.jpg')

  const [nearby, visible] = observers
  expect(nearby.options?.rootMargin).toBe('400px 0px')
  act(() => { nearby.callback([{ isIntersecting: true }]); visible.callback([{ isIntersecting: true }]) })
  const video = container.querySelector('video') as HTMLVideoElement
  expect(video.querySelector('source')).toHaveAttribute('src', '/v.mp4')
  expect(video).toHaveAttribute('poster', '/p.jpg')
  expect(video.muted).toBe(true); expect(video.autoplay).toBe(true); expect(video).toHaveAttribute('loop'); expect(video).toHaveAttribute('playsinline')
  expect(video).not.toHaveAttribute('controls')
  expect(play).toHaveBeenCalled()

  act(() => visible.callback([{ isIntersecting: false }]))
  expect(pause).toHaveBeenCalled()
})

it('keeps the slide-over only for the hero, and puts everything below the map on one trees background', () => {
  vi.spyOn(api, 'issues').mockRejectedValue(new ApiError(503, 'service_unavailable'))
  vi.spyOn(api, 'evidence').mockRejectedValue(new ApiError(503, 'service_unavailable'))
  vi.spyOn(api, 'fars').mockRejectedValue(new ApiError(503, 'service_unavailable'))
  vi.spyOn(api, 'issueCount').mockRejectedValue(new ApiError(503, 'service_unavailable'))
  const { container } = render(<MemoryRouter><Home onOpenAuth={vi.fn()} /></MemoryRouter>)
  expect(container.querySelector('.home-hero')).toHaveClass('scene-pinned')
  expect(container.querySelector('.home-panel')).toHaveClass('scene-cover')
  // Only the hero is pinned; the map section scrolls normally.
  expect(container.querySelectorAll('.scene-pinned')).toHaveLength(1)
  expect(container.querySelectorAll('.scene-cover')).toHaveLength(1)
  const map = container.querySelector('.find-community') as HTMLElement
  const backdrop = container.querySelector('.trees-backdrop') as HTMLElement
  expect(map.nextElementSibling).toBe(backdrop)

  // One video for the whole backdrop, in the layer that stays put, with one overlay and the top fade.
  expect(container.querySelectorAll('source[src="/videos/get-started-trees.mp4"]')).toHaveLength(1)
  expect(backdrop.querySelector('.trees-backdrop-layer .background-video source')).toHaveAttribute('src', '/videos/get-started-trees.mp4')
  expect(backdrop.querySelectorAll('.trees-backdrop-overlay')).toHaveLength(1)
  expect(backdrop.querySelector('.trees-backdrop-fade')).toHaveAttribute('aria-hidden', 'true')

  // Every section after the map sits on it: topic cards, How it works, call to action and footer.
  const content = backdrop.querySelector('.trees-backdrop-content') as HTMLElement
  expect(content).toContainElement(screen.getByRole('region', { name: 'What matters to you?' }))
  expect(content).toContainElement(screen.getByRole('region', { name: 'How it works' }))
  expect(content).toContainElement(screen.getByRole('region', { name: 'See what matters most in your area.' }))
  expect(content).toContainElement(screen.getByRole('contentinfo'))
})

it('fades a section up only once, the first time it enters the viewport', () => {
  const observers: ((entries: { isIntersecting: boolean }[]) => void)[] = []
  vi.stubGlobal('IntersectionObserver', class { constructor(callback: (entries: { isIntersecting: boolean }[]) => void) { observers.push(callback) } observe() {} disconnect() {} })
  const { container } = render(<Reveal><p>Section</p></Reveal>)
  const reveal = container.querySelector('.reveal') as HTMLElement
  expect(reveal).not.toHaveClass('is-revealed')
  act(() => observers[0]([{ isIntersecting: true }]))
  expect(reveal).toHaveClass('is-revealed')
  act(() => observers[0]?.([{ isIntersecting: false }]))
  expect(reveal).toHaveClass('is-revealed')
})
