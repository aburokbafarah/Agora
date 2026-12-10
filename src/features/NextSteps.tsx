import { topicChoice } from '../components/topicChoices'
import type { Topic } from './labels'
import { findLocalActions } from './localActions'
import { statewideResources } from './statewideResources'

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
