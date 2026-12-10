import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Analysis, Measure, MeasureCode, Plan, Source } from '../../api/analytics'
import { topicChoice } from '../../components/topicChoices'
import { safeSource } from '../labels'
import { countyName, formatValue, isTract, MEASURE_PHRASE, MEASURE_TOPIC, placeLabel, strengthWords } from './questions'

type Ok = Extract<Analysis, { status: 'ok' }>

const name = (code: MeasureCode) => MEASURE_PHRASE[code]
const cohortOf = (plan: Plan) => plan.geography === 'county' ? 'Indiana counties' : `census tracts in ${plan.area ? countyName(plan.area) ?? 'the county' : 'the county'}`
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** A county name links to the Issues page filtered by that county (and topic, when the measure has one). */
function Place({ geoid, topic }: { geoid: string; topic?: string }) {
  if (isTract(geoid)) return <>{placeLabel(geoid)}</>
  const params = new URLSearchParams({ area: geoid })
  if (topic) params.set('topic', topic)
  return <Link className="ex-place" to={`/issues?${params}`}>{placeLabel(geoid)}</Link>
}

function Bars({ rows, unit }: { rows: { label: ReactNode; value: number; key: string; muted?: boolean }[]; unit: string }) {
  const max = Math.max(...rows.map(r => r.value), 0) || 1
  return (
    <ul className="ex-bars">
      {rows.map(row => (
        <li key={row.key} className={row.muted ? 'is-muted' : ''}>
          <span className="ex-bar-label">{row.label}</span>
          <span className="ex-bar-track" aria-hidden="true"><span className="ex-bar-fill" style={{ width: `${(row.value / max) * 100}%` }} /></span>
          <span className="ex-bar-value">{formatValue(row.value, unit)}</span>
        </li>
      ))}
    </ul>
  )
}

