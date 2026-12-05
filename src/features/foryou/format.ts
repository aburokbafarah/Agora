import { indianaCounties } from '../indianaCounties'
import { areaName } from '../labels'

// Shared wording for the For You page: names instead of codes, "X in 100 adults", years not dates.

/** 12 -> "12", 18.6 -> "18.6" (at most one decimal, no trailing ".0"). */
export const num = (value: number | string) => String(Number(Number(value).toFixed(1)))
export const per100 = (value: number | string) => `${num(value)} in 100 adults`

/** "St. Joseph County", or "Census tract 1.00, St. Joseph County" for a smaller area. */
export const placeName = (geoid: string) => areaName(geoid)
export const countyOf = (geoid: string) => indianaCounties[geoid.slice(0, 5)] ?? 'your county'
export const isTract = (geoid: string) => /^\d{11}$/.test(geoid)

/** Turns a geography id like "geo:2020:tract:18141000100" into a readable place name. */
export const placeFromGeographyId = (id: string) => placeName(id.split(':').pop() ?? id)

/** Measures shown for each followed topic (the existing comparison measures). */
export const TOPIC_MEASURE: Record<string, string | undefined> = { housing: 'HOUSINSECU', health: 'MHLTH' }
