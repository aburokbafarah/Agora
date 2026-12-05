// National figures for the homepage "The bigger picture" cards. Static content: edit here to update.
//
// value      what the card shows. Leading digits count up; any words after them (e.g. "million") stay still.
// label      the sentence under the number.
// sourceName publisher and report, shown as the source link.
// sourceUrl  the page the figure comes from (opens in a new tab).
// dataYear   the year the figure describes.
// lastChecked the date someone confirmed the figure on the source page (YYYY-MM-DD), or null if not yet confirmed.

export type NationalStat = {
  topic: 'housing' | 'health' | 'road_safety'
  value: string
  label: string
  sourceName: string
  sourceUrl: string
  dataYear: number
  lastChecked: string | null
}

export const NATIONAL_STATS: readonly NationalStat[] = [
  {
    topic: 'housing',
    value: '22.7 million',
    label: 'renter households spent more than 30% of their income on housing',
    sourceName: "Harvard Joint Center for Housing Studies, State of the Nation's Housing 2026",
    sourceUrl: 'https://www.jchs.harvard.edu/state-nations-housing-2026',
    dataYear: 2024,
    // Supplied 2026-12-05; the page refused automated checks, so not yet confirmed against it.
    lastChecked: null,
  },
  {
    topic: 'health',
    value: '26.7 million',
    label: 'people had no health insurance for all of 2025',
    sourceName: 'U.S. Census Bureau, Health Insurance Coverage in the United States: 2025',
    sourceUrl: 'https://www.census.gov/library/publications/2026/demo/p60-291.html',
    dataYear: 2025,
    // Page: "In 2025, 26.7 million people (7.9 percent) were uninsured for the entire year".
    lastChecked: '2026-12-05',
  },
  {
    topic: 'road_safety',
    value: '39,254',
    label: 'people died in traffic crashes in the U.S. in 2024',
    sourceName: 'NHTSA, Fatality Analysis Reporting System',
    sourceUrl: 'https://www.nhtsa.gov/press-releases/traffic-deaths-2025-early-estimates-2024-annual',
    dataYear: 2024,
    // Supplied 2026-12-05; the page refused automated checks, so not yet confirmed against it.
    lastChecked: null,
  },
]

/** Splits "22.7 million" into the number that counts up (22.7, 1 decimal) and the words that stay ("million"). */
export function splitStatValue(value: string) {
  const match = /^([\d,]+(?:\.(\d+))?)\s*(.*)$/.exec(value.trim())
  if (!match) return null
  return { number: Number(match[1].replace(/,/g, '')), decimals: match[2]?.length ?? 0, words: match[3] }
}
