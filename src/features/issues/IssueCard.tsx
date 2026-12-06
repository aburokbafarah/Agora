import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined'
import ChatOutlinedIcon from '@mui/icons-material/ChatOutlined'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api/client'
import type { Issue, IssueDetail } from '../../api/types'
import { loadIssueComments } from '../conversation/data'
import { placeFromGeographyId } from '../foryou/format'
import { displayTitle, publishedDate } from './format'
import { topicTile, topicStyle } from './topicMeta'
import './issueCard.css'

type Meta = { topic?: string; area?: string; county?: string; sources?: number; moreSources?: boolean; comments?: number }

const fromDetail = (detail: IssueDetail): Meta => {
  const geoids = detail.scope.map(s => s.geography_id.split(':').pop() ?? '').filter(Boolean)
  const more = geoids.length > 1 ? ` +${geoids.length - 1} more` : ''
  return {
    topic: detail.categories.map(c => c.category_id).find(id => topicTile(id)),
    // A statewide issue (geoid "18") reads "Indiana" and has no county for the conversation link.
    area: geoids.length ? (geoids[0].length === 2 ? 'Indiana' : placeFromGeographyId(detail.scope[0].geography_id)) + more : undefined,
    county: geoids[0] && geoids[0].length >= 5 ? geoids[0].slice(0, 5) : undefined,
    sources: detail.citations.length,
    moreSources: !!detail.citations_next,
  }
}

/** Topic, area and source count come from the issue's detail; the comment count from its comment pages. */
function useIssueMeta(issueId: string, known?: IssueDetail) {
  const [meta, setMeta] = useState<{ id: string; value: Meta }>({ id: issueId, value: known ? fromDetail(known) : {} })
  useEffect(() => {
    const controller = new AbortController()
    const merge = (part: Meta) => { if (!controller.signal.aborted) setMeta(old => ({ id: issueId, value: { ...(old.id === issueId ? old.value : {}), ...part } })) }
    if (!known) api.issue(issueId, controller.signal).then(detail => merge(fromDetail(detail))).catch(() => {})
    loadIssueComments(issueId, null, controller.signal).then(rows => merge({ comments: rows.length })).catch(() => {})
    return () => controller.abort()
  }, [issueId, known])
  return meta.id === issueId ? meta.value : {}
}

// headingLevel: 2 on the Issues page (under its h1), 3 under a section h2, 4 under a group h3 (For you).
// extra: optional content under the info row, e.g. For you's "Your topic / Your area" tags.
export function IssueCard({ issue, detail, topicHint, index, headingLevel = 2, extra }: { issue: Issue; detail?: IssueDetail; topicHint?: string; index: number; headingLevel?: 2 | 3 | 4; extra?: ReactNode }) {
  const meta = useIssueMeta(issue.issue_id, detail)
  const tile = topicTile(meta.topic ?? topicHint)
  const title = displayTitle(issue.title)
  const href = `/issues/${encodeURIComponent(issue.issue_id)}`
  const talk = `/conversation?${new URLSearchParams(meta.county ? { area: meta.county, issue: issue.issue_id } : { issue: issue.issue_id })}`
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
  const style = { ...(tile ? topicStyle(tile) : {}), '--i': index } as CSSProperties
  const Icon = tile?.Icon
  const Heading = (['h2', 'h3', 'h4'] as const)[headingLevel - 2]
  return (
    <article className={`iss-card${tile ? '' : ' is-untopiced'}`} style={style} aria-labelledby={`iss-${issue.issue_id}`}>
      <p className="iss-band">{Icon && <Icon fontSize="small" aria-hidden="true" />}<span>{tile?.label ?? 'Community issue'}</span></p>
      <div className="iss-body">
        <Heading id={`iss-${issue.issue_id}`} className="iss-title"><Link to={href}>{title}</Link></Heading>
        <ul className="iss-meta">
          {meta.area && <li><PlaceOutlinedIcon fontSize="inherit" aria-hidden="true" />{meta.area}</li>}
          {publishedDate(issue.published_at) && <li><CalendarTodayOutlinedIcon fontSize="inherit" aria-hidden="true" />Published {publishedDate(issue.published_at)}</li>}
          {meta.sources !== undefined && <li><DescriptionOutlinedIcon fontSize="inherit" aria-hidden="true" />{meta.moreSources ? `${meta.sources}+ sources` : plural(meta.sources, 'source')}</li>}
          {meta.comments !== undefined && <li><ChatOutlinedIcon fontSize="inherit" aria-hidden="true" />{plural(meta.comments, 'comment')}</li>}
        </ul>
        {extra}
        <div className="iss-actions">
          <Link className="iss-join" to={talk} aria-label={`Join the conversation about ${title}`}><ChatOutlinedIcon fontSize="small" aria-hidden="true" />Join the conversation</Link>
          <Link className="iss-read" to={href} aria-label={`Read more about ${title}`}>Read more<ArrowForwardIcon fontSize="small" aria-hidden="true" /></Link>
        </div>
      </div>
    </article>
  )
}
