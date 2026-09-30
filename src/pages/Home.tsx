import { useEffect, useState } from 'react'

export default function Home() {
  const [aboutOpen, setAboutOpen] = useState(false)

  useEffect(() => {
    if (!aboutOpen) return

    const previousOverflow = document.body.style.overflow
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAboutOpen(false)
    }
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', closeOnEscape)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [aboutOpen])

  return (
    <main id="home-page">
      <section className="hero-section" id="home">
        <div className="hero-content">
          <div className="hero-mark" aria-hidden="true">A</div>
          <h1>Agora</h1>
          <p className="hero-tagline">By the People, For the People</p>
          <button className="primary-button" type="button" onClick={() => setAboutOpen(true)}>
            Explore Agora
          </button>
        </div>
      </section>

      <section
        className={`about-overlay${aboutOpen ? ' is-open' : ''}`}
        aria-hidden={!aboutOpen}
        inert={!aboutOpen}
      >
        <div className="about-panel" role="dialog" aria-modal="true" aria-labelledby="about-title">
          <div className="about-close-row">
            <button className="icon-button" type="button" aria-label="Close overlay" onClick={() => setAboutOpen(false)}>
              ×
            </button>
          </div>
          <div className="about-heading">
            <p className="about-eyebrow">ABOUT AGORA</p>
            <h2 id="about-title">A civic platform built for public participation.</h2>
          </div>
          <div className="about-copy">
            <p>Placeholder content: this overlay can introduce the mission, values, and guiding principles behind Agora.</p>
            <p>The goal is to provide a shared civic space where people can learn, discuss, and act on issues that affect their communities and the wider world.</p>
            <p>This panel is a front-end placeholder for future storytelling, value propositions, and onboarding content.</p>
          </div>
        </div>
      </section>
    </main>
  )
}