import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../hooks/useReducedMotion'

/**
 * A decorative looping background video. It is only requested once its section is near the
 * viewport, plays only while the section is on screen, and is a still poster for reduced motion.
 */
export function BackgroundVideo({ src, poster, className = '' }: { src: string; poster: string; className?: string }) {
  const reducedMotion = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const noObserver = typeof IntersectionObserver === 'undefined'
  const [near, setNear] = useState(noObserver)
  const [onScreen, setOnScreen] = useState(noObserver)

  useEffect(() => {
    const element = box.current
    if (reducedMotion || noObserver || !element) return
    const nearby = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { setNear(true); nearby.disconnect() } }, { rootMargin: '400px 0px' })
    const visible = new IntersectionObserver(entries => setOnScreen(entries.some(entry => entry.isIntersecting)))
    nearby.observe(element); visible.observe(element)
    return () => { nearby.disconnect(); visible.disconnect() }
  }, [reducedMotion, noObserver])

  useEffect(() => {
    const element = video.current
    if (!element) return
    if (onScreen) element.play()?.catch(() => {})
    else element.pause()
  }, [onScreen, near])

  return (
    <div ref={box} className={`background-video ${className}`.trim()} aria-hidden="true">
      {reducedMotion || !near
        ? <img className="background-video-media" src={poster} alt="" loading="lazy" />
        : <video ref={video} className="background-video-media" autoPlay muted loop playsInline preload="auto" poster={poster}><source src={src} type="video/mp4" /></video>}
    </div>
  )
}
