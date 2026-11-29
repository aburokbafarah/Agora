import type { Topic } from './labels'

type LocalAction = {
  topic: Topic
  county: string
  title: string
  serviceArea: string
  eligibility: string
  nextStep: string
  linkLabel: string
  href: string
  checkedOn: string
}

const localActions: LocalAction[] = [
  {
    topic: 'housing',
    county: '18141',
    title: 'REAL Services energy assistance',
    serviceArea: 'Includes St. Joseph County, Indiana',
    eligibility: 'Households must meet the program’s income guidelines. The provider determines eligibility from an application.',
    nextStep: 'Review the application checklist and gather recent utility bills and household income documents. Use the provider’s application link or request a paper form.',
    linkLabel: 'See eligibility and apply at REAL Services',
    href: 'https://realservices.org/services/energy-assistance/',
    checkedOn: '2026-11-18',
  },
  {
    topic: 'health',
    county: '18141',
    title: 'Oaklawn Open Access in South Bend',
    serviceArea: 'St. Joseph County, Indiana',
    eligibility: 'Walk-in intake is available without an appointment. Ask Oaklawn about payment and which services fit your needs.',
    nextStep: 'Check the South Bend walk-in hours before visiting for an initial assessment.',
    linkLabel: 'Check South Bend intake hours at Oaklawn',
    href: 'https://oaklawn.org/main/our-services/access-services/',
    checkedOn: '2026-11-18',
  },
  {
    topic: 'road_safety',
    county: '18141',
    title: 'Report a county road hazard',
    serviceArea: 'County-maintained roads in unincorporated St. Joseph County',
    eligibility: 'Use the county route for a county-maintained road. Contact the city for city streets or INDOT for state routes.',
    nextStep: 'Use SJC311 to report a pothole or other road concern. Include the nearest intersection and describe the issue.',
    linkLabel: 'See county highway reporting instructions',
    href: 'https://www.sjcparks.org/2298/Highway',
    checkedOn: '2026-11-18',
  },
]

export function findLocalActions(topics: string[], areas: string[]) {
  const counties = new Set(areas.filter(area => /^18\d{3}(?:\d{6})?$/.test(area)).map(area => area.slice(0, 5)))
  return localActions.filter(action => counties.has(action.county) && topics.includes(action.topic))
}
