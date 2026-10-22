import { Link } from 'react-router-dom'

type PagePlaceholderProps = {
  title: string
  line: string
  action: { label: string; to: string }
}

/** A page that isn't built yet: one headline, one line, one action. */
export default function PagePlaceholder({ title, line, action }: PagePlaceholderProps) {
  return (
    <main className="placeholder-page">
      <h1>{title}</h1>
      <p>{line}</p>
      <Link className="btn btn-primary" to={action.to}>{action.label}</Link>
    </main>
  )
}
