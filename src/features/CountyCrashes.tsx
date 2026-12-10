import { useEffect, useState } from 'react'
import { api, errorMessage } from '../api/client'
import type { CrashSummary } from '../api/types'
import { Feedback } from './common'
import { geographyLabel } from './labels'
export function CountyCrashes({ county }: { county: string }) {
  const [record, setRecord] = useState<{ county: string; items?: CrashSummary[]; error?: string }>({ county: '' }); const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const c = new AbortController()
    void api.fars(county, c.signal).then(r => { if (!c.signal.aborted) setRecord({ county, items: r.items }) }).catch(e => { if (!c.signal.aborted) setRecord({ county, error: errorMessage(e) }) })
    return () => c.abort()
  }, [county, attempt])
  const current = record.county === county ? record : { county }
  return <section className="definition-panel" aria-label="County fatal-crash evidence"><h2>Fatal traffic crashes</h2><p>Crashes in this county where someone died, recorded by the national Fatality Analysis Reporting System (FARS). These counts describe the whole county, separately from the small-area estimates.</p><Feedback error={current.error} loading={!current.items && !current.error} retry={() => setAttempt(v => v + 1)} />
    {current.items?.map(row => <div key={row.version_id}><p><strong>{row.crash_year}: {row.crashes} crashes · {row.fatalities} people killed</strong></p><p className="fine-print">{geographyLabel(row.county_geoid)}, NHTSA FARS {row.crash_year}</p></div>)}
    {current.items?.length === 0 && <p>No loaded FARS records were returned for this county.</p>}
    <p className="fine-print">Fatal motor-vehicle traffic crashes only, not all crashes, injuries or near misses. These totals do not account for how many people drive or how far they travel, so they do not measure your individual risk. Unknown crash times remain unknown.</p><a href="https://www.nhtsa.gov/research-data/fatality-analysis-reporting-system-fars" target="_blank" rel="noopener noreferrer">NHTSA FARS source and scope ↗</a></section>
}
