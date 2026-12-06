/** Ray's additive UI contract. Uses the existing ApiClient.request transport.
 * No separate fetch implementation, credentials, UI component or chart policy.
 */
export const measureCodes = ['HOUSINSECU', 'MHLTH', 'LACKTRPT', 'ACCESS2', 'DIABETES', 'OBESITY',
  'B01003_001', 'B19013_001', 'B25064_001'] as const
export const operations = ['summary', 'ranking', 'comparison', 'total', 'correlation', 'trend'] as const
export type MeasureCode = typeof measureCodes[number]
export type Operation = typeof operations[number]
export type DecimalText = string
export type AnalyticsRequest = { question: string; area?: string | null }
export type Plan = {
  operation: Operation; measures: MeasureCode[]; area: string | null; geography: 'county' | 'tract'
  year: number | null; direction: 'highest' | 'lowest'; limit: number
}
export type Measure = { code: MeasureCode; label: string; unit: string; universe: string }
export type Coverage = {
  input_rows: number; reported_areas: number; expected_areas: number; duplicate_areas: number
  usable_areas: number; missing_areas: number; excluded_reported_areas: number
}
export type PairedCoverage = {
  x: Coverage; y: Coverage; paired_areas: number; x_without_y: number; y_without_x: number
}
export type Observation = {
  evidence_id: string; geoid: string; value: DecimalText; ci_low: DecimalText | null
  ci_high: DecimalText | null; moe: DecimalText | null; moe_status: string; confidence_level: DecimalText
}
export type Pair = {
  geoid: string; x: DecimalText; y: DecimalText; x_evidence_id: string; y_evidence_id: string
  x_ci_low: DecimalText | null; x_ci_high: DecimalText | null
  y_ci_low: DecimalText | null; y_ci_high: DecimalText | null
}
export type TrendPoint = {
  start_date: string; end_date: string; value: DecimalText
  moe: DecimalText | null; moe_status: string; evidence_id: string
}
export type Result =
  | { kind: 'summary'; minimum: DecimalText; median: DecimalText; maximum: DecimalText }
  | { kind: 'total'; sum_of_available_population_estimates: DecimalText; complete_reporting_coverage: boolean }
  | { kind: 'ranking'; items: (Observation & { area_name: string })[]; tie_policy: string }
  | { kind: 'comparison'; selected: Observation; peer_median: DecimalText; gap_from_area_median: number
      gap_unit: string; midrank_percentile: number; below: number; tied_including_selected: number; cohort_includes_selected: true }
  | { kind: 'correlation'; axes: { x: Measure; y: Measure }; method: string; r: number
      paired_areas: number; points: Pair[]; points_returned: number; display_limit_only: boolean }
  | { kind: 'trend'; points: TrendPoint[]; absolute_change: DecimalText; unit: string }
