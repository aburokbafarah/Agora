import { indianaCounties } from './indianaCounties'

// Presentation of reviewed source codes, not new indicators or transformed values.
export function indicatorLabel(i: { code: string; label: string }) {
  const labels: Record<string, string> = {
    B01003_001: 'Total population', B19013_001: 'Median household income', B25064_001: 'Median monthly gross rent',
    B25070_001: 'Rent compared with household income: all renting households', B25070_002: 'Households spending this share of income on rent: under 10%', B25070_003: 'Households spending this share of income on rent: 10–14.9%', B25070_004: 'Households spending this share of income on rent: 15–19.9%', B25070_005: 'Households spending this share of income on rent: 20–24.9%', B25070_006: 'Households spending this share of income on rent: 25–29.9%', B25070_007: 'Households spending this share of income on rent: 30–34.9%', B25070_008: 'Households spending this share of income on rent: 35–39.9%', B25070_009: 'Households spending this share of income on rent: 40–49.9%', B25070_010: 'Households spending this share of income on rent: 50% or more', B25070_011: 'Households spending this share of income on rent: share not available',
  }
  return labels[i.code] ?? i.label
}
export const unitLabel = (unit: string) => ({ USD_2024: 'USD · 2024', USD_per_month: 'USD/month', renter_occupied_housing_units: 'renter-occupied housing units' })[unit] ?? unit
export function safeSource(url: string) { try { const u = new URL(url); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : undefined } catch { return undefined } }
/** Readable name for any county/tract/state id, with or without the "geo:2020:county:" prefix. Never the raw code. */
export function geographyLabel(geoid: string) {
  return areaName(geoid.replace(/^geo:\d{4}:(?:tract|county|state):/, ''))
}

export function areaPickerLabel(geoid: string) {
  if (!/^18[0-9]{9}$/.test(geoid)) return indianaCounties[geoid] ?? geographyLabel(geoid)
  return 'Area ' + Number(geoid.slice(-6, -2)) + '.' + geoid.slice(-2)
}

// Readable name for a county or tract GEOID, e.g. "Census tract 2.00, St. Joseph County".
export function areaName(geoid: string) {
  const county = indianaCounties[geoid.slice(0, 5)]
  if (/^\d{11}$/.test(geoid)) return `Census tract ${Number(geoid.slice(5, 9))}.${geoid.slice(9)}${county ? `, ${county}` : ''}`
  if (geoid === '18') return 'Indiana'
  return county ?? 'this area'
}

export function focusAreaLabel(geoid: string) {
  if (/^18141[0-9]{6}$/.test(geoid)) return 'the part of St. Joseph County you selected'
  if (geoid === '18141') return 'St. Joseph County'
  return geoid.length === 11 ? 'the local area you selected' : 'the Indiana county you selected'
}

export function focusAreaMap(geoid: string) {
  if (/^18[0-9]{9}$/.test(geoid)) return 'https://censusreporter.org/profiles/14000US' + geoid + '/'
  if (/^18[0-9]{3}$/.test(geoid)) return 'https://censusreporter.org/profiles/05000US' + geoid + '/'
  return undefined
}

export const qualityLabel = (quality: string) => quality === 'exact' ? 'Source point estimate' : quality.replaceAll('_', ' ')
export const estimateLabel = (code: string) => ({ CrdPrv: 'Estimated share of adults (modeled crude prevalence)', acs5_estimate: 'ACS five-year survey estimate' })[code] ?? 'Source estimate'

export const topicLabels = {
  housing: 'Housing',
  health: 'Mental health',
  road_safety: 'Road safety',
}

export type Topic = keyof typeof topicLabels

/** A reference period as years: "2023", or "2020–2024" for multi-year windows. Never ISO dates. */
export function periodLabel(start: string, end: string) {
  const from = start.slice(0, 4), to = end.slice(0, 4)
  return from === to ? to : `${from}–${to}`
}
