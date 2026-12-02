// Indiana county boundaries for the homepage map's "Use my location" (point-in-polygon in the browser).
// Source: us-atlas counties-10m.json (U.S. Census Bureau cartographic boundary files, 1:10,000,000),
// from the us-atlas npm package already installed. Usage: node scripts/data/build_indiana_counties.mjs
// Writes src/data/indiana-counties.json: GeoJSON features with id = 5-digit county FIPS
// (the backend's area key), coordinates rounded to 4 decimals (about 11 m).
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'

const root = new URL('../../', import.meta.url)
const atlasPackage = JSON.parse(readFileSync(new URL('node_modules/us-atlas/package.json', root)))
const atlas = JSON.parse(readFileSync(new URL('node_modules/us-atlas/counties-10m.json', root)))
const round = value => Array.isArray(value) ? value.map(round) : Math.round(value * 1e4) / 1e4
const counties = feature(atlas, atlas.objects.counties).features
  .filter(county => String(county.id).startsWith('18'))
  .map(county => ({ type: 'Feature', id: String(county.id), properties: {}, geometry: { type: county.geometry.type, coordinates: round(county.geometry.coordinates) } }))
if (counties.length !== 92) throw new Error(`Expected 92 Indiana counties, found ${counties.length}`)
const out = new URL('src/data/indiana-counties.json', root)
writeFileSync(out, JSON.stringify({ type: 'FeatureCollection', source: `us-atlas ${atlasPackage.version} counties-10m.json (U.S. Census Bureau cartographic boundaries)`, features: counties }) + '\n')
console.log(`Wrote ${counties.length} Indiana counties (${readFileSync(out).length.toLocaleString()} bytes)`)
