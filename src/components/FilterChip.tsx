import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, X } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import './FilterChip.css'

type FilterChipProps = {
  label: string
  /** The selected value's display text; the chip shows the label when empty. */
  value?: string
  onClear: () => void
  /** Popover content. Call close() after a choice is made. */
  children: (close: () => void) => ReactNode
}

/** A compact filter chip that opens a small popover. */
export default function FilterChip({ label, value, onClear, children }: FilterChipProps) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const id = useId()
  const popoverId = `${id}-popover`
  const buttonId = `${id}-button`
  const focusChip = useCallback(() => document.getElementById(buttonId)?.focus(), [buttonId])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      focusChip()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, focusChip])

  const close = () => {
    setOpen(false)
    focusChip()
  }

  return (
    <div className="filter" ref={wrapRef}>
      <div className={`filter-chip${value ? ' is-set' : ''}`}>
        <button
          id={buttonId}
          type="button"
          className="filter-chip-main"
          aria-expanded={open}
          aria-controls={popoverId}
          aria-label={value ? `${label}: ${value}` : label}
          onClick={() => setOpen((v) => !v)}
        >
          {value || label}
          {!value && <ChevronDown size={16} aria-hidden="true" />}
        </button>
        {value && (
          <button type="button" className="filter-chip-clear" aria-label={`Clear ${label}`} onClick={onClear}>
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            id={popoverId}
            className="filter-popover"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
          >
            {children(close)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
