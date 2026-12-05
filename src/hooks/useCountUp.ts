import { useEffect, useState } from 'react'

const COUNT_MS = 800

/** Counts from 0 to the target with an ease-out curve once started; shows the target at once when instant. */
export function useCountUp(target: number | null, start: boolean, instant: boolean) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (target === null || !start || instant) return
    let frame = 0
    const began = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - began) / COUNT_MS)
      setShown(target * (1 - (1 - progress) ** 3))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, start, instant])
  return instant ? target ?? 0 : shown
}
