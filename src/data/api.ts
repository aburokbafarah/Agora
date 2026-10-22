// The only data module components may import. Today every function resolves from
// in-memory mock data after a short fake delay; when the Python API is ready, only
// this file changes (fetch calls + snake_case mapping), not the components.

import * as mock from './mock'
import type {
  Category,
  CityOption,
  Comment,
  CommentWithAuthor,
  Contribution,
  ContributionKind,
  ContributionPatch,
  ContributionWithIssue,
  ContributionWithAuthor,
  Dataset,
  DatasetAnswer,
  DatasetColumn,
  DatasetProfile,
  DatasetRow,
  ID,
  Issue,
  IssueFilters,
  IssuePatch,
  IssueRecommendation,
  IssueSummary,
  NewContribution,
  NewIssue,
  PersonMatch,
  ProfilePatch,
  Recommendations,
  ScoreBreakdown,
  PublicUser,
  SignUpInput,
  StateCode,
  StateOption,
  User,
} from './types'

// ---------- In-memory "database" ----------
// Cloned so mutations never touch the exported mock arrays.

// Users are the one table the mock keeps across reloads, so accounts made with
// signUp (and profile edits) survive a refresh. Everything else resets.
const USERS_KEY = 'agora.mock.users.v1'

function loadUsers(): User[] {
  const users = structuredClone(mock.users)
  try {
    const raw = localStorage.getItem(USERS_KEY)
    const stored: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(stored)) return users
    for (const saved of stored as User[]) {
      const i = users.findIndex((u) => u.id === saved.id)
      if (i === -1) users.push(saved)
      else users[i] = saved
    }
  } catch {
    // Storage blocked or corrupt: start from the seed users.
  }
  return users
}

function saveUsers() {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(db.users))
  } catch {
    // Storage blocked or full: changes last until reload.
  }
}

const db = {
  categories: structuredClone(mock.categories),
  users: loadUsers(),
  issues: structuredClone(mock.issues),
  comments: structuredClone(mock.comments),
  contributions: structuredClone(mock.contributions),
  datasets: structuredClone(mock.datasets),
}

// ---------- Helpers ----------

const delay = (ms = 150 + Math.random() * 200) => new Promise((resolve) => setTimeout(resolve, ms))

/** Resolve with a copy after a fake network delay, so callers can't mutate the store. */
async function respond<T>(value: T): Promise<T> {
  await delay()
  return structuredClone(value)
}

async function fail(message: string): Promise<never> {
  await delay()
  throw new Error(message)
}

const now = () => new Date().toISOString()
const maxId = (rows: { id: ID }[]) => rows.reduce((max, row) => Math.max(max, row.id), 0)

/** Per-table id sequences, like Postgres serial columns: ids are never reused after a delete. */
const sequences = {
  users: maxId(db.users),
  issues: maxId(db.issues),
  comments: maxId(db.comments),
  contributions: maxId(db.contributions),
  datasets: maxId(db.datasets),
}
const nextId = (table: keyof typeof sequences) => ++sequences[table]

/** What others may see of a user (city-level, no email). Exported so the UI can show your own posts the same way. */
export function toPublic(user: User): PublicUser {
  const { id, name, bio, city, state, lat, lng, interests } = user
  if (!user.visible) return { id, name, bio, city: null, state: null, lat: null, lng: null, interests: [] }
  return { id, name, bio, city, state, lat, lng, interests }
}

function findCity(city: string, state: StateCode) {
  return Object.values(mock.cities).find(
    (c) => c.city.toLowerCase() === city.trim().toLowerCase() && c.state === state,
  )
}

/**
 * City-level coordinates for a city and state. Known cities use their center; any
 * other city falls back to its state's center until the real API geocodes it.
 */
function locate(city: string, state: StateCode) {
  const known = findCity(city, state)
  if (known) return known
  const center = mock.states[state]
  const name = city.trim().replace(/\s+/g, ' ')
  if (!center || !name) return null
  return { city: name, state, zip: undefined, lat: center.lat, lng: center.lng }
}

/** Great-circle distance in miles. */
function milesBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (deg: number) => (deg * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 3958.8 * 2 * Math.asin(Math.sqrt(h))
}

function summarize(issue: Issue): IssueSummary {
  const contribs = db.contributions.filter((c) => c.issueId === issue.id)
  return {
    ...issue,
    supporterCount: contribs.filter((c) => c.kind === 'endorse').length,
    contributionCount: contribs.length,
    commentCount: db.comments.filter((c) => c.issueId === issue.id).length,
  }
}

function withAuthor<T extends { userId: ID }>(row: T): T & { author: PublicUser } {
  const user = db.users.find((u) => u.id === row.userId)
  if (!user) throw new Error(`User ${row.userId} not found`)
  return { ...row, author: toPublic(user) }
}

// ---------- Auth (mock) ----------
// Mutations act as the logged-in user, the way the real API will read the user
// from the session token. Passwords are not checked or stored: any non-empty
// password logs in to any account.

let actingUserId: ID | null = null

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8

