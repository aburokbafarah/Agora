import { Pencil, Trash2 } from 'lucide-react'

type ItemActionsProps = {
  /** e.g. "comment" or "pledge", for screen-reader labels. */
  noun: string
  disabled?: boolean
  onEdit: () => void
  onDelete: () => void
}

/** Small Edit / Delete buttons shown on your own comments and contributions. */
export default function ItemActions({ noun, disabled = false, onEdit, onDelete }: ItemActionsProps) {
  return (
    <div className="item-actions">
      <button type="button" className="item-action" onClick={onEdit} disabled={disabled} aria-label={`Edit your ${noun}`}>
        <Pencil size={14} aria-hidden="true" /> Edit
      </button>
      <button type="button" className="item-action" onClick={onDelete} disabled={disabled} aria-label={`Delete your ${noun}`}>
        <Trash2 size={14} aria-hidden="true" /> Delete
      </button>
    </div>
  )
}
