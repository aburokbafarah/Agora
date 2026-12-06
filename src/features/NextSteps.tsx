import { topicChoice } from '../components/topicChoices'
import type { Topic } from './labels'
import { findLocalActions } from './localActions'

// Statewide starting points per topic (also listed on the For You page).
export const statewideResources = {
  housing: {
    description: 'Search for rent, utility or shelter assistance by ZIP code. Ask what documents you need before applying.',
    label: 'Find Indiana 211 housing resources',
    href: 'https://www.in.gov/fssa/indiana-211/',
  },
  health: {
    description: 'Search for mental health services by ZIP code. Check payment options, availability and accessibility with the provider.',
    label: 'Search SAMHSA’s treatment locator',
    href: 'https://findtreatment.gov/',
  },
  road_safety: {
    description: 'Report a hazard on an Indiana state road. For a city or county road, contact the local public works department.',
    label: 'Contact INDOT about a state road',
    href: 'https://www.in.gov/indot/indot4u/',
  },
}

export function NextSteps({ topics, areas = [] }: { topics: string[]; areas?: string[] }) {
  const local = findLocalActions(topics, areas)
  const relevant = (Object.keys(statewideResources) as Topic[]).filter(topic => topics.includes(topic))
  return <section id="next-steps" aria-labelledby="next-steps-title">
    <h2 id="next-steps-title">What you can do</h2>
    <div className="record-grid">
      {local.map(action => <article className="definition-panel" key={action.href}>
        <h3>{action.title}</h3>
        <p>{action.serviceArea}</p>
        <p><strong>Who it’s for.</strong> {action.eligibility}</p>
        <p><strong>How to start.</strong> {action.nextStep}</p>
        <a target="_blank" rel="noopener noreferrer" href={action.href} referrerPolicy="no-referrer">{action.linkLabel}</a>
        <p className="fine-print">Provider information checked <time dateTime={action.checkedOn}>{new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(action.checkedOn))}</time></p>
      </article>)}
      {relevant.map(topic => <article className="definition-panel" key={topic}>
        <h3>{topicChoice(topic)?.label}</h3>
        <p>{statewideResources[topic].description}</p>
        <a target="_blank" rel="noopener noreferrer" href={statewideResources[topic].href} referrerPolicy="no-referrer">{statewideResources[topic].label}</a>
      </article>)}
    </div>
  </section>
}
