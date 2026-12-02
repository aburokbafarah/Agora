// ZIP code and location -> Indiana county, entirely in the browser. Both data files are bundled
// locally (no external geocoding) and loaded only when first needed.
import { indianaCounties } from '../indianaCounties'

/** The one state Agora covers today (state FIPS). */
export const LIVE_STATE = '18'

/** A county (5-digit FIPS, the backend's area key) with the share of the ZIP's land area in it. */
export type CountyMatch = { county: string; share: number }
export type ZipResult = { ok: true; counties: CountyMatch[] } | { ok: false; error: string }

export const ZIP_FORMAT_ERROR = 'Enter a 5-digit ZIP code.'
export const ZIP_OUTSIDE_ERROR = "That ZIP isn't in Indiana yet."

let zipTable: Promise<Record<string, [string, number][]>> | null = null
const loadZips = () => zipTable ??= import('../../data/indiana-zip-county.json').then(module => module.default.zips as unknown as Record<string, [string, number][]>)

/** Counties for an Indiana ZIP, largest land share first. */
export async function lookupZip(input: string): Promise<ZipResult> {
  const zip = input.trim()
  if (!/^\d{5}$/.test(zip)) return { ok: false, error: ZIP_FORMAT_ERROR }
  const entries = (await loadZips())[zip]
  if (!entries?.length) return { ok: false, error: ZIP_OUTSIDE_ERROR }
  return { ok: true, counties: entries.filter(([county]) => indianaCounties[county]).map(([county, share]) => ({ county, share })) }
}

export type LocateResult = { ok: true; county: string } | { ok: false; error: string }

/** Ask the browser for the visitor's position and find the Indiana county that contains it. The position never leaves the browser. */
export async function locateCounty(geolocation: Geolocation | undefined = globalThis.navigator?.geolocation): Promise<LocateResult> {
  if (!geolocation) return { ok: false, error: 'Your browser cannot share a location. Enter your ZIP code instead.' }
  let position: GeolocationPosition
  try {
    position = await new Promise((resolve, reject) => geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }))
  } catch (error) {
    const code = (error as GeolocationPositionError | undefined)?.code
    return { ok: false, error: code === 1 ? 'Location permission was denied. Enter your ZIP code instead.' : 'Your location could not be found. Enter your ZIP code instead.' }
  }
  const [{ geoContains }, shapes] = await Promise.all([import('d3-geo'), import('../../data/indiana-counties.json')])
  const point: [number, number] = [position.coords.longitude, position.coords.latitude]
  const match = (shapes.default.features as unknown as (GeoJSON.Feature & { id: string })[]).find(feature => geoContains(feature, point))
  return match && indianaCounties[match.id] ? { ok: true, county: match.id } : { ok: false, error: "Your location isn't in Indiana yet. Agora currently covers Indiana." }
}
