import { animate, motion, useMotionValue, useTransform } from 'framer-motion'
import { useEffect } from 'react'

/** A number that rolls to its new value instead of jumping. */
export default function AnimatedCount({ value }: { value: number }) {
  const count = useMotionValue(value)
  const rounded = useTransform(count, (v) => Math.round(v))

  useEffect(() => {
    const controls = animate(count, value, { duration: 0.4, ease: [0.2, 0.8, 0.2, 1] })
    return () => controls.stop()
  }, [count, value])

  return <motion.span>{rounded}</motion.span>
}
