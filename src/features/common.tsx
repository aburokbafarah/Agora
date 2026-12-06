import type { Evidence, Provenance } from '../api/types'
import { useState } from 'react'
import { api, errorMessage } from '../api/client'
import { estimateLabel, geographyLabel, indicatorLabel, periodLabel, qualityLabel, safeSource, unitLabel } from './labels'
import { formatMeasure } from './numbers'

export function Feedback({ error, loading, retry }: { error?: string; loading?: boolean; retry?: () => void }) {
  return <>{loading && <p role="status">Loading…</p>}{error && <div role="alert" className="feedback error">{error} {retry && <button type="button" onClick={retry}>Try again</button>}</div>}</>
}
/** The value in the site-wide format ("12.3%", "$1,268/month"); censored values keep their threshold. */
export function factValue(row: Evidence) {
  const show = (value: string | null) => value === null ? 'Unknown threshold' : formatMeasure(value, row.unit)
  if (row.quality_status === 'top_coded') return `${show(row.censor_threshold)}+ (top-coded)`
  if (row.quality_status === 'bottom_coded') return `≤ ${show(row.censor_threshold)} (bottom-coded)`
  return row.value === null ? 'Unavailable' : formatMeasure(row.value, row.unit)
}
// Percent and dollar values carry their unit in the number itself; other counts keep a unit label.
const unitInValue = (unit: string) => unit === 'percent' || /usd|dollar/i.test(unit)
function uncertainty(row: Evidence) {
  if (row.moe !== null) return `90% margin of error: ±${formatMeasure(row.moe, row.unit)}`
  if (row.ci_low !== null && row.ci_high !== null) return `95% confidence interval: ${formatMeasure(row.ci_low, row.unit)} – ${formatMeasure(row.ci_high, row.unit)}`
  return `Not numeric / ${row.moe_status.replaceAll('_', ' ')}`
}
/** Where a number comes from: the publisher link, with the exact record details folded away. */
export function SourceTrace({ source }: { source: Provenance }) {
  return <div className="source-trace">
    <p><a href={safeSource(source.source_url)} target="_blank" rel="noopener noreferrer">Publisher source ↗</a></p>
    <details className="technical-details"><summary>Technical details</summary>
      <dl className="facts"><dt>Data download version</dt><dd>{source.version_id}</dd><dt>Original record identifier</dt><dd><code>{source.source_key}</code></dd><dt>Source row</dt><dd>{source.row_ordinal}</dd><dt>File fingerprint (SHA-256)</dt><dd><code>{source.asset_sha256}</code></dd></dl>
    </details>
  </div>
}
export function EvidenceCard({ row, showId = false }: { row: Evidence; showId?: boolean }) {
  const [source, setSource] = useState<Provenance | null>(null); const [error, setError] = useState(''); const [pending, setPending] = useState(false)
  const trace = async () => { setPending(true); setError(''); try { setSource(await api.provenance(row.evidence_id)) } catch (e) { setError(errorMessage(e)) } finally { setPending(false) } }
  return <article className="record-card"><p className="eyebrow">{geographyLabel(row.geoid)}</p><h2>{indicatorLabel(row)}</h2><p className="evidence-value">{factValue(row)}{!unitInValue(row.unit) && <> <span>{unitLabel(row.unit)}</span></>}</p>
    <dl className="facts"><dt>About this number</dt><dd>{qualityLabel(row.quality_status)}</dd><dt>Who or what is counted</dt><dd>{row.universe}</dd><dt>Time period</dt><dd>{periodLabel(row.start_date, row.end_date)}</dd><dt>How it was estimated</dt><dd>{estimateLabel(row.estimate_type)}</dd><dt>How much the estimate may vary</dt><dd>{uncertainty(row)}</dd></dl>
    <button type="button" className="link-button evidence-source-link" onClick={() => void trace()} disabled={pending}>{pending ? 'Loading source…' : source ? 'Refresh source details' : 'Where does this information come from?'}</button><Feedback error={error} />{source && <SourceTrace source={source} />}{showId && <p className="fine-print">Fact ID for citing: <code>{row.evidence_id}</code></p>}</article>
}
