import type { Analysis, MeasureCode } from '../../api/analytics'
import { indianaCounties } from '../indianaCounties'
import { areaName } from '../labels'

// Wording that Ray's rule-based interpreter (backend/analytics/interpret.py) understands. Each phrase
// below was checked against it; keep them in step if the interpreter's vocabulary changes.

/** Example questions that work with the loaded data (Indiana counties, latest CDC release). */
export const EXAMPLES = [
  'Compare housing insecurity in St. Joseph County with other Indiana counties',
  'Which 5 Indiana counties have the highest uninsured rate?',
  'Is housing insecurity correlated with frequent mental distress across Indiana counties?',
]

/** How the page names each measure, and the phrase the interpreter accepts for it. */
export const MEASURE_PHRASE: Record<MeasureCode, string> = {
  HOUSINSECU: 'housing insecurity',
  MHLTH: 'frequent mental distress',
  LACKTRPT: 'lack of reliable transportation',
  ACCESS2: 'uninsured rate',
  DIABETES: 'diagnosed diabetes',
  OBESITY: 'obesity',
  B01003_001: 'population',
  B19013_001: 'median household income',
  B25064_001: 'median gross rent',
}

/** The site topic a measure belongs to, for topic colors and Issues-page links. */
export const MEASURE_TOPIC: Partial<Record<MeasureCode, 'housing' | 'health'>> = {
  HOUSINSECU: 'housing', B25064_001: 'housing',
  MHLTH: 'health', ACCESS2: 'health', DIABETES: 'health', OBESITY: 'health',
}

// Topic → the measure used when a page links here with ?topic=. Road safety has no engine measure.
const TOPIC_MEASURE: Record<string, MeasureCode | undefined> = { housing: 'HOUSINSECU', health: 'MHLTH' }

export const AREA = /^18\d{3}(\d{6})?$/
export const isTract = (area: string) => area.length === 11
export const countyName = (geoid: string) => indianaCounties[geoid.slice(0, 5)]

/** A readable place name for any Indiana county or tract id; never the raw code. */
export function placeLabel(geoid: string) {
  if (isTract(geoid)) return areaName(geoid)
  return indianaCounties[geoid] ?? 'this county'
}

/** Whether the explore page can build a question for this topic (used to show "Explore this data" links). */
export const topicSupported = (topic: string | null | undefined) => !!topic && !!TOPIC_MEASURE[topic]

/** /explore?topic=&area= for a page link; null when the topic has no engine measure. */
export function exploreLink(topic: string | null | undefined, area?: string | null) {
  if (!topicSupported(topic)) return null
  const params = new URLSearchParams({ topic: topic as string })
  if (area && AREA.test(area)) params.set('area', area)
  return `/explore?${params}`
}

/**
 * The question placed in the box for ?topic=&area=. A county is named in the question; a tract is sent
 * as the separate area value, so the question never shows a tract code.
 */
export function prefillQuestion(topic: string | null, area: string | null): string {
  const code = topic ? TOPIC_MEASURE[topic] : undefined
  if (!code) return ''
  const phrase = MEASURE_PHRASE[code]
  if (area && isTract(area)) return `Compare ${phrase} with other tracts`
  if (area && countyName(area)) return `Compare ${phrase} in ${countyName(area)} with other Indiana counties`
  return `Which 5 Indiana counties have the highest ${phrase}?`
}

// Measure words in a question, longest first (mirrors the interpreter's aliases), for the trend fallback.
const ALIASES: [string, MeasureCode][] = ([
  ['housing insecurity', 'HOUSINSECU'], ['housing', 'HOUSINSECU'],
  ['frequent mental distress', 'MHLTH'], ['mental distress', 'MHLTH'], ['mental health', 'MHLTH'],
  ['lack of reliable transportation', 'LACKTRPT'], ['transportation', 'LACKTRPT'],
  ['lack of health insurance', 'ACCESS2'], ['uninsured rate', 'ACCESS2'], ['uninsured', 'ACCESS2'],
  ['diagnosed diabetes', 'DIABETES'], ['diabetes', 'DIABETES'], ['obesity', 'OBESITY'],
  ['median household income', 'B19013_001'], ['median income', 'B19013_001'], ['income', 'B19013_001'],
  ['median gross rent', 'B25064_001'], ['median rent', 'B25064_001'], ['rent', 'B25064_001'],
  ['population', 'B01003_001'],
] as [string, MeasureCode][]).sort((a, b) => b[0].length - a[0].length)

function measureIn(question: string): MeasureCode | null {
  const text = question.toLowerCase()
  return ALIASES.find(([alias]) => new RegExp(`(^|[^a-z])${alias}([^a-z]|$)`).test(text))?.[1] ?? null
}

function countyIn(question: string): string | null {
  const text = question.toLowerCase().replace(/saint\s+joseph/g, 'st. joseph').replace(/st\s+joseph/g, 'st. joseph')
  return Object.entries(indianaCounties).find(([, name]) => text.includes(name.toLowerCase()))?.[0] ?? null
}

/** Trends the engine cannot report: CDC measures (one snapshot) or a single loaded ACS window. */
export function isTrendUnavailable(analysis: Analysis) {
  if (analysis.status === 'needs_clarification') return ['cdc_trend_not_supported', 'trend_year_filter'].includes(analysis.code)
  return analysis.status === 'unavailable' && analysis.plan.operation === 'trend'
}

/**
 * A question the engine CAN answer instead of a trend: how the place compares across counties (or tracts),
 * or the top counties when no place was named. Null when nothing sensible applies.
 */
export function trendAlternative(question: string, area: string | null, analysis: Analysis): { question: string; area: string | null } | null {
  const plan = analysis.status === 'needs_clarification' ? null : analysis.plan
  const code = plan?.measures[0] ?? measureIn(question)
  if (!code) return null
  const place = plan?.area ?? countyIn(question) ?? area
  const phrase = MEASURE_PHRASE[code]
  const census = code.startsWith('B')
  if (place && isTract(place)) return { question: `Compare ${phrase} with other tracts`, area: place }
  if (census) return null // Census measures are loaded for tracts only.
  if (place && countyName(place)) return { question: `Compare ${phrase} in ${countyName(place)} with other Indiana counties`, area: null }
  return { question: `Which 5 Indiana counties have the highest ${phrase}?`, area: null }
}

/** Pearson r in plain words. */
export function strengthWords(r: number) {
  const size = Math.abs(r)
  const strength = size < 0.3 ? 'weak' : size < 0.6 ? 'moderate' : 'strong'
  return { strength, direction: r >= 0 ? 'positive' : 'negative' }
}

/** Value with its unit: 12.3%, $54,000, 1,234. */
export function formatValue(value: string | number, unit: string) {
  const n = Number(value)
  if (!Number.isFinite(n)) return String(value)
  if (unit === 'percent') return `${Number(n.toFixed(1))}%`
  if (/dollar|usd/i.test(unit)) return `$${Math.round(n).toLocaleString('en-US')}`
  return Number.isInteger(n) ? n.toLocaleString('en-US') : Number(n.toFixed(1)).toLocaleString('en-US')
}
