import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError, errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Feedback } from './common'

// Categories match the topic navigation; the database creates each on first use.
const categories = [{ id: 'housing', name: 'Housing' }, { id: 'health', name: 'Health' }, { id: 'road_safety', name: 'Road safety' }]
type Citation = { evidence_id: string; rationale: string }
const blank = (): Citation => ({ evidence_id: '', rationale: '' })

// Shown only to active administrators; the backend and database re-check the role.
export function PublishIssue() {
  const auth = useAuth(); const token = auth.session?.access_token
  if (!token || auth.profileStatus !== 'ready' || auth.profile?.is_admin !== true) return null
  return <PublishForm token={token} onExpire={auth.expire} />
}
function PublishForm({ token, onExpire }: { token: string; onExpire: () => void }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false); const [pending, setPending] = useState(false); const [error, setError] = useState('')
  const [title, setTitle] = useState(''); const [description, setDescription] = useState('')
  const [category, setCategory] = useState(categories[0].id); const [geoid, setGeoid] = useState('')
  const [citations, setCitations] = useState<Citation[]>([blank()])
  const setCitation = (i: number, change: Partial<Citation>) => { setCitations(old => old.map((c, j) => j === i ? { ...c, ...change } : c)); setError('') }
  const missing = [
    !title.trim() && 'a title', !description.trim() && 'a description',
    !/^18\d{3}(\d{6})?$/.test(geoid.trim()) && 'an area code (5 or 11 digits starting with 18)',
    ...citations.flatMap((c, i) => [!c.evidence_id.trim() && `a fact ID for fact ${i + 1}`, !c.rationale.trim() && `"why it matters" for fact ${i + 1}`]),
  ].filter((m): m is string => !!m)
  const ready = missing.length === 0
  const submit = async () => {
    if (pending || !ready) return
    setPending(true); setError('')
    const name = categories.find(c => c.id === category)!.name
    try {
      const { issue_id } = await api.publishIssue({ title: title.trim(), description: description.trim(), category_id: category, category_name: name, geoid: geoid.trim(),
        citations: citations.map(c => ({ evidence_id: c.evidence_id.trim(), rationale: c.rationale.trim() })) }, { token })
      navigate(`/issues/${encodeURIComponent(issue_id)}`)
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onExpire()
      setError(e instanceof ApiError && e.code === 'area_not_found' ? `No Indiana county or tract has the area code ${geoid.trim()}. Use the code of the area the facts describe.`
        : e instanceof ApiError && e.code === 'evidence_not_found' ? 'A fact ID was not found. Copy it again from Community facts.'
        : e instanceof ApiError && e.status === 404 ? 'The area code or a fact ID was not found. Check them and try again.'
        : e instanceof ApiError && e.status === 403 ? 'Only active administrators can publish issues.'
        : e instanceof ApiError && e.code === 'conflict' ? 'Each fact can only be cited once per issue.' : errorMessage(e))
    } finally { setPending(false) }
  }
  if (!open) return <section className="filter-panel"><p className="admin-label">For administrators</p><button type="button" className="primary-button" onClick={() => setOpen(true)}>Publish a community issue</button></section>
  return <section className="filter-panel" aria-labelledby="publish-title"><p className="admin-label">For administrators</p><h2 id="publish-title">Publish a community issue</h2>
    <p className="fine-print">Publishing makes the issue public right away. Every issue needs a topic, one county or tract, and at least one cited fact. Copy fact IDs from Community facts.</p>
    <form className="comment-form" onSubmit={e => { e.preventDefault(); void submit() }}>
      <label>Title<input value={title} maxLength={200} required disabled={pending} onChange={e => { setTitle(e.target.value); setError('') }} /></label>
      <label>Description<textarea value={description} maxLength={4000} rows={5} required disabled={pending} onChange={e => { setDescription(e.target.value); setError('') }} /></label>
      <label>Topic<select value={category} disabled={pending} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Area code<input value={geoid} inputMode="numeric" required disabled={pending} onChange={e => { setGeoid(e.target.value); setError('') }} aria-describedby="geoid-help" /></label>
      <p id="geoid-help" className="fine-print">Indiana county (5 digits, e.g. 18141 for St. Joseph) or census tract (11 digits, e.g. 18141000100).</p>
      {citations.map((c, i) => <fieldset key={i}><legend>Cited fact {i + 1}</legend>
        <label>Fact ID<input value={c.evidence_id} maxLength={250} required disabled={pending} onChange={e => setCitation(i, { evidence_id: e.target.value })} /></label>
        <label>Why it matters<textarea value={c.rationale} maxLength={500} rows={2} required disabled={pending} onChange={e => setCitation(i, { rationale: e.target.value })} /></label>
        {citations.length > 1 && <button type="button" disabled={pending} onClick={() => setCitations(old => old.filter((_, j) => j !== i))}>Remove fact</button>}
      </fieldset>)}
      <div className="button-row">{citations.length < 5 && <button type="button" disabled={pending} onClick={() => setCitations(old => [...old, blank()])}>Add another fact</button>}
        <button type="submit" disabled={pending || !ready}>{pending ? 'Publishing…' : 'Publish issue'}</button>
        <button type="button" disabled={pending} onClick={() => setOpen(false)}>Cancel</button></div>
      {!ready && <p className="fine-print" role="status">Still needed: {missing.join(', ')}.</p>}
    </form><Feedback error={error} /></section>
}
