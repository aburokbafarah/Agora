import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined'
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined'
import SearchIcon from '@mui/icons-material/Search'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { BackgroundVideo } from '../components/BackgroundVideo'
import HomeHero from '../components/HomeHero'
import { Reveal } from '../components/Reveal'
import SiteFooter from '../components/SiteFooter'
import { TREES_POSTER, TREES_VIDEO } from '../components/treesVideo'
import { IssueSearchInput } from '../features/IssueDiscovery'
import { LatestIssues } from '../features/LatestIssues'
import { FindCommunity } from '../features/map/FindCommunity'
import { TopicCards } from '../features/TopicCards'

export default function Home({ onOpenAuth }: { onOpenAuth: (mode: 'login' | 'signup') => void }) {
  const signedIn = !!useAuth().session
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
      <HomeHero />
      <div className="home-panel scene-cover">
        <FindCommunity onOpenAuth={onOpenAuth} />

        {/* Everything below the map shares one trees background: a single video in a full-screen layer
            that stays put (sticky) while the sections scroll over it, faded in from the map's cream. */}
        <div className="trees-backdrop">
          <div className="trees-backdrop-layer" aria-hidden="true">
            <BackgroundVideo src={TREES_VIDEO} poster={TREES_POSTER} />
            <div className="trees-backdrop-overlay" />
          </div>
          <div className="trees-backdrop-fade" aria-hidden="true" />
          <div className="trees-backdrop-content">
            <Reveal>
              <section className="home-panel-lead" aria-labelledby="topics-title">
                <h2 id="topics-title">What matters to you?</h2>
                <p className="topics-subheading">Real numbers from public data. Pick a topic to see the issues behind them.</p>
                <TopicCards />
                <form className="home-search topic-search" action="/issues">
                  <div>
                    <IssueSearchInput value={search} onChange={setSearch} label="Or search issues" quiet />
                    <button className="primary-button" type="submit">Find an issue</button>
                  </div>
                </form>
              </section>
            </Reveal>

            <Reveal>
              <LatestIssues />
            </Reveal>

            <Reveal>
              <section className="home-section" aria-labelledby="how-it-works-title">
                <h2 id="how-it-works-title">How it works</h2>
                <ol className="how-it-works">
                  <li>
                    <SearchIcon className="how-it-works-icon" aria-hidden="true" />
                    <h3>Find an issue</h3>
                    <p>Search or browse what&apos;s affecting your area.</p>
                    <Link to="/issues">Browse issues →</Link>
                  </li>
                  <li>
                    <FactCheckOutlinedIcon className="how-it-works-icon" aria-hidden="true" />
                    <h3>Check the facts</h3>
                    <p>Every number shows where it came from.</p>
                    <Link to="/evidence">Explore the facts →</Link>
                  </li>
                  <li>
                    <ForumOutlinedIcon className="how-it-works-icon" aria-hidden="true" />
                    <h3>Speak up</h3>
                    <p>Sign in to comment and save what you care about.</p>
                    {signedIn
                      ? <Link to="/for-you">Go to For You →</Link>
                      : <button className="link-button" type="button" onClick={() => onOpenAuth('signup')}>Sign up →</button>}
                  </li>
                </ol>
              </section>
            </Reveal>

            <Reveal>
              <section className="home-cta" aria-labelledby="home-cta-title">
                <h2 id="home-cta-title">See what matters most in your area.</h2>
                <Link className="home-hero-primary" to="/for-you">Find your area</Link>
                <p>Now covering Indiana, starting with St. Joseph County.</p>
              </section>
            </Reveal>

            <Reveal>
              <SiteFooter onAbout={() => setAboutOpen(true)} />
            </Reveal>
          </div>
        </div>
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
            <p className="about-eyebrow">ABOUT AGORA</p>
            <h2 id="about-title">A civic platform built for public participation.</h2>
          </div>
          <div className="about-copy">
            <p>Discover civic issues, follow the evidence, and find local ways to act.</p>
            <p>The goal is to provide a shared civic space where people can learn, discuss, and act on issues that affect their communities and the wider world.</p>
            <p>Our Indiana coverage starts with St. Joseph County. Every published issue links to evidence you can check, and local resources link back to their providers.</p>
          </div>
        </div>
      </section>
    </main>
  )
}