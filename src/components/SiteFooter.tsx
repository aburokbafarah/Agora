import { Link } from 'react-router-dom'

// "Data sources" goes to Community facts: each indicator there links to its publisher's definition and source.
export default function SiteFooter({ onAbout }: { onAbout: () => void }) {
  return <footer className="site-footer">
    <p className="site-footer-brand">Agora</p>
    <nav aria-label="Footer">
      <button type="button" onClick={onAbout}>About Agora</button>
      <Link to="/evidence">Data sources</Link>
      <Link to="/devplan">Development Plan</Link>
    </nav>
  </footer>
}
