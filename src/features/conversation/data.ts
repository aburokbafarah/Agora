import { api } from '../../api/client'
import type { Comment } from '../../api/types'
import { TOPIC_CHOICES } from '../../components/topicChoices'
import type { Ranked } from '../../pages/ForYou'

// The page combines existing per-issue routes; there is no area-wide comments endpoint.
// For N issues in an area that is 1 ranking request + N issue details + N (or more) comment pages.

export const COMMENT_LIMIT = 2000
// Comments come back ordered by their random id, not by time, so every page is read and sorted here.
// 10 pages of 100 per issue is far above current volumes; it only bounds a runaway loop.
const MAX_COMMENT_PAGES = 10

export type AreaIssue = { issue_id: string; title: string; topic: string | null }
export type LocalComment = Comment & { pending?: boolean }

const TOPIC_IDS: string[] = TOPIC_CHOICES.map(topic => topic.id)

/** Published issues about the area (the same ranking the map card uses), each with its topic. */
export async function loadAreaIssues(area: string, signal: AbortSignal): Promise<AreaIssue[]> {
  const ranking = await api.request<{ items: Ranked[] }>(`/for-you?${new URLSearchParams({ area })}`, { signal })
  const local = ranking.items.filter(issue => issue.area_match)
  return Promise.all(local.map(async issue => {
    const detail = await api.issue(issue.issue_id, signal)
    const topic = detail.categories.map(category => category.category_id).find(id => TOPIC_IDS.includes(id)) ?? null
    return { issue_id: issue.issue_id, title: issue.title, topic }
  }))
}

/** Every visible comment on one issue, newest first. A token adds is_owner. */
export async function loadIssueComments(issueId: string, token: string | null, signal: AbortSignal): Promise<Comment[]> {
  const rows: Comment[] = []
  let after = ''
  for (let page = 0; page < MAX_COMMENT_PAGES; page++) {
    const result = await api.list<Comment>(`/issues/${encodeURIComponent(issueId)}/comments`, { after, limit: 100 }, { token, signal })
    rows.push(...result.items)
    if (!result.next) break
    after = result.next
  }
  return newestFirst(rows)
}

export const newestFirst = <T extends { created_at: string }>(rows: T[]) =>
  [...rows].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))

const units: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]
const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

/** "just now", "5 minutes ago", "2 hours ago", "yesterday", "3 weeks ago". */
export function relativeTime(iso: string, now = Date.now()) {
  const seconds = Math.round((Date.parse(iso) - now) / 1000)
  if (Number.isNaN(seconds)) return ''
  if (Math.abs(seconds) < 60) return 'just now'
  for (const [unit, size] of units) if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  return 'just now'
}
