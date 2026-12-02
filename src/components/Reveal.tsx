import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Fades its content up (opacity and a 16px rise, 500ms) the first time it enters the viewport.
 * The motion itself lives in CSS (.reveal) under prefers-reduced-motion: no-preference.
 */
export function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const element = ref.current
    if (shown || !element) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setShown(true); observer.disconnect() }
    }, { threshold: 0.12 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [shown])
  return <div ref={ref} className={`reveal${shown ? ' is-revealed' : ''}`}>{children}</div>
}
