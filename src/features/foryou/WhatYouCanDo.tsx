import { Link } from 'react-router-dom'
import { topicChoice } from '../../components/topicChoices'
import { findLocalActions } from '../localActions'
import { statewideResources } from '../statewideResources'

const checked = (date: string) => new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date))

/** One "What you can do" section: local providers by topic, then statewide links, then the conversation. */
export function WhatYouCanDo({ topics, area }: { topics: string[]; area: string | null }) {
  const local = findLocalActions(topics, area ? [area] : [])
  const statewideTopics = (Object.keys(statewideResources) as (keyof typeof statewideResources)[]).filter(topic => !topics.length || topics.includes(topic))
  return (
    <section className="fy-section" aria-labelledby="fy-actions">
      <h2 id="fy-actions">What you can do</h2>
      {topics.filter(topic => local.some(action => action.topic === topic)).map(topic => (
        <div key={topic} className="fy-provider-group">
          <h3>{topicChoice(topic)?.label} near you</h3>
          <div className="fy-grid">
            {local.filter(action => action.topic === topic).map(action => (
              <article key={action.href} className="fy-card fy-provider">
                <h4>{action.title}</h4>
                <p className="fy-note">{action.serviceArea}</p>
                <a target="_blank" rel="noopener noreferrer" className="fy-button" href={action.href} referrerPolicy="no-referrer">{action.linkLabel}</a>
                <details className="fy-details">
                  <summary>More info</summary>
                  <p><strong>Who it&apos;s for.</strong> {action.eligibility}</p>
                  <p><strong>How to start.</strong> {action.nextStep}</p>
                </details>
                <p className="fy-note">Provider information checked <time dateTime={action.checkedOn}>{checked(action.checkedOn)}</time></p>
              </article>
            ))}
          </div>
        </div>
      ))}
      {statewideTopics.length > 0 && <>
        <h3>Statewide resources</h3>
        <ul className="fy-resources">
          {statewideTopics.map(topic => <li key={topic}>
            <a target="_blank" rel="noopener noreferrer" href={statewideResources[topic].href} referrerPolicy="no-referrer">{statewideResources[topic].label}</a>
            <span className="fy-note"> · {statewideResources[topic].description}</span>
          </li>)}
        </ul>
      </>}
      <article className="fy-card fy-join">
        <h3>Join the conversation</h3>
        <p>Read an issue, check its sources and add what you know about your area.</p>
        <Link className="fy-button" to="/issues">Browse issues →</Link>
      </article>
    </section>
  )
}

/** About this data: the sources and what the numbers mean, in one place. */
export function AboutData() {
  return (
    <section className="fy-section" aria-labelledby="fy-about">
      <details className="fy-details fy-about">
        <summary><h2 id="fy-about">About this data</h2></summary>
        <p><strong>Sources.</strong> Health and housing figures come from the CDC PLACES 2025 release (2023 survey year). Community characteristics come from the U.S. Census Bureau&apos;s American Community Survey (5-year estimates). Fatal crash counts come from NHTSA&apos;s Fatality Analysis Reporting System (FARS).</p>
        <p><strong>Modeled estimates.</strong> CDC PLACES figures are modeled estimates for all adults in an area, not counts of people. They describe the area as a group, not any one person.</p>
        <p><strong>Likely ranges.</strong> Each estimate has a 95% confidence interval: the range the true value is likely to fall in. Overlapping ranges mean two areas may not really differ.</p>
      </details>
    </section>
  )
}
