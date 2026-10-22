import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { getCategories, getCities, getStates, ISSUE_SUMMARY_MAX, ISSUE_TITLE_MAX } from '../data/api'
import type { Category, CityOption, ID, IssueScope, NewIssue, StateCode, StateOption } from '../data/types'

export type IssueFormValues = {
  title: string
  scope: IssueScope
  categoryId: ID | null
  city: string
  state: StateCode | ''
  summary: string
}

type Field = keyof IssueFormValues
type Errors = Partial<Record<Field, string>>

// The same rules api.ts enforces, shown next to each field.
function validate(v: IssueFormValues): Errors {
  const errors: Errors = {}
  const title = v.title.trim()
  const summary = v.summary.trim()
  if (!title) errors.title = 'Give the issue a title.'
  else if (title.length > ISSUE_TITLE_MAX) errors.title = `Keep it under ${ISSUE_TITLE_MAX} characters.`
  if (v.categoryId === null) errors.categoryId = 'Pick a category.'
  if (v.scope === 'local') {
    if (!v.city.trim()) errors.city = 'Which city?'
    if (!v.state) errors.state = 'Which state?'
  }
  if (!summary) errors.summary = 'Describe the issue in a sentence or two.'
  else if (summary.length > ISSUE_SUMMARY_MAX) errors.summary = `Keep it under ${ISSUE_SUMMARY_MAX} characters.`
  return errors
}

// Fields in page order, used to focus the first problem on submit.
const fieldOrder: Field[] = ['title', 'scope', 'categoryId', 'city', 'state', 'summary']
const inputId = (field: Field) => `issue-${field}`

type IssueFormProps = {
  heading: string
  initial: IssueFormValues
  submitLabel: string
  cancelTo: string
  /** Saves through api.ts; reject with an Error to show its message. */
  onSubmit: (issue: NewIssue) => Promise<void>
}

