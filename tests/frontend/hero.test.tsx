import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import HomeHero from '../../src/components/HomeHero'
import Home from '../../src/pages/Home'

const motionPreference = (reduce: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: reduce, addEventListener: vi.fn(), removeEventListener: vi.fn() }))

it('shows the headline and subline over a muted looping video with its poster', () => {
  const { container } = render(<HomeHero />)
  expect(screen.getByRole('heading', { level: 1, name: 'Be the change you want to see.' })).toBeInTheDocument()
  expect(screen.getByText(/connects local problems across the United States/)).toBeInTheDocument()
  const video = container.querySelector('video') as HTMLVideoElement
  expect(video.muted).toBe(true); expect(video).toHaveAttribute('loop'); expect(video).toHaveAttribute('playsinline')
  expect(video).toHaveAttribute('poster', '/videos/hero-poster.jpg')
  expect(video.querySelector('source')).toHaveAttribute('src', '/videos/hero.mp4')
})

it('shows only the poster, with no video or pause button, for reduced motion', () => {
  motionPreference(true)
  const { container } = render(<HomeHero />)
  expect(container.querySelector('video')).toBeNull()
  expect(container.querySelector('img')).toHaveAttribute('src', '/videos/hero-poster.jpg')
  expect(screen.queryByRole('button')).toBeNull()
})

it('pauses and resumes the video from the corner button', async () => {
  motionPreference(false)
  const { container } = render(<HomeHero />)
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
  const { container } = render(<HomeHero />)
  const video = container.querySelector('video') as HTMLVideoElement
  vi.spyOn(video, 'paused', 'get').mockReturnValue(true)
  video.dispatchEvent(new Event('canplay'))
  expect(await screen.findByRole('button', { name: 'Play background video' })).toBeInTheDocument()
})

it('takes the pause button out of the tab order once the panel covers the hero', async () => {
  motionPreference(false); vi.stubGlobal('scrollY', 0)
  render(<HomeHero />)
  expect(screen.getByRole('button')).not.toHaveAttribute('tabindex')
  vi.stubGlobal('scrollY', window.innerHeight)
  window.dispatchEvent(new Event('scroll'))
  await vi.waitFor(() => expect(screen.getByRole('button')).toHaveAttribute('tabindex', '-1'))
})

it('keeps the search, about button and links in the panel, in order, after the hero', () => {
  const { container } = render(<MemoryRouter><Home /></MemoryRouter>)
  const panel = container.querySelector('.home-panel') as HTMLElement
  expect(container.querySelector('.home-hero')?.nextElementSibling).toBe(panel)
  const text = panel.textContent ?? ''
  const order = ['What matters to you?', 'Find an issue', 'About Agora', 'Explore community facts', 'Find community issues', 'Not sure what to search for?', 'How Agora helps you take part', 'What you can do today'].map(label => text.indexOf(label))
  expect(order.every(index => index >= 0)).toBe(true)
  expect(order).toEqual([...order].sort((a, b) => a - b))
  expect(panel.querySelector('form')).toHaveAttribute('action', '/issues')
})
