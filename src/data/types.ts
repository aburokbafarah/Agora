// Types that mirror the relational schema. Field names are camelCase here;
// api.ts is the only place that will map to/from the Python API's snake_case.

export type ID = number
/** ISO 8601 timestamp, e.g. "2026-09-14T15:30:00Z". */
export type Timestamp = string

/** Two-letter USPS state code. */
export type StateCode =
  | 'AL' | 'AK' | 'AZ' | 'AR' | 'CA' | 'CO' | 'CT' | 'DE' | 'DC' | 'FL' | 'GA' | 'HI' | 'ID'
  | 'IL' | 'IN' | 'IA' | 'KS' | 'KY' | 'LA' | 'ME' | 'MD' | 'MA' | 'MI' | 'MN' | 'MS' | 'MO'
  | 'MT' | 'NE' | 'NV' | 'NH' | 'NJ' | 'NM' | 'NY' | 'NC' | 'ND' | 'OH' | 'OK' | 'OR' | 'PA'
  | 'RI' | 'SC' | 'SD' | 'TN' | 'TX' | 'UT' | 'VT' | 'VA' | 'WA' | 'WV' | 'WI' | 'WY'

/** City-level location. Coordinates are the city center, never a person's exact location. */
export interface Location {
  city: string
  state: StateCode
  zip?: string
  lat: number
  lng: number
}

// ---------- Category ----------

export type CategorySlug =
  | 'housing'
  | 'environment'
  | 'education'
  | 'health'
  | 'transportation'
  | 'public-safety'
  | 'economy'
  | 'democracy'

export interface Category {
  id: ID
  slug: CategorySlug
  name: string
  /** Used only for small tags. */
  color: string
}

// ---------- User ----------

export interface User extends Location {
  id: ID
  name: string
  email: string
  bio?: string
  /** Category ids the user cares about. */
  interests: ID[]
  /** Opt-in: hidden from matching and maps unless true. */
  visible: boolean
  createdAt: Timestamp
}

/**
 * What other people may see of a user. Never the email. Location is city-level,
 * and is null (with no interests) for users who have not opted in to being visible.
 */
export interface PublicUser {
  id: ID
  name: string
  bio?: string
  city: string | null
  state: StateCode | null
  lat: number | null
  lng: number | null
  interests: ID[]
}

// ---------- Issue ----------

/** "national" = federal/broad ("World Issues"); "local" = city/county/state ("Local Issues"). */
export type IssueScope = 'national' | 'local'

export type IssueOrigin = 'seed' | 'user'

export interface Issue {
  id: ID
  title: string
  summary: string
  categoryId: ID
  scope: IssueScope
  /** Present for local issues; null for national ones. */
  city: string | null
  state: StateCode | null
  zip?: string | null
  lat: number | null
  lng: number | null
  origin: IssueOrigin
  /** Null for issues seeded from public datasets. */
  authorId: ID | null
  sourceName?: string
  sourceUrl?: string
  createdAt: Timestamp
  updatedAt: Timestamp
}

// ---------- Comment ----------

export interface Comment {
  id: ID
  issueId: ID
  userId: ID
  body: string
  createdAt: Timestamp
  updatedAt: Timestamp
}

// ---------- Contribution ----------

export type ContributionKind = 'pledge' | 'volunteer' | 'resource' | 'endorse'

interface ContributionBase {
  id: ID
  issueId: ID
  userId: ID
  createdAt: Timestamp
}

/** "I commit to X." */
export interface PledgeContribution extends ContributionBase {
  kind: 'pledge'
  text: string
}

/** Sign up to help. */
export interface VolunteerContribution extends ContributionBase {
  kind: 'volunteer'
  note?: string
}

/** A shared link with a title. */
export interface ResourceContribution extends ContributionBase {
  kind: 'resource'
  title: string
  url: string
}

/** One-tap support. At most one per user per issue (toggle). */
export interface EndorseContribution extends ContributionBase {
  kind: 'endorse'
}

export type Contribution =
  | PledgeContribution
  | VolunteerContribution
  | ResourceContribution
  | EndorseContribution

// ---------- Dataset ----------

export type ColumnType = 'number' | 'string' | 'date'

export interface DatasetColumn {
  name: string
  type: ColumnType
}

