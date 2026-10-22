import type { ID, Issue } from '../types'
import { cities, type CityKey } from './cities'

// Category ids: 1 Housing, 2 Environment, 3 Education, 4 Health,
// 5 Transportation, 6 Public Safety, 7 Economy & Jobs, 8 Democracy & Voting.

type Source = { sourceName: string; sourceUrl: string }
type Base = Pick<Issue, 'id' | 'title' | 'summary' | 'categoryId'> & { createdAt: string }

function national(base: Base, source: Source): Issue {
  return {
    ...base, ...source,
    scope: 'national', city: null, state: null, zip: null, lat: null, lng: null,
    origin: 'seed', authorId: null, updatedAt: base.createdAt,
  }
}

/** A local issue. Pass an author id for user-created issues, or a source for seeded ones. */
function local(base: Base, where: CityKey, by: ID | Source): Issue {
  const place = cities[where]
  const origin = typeof by === 'number'
    ? { origin: 'user' as const, authorId: by }
    : { origin: 'seed' as const, authorId: null, ...by }
  return { ...base, ...place, ...origin, scope: 'local', updatedAt: base.createdAt }
}

const HUD_FMR = { sourceName: 'HUD Fair Market Rents', sourceUrl: 'https://www.huduser.gov/portal/datasets/fmr.html' }
const HUD_PIT = { sourceName: 'HUD Point-in-Time Count', sourceUrl: 'https://www.huduser.gov/portal/datasets/ahar.html' }
const NOAA = { sourceName: 'NOAA Climate Data Online', sourceUrl: 'https://www.ncei.noaa.gov/cdo-web/' }
const AIRNOW = { sourceName: 'EPA AirNow', sourceUrl: 'https://www.airnow.gov/' }
const EPA_WATER = { sourceName: 'EPA Safe Drinking Water Information System', sourceUrl: 'https://www.epa.gov/enviro/sdwis-overview' }
const NCES = { sourceName: 'NCES Common Core of Data', sourceUrl: 'https://nces.ed.gov/ccd/' }
const FCC = { sourceName: 'FCC National Broadband Map', sourceUrl: 'https://broadbandmap.fcc.gov/' }
const CMS = { sourceName: 'CMS Provider of Services File', sourceUrl: 'https://data.cms.gov/' }
const CFPB = { sourceName: 'CFPB Consumer Credit Reports', sourceUrl: 'https://www.consumerfinance.gov/data-research/' }
const FARS = { sourceName: 'NHTSA Fatality Analysis Reporting System', sourceUrl: 'https://www.nhtsa.gov/research-data/fatality-analysis-reporting-system-fars' }
const NENA = { sourceName: 'NENA 911 Statistics', sourceUrl: 'https://www.nena.org/page/911Statistics' }
const OPEN_DATA = (city: string) => ({ sourceName: `${city} Open Data Portal`, sourceUrl: 'https://www.data.gov/' })
const BLS = { sourceName: 'BLS Local Area Unemployment Statistics', sourceUrl: 'https://www.bls.gov/lau/' }
const USDA_FOOD = { sourceName: 'USDA Food Access Research Atlas', sourceUrl: 'https://www.ers.usda.gov/data-products/food-access-research-atlas/' }
const DOL_WHD = { sourceName: 'DOL Wage and Hour Enforcement Data', sourceUrl: 'https://enforcedata.dol.gov/' }
const CHILDCARE = { sourceName: 'DOL National Database of Childcare Prices', sourceUrl: 'https://www.dol.gov/agencies/wb/topics/featured-childcare' }
const EAC = { sourceName: 'EAC Election Administration and Voting Survey', sourceUrl: 'https://www.eac.gov/research-and-data/studies-and-reports' }
const CENSUS_LANG = { sourceName: 'Census ACS Language Spoken at Home', sourceUrl: 'https://data.census.gov/' }

