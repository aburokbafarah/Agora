import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import type { DatasetProfile } from '../data/types'

type Column = DatasetProfile['columns'][number]

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 })

/** "12 – 512", "Marion · Lake · Allen", or "2025-01 – 2026-09", depending on the column. */
function summary(col: Column) {
  if (col.type === 'number' && col.min !== undefined && col.max !== undefined) return `${fmt(col.min)} – ${fmt(col.max)}`
  if (col.type === 'date' && col.from && col.to) return `${col.from} – ${col.to}`
  if (col.top?.length) return col.top.map((t) => (t.count > 1 ? `${t.value} (${t.count})` : t.value)).join(' · ')
  return 'No values'
}

/** One line with the row and column counts; expands to a line per column. */
export default function ProfileStrip({ profile }: { profile: DatasetProfile }) {
  const [open, setOpen] = useState(false)
  const listId = useId()
  const n = profile.columns.length

  return (
    <section className="profile-strip" aria-label="Dataset profile">
      <button type="button" className="profile-toggle" aria-expanded={open} aria-controls={listId} onClick={() => setOpen((v) => !v)}>
        <span><strong>{fmt(profile.rowCount)}</strong> rows</span>
        <span><strong>{n}</strong> {n === 1 ? 'column' : 'columns'}</span>
        <span className="profile-toggle-label">
          {open ? 'Hide columns' : 'Show columns'}
          <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} className="profile-chevron">
            <ChevronDown size={18} aria-hidden="true" />
          </motion.span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            id={listId}
            className="profile-columns"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {profile.columns.map((col) => (
              <li key={col.name} className="profile-column">
                <span className="profile-name">{col.name}</span>
                <span className={`profile-type is-${col.type}`}>{col.type === 'string' ? 'text' : col.type}</span>
                <span className="profile-summary">{summary(col)}</span>
                {col.missing > 0 && <span className="profile-missing">{col.missing} missing</span>}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </section>
  )
}
