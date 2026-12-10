import { Drawer, useMediaQuery } from '@mui/material'
import { useId, useState, type CSSProperties } from 'react'
import { focusAreaMap } from '../labels'
import { TopicChips } from '../../components/TopicChips'
import { topicChoice } from '../../components/topicChoices'
import { AreaPicker } from './AreaPicker'
import { placeName } from './format'

export type Preferences = { area: string | null; topics: string[] }

/** Heading and the compact row of saved choices, with Edit. */
export function PreferenceBar({ prefs, onEdit, editing }: { prefs: Preferences | null; onEdit: () => void; editing: boolean }) {
  const map = prefs?.area ? focusAreaMap(prefs.area) : undefined
  return (
    <header className="fy-header">
      <h1>{prefs?.area ? <>Here&apos;s what matters in {placeName(prefs.area)}</> : 'Here’s what matters to you'}</h1>
      {prefs && (
        <div className="fy-bar">
          {prefs.area && <span className="fy-tag">{placeName(prefs.area)}</span>}
          {prefs.topics.map(topic => {
            const choice = topicChoice(topic)
            return choice && <span key={topic} className="fy-tag fy-topic-tag" style={{ '--chip': choice.color } as CSSProperties}>{choice.label}</span>
          })}
          <button type="button" className="fy-button-secondary" aria-expanded={editing} onClick={onEdit}>Edit</button>
          {map && <a target="_blank" rel="noopener noreferrer" className="fy-link" href={map} referrerPolicy="no-referrer">See your area on a map</a>}
        </div>
      )}
    </header>
  )
}

/** The existing preferences form (area, optional tract, topics), saved only with the Save button. */
function PreferencesForm({ saved, onSave, onClose, intro }: { saved: Preferences; onSave: (next: Preferences) => Promise<void>; onClose: () => void; intro: boolean }) {
  const [draft, setDraft] = useState<Preferences>(saved)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const titleId = useId()

  async function submit(next: Preferences) {
    setPending(true); setError('')
    try { await onSave(next); setConfirmClear(false) } catch (e) { setError(e instanceof Error ? e.message : 'Your choices could not be saved.') } finally { setPending(false) }
  }
  const toggle = (topic: string) => setDraft({ ...draft, topics: draft.topics.includes(topic) ? draft.topics.filter(t => t !== topic) : [...draft.topics, topic] })
  const hasSaved = !!(saved.area || saved.topics.length)

  return (
    <form className="fy-form" aria-labelledby={titleId} onSubmit={e => { e.preventDefault(); void submit(draft) }}>
      <h2 id={titleId}>{intro ? 'Tell us what to show you' : 'Edit your choices'}</h2>
      {intro && <p className="fy-note">Choose the area you care about and the topics you follow. Your choices are saved privately to your account.</p>}
      <AreaPicker area={draft.area} onChange={area => setDraft({ ...draft, area })} disabled={pending} />
      <fieldset className="fy-fieldset" disabled={pending}>
        <legend>Topics you follow</legend>
        <TopicChips value={draft.topics} onToggle={toggle} disabled={pending} />
      </fieldset>
      {error && <p className="fy-error-text" role="alert">{error}</p>}
      <div className="fy-actions">
        <button type="submit" className="fy-button" disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>
        {hasSaved && !intro && <button type="button" className="fy-button-secondary" disabled={pending} onClick={onClose}>Cancel</button>}
      </div>
      {hasSaved && (confirmClear
        ? <p className="fy-confirm" role="alert">Clear your saved area and topics?{' '}
            <button type="button" className="fy-link-button" disabled={pending} onClick={() => void submit({ area: null, topics: [] })}>Yes, clear</button>{' '}
            <button type="button" className="fy-link-button" onClick={() => setConfirmClear(false)}>Keep them</button>
          </p>
        : <button type="button" className="fy-link-button fy-clear" disabled={pending} onClick={() => setConfirmClear(true)}>Clear saved preferences</button>)}
    </form>
  )
}

/** Inline panel on wide screens, a bottom drawer on phones. */
export function PreferencesPanel({ open, saved, onSave, onClose, intro }: { open: boolean; saved: Preferences; onSave: (next: Preferences) => Promise<void>; onClose: () => void; intro: boolean }) {
  const phone = useMediaQuery('(max-width: 760px)', { noSsr: true })
  if (!open) return null
  const form = <PreferencesForm key={JSON.stringify(saved)} saved={saved} onSave={onSave} onClose={onClose} intro={intro} />
  if (phone) return <Drawer anchor="bottom" open onClose={intro ? undefined : onClose} slotProps={{ paper: { className: 'fy-drawer' } }}>{form}</Drawer>
  return <section className="fy-card fy-panel">{form}</section>
}
