import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import HomeHero from '../../src/components/HomeHero'

const motionPreference = (reduce: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: reduce, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
const renderHero = () => render(<MemoryRouter><HomeHero /></MemoryRouter>)

it('shows the coded headline, supporting line and both calls to action', () => {
  renderHero()
  const headline = screen.getByRole('heading', { level: 1, name: "What's happening where you live." })
  expect(headline).not.toHaveClass('visually-hidden')
  expect(screen.getByText('See the health, safety and housing issues in your neighborhood, backed by public data you can check.')).toBeInTheDocument()
  // "Find your area" scrolls to the map (like "Find your community"); it no longer opens For You.
  expect(screen.getByRole('button', { name: 'Find your area' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Find your area' })).toBeNull()
  expect(screen.getByRole('link', { name: 'Browse issues' })).toHaveAttribute('href', '/issues')
  expect(screen.queryByRole('heading', { name: 'Be the change you want to see.' })).toBeNull()
})

it('keeps the text and links above the overlays and below the pause button', () => {
  motionPreference(false)
  const { container } = renderHero()
  const layers = [...(container.querySelector('.home-hero') as HTMLElement).children].map(child => child.className)
  expect(layers.indexOf('home-hero-content')).toBeGreaterThan(layers.indexOf('home-hero-overlay'))
  expect(layers.indexOf('home-hero-content')).toBeLessThan(layers.indexOf('home-hero-toggle'))
})

it('loops a muted, control-free video with its poster', () => {
  const { container } = renderHero()
  const video = container.querySelector('video') as HTMLVideoElement
  expect(video.muted).toBe(true); expect(video.autoplay).toBe(true); expect(video).toHaveAttribute('loop'); expect(video).toHaveAttribute('playsinline')
  expect(video).not.toHaveAttribute('controls')
  expect(video).toHaveAttribute('preload', 'metadata')
  expect(video).toHaveAttribute('poster', '/videos/hero-poster.jpg')
  expect(video.querySelector('source')).toHaveAttribute('src', '/videos/hero-background.mp4')
  expect(container.innerHTML).not.toContain('/videos/hero.mp4')
})

it('uses the same poster image as the hero background, so nothing else shows behind the video', () => {
  const css = readFileSync(resolve(__dirname, '../../src/index.css'), 'utf8')
  const heroRule = css.match(/\.home-hero \{[^}]*\}/)?.[0] ?? ''
  expect(heroRule).toContain("url('/videos/hero-poster.jpg')")
  expect(css).not.toContain('hero.mp4')
})

it('layers the grey tint above the video and below the pause button', () => {
  motionPreference(false)
  const { container } = renderHero()
  const hero = container.querySelector('.home-hero') as HTMLElement
  const layers = [...hero.children].map(child => child.className)
  const tint = layers.indexOf('home-hero-tint')
  expect(tint).toBeGreaterThan(layers.indexOf('home-hero-media'))
  expect(tint).toBeLessThan(layers.indexOf('home-hero-toggle'))
  expect(hero.querySelector('.home-hero-tint')).toHaveAttribute('aria-hidden', 'true')
})

it('shows only the poster, with no video or pause button, for reduced motion', () => {
  motionPreference(true)
  const { container } = renderHero()
  expect(container.querySelector('video')).toBeNull()
  expect(container.querySelector('img')).toHaveAttribute('src', '/videos/hero-poster.jpg')
  expect(screen.queryByRole('button', { name: /background video/ })).toBeNull()
})

it.each([[false, 'smooth'], [true, 'auto']] as const)('"Find your area" scrolls to the map section and focuses its heading (reduced motion: %s)', async (reduce, behavior) => {
  motionPreference(reduce)
  renderHero()
  const section = document.createElement('section')
  const heading = document.createElement('h2'); heading.id = 'find-community-title'; heading.textContent = 'Find your community'
  section.append(heading); document.body.append(section)
  const scroll = vi.fn(); section.scrollIntoView = scroll
  await userEvent.click(screen.getByRole('button', { name: 'Find your area' }))
  expect(scroll).toHaveBeenCalledWith({ behavior, block: 'start' })
  expect(heading).toHaveFocus()
  section.remove()
})

it('pauses and resumes the video from the corner button', async () => {
  motionPreference(false)
  const { container } = renderHero()
  const video = container.querySelector('video') as HTMLVideoElement
  let paused = false
  vi.spyOn(video, 'paused', 'get').mockImplementation(() => paused)
  vi.spyOn(video, 'pause').mockImplementation(() => { paused = true; video.dispatchEvent(new Event('pause')) })
  vi.spyOn(video, 'play').mockImplementation(async () => { paused = false; video.dispatchEvent(new Event('play')) })
  await userEvent.click(screen.getByRole('button', { name: 'Pause background video' }))
  expect(video.pause).toHaveBeenCalledOnce()
  await userEvent.click(await screen.findByRole('button', { name: 'Play background video' }))
  expect(video.play).toHaveBeenCalledOnce()
  expect(await screen.findByRole('button', { name: 'Pause background video' })).toBeInTheDocument()
})

it('shows Play when the browser blocks autoplay', async () => {
  motionPreference(false)
  const { container } = renderHero()
  const video = container.querySelector('video') as HTMLVideoElement
  vi.spyOn(video, 'paused', 'get').mockReturnValue(true)
  video.dispatchEvent(new Event('canplay'))
  expect(await screen.findByRole('button', { name: 'Play background video' })).toBeInTheDocument()
})

it('takes the pause button and hero links out of the tab order once the panel covers the hero', async () => {
  motionPreference(false); vi.stubGlobal('scrollY', 0)
  renderHero()
  const focusable = () => [screen.getByRole('button', { name: /background video/ }), screen.getByRole('button', { name: 'Find your area' }), screen.getByRole('link', { name: 'Browse issues' })]
  for (const element of focusable()) expect(element).not.toHaveAttribute('tabindex')
  vi.stubGlobal('scrollY', window.innerHeight)
  window.dispatchEvent(new Event('scroll'))
  await vi.waitFor(() => { for (const element of focusable()) expect(element).toHaveAttribute('tabindex', '-1') })
})
