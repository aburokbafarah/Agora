import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useMockAuth } from '../context/useMockAuth'
import { getCategories, getCities, getStates, isEmailAvailable } from '../data/api'
import type { Category, CityOption, ID, StateCode, StateOption } from '../data/types'

const TOTAL_STEPS = 5
const MIN_PASSWORD = 8
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Steps slide in from the side you're heading toward.
const slide = {
  enter: (direction: number) => ({ opacity: 0, x: 48 * direction }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: -48 * direction }),
}

type Form = {
  name: string
  email: string
  password: string
  city: string
  state: StateCode | ''
  interests: ID[]
  visible: boolean
}

const emptyForm: Form = { name: '', email: '', password: '', city: '', state: '', interests: [], visible: false }

export default function Signup() {
  const { user, loading, signUp } = useMockAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1)
  const [form, setForm] = useState<Form>(emptyForm)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [states, setStates] = useState<StateOption[]>([])
  const [cities, setCities] = useState<CityOption[]>([])
  const [categories, setCategories] = useState<Category[]>([])

  useEffect(() => {
    let active = true
    Promise.all([getStates(), getCities(), getCategories()]).then(([s, c, cats]) => {
      if (!active) return
      setStates(s)
      setCities(c)
      setCategories(cats)
    })
    return () => { active = false }
  }, [])

  if (loading) return null
  if (user && !busy) return <Navigate to="/home" replace />

  const update = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }))

  const goTo = (next: number) => {
    setError(null)
    setDirection(next > step ? 1 : -1)
    setStep(next)
  }

  const toggleInterest = (id: ID) => update({
    interests: form.interests.includes(id) ? form.interests.filter((i) => i !== id) : [...form.interests, id],
  })

  /** Returns a problem with the current step, or null if it's fine to move on. */
  const checkStep = async (): Promise<string | null> => {
    if (step === 0) {
      if (!form.name.trim()) return 'Tell us your name.'
      if (!EMAIL.test(form.email.trim())) return 'That email doesn’t look right.'
      if (!(await isEmailAvailable(form.email))) return 'That email already has an account. Log in instead.'
    }
    if (step === 1 && form.password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`
    if (step === 2) {
      if (!form.city.trim()) return 'Tell us your city.'
      if (!form.state) return 'Pick your state.'
    }
    return null
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    const problem = await checkStep()
    if (problem) {
      setError(problem)
      setBusy(false)
      return
    }
    if (step < TOTAL_STEPS - 1) {
      setBusy(false)
      goTo(step + 1)
      return
    }
    try {
      await signUp({ ...form, state: form.state as StateCode })
      navigate('/home', { replace: true })
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  const isLast = step === TOTAL_STEPS - 1
  const submitLabel = busy
    ? 'One moment…'
    : isLast ? 'Create account'
    : step === 3 && form.interests.length === 0 ? 'Skip for now'
    : 'Next'

  const citySuggestions = cities.filter((c) => c.state === form.state)

  return (
    <main className="signup">
      <div
        className="signup-progress"
        role="progressbar"
        aria-label="Sign-up progress"
        aria-valuemin={1}
        aria-valuemax={TOTAL_STEPS}
        aria-valuenow={step + 1}
      >
        <motion.div
          className="signup-progress-fill"
          initial={false}
          animate={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
          transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </div>

      <form className="signup-form" onSubmit={handleSubmit} noValidate>
        <p className="sr-only" aria-live="polite">Step {step + 1} of {TOTAL_STEPS}</p>

        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={step}
            className="signup-step"
            custom={direction}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {step === 0 && (
              <>
                <h1>Hi. Who are you?</h1>
                <label className="field">
                  <span>Name</span>
                  <input autoFocus autoComplete="name" value={form.name} onChange={(e) => update({ name: e.target.value })} />
                </label>
                <label className="field">
                  <span>Email</span>
                  <input type="email" autoComplete="email" value={form.email} onChange={(e) => update({ email: e.target.value })} />
                </label>
              </>
            )}

            {step === 1 && (
              <>
                <h1>Pick a password.</h1>
                <label className="field">
                  <span>Password</span>
                  <input
                    autoFocus
                    type="password"
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => update({ password: e.target.value })}
                  />
                </label>
                <p className="signup-hint">At least {MIN_PASSWORD} characters.</p>
              </>
            )}

            {step === 2 && (
              <>
                <h1>Where do you live?</h1>
                <label className="field">
                  <span>City</span>
                  <input
                    autoFocus
                    autoComplete="address-level2"
                    list="city-suggestions"
                    value={form.city}
                    onChange={(e) => update({ city: e.target.value })}
                  />
                  <datalist id="city-suggestions">
                    {citySuggestions.map((c) => <option key={c.city} value={c.city} />)}
                  </datalist>
                </label>
                <label className="field">
                  <span>State</span>
                  <select
                    autoComplete="address-level1"
                    value={form.state}
                    onChange={(e) => update({ state: e.target.value as StateCode })}
                  >
                    <option value="" disabled>Pick your state</option>
                    {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
                  </select>
                </label>
              </>
            )}

            {step === 3 && (
              <>
                <h1>What do you care about?</h1>
                <p className="signup-hint">Pick as many as you like.</p>
                <div className="chips">
                  {categories.map((category) => {
                    const selected = form.interests.includes(category.id)
                    return (
                      <button
                        key={category.id}
                        type="button"
                        className="chip"
                        aria-pressed={selected}
                        onClick={() => toggleInterest(category.id)}
                      >
                        <span className="chip-dot" style={{ background: category.color }} aria-hidden="true" />
                        {category.name}
                        {selected && <Check size={18} strokeWidth={3} aria-hidden="true" />}
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <h1>Let neighbors find you?</h1>
                <div className="switch-row">
                  <span id="visibility-label">Let nearby people find me</span>
                  <button
                    autoFocus
                    type="button"
                    role="switch"
                    className="switch"
                    aria-checked={form.visible}
                    aria-labelledby="visibility-label"
                    onClick={() => update({ visible: !form.visible })}
                  >
                    <motion.span className="switch-knob" layout transition={{ type: 'spring', stiffness: 600, damping: 35 }} />
                  </button>
                </div>
                <p className="signup-hint">
                  People near you who share your interests will see your name and city, never your email or exact location.
                </p>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {error && <p className="auth-error" role="alert">{error}</p>}

        <div className="signup-nav">
          {step > 0 && (
            <button className="btn btn-outline" type="button" onClick={() => goTo(step - 1)} disabled={busy}>
              Back
            </button>
          )}
          <button className="btn btn-primary" type="submit" disabled={busy}>{submitLabel}</button>
        </div>
      </form>

      <p className="auth-footer">Have an account? <Link to="/login">Log in</Link></p>
    </main>
  )
}
