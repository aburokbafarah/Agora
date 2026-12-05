import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar'
import FavoriteIcon from '@mui/icons-material/Favorite'
import HomeIcon from '@mui/icons-material/Home'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { NATIONAL_STATS, splitStatValue, type NationalStat } from '../../content/nationalStats'
import { useCountUp } from '../../hooks/useCountUp'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useSeenOnce } from '../../hooks/useSeenOnce'

const ICONS = { housing: HomeIcon, health: FavoriteIcon, road_safety: DirectionsCarIcon }

/** The number part counts up; words such as "million" stay still. Screen readers get the full value once. */
function StatValue({ value, start, instant }: { value: string; start: boolean; instant: boolean }) {
  const parts = splitStatValue(value)
  const shown = useCountUp(parts?.number ?? null, start, instant)
  if (!parts) return <p className="topic-card-number">{value}</p>
  const number = shown.toLocaleString('en-US', { minimumFractionDigits: parts.decimals, maximumFractionDigits: parts.decimals })
  return (
    <p className="topic-card-number">
      <span className="visually-hidden">{value}</span>
      <span aria-hidden="true">{number}{parts.words && <span className="national-card-words"> {parts.words}</span>}</span>
    </p>
  )
}

function NationalCard({ stat, index, start, instant }: { stat: NationalStat; index: number; start: boolean; instant: boolean }) {
  const Icon = ICONS[stat.topic]
  const titleId = `national-${stat.topic}`
  return (
    <li style={{ '--topic-delay': `${index * 100}ms` } as CSSProperties}>
      <article className="topic-card national-card" data-topic={stat.topic} aria-labelledby={titleId}>
        <Icon className="topic-card-icon" aria-hidden="true" />
        <div id={titleId}>
          <StatValue value={stat.value} start={start} instant={instant} />
          <p className="topic-card-line">{stat.label}</p>
        </div>
        <a className="topic-card-source" href={stat.sourceUrl} target="_blank" rel="noopener noreferrer">
          Source: {stat.sourceName} ({stat.dataYear} data)<span className="visually-hidden"> (opens in a new tab)</span>
        </a>
        <Link className="topic-card-footer" to={`/issues?topic=${stat.topic}`}>
          <span>See Indiana issues</span>
          <ArrowForwardIcon className="topic-card-arrow" fontSize="small" aria-hidden="true" />
        </Link>
      </article>
    </li>
  )
}

/** "The bigger picture": national figures from src/content/nationalStats.ts, each linking to the Indiana issues on that topic. */
export function NationalStats() {
  const reducedMotion = useReducedMotion()
  const [ref, seen] = useSeenOnce<HTMLUListElement>()
  const animate = !reducedMotion && typeof IntersectionObserver !== 'undefined'
  return (
    <section className="trees-section" aria-labelledby="bigger-picture-title">
      <h2 id="bigger-picture-title">These aren&apos;t just local problems.</h2>
      <p className="topics-subheading">Across the U.S., millions face the same issues Agora tracks.</p>
      <ul ref={ref} className={`topic-cards${animate ? ' will-animate' : ''}${seen ? ' is-visible' : ''}`}>
        {NATIONAL_STATS.map((stat, index) => <NationalCard key={stat.topic} stat={stat} index={index} start={seen} instant={reducedMotion} />)}
      </ul>
      <div className="trees-section-actions">
        <Link className="trees-outline-button" to="/issues">Explore all issues →</Link>
      </div>
    </section>
  )
}
