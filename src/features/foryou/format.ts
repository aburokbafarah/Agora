import { indianaCounties } from '../indianaCounties'
import { areaName } from '../labels'
import { formatNumber, formatPercent } from '../numbers'

// Shared wording for the For You page: names instead of codes, percentages ("12%"), years not dates.

/** 12 -> "12", 18.6 -> "18.6" (the site-wide format in ../numbers). */
export const num = formatNumber
/** 12 -> "12%", 18.6 -> "18.6%". */
export const pct = formatPercent

/** "St. Joseph County", or "Census tract 1.00, St. Joseph County" for a smaller area. */
export const placeName = (geoid: string) => areaName(geoid)
export const countyOf = (geoid: string) => indianaCounties[geoid.slice(0, 5)] ?? 'your county'
export const isTract = (geoid: string) => /^\d{11}$/.test(geoid)

/** Turns a geography id like "geo:2020:tract:18141000100" into a readable place name. */
export const placeFromGeographyId = (id: string) => placeName(id.split(':').pop() ?? id)

/** Measures shown for each followed topic (the existing comparison measures). */
export const TOPIC_MEASURE: Record<string, string | undefined> = { housing: 'HOUSINSECU', health: 'MHLTH' }
