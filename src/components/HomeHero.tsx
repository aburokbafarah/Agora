import PauseIcon from '@mui/icons-material/Pause'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import { useRef, useState, useSyncExternalStore } from 'react'
import { Link as RouterLink } from 'react-router-dom'

const POSTER = '/videos/hero-poster.jpg'
const VIDEO = '/videos/hero-background.mp4'
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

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
  // Once the panel covers the hero, keyboard focus must not land on a hidden button or link.
  const covered = useSyncExternalStore(subscribeToScroll, isCovered)
  const video = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)

  const togglePlayback = () => {
    const element = video.current
    if (!element) return
    if (element.paused) void element.play().catch(() => {})
    else element.pause()
  }

  return (
    <section className="home-hero" id="home" aria-labelledby="home-hero-title">
      {reducedMotion
        ? <img className="home-hero-media" src={POSTER} alt="" />
        : <video ref={video} className="home-hero-media" autoPlay muted loop playsInline preload="auto" poster={POSTER} aria-hidden="true" onCanPlay={event => setPaused(event.currentTarget.paused)} onPlay={() => setPaused(false)} onPause={() => setPaused(true)}><source src={VIDEO} type="video/mp4" /></video>}
      <div className="home-hero-tint" aria-hidden="true" />
      <div className="home-hero-overlay" aria-hidden="true" />
      <div className="home-hero-content">
        <h1 id="home-hero-title">What&apos;s happening where you live.</h1>
        <p>See the health, safety and housing issues in your neighborhood, backed by public data you can check.</p>
        <div className="home-hero-actions">
          <RouterLink className="home-hero-primary" to="/for-you" tabIndex={covered ? -1 : undefined}>Find your area</RouterLink>
          <RouterLink className="home-hero-secondary" to="/issues" tabIndex={covered ? -1 : undefined}>Browse issues</RouterLink>
        </div>
      </div>
      {!reducedMotion && (
        <button className="home-hero-toggle" type="button" tabIndex={covered ? -1 : undefined} aria-label={paused ? 'Play background video' : 'Pause background video'} onClick={togglePlayback}>
          {paused ? <PlayArrowIcon fontSize="small" /> : <PauseIcon fontSize="small" />}
        </button>
      )}
    </section>
  )
}
