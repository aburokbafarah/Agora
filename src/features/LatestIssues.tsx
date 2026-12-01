import { Skeleton } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { Issue, IssueDetail } from '../api/types'
import { areaName } from './labels'

const COUNT = 3
// The issues API pages in issue-ID order with no date sort, so read the pages and sort here.
const MAX_PAGES = 10

type Card = { issue: Issue; detail?: IssueDetail }
type State = { status: 'loading' } | { status: 'ready'; cards: Card[] } | { status: 'hidden' }

async function latestIssues(signal: AbortSignal): Promise<Card[]> {
  const issues: Issue[] = []
  let after = ''
  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await api.issues('', after, signal)
    issues.push(...result.items)
    if (!result.next) break
    after = result.next
  }
  const latest = issues.sort((a, b) => b.published_at.localeCompare(a.published_at)).slice(0, COUNT)
  // Topic, area and evidence come from each issue's detail; a card still shows its title if that call fails.
  const details = await Promise.allSettled(latest.map(issue => api.issue(issue.issue_id, signal)))
  return latest.map((issue, index) => {
    const detail = details[index]
    return { issue, detail: detail.status === 'fulfilled' ? detail.value : undefined }
  })
}

export function LatestIssues() {
  const [state, setState] = useState<State>({ status: 'loading' })
  useEffect(() => {
    const controller = new AbortController()
    latestIssues(controller.signal)
      .then(cards => { if (!controller.signal.aborted) setState(cards.length ? { status: 'ready', cards } : { status: 'hidden' }) })
      .catch(() => { if (!controller.signal.aborted) setState({ status: 'hidden' }) })
    return () => controller.abort()
  }, [])

  if (state.status === 'hidden') return null
  return <section className="home-section" aria-labelledby="latest-issues-title" aria-busy={state.status === 'loading'}>
    <div className="home-section-head">
      <h2 id="latest-issues-title">Latest issues</h2>
      <Link to="/issues">See all issues →</Link>
    </div>
    <div className="latest-issues">
      {state.status === 'loading'
        ? Array.from({ length: COUNT }, (_, index) => <div className="latest-issue-card" key={index} aria-hidden="true">
          <Skeleton variant="text" width="85%" height={32} /><Skeleton variant="text" width="60%" /><Skeleton variant="text" width="40%" />
        </div>)
        : state.cards.map(({ issue, detail }) => <IssueCard key={issue.issue_id} issue={issue} detail={detail} />)}
    </div>
    {state.status === 'loading' && <p className="visually-hidden" role="status">Loading latest issues…</p>}
  </section>
}

function IssueCard({ issue, detail }: Card) {
  const topic = detail?.categories.map(category => category.name).join(' · ')
  const area = detail?.scope.map(scope => areaName(scope.geography_id.replace(/^geo:\d{4}:(?:tract|county):/, ''))).join(', ')
  return <Link className="latest-issue-card" to={`/issues/${encodeURIComponent(issue.issue_id)}`}>
    <h3>{issue.title}</h3>
    {topic && <p><span className="visually-hidden">Topic: </span>{topic}</p>}
    {area && <p><span className="visually-hidden">Area: </span>{area}</p>}
    {detail && detail.citations.length > 0 && <span className="evidence-tag">Evidence</span>}
  </Link>
}
