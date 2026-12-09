import PauseIcon from '@mui/icons-material/Pause'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import { useRef, useState, useSyncExternalStore } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { scrollToMap } from '../features/home/scrollToMap'

const POSTER = '/videos/hero-poster.jpg'
const VIDEO = '/videos/hero-background.mp4'
// A smaller encode for screens under 768px. Set to '/videos/hero-background-mobile.mp4' once that file
// exists in public/videos (it doesn't yet, so phones get the full video, loaded lazily via preload="metadata").
const MOBILE_VIDEO: string | null = null
const heroVideo = () => MOBILE_VIDEO && window.matchMedia?.('(max-width: 767px)').matches ? MOBILE_VIDEO : VIDEO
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
  const reducedMotion = useReducedMotion()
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
    <section className="home-hero scene-pinned" id="home" aria-labelledby="home-hero-title">
      {reducedMotion
        ? <img className="home-hero-media" src={POSTER} alt="" />
        : <video ref={video} className="home-hero-media" autoPlay muted loop playsInline preload="metadata" poster={POSTER} aria-hidden="true" onCanPlay={event => setPaused(event.currentTarget.paused)} onPlay={() => setPaused(false)} onPause={() => setPaused(true)}><source src={heroVideo()} type="video/mp4" /></video>}
      <div className="home-hero-tint" aria-hidden="true" />
      <div className="home-hero-overlay" aria-hidden="true" />
      <div className="home-hero-content">
        <h1 id="home-hero-title">What&apos;s happening where you live.</h1>
        <p>See the health, safety and housing issues in your neighborhood, backed by public data you can check.</p>
        <div className="home-hero-actions">
          <button type="button" className="home-hero-primary" tabIndex={covered ? -1 : undefined} onClick={() => scrollToMap(reducedMotion)}>Find your area</button>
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