export async function signUp(input: SignUpInput): Promise<User> {
  const name = input.name.trim()
  const email = input.email.trim().toLowerCase()
  if (!name) return fail('Tell us your name.')
  if (!EMAIL.test(email)) return fail('That email doesn’t look right.')
  if (input.password.length < MIN_PASSWORD) return fail(`Use at least ${MIN_PASSWORD} characters for your password.`)
  if (db.users.some((u) => u.email.toLowerCase() === email)) return fail('That email already has an account. Log in instead.')
  const place = locate(input.city, input.state)
  if (!place) return fail('Tell us your city and state.')
  const categoryIds = new Set(db.categories.map((c) => c.id))
  const user: User = {
    id: nextId('users'),
    name,
    email,
    city: place.city,
    state: place.state,
    zip: place.zip,
    lat: place.lat,
    lng: place.lng,
    interests: [...new Set(input.interests)].filter((id) => categoryIds.has(id)),
    visible: input.visible,
    createdAt: now(),
  }
  db.users.push(user)
  saveUsers()
  actingUserId = user.id
  return respond(user)
}

/** True if no account uses this email yet. */
export function isEmailAvailable(email: string): Promise<boolean> {
  const wanted = email.trim().toLowerCase()
  return respond(!db.users.some((u) => u.email.toLowerCase() === wanted))
}

export async function logIn(email: string, password: string): Promise<User> {
  const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
  if (!user) return fail('No account with that email.')
  if (!password) return fail('Enter your password.')
  actingUserId = user.id
  return respond(user)
}

export async function logOut(): Promise<void> {
  actingUserId = null
  await delay()
}

/** Restore a saved session. Resolves null if the account no longer exists. */
export async function resumeSession(userId: ID): Promise<User | null> {
  const user = db.users.find((u) => u.id === userId) ?? null
  actingUserId = user?.id ?? null
  return respond(user)
}

function requireUser(): User {
  const user = db.users.find((u) => u.id === actingUserId)
  if (!user) throw new Error('Sign in to do that.')
  return user
}

function requireOwner(row: { userId?: ID; authorId?: ID | null }) {
  const owner = row.userId ?? row.authorId
  if (owner !== requireUser().id) throw new Error('You can only change your own posts.')
}

// ---------- Places ----------

/** Cities the mock knows how to place, sorted by name. */
export function getCities(): Promise<CityOption[]> {
  const options = Object.values(mock.cities).map(({ city, state }) => ({ city, state }))
  options.sort((a, b) => a.city.localeCompare(b.city))
  return respond(options)
}

/** All 50 states plus DC, sorted by name. */
export function getStates(): Promise<StateOption[]> {
  const options = Object.entries(mock.states).map(([code, s]) => ({ code: code as StateCode, name: s.name }))
  options.sort((a, b) => a.name.localeCompare(b.name))
  return respond(options)
}

// ---------- Categories ----------

export function getCategories(): Promise<Category[]> {
  return respond(db.categories)
}

// ---------- Users ----------

export function getCurrentUser(): Promise<User | null> {
  return respond(db.users.find((u) => u.id === actingUserId) ?? null)
}

export function getUser(id: ID): Promise<PublicUser | null> {
  const user = db.users.find((u) => u.id === id)
  return respond(user ? toPublic(user) : null)
}

/** Everyone who has opted in to being found, except you. City level only. */
export function getVisiblePeople(): Promise<PublicUser[]> {
  return respond(db.users.filter((u) => u.visible && u.id !== actingUserId).map(toPublic))
}

export async function updateProfile(patch: ProfilePatch): Promise<User> {
  const user = requireUser()
  // Check everything before changing anything, so a bad field never half-saves.
  if (patch.name !== undefined && !patch.name.trim()) return fail('Your name can’t be empty.')
  const place = patch.city !== undefined || patch.state !== undefined
    ? locate(patch.city ?? user.city, patch.state ?? user.state)
    : undefined
  if (place === null) return fail('Tell us your city and state.')
  const categoryIds = new Set(db.categories.map((c) => c.id))

  const { city: _city, state: _state, zip: _zip, ...rest } = patch
  Object.assign(user, rest)
  if (patch.name !== undefined) user.name = patch.name.trim()
  if (patch.interests) user.interests = [...new Set(patch.interests)].filter((id) => categoryIds.has(id))
  if (place) Object.assign(user, { city: place.city, state: place.state, lat: place.lat, lng: place.lng, zip: patch.zip ?? place.zip })
  saveUsers()
  return respond(user)
}

