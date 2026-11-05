import PauseIcon from '@mui/icons-material/Pause'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import { useRef, useState, useSyncExternalStore } from 'react'

const POSTER = '/videos/hero-poster.jpg'
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
// After the first full play, only this final stretch repeats. hero.mp4 needs a keyframe
// at this point (see public/videos/README.md) or every jump back stutters.
const LOOP_SECONDS = 2

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia?.(REDUCED_MOTION)
  query?.addEventListener('change', onChange)
  return () => query?.removeEventListener('change', onChange)
}
const prefersReducedMotion = () => window.matchMedia?.(REDUCED_MOTION).matches ?? false

function subscribeToScroll(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true })
  window.addEventListener('resize', onChange)
  return () => {
    window.removeEventListener('scroll', onChange)
    window.removeEventListener('resize', onChange)
  }
}
const isCovered = () => window.scrollY >= window.innerHeight

export default function HomeHero() {
  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion)
  // Once the panel covers the hero, keyboard focus must not land on a hidden button.
  const covered = useSyncExternalStore(subscribeToScroll, isCovered)
  const video = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)

  const togglePlayback = () => {
    const element = video.current
    if (!element) return
    if (element.paused) void element.play().catch(() => {})
    else element.pause()
  }

  const loopFinalSegment = (element: HTMLVideoElement) => {
    const { duration } = element
    element.currentTime = Number.isFinite(duration) && duration > LOOP_SECONDS ? duration - LOOP_SECONDS : 0
    void element.play().catch(() => {})
  }

  return (
    <section className="home-hero" id="home" aria-labelledby="home-hero-title">
      {reducedMotion
        ? <img className="home-hero-media" src={POSTER} alt="" />
        : <video ref={video} className="home-hero-media" autoPlay muted playsInline poster={POSTER} aria-hidden="true" onCanPlay={event => setPaused(event.currentTarget.paused)} onPlay={() => setPaused(false)} onPause={event => { if (!event.currentTarget.ended) setPaused(true) }} onEnded={event => loopFinalSegment(event.currentTarget)}><source src="/videos/hero.mp4" type="video/mp4" /></video>}
      <div className="home-hero-overlay" aria-hidden="true" />
      {/* The visible text is baked into the video; this keeps a page heading for screen readers. */}
      <h1 className="visually-hidden" id="home-hero-title">Be the change you want to see.</h1>
      {!reducedMotion && (
        <button className="home-hero-toggle" type="button" tabIndex={covered ? -1 : undefined} aria-label={paused ? 'Play background video' : 'Pause background video'} onClick={togglePlayback}>
          {paused ? <PlayArrowIcon fontSize="small" /> : <PauseIcon fontSize="small" />}
        </button>
      )}
    </section>
  )
}
