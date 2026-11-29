import { safeSource, unitLabel, estimateLabel, geographyLabel } from './labels'

export type Result = {
  universe: string
  estimate_type: string
  definition_vintage: string
  version_id: string
  value: string | null
  label: string
  unit: string
  start_date: string
  end_date: string
  geo_type: 'tract' | 'county'
  parent: string | null
  usable_records: number
  total_records: number
  minimum: string | null
  maximum: string | null
  peer_median?: number | null
  midrank_percentile: string | null
  ci_low: string | null
  ci_high: string | null
  confidence_level: string
  moe: string | null
  geoid: string
  source: { source_url: string }
}

export function AreaComparison({ result }: { result: Result }) {
  const peers = result.geo_type === 'tract' ? 'other tracts in the same county' : 'other counties in Indiana'
  const unit = unitLabel(result.unit)
  const percentile = result.midrank_percentile === null ? null : Number(result.midrank_percentile)
  const delta = result.peer_median == null || result.value === null || result.unit !== 'percent'
    ? null : Math.round((Number(result.value) - result.peer_median) * 10) / 10
  const interval = result.ci_low !== null && result.ci_high !== null
    ? Number(result.confidence_level) * 100 + '% confidence interval: ' + Number(result.ci_low) + '–' + Number(result.ci_high) + '.'
    : result.moe !== null ? 'Margin of error: ±' + Number(result.moe) + '.' : 'The source does not provide a numeric uncertainty interval.'
  return <article className="record-card">
    <h2>{result.label}</h2>
    <p>How common is this in the selected {result.geo_type} compared with {peers}?</p>
    <p>Each modeled estimate describes the adult population in the selected area.</p>
    <p className="evidence-value">Area {result.geoid}: {result.value === null ? 'Unavailable' : Number(result.value)} {unit}. Period {result.start_date} to {result.end_date}.</p>
    <p>{interval} Uncertainty can change the ordering of areas.</p>
    {percentile !== null && <>
      {result.peer_median != null && <p>Median among comparable areas {Number(result.peer_median).toFixed(1)} {unit}.</p>}
      {delta !== null && <p>{delta === 0 ? 'The area’s estimate is close to the median.' : 'The area’s estimate is ' + Math.abs(delta).toFixed(1) + ' percentage points ' + (delta > 0 ? 'above' : 'below') + ' the median.'}</p>}
      <meter className="area-percentile" min={0} max={100} value={percentile} aria-label="Area percentile among comparable areas" />
      <p>Area percentile: {percentile.toFixed(1)}. This describes how high the area’s value is among eligible areas, using half of equal values in its position.</p>
    </>}
    <details>
      <summary>Population, comparison group and data release</summary>
      <p>Population: {result.universe}. Estimate method: {estimateLabel(result.estimate_type)}. Boundary vintage: {result.definition_vintage}. Source release: {result.version_id}.</p>
      <p>Comparison: {result.geo_type} areas with the same parent ({result.parent ? geographyLabel(result.parent) : 'statewide'}), boundary vintage, source release, measure, unit, population and period. {result.usable_records} usable of {result.total_records} records.
        {result.minimum != null && result.maximum != null && <> Range {result.minimum}–{result.maximum} {unit}.</>}
      </p>
    </details>
    <a href={safeSource(result.source.source_url)}>Source for selected observation</a>
  </article>
}
