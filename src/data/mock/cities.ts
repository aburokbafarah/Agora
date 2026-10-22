import type { StateCode } from '../types'

export interface City {
  city: string
  state: StateCode
  zip: string
  lat: number
  lng: number
}

/** City centers across 15 states. Keyed by "City, ST". */
export const cities = {
  'Chicago, IL': { city: 'Chicago', state: 'IL', zip: '60607', lat: 41.8781, lng: -87.6298 },
  'South Bend, IN': { city: 'South Bend', state: 'IN', zip: '46601', lat: 41.6764, lng: -86.252 },
  'Indianapolis, IN': { city: 'Indianapolis', state: 'IN', zip: '46204', lat: 39.7684, lng: -86.1581 },
  'Detroit, MI': { city: 'Detroit', state: 'MI', zip: '48226', lat: 42.3314, lng: -83.0458 },
  'Flint, MI': { city: 'Flint', state: 'MI', zip: '48502', lat: 43.0125, lng: -83.6875 },
  'New York, NY': { city: 'New York', state: 'NY', zip: '10007', lat: 40.7128, lng: -74.006 },
  'Buffalo, NY': { city: 'Buffalo', state: 'NY', zip: '14202', lat: 42.8864, lng: -78.8784 },
  'Los Angeles, CA': { city: 'Los Angeles', state: 'CA', zip: '90012', lat: 34.0522, lng: -118.2437 },
  'Oakland, CA': { city: 'Oakland', state: 'CA', zip: '94612', lat: 37.8044, lng: -122.2712 },
  'Fresno, CA': { city: 'Fresno', state: 'CA', zip: '93721', lat: 36.7378, lng: -119.7871 },
  'Houston, TX': { city: 'Houston', state: 'TX', zip: '77002', lat: 29.7604, lng: -95.3698 },
  'Austin, TX': { city: 'Austin', state: 'TX', zip: '78701', lat: 30.2672, lng: -97.7431 },
  'Miami, FL': { city: 'Miami', state: 'FL', zip: '33128', lat: 25.7617, lng: -80.1918 },
  'Tampa, FL': { city: 'Tampa', state: 'FL', zip: '33602', lat: 27.9506, lng: -82.4572 },
  'Phoenix, AZ': { city: 'Phoenix', state: 'AZ', zip: '85003', lat: 33.4484, lng: -112.074 },
  'Seattle, WA': { city: 'Seattle', state: 'WA', zip: '98104', lat: 47.6062, lng: -122.3321 },
  'Denver, CO': { city: 'Denver', state: 'CO', zip: '80202', lat: 39.7392, lng: -104.9903 },
  'Atlanta, GA': { city: 'Atlanta', state: 'GA', zip: '30303', lat: 33.749, lng: -84.388 },
  'Philadelphia, PA': { city: 'Philadelphia', state: 'PA', zip: '19107', lat: 39.9526, lng: -75.1652 },
  'Pittsburgh, PA': { city: 'Pittsburgh', state: 'PA', zip: '15219', lat: 40.4406, lng: -79.9959 },
  'New Orleans, LA': { city: 'New Orleans', state: 'LA', zip: '70112', lat: 29.9511, lng: -90.0715 },
  'Jackson, MS': { city: 'Jackson', state: 'MS', zip: '39201', lat: 32.2988, lng: -90.1848 },
  'Minneapolis, MN': { city: 'Minneapolis', state: 'MN', zip: '55401', lat: 44.9778, lng: -93.265 },
} satisfies Record<string, City>

export type CityKey = keyof typeof cities
