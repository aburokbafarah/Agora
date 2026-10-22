import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Check, HandHeart, Link2, Users } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { PLEDGE_MAX } from '../data/api'
import type { NewContribution } from '../data/types'
import Sheet from './Sheet'

type View = 'pick' | 'pledge' | 'resource'

type ContributeSheetProps = {
  open: boolean
  onClose: () => void
  /** True if you've already signed up to volunteer on this issue. */
  volunteered: boolean
  /** Called with the new contribution; the page saves it and updates the feed. */
  onContribute: (input: NewContribution) => void
}

/** Accepts "example.org/page" as well as full links. */
function withProtocol(url: string) {
  const trimmed = url.trim()
  return /^[a-z]+:\/\//i.test(trimmed) || !trimmed ? trimmed : `https://${trimmed}`
}

export default function ContributeSheet({ open, onClose, volunteered, onContribute }: ContributeSheetProps) {
  const [view, setView] = useState<View>('pick')
  const [text, setText] = useState('')
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)

  const reset = () => {
    setView('pick')
    setText('')
    setTitle('')
    setUrl('')
    setError(null)
  }

  const close = () => {
    reset()
    onClose()
  }

  const submit = (input: NewContribution) => {
    onContribute(input)
    close()
  }

  const submitPledge = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) return setError('Say what you commit to.')
    submit({ kind: 'pledge', text })
  }

  const submitResource = (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim()) return setError('Give the link a title.')
    if (!url.trim()) return setError('Paste the link.')
    submit({ kind: 'resource', title, url: withProtocol(url) })
  }

  const titles: Record<View, string> = { pick: 'Contribute', pledge: 'Make a pledge', resource: 'Share a resource' }

  return (
    <Sheet open={open} title={titles[view]} onClose={close}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0, x: view === 'pick' ? -24 : 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: view === 'pick' ? -24 : 24 }}
          transition={{ duration: 0.18 }}
        >
          {view === 'pick' && (
            <div className="tiles">
              <button type="button" className="tile" onClick={() => setView('pledge')}>
                <HandHeart size={32} aria-hidden="true" />
                <span className="tile-title">Pledge</span>
                <span className="tile-line">Commit to one thing you’ll do.</span>
              </button>
              <button
                type="button"
                className="tile"
                disabled={volunteered}
                onClick={() => submit({ kind: 'volunteer' })}
              >
                {volunteered ? <Check size={32} aria-hidden="true" /> : <Users size={32} aria-hidden="true" />}
                <span className="tile-title">{volunteered ? 'Signed up' : 'Volunteer'}</span>
                <span className="tile-line">{volunteered ? 'You’re already helping here.' : 'One tap to sign up and help.'}</span>
              </button>
              <button type="button" className="tile" onClick={() => setView('resource')}>
                <Link2 size={32} aria-hidden="true" />
                <span className="tile-title">Resource</span>
                <span className="tile-line">Share a useful link.</span>
              </button>
            </div>
          )}

          {view === 'pledge' && (
            <form className="sheet-form" onSubmit={submitPledge} noValidate>
              <label className="field">
                <span>I commit to…</span>
                <textarea
                  autoFocus
                  rows={3}
                  maxLength={PLEDGE_MAX}
                  value={text}
                  onChange={(e) => { setText(e.target.value); setError(null) }}
                />
              </label>
              <p className="sheet-hint">{PLEDGE_MAX - text.length} characters left</p>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <div className="sheet-actions">
                <button type="button" className="btn btn-outline" onClick={() => { setView('pick'); setError(null) }}>
                  <ArrowLeft size={16} aria-hidden="true" /> Back
                </button>
                <button type="submit" className="btn btn-primary">Pledge</button>
              </div>
            </form>
          )}

          {view === 'resource' && (
            <form className="sheet-form" onSubmit={submitResource} noValidate>
              <label className="field">
                <span>Title</span>
                <input autoFocus value={title} onChange={(e) => { setTitle(e.target.value); setError(null) }} />
              </label>
              <label className="field">
                <span>Link</span>
                <input
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  value={url}
                  onChange={(e) => { setUrl(e.target.value); setError(null) }}
                />
              </label>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <div className="sheet-actions">
                <button type="button" className="btn btn-outline" onClick={() => { setView('pick'); setError(null) }}>
                  <ArrowLeft size={16} aria-hidden="true" /> Back
                </button>
                <button type="submit" className="btn btn-primary">Share</button>
              </div>
            </form>
          )}
        </motion.div>
      </AnimatePresence>
    </Sheet>
  )
}
