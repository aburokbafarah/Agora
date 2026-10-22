import { useEffect, useRef } from 'react'

type ConfirmDialogProps = {
  open: boolean
  title: string
  line: string
  confirmLabel: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** A native modal dialog: traps focus, closes on Escape, and keeps the rest of the page inert. */
export default function ConfirmDialog({ open, title, line, confirmLabel, busy = false, onConfirm, onCancel }: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="confirm-dialog"
      aria-labelledby="confirm-title"
      onCancel={(event) => { event.preventDefault(); if (!busy) onCancel() }}
      onClick={(event) => { if (event.target === event.currentTarget && !busy) onCancel() }}
    >
      {/* Padding lives on this inner box, so a click on the dialog element itself is a click on the backdrop. */}
      <div className="confirm-body">
        <h2 id="confirm-title">{title}</h2>
        <p>{line}</p>
        <div className="confirm-actions">
          <button autoFocus type="button" className="btn btn-outline" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'One moment…' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