export const issues: Issue[] = [
  // ---------- Housing ----------
  national({ id: 1, categoryId: 1, title: 'Rent is outrunning paychecks', summary: 'Fair market rents keep climbing faster than local wages. Renters need a federal answer.', createdAt: '2026-09-01T12:00:00Z' }, HUD_FMR),
  local({ id: 2, categoryId: 1, title: 'A lawyer for every tenant facing eviction', summary: 'Most Chicago tenants go to eviction court alone. Make the right-to-counsel pilot permanent.', createdAt: '2026-09-03T15:20:00Z' }, 'Chicago, IL', 2),
  local({ id: 3, categoryId: 1, title: 'No sweeps without shelter beds', summary: 'Encampments get cleared but there are not enough beds to go to. Fund housing first.', createdAt: '2026-09-04T09:10:00Z' }, 'Oakland, CA', HUD_PIT),
  local({ id: 4, categoryId: 1, title: 'Legalize duplexes near transit', summary: 'Most land near Austin bus lines allows only single-family homes. Let neighborhoods add missing-middle housing.', createdAt: '2026-09-10T18:45:00Z' }, 'Austin, TX', OPEN_DATA('Austin')),
  local({ id: 5, categoryId: 1, title: 'Condo repair bills are pushing out retirees', summary: 'New safety rules are right, but special assessments are forcing fixed-income owners to sell. Create a repair loan fund.', createdAt: '2026-09-12T13:30:00Z' }, 'Miami, FL', OPEN_DATA('Miami-Dade')),

  // ---------- Environment ----------
  national({ id: 6, categoryId: 2, title: 'Extreme heat days are multiplying', summary: 'More of the country now sees dangerous heat every summer. Heat should be treated as a disaster.', createdAt: '2026-09-02T11:00:00Z' }, NOAA),
  local({ id: 7, categoryId: 2, title: 'Real-time air monitors on the Ship Channel', summary: 'East End families live next to refineries with few nearby monitors. Put sensors on every block that needs one.', createdAt: '2026-09-05T16:00:00Z' }, 'Houston, TX', 4),
  local({ id: 8, categoryId: 2, title: 'Shade at every bus stop', summary: 'Riders wait in 110°F sun with no cover. Add shade structures to the busiest stops first.', createdAt: '2026-09-09T19:30:00Z' }, 'Phoenix, AZ', 9),
  local({ id: 9, categoryId: 2, title: 'Rebuild the wetlands that protect the city', summary: 'Louisiana keeps losing coastal land that buffers storms. Fund marsh restoration now.', createdAt: '2026-09-19T14:15:00Z' }, 'New Orleans, LA', 12),
  local({ id: 10, categoryId: 2, title: 'Bad-air days in the Valley', summary: 'Fresno has some of the worst particulate pollution in the country. Kids need filtered classrooms.', createdAt: '2026-09-06T08:40:00Z' }, 'Fresno, CA', AIRNOW),

  // ---------- Education ----------
  national({ id: 11, categoryId: 3, title: 'Rural schools cannot find teachers', summary: 'Small districts post jobs that go unfilled for months. Pay and housing help would change that.', createdAt: '2026-09-02T13:00:00Z' }, NCES),
  national({ id: 12, categoryId: 3, title: 'Millions of students still lack home internet', summary: 'Homework assumes broadband that many rural and low-income homes do not have.', createdAt: '2026-09-08T10:00:00Z' }, FCC),
  local({ id: 13, categoryId: 3, title: 'Keep a librarian in every school', summary: 'Budget cuts are leaving Seattle school libraries unstaffed. Reading is not optional.', createdAt: '2026-09-04T17:05:00Z' }, 'Seattle, WA', 5),
  local({ id: 14, categoryId: 3, title: 'Free tutoring on the West Side', summary: 'After-school help is scarce west of downtown. Pair college volunteers with middle schoolers.', createdAt: '2026-09-01T20:30:00Z' }, 'South Bend, IN', 1),
  local({ id: 15, categoryId: 3, title: 'Classrooms without air conditioning', summary: 'Early dismissals for heat cost students days of learning. Fix the cooling in aging buildings.', createdAt: '2026-09-07T12:50:00Z' }, 'Jackson, MS', NCES),

  // ---------- Health ----------
  national({ id: 16, categoryId: 4, title: 'Rural hospitals are closing', summary: 'When the nearest ER closes, the next one can be an hour away. Keep rural emergency care open.', createdAt: '2026-09-03T10:30:00Z' }, CMS),
  national({ id: 17, categoryId: 4, title: 'Medical debt follows people for years', summary: 'Unpaid medical bills are the most common debt in collections. Keep them off credit reports.', createdAt: '2026-09-11T09:00:00Z' }, CFPB),
  local({ id: 18, categoryId: 4, title: 'Finish replacing every lead pipe', summary: 'The work is not done until every service line is replaced and tested. Publish progress by block.', createdAt: '2026-09-02T15:00:00Z' }, 'Flint, MI', EPA_WATER),
  local({ id: 19, categoryId: 4, title: 'Send counselors, not squad cars, to mental health calls', summary: 'Trained responders de-escalate better. Expand the crisis response teams citywide.', createdAt: '2026-09-06T21:15:00Z' }, 'Chicago, IL', 3),
  local({ id: 20, categoryId: 4, title: 'Naloxone in every subway station', summary: 'Overdoses happen in transit too. Put naloxone kits next to every defibrillator.', createdAt: '2026-09-16T13:45:00Z' }, 'New York, NY', 11),
  local({ id: 21, categoryId: 4, title: 'End the boil-water notices', summary: 'Jackson residents keep losing safe tap water. Fund the treatment plant repairs for good.', createdAt: '2026-09-05T11:20:00Z' }, 'Jackson, MS', EPA_WATER),

  // ---------- Transportation ----------
  national({ id: 22, categoryId: 5, title: 'Pedestrian deaths remain near record highs', summary: 'Street design is the biggest lever we have. Make safety the first goal of road funding.', createdAt: '2026-09-01T16:00:00Z' }, FARS),
  local({ id: 23, categoryId: 5, title: 'Protected bike lanes downtown', summary: 'Painted lines do not stop cars. Connect campus and downtown with a protected route.', createdAt: '2026-09-02T18:00:00Z' }, 'South Bend, IN', 1),
  local({ id: 24, categoryId: 5, title: 'Extend the Red Line south', summary: 'Rapid transit stops short of the neighborhoods that ride the bus most. Finish the line.', createdAt: '2026-09-13T07:50:00Z' }, 'Indianapolis, IN', 10),
  local({ id: 25, categoryId: 5, title: 'Buses that actually show up', summary: 'Riders lose jobs when buses do not come. Hire drivers and publish real on-time numbers.', createdAt: '2026-09-05T08:25:00Z' }, 'Detroit, MI', 6),
  local({ id: 26, categoryId: 5, title: 'An elevator at every subway station', summary: 'Most stations are still not accessible. Wheelchair users and parents with strollers get left behind.', createdAt: '2026-09-17T19:10:00Z' }, 'New York, NY', 11),

  // ---------- Public Safety ----------
  national({ id: 27, categoryId: 6, title: '911 centers are short on dispatchers', summary: 'Understaffed call centers mean longer holds in an emergency. Treat dispatchers as first responders.', createdAt: '2026-09-04T14:00:00Z' }, NENA),
  local({ id: 28, categoryId: 6, title: 'Turn the streetlights back on', summary: 'Whole blocks have gone dark for months. Fix outages within a week of a report.', createdAt: '2026-09-20T22:00:00Z' }, 'New Orleans, LA', 12),
  local({ id: 29, categoryId: 6, title: 'Board up or tear down vacant buildings', summary: 'Open vacant houses are a fire risk next door. Prioritize blocks near schools.', createdAt: '2026-09-08T17:30:00Z' }, 'Detroit, MI', OPEN_DATA('Detroit')),
  local({ id: 30, categoryId: 6, title: 'A safe crossing outside the elementary school', summary: 'Kids cross four lanes with no signal. Add a crosswalk and a crossing guard.', createdAt: '2026-09-09T07:15:00Z' }, 'Atlanta, GA', 8),
  local({ id: 31, categoryId: 6, title: 'Slow down Federal Boulevard', summary: 'One of Denver\'s deadliest corridors for people walking. Narrow lanes and add median refuges.', createdAt: '2026-09-14T12:00:00Z' }, 'Denver, CO', FARS),

  // ---------- Economy & Jobs ----------
  national({ id: 32, categoryId: 7, title: 'Child care costs as much as rent', summary: 'Many families pay more for daycare than for housing. Parents are leaving work to stay home.', createdAt: '2026-09-03T08:00:00Z' }, CHILDCARE),
  local({ id: 33, categoryId: 7, title: 'Grants to reopen empty storefronts', summary: 'Corridors are full of empty shops and people who want to open one. Small grants close the gap.', createdAt: '2026-09-10T10:40:00Z' }, 'Detroit, MI', 6),
  local({ id: 34, categoryId: 7, title: 'Retraining that leads to real jobs', summary: 'Laid-off mill workers need paid training tied to employers who are hiring.', createdAt: '2026-09-07T15:30:00Z' }, 'Pittsburgh, PA', BLS),
  local({ id: 35, categoryId: 7, title: 'A grocery store for the East Side', summary: 'Thousands of residents live more than a mile from fresh food. Back a community-owned market.', createdAt: '2026-09-12T16:20:00Z' }, 'Buffalo, NY', USDA_FOOD),
  local({ id: 36, categoryId: 7, title: 'Stop wage theft on construction sites', summary: 'Workers report unpaid overtime and missing checks. Create a local enforcement office.', createdAt: '2026-09-15T09:30:00Z' }, 'Tampa, FL', DOL_WHD),

  // ---------- Democracy & Voting ----------
  national({ id: 37, categoryId: 8, title: 'Not enough poll workers', summary: 'Polling places close when no one can staff them. Make it easier to sign up and get paid.', createdAt: '2026-09-02T09:00:00Z' }, EAC),
  local({ id: 38, categoryId: 8, title: 'No more three-hour voting lines', summary: 'Some precincts have long waits every election. Add machines and staff where lines are worst.', createdAt: '2026-09-06T18:00:00Z' }, 'Atlanta, GA', 8),
  local({ id: 39, categoryId: 8, title: 'Teach ranked-choice voting before Election Day', summary: 'New voters skip rankings they do not understand. Run clinics at libraries and campuses.', createdAt: '2026-09-11T20:00:00Z' }, 'Minneapolis, MN', 7),
  local({ id: 40, categoryId: 8, title: 'Voter guides in every language spoken here', summary: 'Many Phoenix households speak a language other than English. Translate guides beyond Spanish.', createdAt: '2026-09-08T14:30:00Z' }, 'Phoenix, AZ', CENSUS_LANG),
  local({ id: 41, categoryId: 8, title: 'Hold budget hearings after work hours', summary: 'Hearings at 10 a.m. shut out working people. Move them to evenings and stream them.', createdAt: '2026-09-18T17:00:00Z' }, 'Chicago, IL', 2),
  local({ id: 42, categoryId: 8, title: 'Polling places students can walk to', summary: 'Campus voters are assigned precincts miles away. Put a polling place on campus.', createdAt: '2026-09-21T15:00:00Z' }, 'South Bend, IN', 1),
]
