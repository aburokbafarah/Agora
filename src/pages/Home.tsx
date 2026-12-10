import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { BackgroundVideo } from '../components/BackgroundVideo'
import HomeHero from '../components/HomeHero'
import { Reveal } from '../components/Reveal'
import SiteFooter from '../components/SiteFooter'
import { TREES_POSTER, TREES_VIDEO } from '../components/treesVideo'
import { AgoraSteps } from '../features/home/AgoraSteps'
import { NationalStats } from '../features/home/NationalStats'
import { LatestIssues } from '../features/LatestIssues'
import { FindCommunity } from '../features/map/FindCommunity'

export default function Home({ onOpenAuth }: { onOpenAuth: (mode: 'login' | 'signup') => void }) {
  useDocumentTitle(null)
  const signedIn = !!useAuth().session
  const closeButton = useRef<HTMLButtonElement>(null)
  const [aboutOpen, setAboutOpen] = useState(false)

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
      <HomeHero />
      <div className="home-panel scene-cover">
        <FindCommunity onOpenAuth={onOpenAuth} />

        {/* Everything below the map sits on one moving-trees video: The bigger picture, Latest issues, then
            How Agora works as the closing call to action. Only the footer is back on cream. */}
        <div className="trees-backdrop">
          <div className="trees-backdrop-layer" aria-hidden="true">
            <BackgroundVideo src={TREES_VIDEO} poster={TREES_POSTER} />
            <div className="trees-backdrop-overlay" />
          </div>
          <div className="trees-backdrop-content">
            <Reveal>
              <NationalStats />
            </Reveal>
            <Reveal>
              <LatestIssues />
            </Reveal>
            <Reveal>
              <AgoraSteps signedIn={signedIn} onOpenAuth={onOpenAuth} />
            </Reveal>
          </div>
        </div>

        <Reveal>
          <SiteFooter onAbout={() => setAboutOpen(true)} />
        </Reveal>
      </div>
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
            <p className="about-eyebrow">About Agora</p>
            <h2 id="about-title">A civic platform built for public participation.</h2>
          </div>
          <div className="about-copy">
            <p>Discover civic issues, follow the evidence, and find local ways to act.</p>
            <p>The goal is to provide a shared civic space where people can learn, discuss, and act on issues that affect their communities and the wider world.</p>
            <p>Indiana-wide data, with local issues starting in St. Joseph and Marion counties. Every published issue links to evidence you can check, and local resources link back to their providers.</p>
          </div>
        </div>
      </section>
    </main>
  )
}