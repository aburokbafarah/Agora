import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import './Sheet.css'

type SheetProps = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

/** A native modal dialog styled as a bottom sheet on phones and a centered panel on larger screens. */
export default function Sheet({ open, title, onClose, children }: SheetProps) {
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
      className="sheet"
      aria-labelledby="sheet-title"
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      {/* Padding lives on this inner box, so a click on the dialog element itself is a click on the backdrop. */}
      <div className="sheet-body">
        <div className="sheet-header">
          <h2 id="sheet-title">{title}</h2>
          <button type="button" className="sheet-close" aria-label="Close" onClick={onClose}>
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  )
}
