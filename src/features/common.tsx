import type { Evidence, Provenance } from '../api/types'
import { useState } from 'react'
import { api, errorMessage } from '../api/client'
import { estimateLabel, geographyLabel, indicatorLabel, qualityLabel, safeSource, unitLabel } from './labels'

export function Feedback({ error, loading, retry }: { error?: string; loading?: boolean; retry?: () => void }) {
  return <>{loading && <p role="status">Loading…</p>}{error && <div role="alert" className="feedback error">{error} {retry && <button type="button" onClick={retry}>Try again</button>}</div>}</>
}
export function factValue(row: Evidence) {
  if (row.quality_status === 'top_coded') return `${row.censor_threshold ?? 'Unknown threshold'}+ (top-coded)`
  if (row.quality_status === 'bottom_coded') return `≤ ${row.censor_threshold ?? 'Unknown threshold'} (bottom-coded)`
  return row.value === null ? 'Unavailable' : row.value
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
  return <article className="record-card"><p className="eyebrow">{geographyLabel(row.geoid)}</p><h2>{indicatorLabel(row)}</h2><p className="evidence-value">{factValue(row)} <span>{unitLabel(row.unit)}</span></p>
    <dl className="facts"><dt>About this number</dt><dd>{qualityLabel(row.quality_status)}</dd><dt>Who or what is counted</dt><dd>{row.universe}</dd><dt>Time period</dt><dd>{row.start_date} – {row.end_date}</dd><dt>How it was estimated</dt><dd>{estimateLabel(row.estimate_type)} ({row.estimate_type})</dd><dt>How much the estimate may vary</dt><dd>{row.moe !== null ? `90% margin of error: ±${row.moe}` : row.ci_low !== null && row.ci_high !== null ? `95% confidence interval: ${row.ci_low} – ${row.ci_high}` : `Not numeric / ${row.moe_status.replaceAll('_', ' ')}`}</dd></dl>
    <p className="fine-print">The margin of error or confidence interval describes uncertainty in the estimate; it is not a count of people. A source point estimate is the published central value, not a claim of error-free measurement. Read it with its uncertainty and limitations.</p>
    <button type="button" onClick={() => void trace()} disabled={pending}>{pending ? 'Loading source…' : source ? 'Refresh source details' : 'Where does this information come from?'}</button><Feedback error={error} />{source && <SourceTrace source={source} />}{showId && <p className="fine-print">Fact ID for citing: <code>{row.evidence_id}</code></p>}</article>
}
