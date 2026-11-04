export type Page<T> = { items: T[]; next: string | null }
export type Indicator = { indicator_id: string; code: string; label: string; definition: string; universe: string; unit: string; definition_url: string; interpretation_limit: string; case_definition_period: string }
export type Geography = { geography_id: string; geoid: string; geo_type: 'state' | 'county' | 'tract'; definition_vintage: string; parent_geography_id: string | null }
export type Evidence = { evidence_id: string; geography_id: string; geoid: string; indicator_id: string; code: string; label: string; value: string | null; quality_status: string; censor_threshold: string | null; unit: string; universe: string; period_id: string; start_date: string; end_date: string; estimate_type: string; version_id: string; moe: string | null; moe_status: string; ci_low: string | null; ci_high: string | null; confidence_level: string }
export type Provenance = { evidence_id: string; fact_kind: string; version_id: string; release_label?: string; source_url: string; asset_sha256: string; source_key: string; row_ordinal: number }
export type Issue = { issue_id: string; title: string; description: string; created_at: string; published_at: string }
export type Citation = Provenance & { rationale: string; linked_at: string }
export type IssueDetail = Issue & { categories: { category_id: string; name: string }[]; scope: { geography_id: string }[]; citations: Citation[]; citations_next: string | null }
export type Comment = { comment_id: string; issue_id: string; body: string; created_at: string; revision: number; author_display_name: string; is_owner?: boolean }
export type CreatedComment = Comment & { replayed: boolean }
export type Profile = { user_id: string; username: string; display_name: string; account_state: 'active'; joined_on: string; is_admin?: boolean }
export type NewIssue = { title: string; description: string; category_id: string; category_name: string; geoid: string; citations: { evidence_id: string; rationale: string }[] }

export type CrashSummary = { county_geoid: string; version_id: string; crash_year: number; crashes: number; fatalities: number }
