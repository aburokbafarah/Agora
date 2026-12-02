import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar'
import FavoriteIcon from '@mui/icons-material/Favorite'
import HomeIcon from '@mui/icons-material/Home'
import { Skeleton } from '@mui/material'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { topics, topicSearchPath, type Topic } from './topics'

// The pilot area the headline figures describe. Change it here; nothing else names it.
const FIGURE_AREA = { geoid: '18141', name: 'St. Joseph County' }

/** One real figure from the API, with the words and source shown under it. */
export type Figure = { value: number; decimals: number; suffix: string; line: string; source: string }
type FigureLoader = (signal: AbortSignal) => Promise<Figure | null>

// Show at most one decimal place, as CDC PLACES publishes them (12.0%).
const decimalsOf = (value: string) => Math.min(1, value.split('.')[1]?.length ?? 0)

// A county-wide CDC PLACES estimate. The evidence API also returns the county's tracts, so keep only the county row.
const placesFigure = (code: string, line: string): FigureLoader => async signal => {
  let after = ''
  for (;;) {
    const page = await api.evidence(FIGURE_AREA.geoid, code, after, signal, 100)
    const row = page.items.find(item => item.geoid === FIGURE_AREA.geoid)
    if (row) return row.value === null ? null : { value: Number(row.value), decimals: decimalsOf(row.value), suffix: row.unit === 'percent' ? '%' : '', line, source: `Source: CDC PLACES, ${row.start_date.slice(0, 4)} estimate` }
    if (!page.next) return null
    after = page.next
  }
}

// People killed in fatal crashes in the latest year NHTSA FARS has for the county.
const crashFigure: FigureLoader = async signal => {
  const { items } = await api.fars(FIGURE_AREA.geoid, signal)
  const latest = items.reduce<(typeof items)[number] | null>((best, row) => !best || row.crash_year > best.crash_year ? row : best, null)
  if (!latest) return null
  return { value: latest.fatalities, decimals: 0, suffix: '', line: `${latest.fatalities === 1 ? 'person' : 'people'} died in traffic crashes in ${FIGURE_AREA.name} in ${latest.crash_year}`, source: `Source: NHTSA FARS, ${latest.crash_year}` }
}

const cards: Record<Topic['category'], { Icon: typeof HomeIcon; figure: FigureLoader }> = {
  housing: { Icon: HomeIcon, figure: placesFigure('HOUSINSECU', `of adults in ${FIGURE_AREA.name} couldn't pay their rent, mortgage or a utility bill in the past year`) },
  health: { Icon: FavoriteIcon, figure: placesFigure('ACCESS2', `of adults aged 18–64 in ${FIGURE_AREA.name} have no health insurance`) },
  road_safety: { Icon: DirectionsCarIcon, figure: crashFigure },
}

const format = (value: number, figure: Figure) => value.toFixed(figure.decimals) + figure.suffix
const issueCountText = (count: number) => count === 0 ? 'No issues yet' : `${count} ${count === 1 ? 'issue' : 'issues'}`

/** Becomes true once the element has scrolled into view, then stays true. True at once where IntersectionObserver is missing. */
function useSeenOnce<T extends Element>() {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const element = ref.current
    if (seen || !element) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setSeen(true); observer.disconnect() }
    }, { threshold: 0.25 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [seen])
  return [ref, seen] as const
}

const COUNT_MS = 800
/** Counts from 0 to the target with an ease-out curve once started. */
function useCountUp(target: number | null, start: boolean, instant: boolean) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (target === null || !start || instant) return
    let frame = 0
    const began = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - began) / COUNT_MS)
      setShown(target * (1 - (1 - progress) ** 3))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, start, instant])
  return instant ? target ?? 0 : shown
}

type CardData = { figure?: Figure | null; count?: number | null }

function TopicCard({ topic, data, index }: { topic: Topic; data: CardData; index: number }) {
  const { Icon } = cards[topic.category]
  const reducedMotion = useReducedMotion()
  const [ref, seen] = useSeenOnce<HTMLAnchorElement>()
  const figure = data.figure
  const shown = useCountUp(figure ? figure.value : null, seen, reducedMotion)
  const footer = data.count == null ? topic.name : `${topic.name} · ${issueCountText(data.count)}`
  // The link's name holds the final figure, so screen readers never hear the count-up.
  const label = [figure ? `${format(figure.value, figure)} ${figure.line}.` : '', figure?.source ?? '', footer].filter(Boolean).join(' ')

  return (
    <li style={{ '--topic-delay': `${index * 100}ms` } as CSSProperties}>
      <Link ref={ref} className="topic-card" data-topic={topic.category} to={topicSearchPath(topic)} aria-label={label}>
        <Icon className="topic-card-icon" aria-hidden="true" />
        {figure === undefined
          ? <><Skeleton className="topic-card-skeleton" variant="text" width="45%" height={64} /><Skeleton variant="text" width="90%" /><Skeleton variant="text" width="70%" /></>
          : figure
            ? <>
                <span className="topic-card-number">{format(shown, figure)}</span>
                <span className="topic-card-line">{figure.line}</span>
                <span className="topic-card-source">{figure.source}</span>
              </>
            : <span className="topic-card-line">{topic.detail}</span>}
        <span className="topic-card-footer">
          <span>{footer}</span>
          <ArrowForwardIcon className="topic-card-arrow" fontSize="small" aria-hidden="true" />
        </span>
      </Link>
    </li>
  )
}

/** Three topic cards, each led by one real figure for the pilot county and linking to that topic's issues. */
export function TopicCards() {
  const [data, setData] = useState<Partial<Record<Topic['category'], CardData>>>({})
  const reducedMotion = useReducedMotion()
  const [ref, seen] = useSeenOnce<HTMLUListElement>()
  const animate = !reducedMotion && typeof IntersectionObserver !== 'undefined'

  useEffect(() => {
    const controller = new AbortController()
    const update = (category: Topic['category'], change: CardData) => {
      if (!controller.signal.aborted) setData(current => ({ ...current, [category]: { ...current[category], ...change } }))
    }
    for (const topic of topics) {
      // A failed request leaves the card without that part; the card never shows an error.
      cards[topic.category].figure(controller.signal).then(figure => update(topic.category, { figure }), () => update(topic.category, { figure: null }))
      api.issueCount(topic.category, controller.signal).then(count => update(topic.category, { count }), () => update(topic.category, { count: null }))
    }
    return () => controller.abort()
  }, [])

  return (
    <ul ref={ref} className={`topic-cards${animate ? ' will-animate' : ''}${seen ? ' is-visible' : ''}`}>
      {topics.map((topic, index) => <TopicCard key={topic.category} topic={topic} data={data[topic.category] ?? {}} index={index} />)}
    </ul>
  )
}
