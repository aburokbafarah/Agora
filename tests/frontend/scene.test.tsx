import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api/client'
import { BackgroundVideo } from '../../src/components/BackgroundVideo'
import { SceneStage } from '../../src/components/SceneStage'
import Home from '../../src/pages/Home'

vi.mock('../../src/auth/AuthContext', () => ({ useAuth: () => ({ session: null }) }))

const motion = (reduce: boolean) => vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce'), addEventListener: vi.fn(), removeEventListener: vi.fn() }))
let height = 0
const screenSize = (width: number, tall: number) => { vi.stubGlobal('innerWidth', width); vi.stubGlobal('innerHeight', tall) }
beforeEach(() => {
  motion(false)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => height)
})
afterEach(() => { height = 0 })

const stage = () => render(<SceneStage pinned={<section>Map</section>}><section className="scene-cover">Cover</section></SceneStage>)

it.each([
  ['a desktop screen the map fits on', 1440, 900, 622, true],
  ['a desktop screen exactly as tall as the map', 1280, 600, 600, true],
  ['a desktop screen shorter than the map', 1100, 420, 442, false],
  ['a tablet, where the card is a bottom sheet', 768, 1024, 858, false],
  ['a phone', 390, 844, 603, false],
])('pins the map on %s: %s', (_label, width, tall, sectionHeight, pinned) => {
  screenSize(width, tall); height = sectionHeight
  const { container } = stage()
  const wrapper = container.querySelector('.scene-stage-pinned') as HTMLElement
  expect(wrapper).toHaveTextContent('Map')
  expect(wrapper.classList.contains('scene-pinned')).toBe(pinned)
  expect(container.querySelector('.scene-stage')?.classList.contains('is-pinned')).toBe(pinned)
  // The cover is at least as tall as the pinned part, so it hides it completely.
  expect((container.querySelector('.scene-stage') as HTMLElement).style.getPropertyValue('--scene-pinned-height')).toBe(`${sectionHeight}px`)
})

it('turns pinning off when the window becomes too short', () => {
  screenSize(1440, 900); height = 622
  const { container } = stage()
  expect(container.querySelector('.scene-stage-pinned')).toHaveClass('scene-pinned')
  act(() => { screenSize(1440, 500); window.dispatchEvent(new Event('resize')) })
  expect(container.querySelector('.scene-stage-pinned')).not.toHaveClass('scene-pinned')
})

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

it('uses the shared slide-over classes for the hero and for the map -> trees scene', () => {
  vi.spyOn(api, 'issues').mockRejectedValue(new ApiError(503, 'service_unavailable'))
  vi.spyOn(api, 'evidence').mockRejectedValue(new ApiError(503, 'service_unavailable'))
  vi.spyOn(api, 'fars').mockRejectedValue(new ApiError(503, 'service_unavailable'))
  vi.spyOn(api, 'issueCount').mockRejectedValue(new ApiError(503, 'service_unavailable'))
  const { container } = render(<MemoryRouter><Home onOpenAuth={vi.fn()} /></MemoryRouter>)
  expect(container.querySelector('.home-hero')).toHaveClass('scene-pinned')
  expect(container.querySelector('.home-panel')).toHaveClass('scene-cover')
  const stageElement = container.querySelector('.scene-stage') as HTMLElement
  expect(stageElement.querySelector('.scene-stage-pinned .find-community')).toBeInTheDocument()
  const trees = screen.getByRole('region', { name: 'What matters to you?' })
  expect(trees).toHaveClass('trees-scene', 'scene-cover')
  expect(stageElement).toContainElement(trees)
  expect(trees.querySelector('.trees-scene-overlay')).toHaveAttribute('aria-hidden', 'true')
  expect(trees.querySelector('.background-video source')).toHaveAttribute('src', '/videos/get-started-trees.mp4')
})