/** Everything a user has contributed, newest first, with the issue it was on. */
export function getContributionsByUser(userId: ID): Promise<ContributionWithIssue[]> {
  const titles = new Map(db.issues.map((i) => [i.id, i.title]))
  const rows = db.contributions
    .filter((c) => c.userId === userId && titles.has(c.issueId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((c) => ({ ...withAuthor(c), issueTitle: titles.get(c.issueId)! }) as ContributionWithIssue)
  return respond(rows)
}

// ---------- Issues ----------

export function getIssues(filters: IssueFilters = {}): Promise<IssueSummary[]> {
  const q = filters.q?.trim().toLowerCase()
  const city = filters.city?.trim().toLowerCase()
  const results = db.issues
    .filter((i) => filters.categoryId === undefined || i.categoryId === filters.categoryId)
    .filter((i) => filters.authorId === undefined || i.authorId === filters.authorId)
    .filter((i) => filters.scope === undefined || i.scope === filters.scope)
    .filter((i) => filters.state === undefined || i.state === filters.state)
    .filter((i) => !city || i.city?.toLowerCase() === city)
    .filter((i) => !q || `${i.title} ${i.summary}`.toLowerCase().includes(q))
    .map(summarize)

  if (filters.sort === 'popular') results.sort((a, b) => b.supporterCount - a.supporterCount)
  else results.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return respond(results)
}

export function getIssue(id: ID): Promise<IssueSummary | null> {
  const issue = db.issues.find((i) => i.id === id)
  return respond(issue ? summarize(issue) : null)
}

export const ISSUE_TITLE_MAX = 90
export const ISSUE_SUMMARY_MAX = 280

/** The same rules the issue form shows inline. Returns a message, or null if the issue is fine. */
function checkIssue(issue: Pick<NewIssue, 'title' | 'summary' | 'categoryId' | 'scope' | 'city' | 'state'>): string | null {
  const title = issue.title.trim()
  const summary = issue.summary.trim()
  if (!title) return 'Give the issue a title.'
  if (title.length > ISSUE_TITLE_MAX) return `Keep the title under ${ISSUE_TITLE_MAX} characters.`
  if (!db.categories.some((c) => c.id === issue.categoryId)) return 'Pick a category.'
  if (issue.scope === 'local' && !issue.city?.trim()) return 'Local issues need a city.'
  if (issue.scope === 'local' && !(issue.state && issue.state in mock.states)) return 'Local issues need a state.'
  if (!summary) return 'Describe the issue in a sentence or two.'
  if (summary.length > ISSUE_SUMMARY_MAX) return `Keep the description under ${ISSUE_SUMMARY_MAX} characters.`
  return null
}

function placeFor(input: Pick<NewIssue, 'scope' | 'city' | 'state' | 'zip'>) {
  const place = input.scope === 'local' && input.city && input.state ? locate(input.city, input.state) : null
  if (!place) return { city: null, state: null, zip: null, lat: null, lng: null }
  return { city: place.city, state: place.state, zip: input.zip ?? place.zip ?? null, lat: place.lat, lng: place.lng }
}

export async function createIssue(input: NewIssue): Promise<IssueSummary> {
  const user = requireUser()
  const problem = checkIssue(input)
  if (problem) return fail(problem)
  const timestamp = now()
  const issue: Issue = {
    id: nextId('issues'),
    title: input.title.trim(),
    summary: input.summary.trim(),
    categoryId: input.categoryId,
    scope: input.scope,
    ...placeFor(input),
    origin: 'user',
    authorId: user.id,
    sourceName: input.sourceName,
    sourceUrl: input.sourceUrl,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
  db.issues.push(issue)
  return respond(summarize(issue))
}

export async function updateIssue(id: ID, patch: IssuePatch): Promise<IssueSummary> {
  const issue = db.issues.find((i) => i.id === id)
  if (!issue) return fail('Issue not found.')
  requireOwner(issue)
  const { city, state, zip, ...fields } = patch
  const moved = (city !== undefined && city !== issue.city) || (state !== undefined && state !== issue.state)
  const next = {
    title: fields.title ?? issue.title,
    summary: fields.summary ?? issue.summary,
    categoryId: fields.categoryId ?? issue.categoryId,
    scope: fields.scope ?? issue.scope,
    city: city ?? issue.city ?? undefined,
    state: state ?? issue.state ?? undefined,
    // A new city makes the old ZIP wrong.
    zip: zip ?? (moved ? undefined : issue.zip ?? undefined),
  }
  const problem = checkIssue(next)
  if (problem) return fail(problem)
  Object.assign(issue, fields, { title: next.title.trim(), summary: next.summary.trim() }, placeFor(next))
  issue.updatedAt = now()
  return respond(summarize(issue))
}

export async function deleteIssue(id: ID): Promise<void> {
  const issue = db.issues.find((i) => i.id === id)
  if (!issue) return fail('Issue not found.')
  requireOwner(issue)
  db.issues = db.issues.filter((i) => i.id !== id)
  db.comments = db.comments.filter((c) => c.issueId !== id)
  db.contributions = db.contributions.filter((c) => c.issueId !== id)
  await delay()
}

// ---------- Comments ----------

export function getComments(issueId: ID): Promise<CommentWithAuthor[]> {
  const rows = db.comments
    .filter((c) => c.issueId === issueId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map(withAuthor)
  return respond(rows)
}

export async function createComment(issueId: ID, body: string): Promise<CommentWithAuthor> {
  const user = requireUser()
  if (!db.issues.some((i) => i.id === issueId)) return fail('Issue not found.')
  if (!body.trim()) return fail('Write something first.')
  const timestamp = now()
  const comment: Comment = { id: nextId('comments'), issueId, userId: user.id, body: body.trim(), createdAt: timestamp, updatedAt: timestamp }
  db.comments.push(comment)
  return respond(withAuthor(comment))
}

export async function updateComment(id: ID, body: string): Promise<CommentWithAuthor> {
  const comment = db.comments.find((c) => c.id === id)
  if (!comment) return fail('Comment not found.')
  requireOwner(comment)
  if (!body.trim()) return fail('Write something first.')
  comment.body = body.trim()
  comment.updatedAt = now()
  return respond(withAuthor(comment))
}

export async function deleteComment(id: ID): Promise<void> {
  const comment = db.comments.find((c) => c.id === id)
  if (!comment) return fail('Comment not found.')
  requireOwner(comment)
  db.comments = db.comments.filter((c) => c.id !== id)
  await delay()
}

// ---------- Contributions ----------

export function getContributions(issueId: ID, kind?: ContributionKind): Promise<ContributionWithAuthor[]> {
  const rows = db.contributions
    .filter((c) => c.issueId === issueId && (!kind || c.kind === kind))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((c) => withAuthor(c) as ContributionWithAuthor)
  return respond(rows)
}

export const PLEDGE_MAX = 140

function isWebLink(url: string) {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

/** Trims the fields that apply to this kind and returns them, or a message saying what's wrong. */
function cleanFields(kind: ContributionKind, input: object): { fields: ContributionPatch } | { error: string } {
  // Callers pass a NewContribution, or a stored contribution merged with a patch; read just the editable fields.
  const fields = input as ContributionPatch
  if (kind === 'pledge') {
    const text = (fields.text ?? '').trim()
    if (!text) return { error: 'Say what you commit to.' }
    if (text.length > PLEDGE_MAX) return { error: `Keep it under ${PLEDGE_MAX} characters.` }
    return { fields: { text } }
  }
  if (kind === 'resource') {
    const title = (fields.title ?? '').trim()
    const url = (fields.url ?? '').trim()
    if (!title) return { error: 'Give the link a title.' }
    if (!isWebLink(url)) return { error: 'Links must start with http:// or https://.' }
    return { fields: { title, url } }
  }
  if (kind === 'volunteer') {
    const note = fields.note?.trim()
    return { fields: note ? { note } : {} }
  }
  return { fields: {} }
}

export async function createContribution(issueId: ID, input: NewContribution): Promise<ContributionWithAuthor> {
  const user = requireUser()
  if (!db.issues.some((i) => i.id === issueId)) return fail('Issue not found.')
  const mine = (kind: ContributionKind) => db.contributions.some((c) => c.kind === kind && c.issueId === issueId && c.userId === user.id)
  if (input.kind === 'endorse' && mine('endorse')) return fail('You already back this issue.')
  if (input.kind === 'volunteer' && mine('volunteer')) return fail('You’re already signed up to help.')
  const cleaned = cleanFields(input.kind, input)
  if ('error' in cleaned) return fail(cleaned.error)
  const contribution = { kind: input.kind, ...cleaned.fields, id: nextId('contributions'), issueId, userId: user.id, createdAt: now() } as Contribution
  db.contributions.push(contribution)
  return respond(withAuthor(contribution) as ContributionWithAuthor)
}

/** Edit your own pledge text, volunteer note, or resource title and link. */
export async function updateContribution(id: ID, patch: ContributionPatch): Promise<ContributionWithAuthor> {
  const contribution = db.contributions.find((c) => c.id === id)
  if (!contribution) return fail('Contribution not found.')
  requireOwner(contribution)
  if (contribution.kind === 'endorse') return fail('Endorsements can only be toggled.')
  const cleaned = cleanFields(contribution.kind, { ...contribution, ...patch })
  if ('error' in cleaned) return fail(cleaned.error)
  if (contribution.kind === 'volunteer') delete contribution.note
  Object.assign(contribution, cleaned.fields)
  return respond(withAuthor(contribution) as ContributionWithAuthor)
}

export async function deleteContribution(id: ID): Promise<void> {
  const contribution = db.contributions.find((c) => c.id === id)
  if (!contribution) return fail('Contribution not found.')
  requireOwner(contribution)
  db.contributions = db.contributions.filter((c) => c.id !== id)
  await delay()
}

/** One-tap support. Adds or removes the current user's endorsement. */
export async function toggleEndorse(issueId: ID): Promise<{ endorsed: boolean; supporterCount: number }> {
  const user = requireUser()
  const issue = db.issues.find((i) => i.id === issueId)
  if (!issue) return fail('Issue not found.')
  const existing = db.contributions.find((c) => c.kind === 'endorse' && c.issueId === issueId && c.userId === user.id)
  if (existing) db.contributions = db.contributions.filter((c) => c !== existing)
  else db.contributions.push({ id: nextId('contributions'), kind: 'endorse', issueId, userId: user.id, createdAt: now() })
  return respond({ endorsed: !existing, supporterCount: summarize(issue).supporterCount })
}

export function hasEndorsed(issueId: ID): Promise<boolean> {
  return respond(db.contributions.some((c) => c.kind === 'endorse' && c.issueId === issueId && c.userId === actingUserId))
}

// ---------- Matching & recommendations ----------

/**
 * How much each signal counts. Every signal is scored 0–1 first, and each row sums
 * to 1, so a score is always between 0 and 1. Tune recommendations here.
 */
export const RECOMMENDATION_WEIGHTS = {
  issues: { interest: 0.5, distance: 0.3, activity: 0.2 },
  people: { interest: 0.55, distance: 0.3, activity: 0.15 },
} as const

/** Miles at which the distance score falls to 0. */
const ISSUE_RADIUS_MILES = 500
const PEOPLE_RADIUS_MILES = 1000
/** National issues matter everywhere, but less than something next door. */
const NATIONAL_DISTANCE_SCORE = 0.5
/** Closer than this counts as the same city. */
const SAME_CITY_MILES = 5
const RECOMMENDATION_LIMIT = 10

type Weights = Record<keyof ScoreBreakdown, number>
const signals = ['interest', 'distance', 'activity'] as const

const weigh = (w: Weights, b: ScoreBreakdown) => signals.reduce((sum, k) => sum + w[k] * b[k], 0)
/** The signal that contributed most; ties go to interest, then distance. */
const topSignal = (w: Weights, b: ScoreBreakdown) => signals.reduce((best, k) => (w[k] * b[k] > w[best] * b[best] ? k : best))
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const distanceScore = (miles: number, radius: number) => Math.max(0, 1 - miles / radius)

/**
 * Issues and opted-in people for this user, best first. Distances are approximate:
 * city center to city center.
 */
export async function getRecommendations(user: User): Promise<Recommendations> {
  const me = db.users.find((u) => u.id === user.id) ?? user
  const categoryName = new Map(db.categories.map((c) => [c.id, c.name]))
  const activityRows = [...db.comments, ...db.contributions]

  // ----- Issues: matching category, near you, and lots going on -----
  const peopleInvolved = (issueId: ID) => new Set(activityRows.filter((r) => r.issueId === issueId).map((r) => r.userId)).size
  const candidates = db.issues.filter((i) => i.authorId !== me.id).map((issue) => ({ issue: summarize(issue), people: peopleInvolved(issue.id) }))
  const maxPeople = Math.max(1, ...candidates.map((c) => c.people))

  const issues = candidates.map(({ issue, people }): IssueRecommendation => {
    const miles = issue.lat !== null && issue.lng !== null ? Math.round(milesBetween(me, { lat: issue.lat, lng: issue.lng })) : null
    const breakdown = {
      interest: me.interests.includes(issue.categoryId) ? 1 : 0,
      distance: miles === null ? NATIONAL_DISTANCE_SCORE : distanceScore(miles, ISSUE_RADIUS_MILES),
      activity: people / maxPeople,
    }
    const w = RECOMMENDATION_WEIGHTS.issues
    const reasons = {
      interest: `You care about ${categoryName.get(issue.categoryId)}`,
      distance: miles === null ? 'Affects the whole country' : miles < SAME_CITY_MILES ? `In ${issue.city}` : `${miles} mi away`,
      activity: people === 1 ? '1 person involved' : `${people} people involved`,
    }
    return { issue, score: weigh(w, breakdown), breakdown, distanceMiles: miles, reason: reasons[topSignal(w, breakdown)] }
  })

  // ----- People: opted in, sharing at least one interest -----
  const issuesActiveOn = (userId: ID) => new Set(activityRows.filter((r) => r.userId === userId).map((r) => r.issueId)).size
  const others = db.users
    .filter((u) => u.visible && u.id !== me.id)
    .map((u) => ({ user: u, shared: u.interests.filter((id) => me.interests.includes(id)), active: issuesActiveOn(u.id) }))
    .filter((o) => o.shared.length > 0)
  const maxActive = Math.max(1, ...others.map((o) => o.active))

  const people = others.map(({ user: other, shared, active }): PersonMatch => {
    const miles = Math.round(milesBetween(me, other))
    const breakdown = {
      interest: shared.length / Math.max(1, me.interests.length),
      distance: distanceScore(miles, PEOPLE_RADIUS_MILES),
      activity: active / maxActive,
    }
    const w = RECOMMENDATION_WEIGHTS.people
    const reasons = {
      interest: `Shares ${plural(shared.length, 'interest')}`,
      distance: miles < SAME_CITY_MILES ? `Also in ${other.city}` : `${miles} mi away`,
      activity: `Active on ${plural(active, 'issue')}`,
    }
    return {
      person: toPublic(other),
      score: weigh(w, breakdown),
      breakdown,
      sharedInterests: shared,
      distanceMiles: miles,
      reason: reasons[topSignal(w, breakdown)],
    }
  })

  const best = <T extends { score: number }>(list: T[]) => list.sort((a, b) => b.score - a.score).slice(0, RECOMMENDATION_LIMIT)
  return respond({ issues: best(issues), people: best(people) })
}

// ---------- Datasets & analytics ----------

export function getDatasets(): Promise<Dataset[]> {
  return respond(db.datasets)
}

export function getDataset(id: ID): Promise<Dataset | null> {
  return respond(db.datasets.find((d) => d.id === id) ?? null)
}

/** Parse CSV text into rows of fields. Handles quoted commas, quotes ("") and newlines. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (ch === '"') quoted = false
      else field += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(field.trim()); field = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field.trim()); field = ''
      if (row.some((f) => f !== '')) rows.push(row)
      row = []
    } else field += ch
  }
  row.push(field.trim())
  if (row.some((f) => f !== '')) rows.push(row)
  return rows
}

/** Give repeated or blank headers unique names: "a", "a_2", "column_3". */
function uniqueHeaders(header: string[]): string[] {
  const taken = new Set<string>()
  return header.map((raw, i) => {
    const base = raw || `column_${i + 1}`
    let name = base
    for (let n = 2; taken.has(name); n++) name = `${base}_${n}`
    taken.add(name)
    return name
  })
}

const NUMBER = /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/

function inferType(values: string[]): DatasetColumn['type'] {
  const present = values.filter((v) => v !== '')
  if (present.length === 0) return 'string'
  if (present.every((v) => NUMBER.test(v))) return 'number'
  if (present.every((v) => /^\d{4}-\d{2}(-\d{2})?/.test(v) && !Number.isNaN(Date.parse(v)))) return 'date'
  return 'string'
}

/** Parses the CSV in the browser. Anyone can upload; signed-in uploads are owned by the uploader. */
export async function uploadDataset(name: string, csv: string): Promise<Dataset> {
  const owner = db.users.find((u) => u.id === actingUserId) ?? null
  const parsed = parseCsv(csv)
  if (parsed.length < 2) return fail('That CSV needs a header row and at least one data row.')
  const header = uniqueHeaders(parsed[0])
  const raw = parsed.slice(1)
  const columns: DatasetColumn[] = header.map((col, i) => ({ name: col, type: inferType(raw.map((r) => r[i] ?? '')) }))
  const rows: DatasetRow[] = raw.map((r) => Object.fromEntries(columns.map((col, i) => {
    const value = r[i] ?? ''
    if (value === '') return [col.name, null]
    return [col.name, col.type === 'number' ? Number(value) : value]
  })))
  const dataset: Dataset = {
    id: nextId('datasets'),
    name: name.trim() || 'Untitled dataset',
    description: `Your file, ${rows.length} rows.`,
    sourceName: 'Uploaded CSV',
    ownerId: owner?.id ?? null,
    columns,
    rows,
    createdAt: now(),
  }
  db.datasets.push(dataset)
  return respond(dataset)
}

const TOP_CATEGORIES = 3

/** A short profile: row count and, per column, missing/distinct counts plus a range or top values. */
export async function profileDataset(id: ID): Promise<DatasetProfile> {
  const dataset = db.datasets.find((d) => d.id === id)
  if (!dataset) return fail('Dataset not found.')
  const columns = dataset.columns.map((col) => {
    const values = dataset.rows.map((r) => r[col.name])
    const present = values.filter((v) => v !== null && v !== '')
    const stats: DatasetProfile['columns'][number] = {
      ...col,
      missing: values.length - present.length,
      distinct: new Set(present).size,
    }
    if (col.type === 'number' && present.length > 0) {
      const nums = present as number[]
      stats.min = nums.reduce((a, b) => Math.min(a, b))
      stats.max = nums.reduce((a, b) => Math.max(a, b))
      stats.mean = Math.round((nums.reduce((sum, n) => sum + n, 0) / nums.length) * 100) / 100
    }
    if (col.type === 'string' && present.length > 0) {
      const counts = new Map<string, number>()
      for (const v of present) counts.set(String(v), (counts.get(String(v)) ?? 0) + 1)
      stats.top = [...counts]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
        .slice(0, TOP_CATEGORIES)
    }
    if (col.type === 'date' && present.length > 0) {
      const sorted = present.map(String).sort()
      stats.from = sorted[0]
      stats.to = sorted[sorted.length - 1]
    }
    return stats
  })
  return respond({ rowCount: dataset.rows.length, columns })
}

// ---------- Asking questions about a dataset ----------
//
// PLACEHOLDER FOR THE PYTHON BACKEND. The real Data Analytics Engine (Python) will
// interpret the question, run the statistics, and return this same DatasetAnswer
// shape. The keyword matching below only imitates it so the UI can be built now:
// when the backend exists, replace askDataset and suggestQuestions with API calls.

const fmtNum = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 })

/** "turnout_pct" → "turnout %", "rate_per_100k" → "rate per 100k". */
const humanize = (column: string) => column.replace(/_pct$/, ' %').replace(/_/g, ' ')

const pluralize = (noun: string) => (/[^aeiou]y$/.test(noun) ? `${noun.slice(0, -1)}ies` : /s$/.test(noun) ? noun : `${noun}s`)

const TIME_NAME = /^(year|month|date|day|week|quarter|period)$|_(year|date|month)$/i
// Words too common in column names to tell columns apart ("median rent" vs "median income").
const GENERIC_WORDS = new Set(['median', 'mean', 'average', 'avg', 'total', 'number', 'per', 'pct', 'percent', 'count', 'rate'])

const stem = (word: string) => word.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/ies$/, 'y').replace(/s$/, '')
const wordsOf = (text: string) => text.split(/[^a-zA-Z0-9]+/).map(stem).filter((w) => w.length > 2)

/** Columns the question names, best match first. */
function mentionedColumns(question: string, columns: DatasetColumn[]) {
  const asked = new Set(wordsOf(question))
  return columns
    .map((col) => {
      const words = wordsOf(col.name)
      const specific = words.filter((w) => !GENERIC_WORDS.has(w))
      const score = specific.filter((w) => asked.has(w)).length * 2 + words.filter((w) => asked.has(w)).length
      return { col, score }
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((m) => m.col)
}

/** What each column can be used for in an answer. */
function columnRoles(dataset: Dataset) {
  const distinct = (name: string) => new Set(dataset.rows.map((r) => r[name]).filter((v) => v !== null && v !== '')).size
  const timeLike = (c: DatasetColumn) => c.type === 'date' || TIME_NAME.test(c.name)
  const text = dataset.columns.filter((c) => c.type === 'string')
  return {
    /** Numbers worth measuring (not years or dates). */
    measures: dataset.columns.filter((c) => c.type === 'number' && !timeLike(c)),
    /** The text column that names each row, e.g. city. */
    names: [...text].sort((a, b) => distinct(b.name) - distinct(a.name))[0] as DatasetColumn | undefined,
    /** Text columns that split rows into a few groups, e.g. region. */
    groups: text
      .filter((c) => distinct(c.name) >= 2 && distinct(c.name) < dataset.rows.length)
      .sort((a, b) => distinct(b.name) - distinct(a.name)),
    /** A date or year column with more than one value. */
    time: dataset.columns.find((c) => timeLike(c) && distinct(c.name) > 1),
  }
}

const numberAt = (row: DatasetRow, column: string) => (typeof row[column] === 'number' ? (row[column] as number) : null)
const meanOf = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length

function pearson(pairs: [number, number][]) {
  const mx = meanOf(pairs.map((p) => p[0]))
  const my = meanOf(pairs.map((p) => p[1]))
  let num = 0
  let dx = 0
  let dy = 0
  for (const [x, y] of pairs) {
    num += (x - mx) * (y - my)
    dx += (x - mx) ** 2
    dy += (y - my) ** 2
  }
  return dx === 0 || dy === 0 ? 0 : num / Math.sqrt(dx * dy)
}

const ASKS = {
  correlation: /\b(relat|correlat|connect|associat|link|versus|vs\b)|go(es)? together|move(s)? together|track(s)? with/i,
  trend: /\b(trend|over time|chang|grow|rise|rising|rose|fall|fell|falling|increas|decreas|since)/i,
  comparison: /\b(compar|across|between|differ|by\b|each\b|per\b)/i,
  lowest: /\b(lowest|least|fewest|smallest|bottom|minimum)\b/i,
}

const BAR_LIMIT = 10

export function suggestQuestions(datasetId: ID): Promise<string[]> {
  const dataset = db.datasets.find((d) => d.id === datasetId)
  if (!dataset) return respond([])
  const { measures, names, groups, time } = columnRoles(dataset)
  const first = measures[0] && humanize(measures[0].name)
  const last = measures.at(-1) && humanize(measures.at(-1)!.name)
  const ideas = [
    first && names && `Which ${humanize(names.name)} has the highest ${first}?`,
    first && time && `How has ${first} changed over time?`,
    last && groups[0] && `How does ${last} compare by ${humanize(groups[0].name)}?`,
    measures.length >= 2 && `Is ${humanize(measures[0].name)} related to ${humanize(measures[1].name)}?`,
    last && groups[1] && `How does ${last} compare by ${humanize(groups[1].name)}?`,
  ].filter((q): q is string => Boolean(q))
  return respond(ideas.slice(0, 3))
}

export async function askDataset(datasetId: ID, question: string): Promise<DatasetAnswer> {
  const dataset = db.datasets.find((d) => d.id === datasetId)
  if (!dataset) return fail('Dataset not found.')
  const q = question.trim()
  if (!q) return fail('Ask a question first.')

  const { measures, names, groups, time } = columnRoles(dataset)
  const mentioned = mentionedColumns(q, dataset.columns)
  const mentionedMeasures = mentioned.filter((c) => measures.includes(c))
  const measure = mentionedMeasures[0] ?? measures[0]
  if (!measure) return fail('This data has no numbers to measure yet. Try a dataset with a number column.')
  const m = humanize(measure.name)
  const steps: string[] = [`What is being measured? ${m}.`]

  // Correlation: two measures that move together (or don't).
  if (ASKS.correlation.test(q) && measures.length >= 2) {
    const other = mentionedMeasures.find((c) => c !== measure) ?? measures.find((c) => c !== measure)!
    const o = humanize(other.name)
    const points = dataset.rows
      .map((row) => ({ row, x: numberAt(row, measure.name), y: numberAt(row, other.name) }))
      .filter((p): p is { row: DatasetRow; x: number; y: number } => p.x !== null && p.y !== null)
    if (points.length < 3) return fail(`Too few rows have both ${m} and ${o} to compare.`)
    const r = pearson(points.map((p) => [p.x, p.y]))
    const strength = Math.abs(r) >= 0.7 ? 'strong' : Math.abs(r) >= 0.3 ? 'moderate' : 'weak'
    const direction = r >= 0 ? 'positive' : 'negative'
    const things = names ? pluralize(humanize(names.name)) : 'rows'
    steps.push(
      `What is it compared with? ${o}.`,
      `How many ${things} have both? ${points.length}.`,
      `What is the correlation (r)? ${r.toFixed(2)}, ${strength} and ${direction}.`,
    )
    return respond({
      question: q,
      kind: 'correlation',
      chart: {
        type: 'scatter',
        data: points.map((p) => ({ x: p.x, y: p.y, label: names ? String(p.row[names.name] ?? '') : '' })),
        xKey: 'x',
        yKey: 'y',
        xLabel: m,
        yLabel: o,
        labelKey: 'label',
      },
      answer: strength === 'weak'
        ? `${m} and ${o} barely move together (r = ${r.toFixed(2)}). Knowing one tells you little about the other here.`
        : `${m} and ${o} have a ${strength} ${direction} relationship (r = ${r.toFixed(2)}). ${things[0].toUpperCase()}${things.slice(1)} with higher ${m} tend to have ${direction === 'positive' ? 'higher' : 'lower'} ${o}, though that alone doesn’t show cause.`,
      subQuestions: steps,
    })
  }

  // Trend: the measure's average at each point in time.
  if (ASKS.trend.test(q) && time) {
    const byTime = new Map<string | number, number[]>()
    for (const row of dataset.rows) {
      const t = row[time.name]
      const v = numberAt(row, measure.name)
      if (t === null || t === '' || v === null) continue
      byTime.set(t, [...(byTime.get(t) ?? []), v])
    }
    const series = [...byTime]
      .map(([t, values]) => ({ t, v: meanOf(values) }))
      .sort((a, b) => (typeof a.t === 'number' && typeof b.t === 'number' ? a.t - b.t : String(a.t).localeCompare(String(b.t))))
    if (series.length < 2) return fail(`There’s only one ${humanize(time.name)} in this data, so there’s no trend to show.`)
    const start = series[0]
    const end = series[series.length - 1]
    const peak = series.reduce((best, p) => (p.v > best.v ? p : best))
    const change = start.v === 0 ? null : ((end.v - start.v) / Math.abs(start.v)) * 100
    steps.push(
      `Which column is time? ${humanize(time.name)}.`,
      `What is the average ${m} at each point? ${series.length} points.`,
      `Where does it start and end? ${fmtNum(start.v)} → ${fmtNum(end.v)}.`,
    )
    return respond({
      question: q,
      kind: 'trend',
      chart: { type: 'line', data: series.map((p) => ({ t: String(p.t), v: Math.round(p.v * 10) / 10 })), xKey: 't', yKey: 'v', xLabel: humanize(time.name), yLabel: m },
      answer: `${m} went from ${fmtNum(start.v)} in ${start.t} to ${fmtNum(end.v)} in ${end.t}${change === null ? '' : `, ${change >= 0 ? 'up' : 'down'} ${fmtNum(Math.abs(change))}%`}. It peaked at ${fmtNum(peak.v)} in ${peak.t}.`,
      subQuestions: steps,
    })
  }
  if (ASKS.trend.test(q) && !time) steps.push('Is there a time column to show a trend? No, so this ranks the rows instead.')

  // Group comparison: the measure's average in each group.
  const group = mentioned.find((c) => groups.includes(c)) ?? (ASKS.comparison.test(q) ? groups[0] : undefined)
  if (group) {
    const byGroup = new Map<string, number[]>()
    for (const row of dataset.rows) {
      const g = row[group.name]
      const v = numberAt(row, measure.name)
      if (g === null || g === '' || v === null) continue
      byGroup.set(String(g), [...(byGroup.get(String(g)) ?? []), v])
    }
    const averages = [...byGroup].map(([g, values]) => ({ g, v: meanOf(values), n: values.length })).sort((a, b) => b.v - a.v)
    const top = averages[0]
    const bottom = averages[averages.length - 1]
    const g = humanize(group.name)
    steps.push(
      `How should rows be grouped? By ${g}, ${averages.length} groups.`,
      `What is the average ${m} in each group? ${averages.map((a) => `${a.g}: ${fmtNum(a.v)}`).join(', ')}.`,
      `Which group is highest and lowest? ${top.g} and ${bottom.g}.`,
    )
    return respond({
      question: q,
      kind: 'comparison',
      chart: { type: 'bar', data: averages.slice(0, BAR_LIMIT).map((a) => ({ group: a.g, value: Math.round(a.v * 10) / 10 })), xKey: 'group', yKey: 'value', xLabel: g, yLabel: `average ${m}` },
      answer: `By ${g}, ${top.g} has the highest average ${m} (${fmtNum(top.v)}) and ${bottom.g} the lowest (${fmtNum(bottom.v)}). That’s a gap of ${fmtNum(top.v - bottom.v)}.`,
      subQuestions: steps,
    })
  }

  // Aggregation: rank the rows by the measure and give the average.
  const lowest = ASKS.lowest.test(q)
  const ranked = dataset.rows
    .map((row, i) => ({ name: names ? String(row[names.name] ?? `Row ${i + 1}`) : `Row ${i + 1}`, v: numberAt(row, measure.name) }))
    .filter((r): r is { name: string; v: number } => r.v !== null)
    .sort((a, b) => (lowest ? a.v - b.v : b.v - a.v))
  if (ranked.length === 0) return fail(`No rows have a value for ${m}.`)
  const avg = meanOf(ranked.map((r) => r.v))
  const unit = names ? humanize(names.name) : 'row'
  const word = lowest ? 'lowest' : 'highest'
  steps.push(
    `What names each row? ${unit}.`,
    `Which ${unit} has the ${word} ${m}? ${ranked[0].name}, ${fmtNum(ranked[0].v)}.`,
    `What is the average across all ${ranked.length}? ${fmtNum(avg)}.`,
  )
  return respond({
    question: q,
    kind: 'aggregation',
    chart: { type: 'bar', data: ranked.slice(0, BAR_LIMIT).map((r) => ({ group: r.name, value: r.v })), xKey: 'group', yKey: 'value', xLabel: unit, yLabel: m },
    answer: `${ranked[0].name} has the ${word} ${m}: ${fmtNum(ranked[0].v)}. The average across all ${ranked.length} ${pluralize(unit)} is ${fmtNum(avg)}.`,
    subQuestions: steps,
  })
}