export type Source = Measure & {
  start_date: string; end_date: string; evidence_id?: string; series_id: string; version_id: string
  period_id: string; definition_url: string; input_evidence_ids: string[]
  witness: Record<string, unknown> | null; provenance_route_template: string
}
export type Clarification = {
  status: 'needs_clarification'; code: string; message: string; examples: string[]; plan: null
}
export type Interpretation = Clarification | {
  status: 'ready'; plan: Plan; interpretation: string; message: string; examples: string[]
}
export type Analysis = (Clarification & { result: null }) | {
  status: 'unavailable'; plan: Plan; interpretation: string; code: string; message: string; result: null
} | {
  status: 'ok'; plan: Plan; interpretation: string; message: string; result: Result
  measure?: Measure; coverage?: Coverage | PairedCoverage; sources: Source[]; caveats: string[]
}
export type Capabilities = {
  version: 'curated-descriptive-v2'; measures: { code: MeasureCode; label: string; geographies: ('county' | 'tract')[] }[]
  operations: Operation[]; examples: string[]; max_question_characters: number; max_areas: number
  minimum_peers_or_pairs: number; ranking_limit: [number, number]; scope: string; limitations: string[]
}
export interface AnalyticsTransport {
  request<T>(path: string, access?: { signal?: AbortSignal }, method?: string, body?: unknown): Promise<T>
}
export class AnalyticsContractError extends Error {
  constructor() { super('The analytics response is incomplete or incompatible. Check that the matching backend is deployed.'); this.name = 'AnalyticsContractError' }
}
const record = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const text = (x: unknown): x is string => typeof x === 'string' && x.length > 0
const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every(text)
const integer = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const decimal = (x: unknown): x is DecimalText => typeof x === 'string' && /^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(x) && Number.isFinite(Number(x))
const nullableDecimal = (x: unknown) => x === null || decimal(x)
const geoid = (x: unknown): x is string => typeof x === 'string' && /^18\d{3}(?:\d{6})?$/.test(x)
const date = (x: unknown) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)
const code = (x: unknown): x is MeasureCode => typeof x === 'string' && (measureCodes as readonly string[]).includes(x)
const operation = (x: unknown): x is Operation => typeof x === 'string' && (operations as readonly string[]).includes(x)
function plan(x: unknown): x is Plan {
  return record(x) && operation(x.operation) && Array.isArray(x.measures) && x.measures.every(code)
    && x.measures.length === (x.operation === 'correlation' ? 2 : 1) && new Set(x.measures).size === x.measures.length
    && (x.area === null || geoid(x.area)) && ['county', 'tract'].includes(String(x.geography))
    && (x.year === null || (integer(x.year) && x.year >= 1900 && x.year <= 2099))
    && ['highest', 'lowest'].includes(String(x.direction)) && integer(x.limit) && x.limit >= 1 && x.limit <= 20
}
function measure(x: unknown): x is Measure {
  return record(x) && code(x.code) && text(x.label) && text(x.unit) && text(x.universe)
}
function coverage(x: unknown): x is Coverage {
  if (!record(x) || !['input_rows', 'reported_areas', 'expected_areas', 'duplicate_areas', 'usable_areas', 'missing_areas', 'excluded_reported_areas'].every(k => integer(x[k]))) return false
  const c = x as Coverage
  return c.expected_areas === c.reported_areas + c.missing_areas
    && c.reported_areas === c.usable_areas + c.excluded_reported_areas
    && c.duplicate_areas <= c.excluded_reported_areas && c.input_rows >= c.reported_areas
}
function observation(x: unknown): x is Observation {
  return record(x) && text(x.evidence_id) && geoid(x.geoid) && decimal(x.value)
    && ['ci_low', 'ci_high', 'moe'].every(k => nullableDecimal(x[k])) && text(x.moe_status) && decimal(x.confidence_level)
}
function source(x: unknown): x is Source {
  return record(x) && date(x.start_date) && date(x.end_date)
    && text(x.series_id) && text(x.version_id) && text(x.period_id) && text(x.definition_url)
    && strings(x.input_evidence_ids) && (record(x.witness) || x.witness === null) && text(x.provenance_route_template) && measure(x)
}
function clarification(x: unknown): x is Clarification {
  return record(x) && x.status === 'needs_clarification' && x.plan === null
    && text(x.code) && text(x.message) && strings(x.examples)
}
function result(x: unknown): x is Result {
  if (!record(x)) return false
  switch (x.kind) {
    case 'summary': return decimal(x.minimum) && decimal(x.median) && decimal(x.maximum)
    case 'total': return decimal(x.sum_of_available_population_estimates) && typeof x.complete_reporting_coverage === 'boolean'
    case 'ranking': return Array.isArray(x.items) && x.items.length <= 20 && x.items.every(r => record(r) && text(r.area_name) && observation(r)) && text(x.tie_policy)
    case 'comparison': return observation(x.selected) && decimal(x.peer_median) && finite(x.gap_from_area_median)
      && text(x.gap_unit) && finite(x.midrank_percentile) && x.midrank_percentile >= 0 && x.midrank_percentile <= 100
      && integer(x.below) && integer(x.tied_including_selected) && x.tied_including_selected >= 1 && x.cohort_includes_selected === true
    case 'correlation': return record(x.axes) && measure(x.axes.x) && measure(x.axes.y) && text(x.method)
      && finite(x.r) && x.r >= -1 && x.r <= 1 && integer(x.paired_areas) && x.paired_areas >= 5 && x.paired_areas <= 2000
      && Array.isArray(x.points) && x.points.length <= 100 && x.points.length <= x.paired_areas
      && x.points_returned === x.points.length && x.display_limit_only === (x.paired_areas > x.points.length)
      && x.points.every(r => record(r) && geoid(r.geoid) && decimal(r.x) && decimal(r.y)
        && text(r.x_evidence_id) && text(r.y_evidence_id) && ['x_ci_low', 'x_ci_high', 'y_ci_low', 'y_ci_high'].every(k => nullableDecimal(r[k])))
    case 'trend': return Array.isArray(x.points) && x.points.length >= 2 && x.points.every(r => record(r)
      && date(r.start_date) && date(r.end_date) && decimal(r.value) && nullableDecimal(r.moe) && text(r.moe_status) && text(r.evidence_id))
      && decimal(x.absolute_change) && text(x.unit)
    default: return false
  }
}
export function decodeInterpretation(x: unknown): Interpretation {
  if (clarification(x)) return x
  if (record(x) && x.status === 'ready' && plan(x.plan) && text(x.interpretation) && text(x.message) && strings(x.examples)) return x as Interpretation
  throw new AnalyticsContractError()
}
export function decodeAnalysis(x: unknown): Analysis {
  if (record(x) && x.result === null && clarification(x)) return x as Analysis
  if (!record(x) || !plan(x.plan) || !text(x.interpretation) || !text(x.message)) throw new AnalyticsContractError()
  if (x.status === 'unavailable' && text(x.code) && x.result === null) return x as Analysis
  if (x.status !== 'ok' || !result(x.result) || x.result.kind !== x.plan.operation
      || !Array.isArray(x.sources) || !x.sources.length || !x.sources.every(source) || !strings(x.caveats)) throw new AnalyticsContractError()
  if (x.result.kind === 'correlation') {
    if (!record(x.coverage) || !coverage(x.coverage.x) || !coverage(x.coverage.y)
        || x.coverage.paired_areas !== x.result.paired_areas || !integer(x.coverage.x_without_y) || !integer(x.coverage.y_without_x)
        || x.coverage.x_without_y + x.result.paired_areas !== x.coverage.x.usable_areas
        || x.coverage.y_without_x + x.result.paired_areas !== x.coverage.y.usable_areas
        || x.sources.length !== 2 || x.result.axes.x.code !== x.plan.measures[0]
        || x.result.axes.y.code !== x.plan.measures[1]) throw new AnalyticsContractError()
  } else if (!measure(x.measure) || x.measure.code !== x.plan.measures[0]
      || (x.result.kind !== 'trend' && !coverage(x.coverage))) throw new AnalyticsContractError()
  return x as Analysis
}
export function analyticsClient(transport: AnalyticsTransport) {
  return {
    async capabilities(signal?: AbortSignal): Promise<Capabilities> {
      const x = await transport.request<unknown>('/analytics/capabilities', { signal })
      if (!record(x) || x.version !== 'curated-descriptive-v2' || !Array.isArray(x.measures)
          || !x.measures.every(m => record(m) && code(m.code) && text(m.label) && Array.isArray(m.geographies)
            && m.geographies.length > 0 && m.geographies.every(g => g === 'county' || g === 'tract'))
          || !Array.isArray(x.operations) || !x.operations.every(operation) || !strings(x.examples)
          || !integer(x.max_question_characters) || !integer(x.max_areas) || !integer(x.minimum_peers_or_pairs)
          || !Array.isArray(x.ranking_limit) || x.ranking_limit.length !== 2 || !x.ranking_limit.every(integer)
          || !text(x.scope) || !strings(x.limitations)) throw new AnalyticsContractError()
      return x as Capabilities
    },
    async interpret(input: AnalyticsRequest, signal?: AbortSignal): Promise<Interpretation> {
      return decodeInterpretation(await transport.request<unknown>('/analytics/interpret', { signal }, 'POST', input))
    },
    async query(input: AnalyticsRequest, signal?: AbortSignal): Promise<Analysis> {
      return decodeAnalysis(await transport.request<unknown>('/analytics/query', { signal }, 'POST', input))
    },
  }
}
