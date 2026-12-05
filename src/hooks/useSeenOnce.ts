import { useEffect, useRef, useState } from 'react'

/** Becomes true once the element has scrolled into view, then stays true. True at once where IntersectionObserver is missing. */
export function useSeenOnce<T extends Element>(threshold = 0.25) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const element = ref.current
    if (seen || !element) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setSeen(true); observer.disconnect() }
    }, { threshold })
    observer.observe(element)
    return () => observer.disconnect()
  }, [seen, threshold])
  return [ref, seen] as const
}
