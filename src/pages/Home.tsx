import { useEffect, useRef, useState } from 'react'
import { IssueSearchInput, TopicLinks } from '../features/IssueDiscovery'
import { Link } from 'react-router-dom'

export default function Home() {
  const closeButton = useRef<HTMLButtonElement>(null)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!aboutOpen) return

    const previousFocus = document.activeElement as HTMLElement | null
    closeButton.current?.focus()
    const previousOverflow = document.body.style.overflow
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Tab') { event.preventDefault(); closeButton.current?.focus() }
      if (event.key === 'Escape') setAboutOpen(false)
    }
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', closeOnEscape)

    return () => {
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [aboutOpen])

  return (
    <main id="main-content" className="home-page">
      <section className="hero-section" id="home">
        <div className="hero-content">
          <div className="hero-mark" aria-hidden="true">A</div>
          <h1>Agora</h1>
          <p className="hero-tagline">Understand your community. Find a way to help.</p>
          <p className="home-intro">Start with a local concern, learn what reliable public information tells us, and join the conversation when a reviewed issue is available.</p>
          <form className="home-search" action="/issues"><div><IssueSearchInput value={search} onChange={setSearch} label="What matters to you?" /><button className="primary-button" type="submit">Find an issue</button></div></form>
          <button className="primary-button" type="button" onClick={() => setAboutOpen(true)}>
            About Agora
          </button>
          <div className="hero-links"><Link to="/evidence">Explore community facts →</Link><Link to="/issues">Find community issues →</Link></div>
        </div>
      </section>

      <section className="workspace home-journey" aria-labelledby="journey-title">
        <TopicLinks /><h2 id="journey-title">How Agora helps you take part</h2>
        <ol className="journey-steps"><li><h3>Find an issue</h3><p>Search for a concern you care about. Read where it affects people and why it matters.</p></li><li><h3>Understand the facts</h3><p>Read public estimates, their sources and their limits. You do not need to know database or statistics terms to start.</p></li><li><h3>Join the conversation</h3><p>On a published issue, sign in and set up your profile to ask a question or share your perspective. You can edit or delete your own comments.</p></li></ol>
        <aside className="notice"><h3>What you can do today</h3><p>Explore public information for Indiana, starting with St. Joseph County. Community issues are still being prepared, and sign-in is not ready for this local demo. You can browse without an account.</p><p>Finding reviewed organizations, joining activities and recording participation are planned next steps; they are not available yet.</p></aside>
      </section>
      <section
        className={`about-overlay${aboutOpen ? ' is-open' : ''}`}
        aria-hidden={!aboutOpen}
        inert={!aboutOpen}
      >
        <div className="about-panel" role="dialog" aria-modal="true" aria-labelledby="about-title">
          <div className="about-close-row">
            <button ref={closeButton} className="icon-button" type="button" aria-label="Close overlay" onClick={() => setAboutOpen(false)}>
              ×
            </button>
          </div>
          <div className="about-heading">
            <p className="about-eyebrow">ABOUT AGORA</p>
            <h2 id="about-title">A civic platform built for public participation.</h2>
          </div>
          <div className="about-copy">
            <p>Discover civic issues, inspect traceable public evidence, find reviewed actions and record genuine participation.</p>
            <p>The goal is to provide a shared civic space where people can learn, discuss, and act on issues that affect their communities and the wider world.</p>
            <p>Indiana is our comparison context and St. Joseph County is the local pilot. Evidence browsing is available now; genuine reviewed issues and actions depend on accountable community input.</p>
          </div>
        </div>
      </section>
    </main>
  )
}