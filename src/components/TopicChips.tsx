import CheckIcon from '@mui/icons-material/Check'
import type { CSSProperties } from 'react'
import { TOPIC_CHOICES } from './topicChoices'

/** Toggle chips for the followed topics. Controlled: the caller decides when to save. */
export function TopicChips({ value, onToggle, disabled = false, label = 'Topics you follow' }: { value: string[]; onToggle: (topic: string) => void; disabled?: boolean; label?: string }) {
  return (
    <div className="topic-chips" role="group" aria-label={label}>
      {TOPIC_CHOICES.map(topic => {
        const on = value.includes(topic.id)
        return (
          <button key={topic.id} type="button" className={`topic-chip${on ? ' is-on' : ''}`} style={{ '--chip': topic.color } as CSSProperties}
            aria-pressed={on} disabled={disabled} onClick={() => onToggle(topic.id)}>
            {on && <CheckIcon fontSize="inherit" aria-hidden="true" />}{topic.label}
          </button>
        )
      })}
    </div>
  )
}