function Scatter({ points, x, y }: { points: { x: number; y: number; geoid: string }[]; x: Measure; y: Measure }) {
  // Room on the left for y tick values, below for x tick values plus the x-axis label, above for the y-axis label.
  const W = 380, H = 260, L = 52, R = 14, T = 30, B = 46
  const xs = points.map(p => p.x), ys = points.map(p => p.y)
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)], [y0, y1] = [Math.min(...ys), Math.max(...ys)]
  const I = 10 // inset so the lowest and highest points don't sit on the axis lines
  const sx = (v: number) => L + I + ((v - x0) / ((x1 - x0) || 1)) * (W - L - R - 2 * I)
  const sy = (v: number) => H - B - I - ((v - y0) / ((y1 - y0) || 1)) * (H - B - T - 2 * I)
  // Three ticks per axis (lowest, middle, highest value); one tick when every point has the same value.
  const ticks = (lo: number, hi: number) => lo === hi ? [lo] : [lo, (lo + hi) / 2, hi]
  return (
    <figure className="ex-scatter">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Scatter chart of ${points.length} areas: ${name(x.code)} across, ${name(y.code)} up`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} className="ex-axis" />
        <line x1={L} y1={T} x2={L} y2={H - B} className="ex-axis" />
        {ticks(x0, x1).map(v => <g key={`x${v}`} aria-hidden="true"><line x1={sx(v)} y1={H - B} x2={sx(v)} y2={H - B + 4} className="ex-axis" /><text x={sx(v)} y={H - B + 15} textAnchor="middle" className="ex-tick">{formatValue(v, x.unit)}</text></g>)}
        {ticks(y0, y1).map(v => <g key={`y${v}`} aria-hidden="true"><line x1={L - 4} y1={sy(v)} x2={L} y2={sy(v)} className="ex-axis" /><text x={L - 7} y={sy(v) + 3} textAnchor="end" className="ex-tick">{formatValue(v, y.unit)}</text></g>)}
        {points.map(p => <circle key={p.geoid} cx={sx(p.x)} cy={sy(p.y)} r={4} className="ex-dot"><title>{`${placeLabel(p.geoid)}: ${formatValue(p.x, x.unit)}, ${formatValue(p.y, y.unit)}`}</title></circle>)}
        <text x={(L + W - R) / 2} y={H - 8} textAnchor="middle" className="ex-axis-label">{sentence(name(x.code))} →</text>
        <text x={L - 44} y={T - 14} className="ex-axis-label">↑ {sentence(name(y.code))}</text>
      </svg>
    </figure>
  )
}

function sourceLine(source: Source & { namespace?: string; witness: Record<string, unknown> | null }) {
  const start = source.start_date.slice(0, 4), end = source.end_date.slice(0, 4)
  const dataset = ({ CDC_PLACES: 'CDC PLACES', ACS: 'Census ACS 5-year', US_CENSUS: 'U.S. Census' } as Record<string, string>)[source.namespace ?? ''] ?? 'Public data'
  const witnessUrl = typeof source.witness?.source_url === 'string' ? source.witness.source_url : null
  return { href: safeSource(witnessUrl ?? source.definition_url), text: `${sentence(MEASURE_PHRASE[source.code] ?? source.label)} — ${dataset}, ${start === end ? end : `${start}–${end}`}` }
}

/** The plain-language answer and chart for each result kind. */
function Answer({ analysis }: { analysis: Ok }) {
  const { plan, result } = analysis
  const topic = MEASURE_TOPIC[plan.measures[0]]
  const unit = analysis.measure?.unit ?? 'percent'
  const what = name(plan.measures[0])
  const cohort = cohortOf(plan)
  switch (result.kind) {
    case 'comparison': {
      const area = plan.area as string
      const value = Number(result.selected.value), median = Number(result.peer_median)
      const gap = Math.abs(result.gap_from_area_median)
      const side = result.gap_from_area_median > 0 ? 'above' : result.gap_from_area_median < 0 ? 'below' : 'at'
      const gapText = side === 'at' ? 'right at the median' : `${formatValue(gap, unit === 'percent' ? 'number' : unit)}${unit === 'percent' ? ' percentage points' : ''} ${side} the median`
      return <>
        <p className="ex-answer">In <Place geoid={area} topic={topic} />, {what} is <strong>{formatValue(value, unit)}</strong>. The median across {cohort} is {formatValue(median, unit)}, so it&apos;s {gapText}: higher than about {Math.round(result.midrank_percentile)}% of {cohort}.</p>
        <Bars unit={unit} rows={[{ key: 'selected', label: placeLabel(area), value }, { key: 'median', label: `Median of ${cohort}`, value: median, muted: true }]} />
      </>
    }
    case 'ranking':
      return <>
        <p className="ex-answer">The {result.items.length} {cohort} with the {plan.direction} {what}:</p>
        <Bars unit={unit} rows={result.items.map(item => ({ key: item.geoid, label: <Place geoid={item.geoid} topic={topic} />, value: Number(item.value) }))} />
      </>
    case 'correlation': {
      const { strength, direction } = strengthWords(result.r)
      const [x, y] = [result.axes.x, result.axes.y]
      const more = direction === 'positive' ? 'more' : 'less'
      return <>
        <p className="ex-answer">Across {result.paired_areas} {cohort}, {name(x.code)} and {name(y.code)} have a <strong>{strength} {direction}</strong> relationship: places with more {name(x.code)} tend to have {more} {name(y.code)}.</p>
        <p className="ex-stats"><span>{result.paired_areas} {plan.geography === 'county' ? 'counties' : 'tracts'} compared</span><span>Correlation r = {result.r.toFixed(2)}</span></p>
        {result.points.length > 0 && <Scatter x={x} y={y} points={result.points.map(p => ({ geoid: p.geoid, x: Number(p.x), y: Number(p.y) }))} />}
        <p className="ex-causation">Related doesn&apos;t mean one causes the other.</p>
      </>
    }
    case 'summary': {
      const coverage = analysis.coverage && 'usable_areas' in analysis.coverage ? analysis.coverage.usable_areas : null
      return <>
        <p className="ex-answer">Across {coverage ?? 'the'} {cohort}, {what} ranges from {formatValue(result.minimum, unit)} to {formatValue(result.maximum, unit)}. The middle value is <strong>{formatValue(result.median, unit)}</strong>.</p>
        <Bars unit={unit} rows={[{ key: 'min', label: 'Lowest', value: Number(result.minimum), muted: true }, { key: 'median', label: 'Median', value: Number(result.median) }, { key: 'max', label: 'Highest', value: Number(result.maximum), muted: true }]} />
      </>
    }
    case 'total':
      return <p className="ex-answer">The {what} across {cohort} adds up to <strong>{formatValue(result.sum_of_available_population_estimates, 'count')}</strong>{result.complete_reporting_coverage ? '.' : ', but some areas are missing, so this is a partial total.'}</p>
    case 'trend':
      return <>
        <p className="ex-answer">In {placeLabel(plan.area as string)}, {what} changed by <strong>{formatValue(result.absolute_change, result.unit)}</strong> between {result.points[0].end_date.slice(0, 4)} and {result.points[result.points.length - 1].end_date.slice(0, 4)}.</p>
        <Bars unit={result.unit} rows={result.points.map(p => ({ key: p.evidence_id, label: `${p.start_date.slice(0, 4)}–${p.end_date.slice(0, 4)}`, value: Number(p.value) }))} />
      </>
  }
}

/** One answer card: plain-language answer, chart, sources, then the engine's own notes. */
export function ResultCard({ analysis, title }: { analysis: Ok; title?: string }) {
  const topic = topicChoice(MEASURE_TOPIC[analysis.plan.measures[0]] ?? '')
  return (
    <article className={`ex-card ex-result${topic ? ' has-topic' : ''}`} style={topic ? { '--chip': topic.color } as CSSProperties : undefined}>
      {title && <h3 className="ex-card-title">{title}</h3>}
      <Answer analysis={analysis} />
      <p className="ex-sources"><span>Sources:</span> {analysis.sources.map((source, i) => {
        const line = sourceLine(source as Source & { namespace?: string; witness: Record<string, unknown> | null })
        return <span key={source.series_id + i}>{i > 0 && ' · '}<a href={line.href} target="_blank" rel="noopener noreferrer">{line.text}</a></span>
      })}</p>
      <details className="ex-details">
        <summary>How this was calculated</summary>
        <p>{analysis.interpretation}</p>
        <ul>{analysis.caveats.map(caveat => <li key={caveat}>{caveat}</li>)}</ul>
      </details>
    </article>
  )
}
