import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

/** Any URL the app doesn't know. The global Back bar sits above it. */
export default function NotFoundPage() {
  useDocumentTitle('Page not found')
  return (
    <main id="main-content" className="workspace not-found-page">
      <h1>Page not found</h1>
      <p>We couldn&apos;t find that page. It may have moved, or the link may be mistyped.</p>
      <div className="not-found-actions">
        <Link className="not-found-primary" to="/">Go home</Link>
        <Link className="not-found-secondary" to="/issues">Browse issues</Link>
      </div>
    </main>
  )
}
