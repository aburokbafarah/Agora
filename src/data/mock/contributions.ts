import type { Contribution, EndorseContribution, ID } from '../types'
import { issues } from './issues'
import { users } from './users'

const pledges: Contribution[] = [
  { id: 1, kind: 'pledge', issueId: 2, userId: 2, text: 'I commit to knocking on 100 doors before the council vote.', createdAt: '2026-09-04T12:00:00Z' },
  { id: 2, kind: 'pledge', issueId: 7, userId: 4, text: 'I commit to logging the air every evening for a month.', createdAt: '2026-09-06T01:00:00Z' },
  { id: 3, kind: 'pledge', issueId: 8, userId: 9, text: 'I commit to presenting the shade map at the next transit board meeting.', createdAt: '2026-09-11T16:00:00Z' },
  { id: 4, kind: 'pledge', issueId: 13, userId: 5, text: 'I commit to emailing every school board member this week.', createdAt: '2026-09-05T20:00:00Z' },
  { id: 5, kind: 'pledge', issueId: 14, userId: 1, text: 'I commit to tutoring two hours every Tuesday.', createdAt: '2026-09-02T15:00:00Z' },
  { id: 6, kind: 'pledge', issueId: 18, userId: 6, text: 'I commit to driving water to Flint every other Saturday.', createdAt: '2026-09-03T20:00:00Z' },
  { id: 7, kind: 'pledge', issueId: 20, userId: 11, text: 'I commit to carrying naloxone every day.', createdAt: '2026-09-17T09:00:00Z' },
  { id: 8, kind: 'pledge', issueId: 23, userId: 1, text: 'I commit to biking to every city council meeting this fall.', createdAt: '2026-09-03T09:00:00Z' },
  { id: 9, kind: 'pledge', issueId: 25, userId: 6, text: 'I commit to tracking my bus times for 30 days and sharing them.', createdAt: '2026-09-05T10:00:00Z' },
  { id: 10, kind: 'pledge', issueId: 30, userId: 8, text: 'I commit to collecting 200 parent signatures.', createdAt: '2026-09-10T09:00:00Z' },
  { id: 11, kind: 'pledge', issueId: 33, userId: 6, text: 'I commit to mentoring one new shop owner on my block.', createdAt: '2026-09-11T18:00:00Z' },
  { id: 12, kind: 'pledge', issueId: 38, userId: 8, text: 'I commit to working the polls on Election Day.', createdAt: '2026-09-07T08:00:00Z' },
  { id: 13, kind: 'pledge', issueId: 39, userId: 7, text: 'I commit to teaching one ranked-choice clinic a month.', createdAt: '2026-09-12T16:00:00Z' },
  { id: 14, kind: 'pledge', issueId: 41, userId: 2, text: 'I commit to bringing ten neighbors to the evening hearing.', createdAt: '2026-09-19T01:00:00Z' },
  { id: 15, kind: 'pledge', issueId: 9, userId: 12, text: 'I commit to planting marsh grass with the volunteer crew.', createdAt: '2026-09-21T08:00:00Z' },
]

const volunteers: Contribution[] = [
  { id: 16, kind: 'volunteer', issueId: 14, userId: 10, note: 'Free most weekday afternoons. Strong in math.', createdAt: '2026-09-03T10:00:00Z' },
  { id: 17, kind: 'volunteer', issueId: 14, userId: 5, note: 'Can help remotely with science lessons.', createdAt: '2026-09-05T21:00:00Z' },
  { id: 18, kind: 'volunteer', issueId: 2, userId: 7, note: 'I can do intake calls on weekends.', createdAt: '2026-09-06T15:00:00Z' },
  { id: 19, kind: 'volunteer', issueId: 7, userId: 3, createdAt: '2026-09-07T04:00:00Z' },
  { id: 20, kind: 'volunteer', issueId: 18, userId: 4, note: 'Can help with water testing kits.', createdAt: '2026-09-04T11:00:00Z' },
  { id: 21, kind: 'volunteer', issueId: 20, userId: 3, note: 'Nurse. Happy to run a training.', createdAt: '2026-09-18T03:00:00Z' },
  { id: 22, kind: 'volunteer', issueId: 23, userId: 6, createdAt: '2026-09-06T12:00:00Z' },
  { id: 23, kind: 'volunteer', issueId: 28, userId: 12, note: 'Will walk my neighborhood and log every dark light.', createdAt: '2026-09-21T07:00:00Z' },
  { id: 24, kind: 'volunteer', issueId: 37, userId: 1, note: 'First time. Signing up for early voting shifts.', createdAt: '2026-09-04T18:00:00Z' },
  { id: 25, kind: 'volunteer', issueId: 37, userId: 11, createdAt: '2026-09-06T12:30:00Z' },
  { id: 26, kind: 'volunteer', issueId: 39, userId: 8, note: 'Can help design handouts.', createdAt: '2026-09-13T10:00:00Z' },
  { id: 27, kind: 'volunteer', issueId: 42, userId: 10, createdAt: '2026-09-22T14:00:00Z' },
  { id: 28, kind: 'volunteer', issueId: 9, userId: 4, note: 'Can drive down for a weekend planting.', createdAt: '2026-09-22T18:00:00Z' },
]

