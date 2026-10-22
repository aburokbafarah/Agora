import type { FormEvent, ReactNode } from 'react'

type AuthPageProps = {
  title: string
  submitLabel: string
  submitting: boolean
  error: string | null
  onSubmit: () => void
  children: ReactNode
  footer: ReactNode
}

/** Shared layout for /login and /signup: one headline, one form, one button. */
export default function AuthPage({ title, submitLabel, submitting, error, onSubmit, children, footer }: AuthPageProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!submitting) onSubmit()
  }

  return (
    <main className="auth-page">
      <h1>{title}</h1>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {children}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'One moment…' : submitLabel}
        </button>
      </form>
      <p className="auth-footer">{footer}</p>
    </main>
  )
}