/** The single-column form shared by /issues/new and /issues/:id/edit. */
export default function IssueForm({ heading, initial, submitLabel, cancelTo, onSubmit }: IssueFormProps) {
  const [values, setValues] = useState(initial)
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [states, setStates] = useState<StateOption[]>([])
  const [cities, setCities] = useState<CityOption[]>([])

  useEffect(() => {
    let active = true
    Promise.all([getCategories(), getStates(), getCities()]).then(([cats, sts, cts]) => {
      if (!active) return
      setCategories(cats)
      setStates(sts)
      setCities(cts)
    })
    return () => { active = false }
  }, [])

  const errors = validate(values)
  // Show a field's message once you've left it, or after a submit attempt.
  const errorFor = (field: Field) => (submitted || touched[field] ? errors[field] : undefined)

  const set = <K extends Field>(field: K, value: IssueFormValues[K]) => {
    setValues((v) => ({ ...v, [field]: value }))
    setSaveError(null)
  }
  const touch = (field: Field) => setTouched((t) => ({ ...t, [field]: true }))

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    setSubmitted(true)
    const first = fieldOrder.find((f) => errors[f])
    if (first) {
      document.getElementById(inputId(first))?.focus()
      return
    }
    setSaving(true)
    try {
      await onSubmit({
        title: values.title,
        summary: values.summary,
        categoryId: values.categoryId as ID,
        scope: values.scope,
        ...(values.scope === 'local' ? { city: values.city, state: values.state as StateCode } : {}),
      })
    } catch (err) {
      setSaveError((err as Error).message)
      setSaving(false)
    }
  }

  return (
    <main className="issue-form-page">
      <h1>{heading}</h1>
      <form className="issue-form" onSubmit={handleSubmit} noValidate>
        <FormField field="title" label="Title" error={errorFor('title')}>
          <input
            id={inputId('title')}
            value={values.title}
            maxLength={ISSUE_TITLE_MAX + 20}
            onChange={(e) => set('title', e.target.value)}
            onBlur={() => touch('title')}
            {...describedBy('title', errorFor('title'))}
          />
        </FormField>

        <fieldset className="form-group">
          <legend>Where does it matter?</legend>
          <div className="scope-toggle">
            {(['national', 'local'] as const).map((scope, i) => (
              <label key={scope} className="scope-option">
                <input
                  id={i === 0 ? inputId('scope') : undefined}
                  className="sr-only"
                  type="radio"
                  name="scope"
                  value={scope}
                  checked={values.scope === scope}
                  onChange={() => set('scope', scope)}
                />
                <span className="scope-title">{scope === 'national' ? 'National' : 'Local'}</span>
                <span className="scope-line">{scope === 'national' ? 'Across the country' : 'A city or town'}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="form-group" aria-describedby={errorFor('categoryId') ? `${inputId('categoryId')}-error` : undefined}>
          <legend>Category</legend>
          <div className="chips">
            {categories.map((c, i) => (
              <label key={c.id} className="chip chip-radio">
                <input
                  id={i === 0 ? inputId('categoryId') : undefined}
                  className="sr-only"
                  type="radio"
                  name="category"
                  checked={values.categoryId === c.id}
                  onChange={() => { set('categoryId', c.id); touch('categoryId') }}
                />
                <span className="chip-dot" style={{ background: c.color }} aria-hidden="true" />
                {c.name}
              </label>
            ))}
          </div>
          <FieldError field="categoryId" error={errorFor('categoryId')} />
        </fieldset>

        {values.scope === 'local' && (
          <div className="form-row">
            <FormField field="city" label="City" error={errorFor('city')}>
              <input
                id={inputId('city')}
                list="issue-form-cities"
                autoComplete="address-level2"
                value={values.city}
                onChange={(e) => set('city', e.target.value)}
                onBlur={() => touch('city')}
                {...describedBy('city', errorFor('city'))}
              />
              <datalist id="issue-form-cities">
                {cities.filter((c) => !values.state || c.state === values.state).map((c) => (
                  <option key={`${c.city}|${c.state}`} value={c.city} />
                ))}
              </datalist>
            </FormField>
            <FormField field="state" label="State" error={errorFor('state')}>
              <select
                id={inputId('state')}
                autoComplete="address-level1"
                value={values.state}
                onChange={(e) => set('state', e.target.value as StateCode)}
                onBlur={() => touch('state')}
                {...describedBy('state', errorFor('state'))}
              >
                <option value="" disabled>Pick a state</option>
                {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
              </select>
            </FormField>
          </div>
        )}

        <FormField
          field="summary"
          label="Description"
          error={errorFor('summary')}
          hint={`${ISSUE_SUMMARY_MAX - values.summary.trim().length} characters left. One or two sentences.`}
        >
          <textarea
            id={inputId('summary')}
            rows={4}
            value={values.summary}
            onChange={(e) => set('summary', e.target.value)}
            onBlur={() => touch('summary')}
            {...describedBy('summary', errorFor('summary'), true)}
          />
        </FormField>

        {saveError && <p className="auth-error" role="alert">{saveError}</p>}

        <div className="form-actions">
          <Link className="btn btn-outline" to={cancelTo}>Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : submitLabel}
          </button>
        </div>
      </form>
    </main>
  )
}

/** Links an input to its error (and hint) so screen readers announce them. */
function describedBy(field: Field, error: string | undefined, hasHint = false) {
  const ids = [error && `${inputId(field)}-error`, hasHint && `${inputId(field)}-hint`].filter(Boolean)
  return { 'aria-invalid': error ? true : undefined, 'aria-describedby': ids.length ? ids.join(' ') : undefined }
}

function FieldError({ field, error }: { field: Field; error?: string }) {
  if (!error) return null
  return <p id={`${inputId(field)}-error`} className="field-error">{error}</p>
}

function FormField({ field, label, error, hint, children }: { field: Field; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={inputId(field)}>{label}</label>
      {children}
      {hint && <p id={`${inputId(field)}-hint`} className="field-hint">{hint}</p>}
      <FieldError field={field} error={error} />
    </div>
  )
}