const resources: Contribution[] = [
  { id: 29, kind: 'resource', issueId: 1, userId: 2, title: 'HUD Fair Market Rents by county', url: 'https://www.huduser.gov/portal/datasets/fmr.html', createdAt: '2026-09-02T10:00:00Z' },
  { id: 30, kind: 'resource', issueId: 6, userId: 9, title: 'CDC Heat & Health Tracker', url: 'https://ephtracking.cdc.gov/Applications/HeatTracker/', createdAt: '2026-09-04T09:00:00Z' },
  { id: 31, kind: 'resource', issueId: 7, userId: 4, title: 'Check today\'s air quality on AirNow', url: 'https://www.airnow.gov/', createdAt: '2026-09-05T18:00:00Z' },
  { id: 32, kind: 'resource', issueId: 10, userId: 9, title: 'EPA guide to air cleaners in schools', url: 'https://www.epa.gov/indoor-air-quality-iaq/air-cleaners-and-air-filters-home', createdAt: '2026-09-07T16:00:00Z' },
  { id: 33, kind: 'resource', issueId: 12, userId: 1, title: 'FCC National Broadband Map', url: 'https://broadbandmap.fcc.gov/', createdAt: '2026-09-09T17:00:00Z' },
  { id: 34, kind: 'resource', issueId: 18, userId: 4, title: 'EPA basics on lead in drinking water', url: 'https://www.epa.gov/ground-water-and-drinking-water/basic-information-about-lead-drinking-water', createdAt: '2026-09-04T12:00:00Z' },
  { id: 35, kind: 'resource', issueId: 20, userId: 11, title: 'Where to get naloxone (SAMHSA)', url: 'https://www.samhsa.gov/medications-substance-use-disorders/medications-counseling-related-conditions/naloxone', createdAt: '2026-09-17T10:00:00Z' },
  { id: 36, kind: 'resource', issueId: 22, userId: 11, title: 'NHTSA crash data (FARS)', url: 'https://www.nhtsa.gov/research-data/fatality-analysis-reporting-system-fars', createdAt: '2026-09-04T21:00:00Z' },
  { id: 37, kind: 'resource', issueId: 23, userId: 1, title: 'NACTO Urban Bikeway Design Guide', url: 'https://nacto.org/publication/urban-bikeway-design-guide/', createdAt: '2026-09-03T10:00:00Z' },
  { id: 38, kind: 'resource', issueId: 32, userId: 5, title: 'Childcare prices by county (DOL)', url: 'https://www.dol.gov/agencies/wb/topics/featured-childcare', createdAt: '2026-09-04T20:00:00Z' },
  { id: 39, kind: 'resource', issueId: 37, userId: 8, title: 'Sign up to be a poll worker', url: 'https://www.eac.gov/help-america-vote', createdAt: '2026-09-03T08:00:00Z' },
  { id: 40, kind: 'resource', issueId: 38, userId: 8, title: 'Find your Georgia polling place', url: 'https://mvp.sos.ga.gov/', createdAt: '2026-09-07T09:00:00Z' },
  { id: 41, kind: 'resource', issueId: 35, userId: 2, title: 'USDA Food Access Research Atlas', url: 'https://www.ers.usda.gov/data-products/food-access-research-atlas/', createdAt: '2026-09-13T13:00:00Z' },
]

/**
 * Endorsements: a user backs an issue that matches their interests, or that is in
 * their state, plus a deterministic sprinkle of others so counts vary.
 */
function buildEndorsements(startId: ID): EndorseContribution[] {
  const out: EndorseContribution[] = []
  let id = startId
  for (const issue of issues) {
    for (const user of users) {
      const interested = user.interests.includes(issue.categoryId)
      const sameState = issue.state === user.state
      const sprinkle = (issue.id * 7 + user.id * 3) % 11 === 0
      const skip = (issue.id + user.id) % 4 === 0
      if (((interested || sameState) && !skip) || sprinkle) {
        const created = new Date(Date.parse(issue.createdAt) + user.id * 3_600_000 * 5)
        out.push({ id: id++, kind: 'endorse', issueId: issue.id, userId: user.id, createdAt: created.toISOString() })
      }
    }
  }
  return out
}

const firstEndorseId = pledges.length + volunteers.length + resources.length + 1

export const contributions: Contribution[] = [
  ...pledges,
  ...volunteers,
  ...resources,
  ...buildEndorsements(firstEndorseId),
]