export type DatasetRow = Record<string, string | number | null>

export interface Dataset {
  id: ID
  name: string
  description: string
  sourceName: string
  sourceUrl?: string
  /** Null for sample datasets; set for user uploads. */
  ownerId: ID | null
  columns: DatasetColumn[]
  rows: DatasetRow[]
  createdAt: Timestamp
}

// ---------- API shapes ----------

/** An issue plus the numbers a card or detail page needs. */
export interface IssueSummary extends Issue {
  supporterCount: number
  commentCount: number
  contributionCount: number
}

export interface CommentWithAuthor extends Comment {
  author: PublicUser
}

export type ContributionWithAuthor = Contribution & { author: PublicUser }

export type ContributionWithIssue = ContributionWithAuthor & { issueTitle: string }

export type IssueSort = 'newest' | 'popular'

export interface IssueFilters {
  categoryId?: ID
  city?: string
  state?: StateCode
  scope?: IssueScope
  /** Keyword matched against title and summary. */
  q?: string
  /** Only issues this user raised. */
  authorId?: ID
  sort?: IssueSort
}

export type NewIssue = Pick<Issue, 'title' | 'summary' | 'categoryId' | 'scope' | 'sourceName' | 'sourceUrl'> & {
  city?: string
  state?: StateCode
  zip?: string
}

export type IssuePatch = Partial<NewIssue>

export type NewContribution =
  | { kind: 'pledge'; text: string }
  | { kind: 'volunteer'; note?: string }
  | { kind: 'resource'; title: string; url: string }
  | { kind: 'endorse' }

/** Editable fields; only the ones that apply to the contribution's kind are used. */
export type ContributionPatch = { text?: string; note?: string; title?: string; url?: string }

export interface SignUpInput {
  name: string
  email: string
  password: string
  city: string
  state: StateCode
  interests: ID[]
  visible: boolean
}

export interface StateOption {
  code: StateCode
  name: string
}

export interface CityOption {
  city: string
  state: StateCode
}

export type ProfilePatch = Partial<Pick<User, 'name' | 'bio' | 'city' | 'state' | 'zip' | 'interests' | 'visible'>>

/** Each signal scored 0–1 before weighting. */
export interface ScoreBreakdown {
  /** Overlap with the viewer's interests. */
  interest: number
  /** Closer is higher. */
  distance: number
  /** Comments and contributions. */
  activity: number
}

export interface IssueRecommendation {
  issue: IssueSummary
  score: number
  breakdown: ScoreBreakdown
  /** Miles from the viewer's city; null for national issues. */
  distanceMiles: number | null
  /** Why it's recommended, e.g. "12 mi away". */
  reason: string
}

export interface PersonMatch {
  /** Always a visible (opted-in) user, so location fields are set. */
  person: PublicUser
  score: number
  breakdown: ScoreBreakdown
  sharedInterests: ID[]
  distanceMiles: number
  /** Why they're a match, e.g. "Shares 3 interests". */
  reason: string
}

export interface Recommendations {
  issues: IssueRecommendation[]
  people: PersonMatch[]
}

export interface DatasetProfile {
  rowCount: number
  columns: Array<DatasetColumn & {
    missing: number
    distinct: number
    /** Number columns. */
    min?: number
    max?: number
    mean?: number
    /** Text columns: the most common values, most frequent first. */
    top?: { value: string; count: number }[]
    /** Date columns: earliest and latest value. */
    from?: string
    to?: string
  }>
}

// ---------- Analytics answers ----------

export type AnalysisKind = 'aggregation' | 'comparison' | 'trend' | 'correlation'

export type ChartPoint = Record<string, string | number>

/** Everything a chart needs; the UI picks the recharts component from `type`. */
export interface ChartSpec {
  type: 'bar' | 'line' | 'scatter'
  data: ChartPoint[]
  xKey: string
  yKey: string
  xLabel: string
  yLabel: string
  /** Scatter only: the field that names each point, e.g. "city". */
  labelKey?: string
}

export interface DatasetAnswer {
  question: string
  kind: AnalysisKind
  chart: ChartSpec
  /** One short paragraph. */
  answer: string
  /** The smaller questions answered along the way, in order. */
  subQuestions: string[]
}
