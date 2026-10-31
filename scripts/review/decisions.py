"""Reviewed placement policy; no SQL or application implementation."""
EXTERNAL={
'source_value':'Retain exact scalar tokens in checksummed JSONL, resolved by asset/row key; avoid 798,934 audit cells in application joins.',
'quality_warning':'Retain 62,017 diagnostics externally; observation quality remains queryable in-app.',
 'transformation':'Code/rules/environment hashes belong in the durable release manifest; immutable transform identity remains on derivation metadata externally.',
 'curation_release':'Bundle publication/actor record is an external automated release manifest, not a fabricated application User.',
 'scope':'Two scope definitions are versioned team configuration, not user-generated civic facts.',
 'geography_scope':'Pilot/comparison membership remains checksummed configuration; query exact county ancestry, not city inference.',
 'geography_scheme':'Fold namespace/type/vintage into Geography identity; scheme registry/width rules external. No WKT or repeated scheme label in Geography.',
 'crs':'Registered WKT and QC toolchain external; declared CRS code on DatasetVersion for geometry captures.',
 'geometry_layer':'Geometry-bearing capture is a DatasetVersion with nullable declared_crs; no identityless subtype table.',
 'geography_alignment':'Keep explicit capture-pair/GEOID compatibility gate in durable external registry; application must validate it before comparison/map joins.',
 'indicator_source':'One reviewed definition asset per initial Indicator; fold definition_asset_id into Indicator. Additional references remain external registry.',
 'recommendation_policy':'Versioned weights, algorithm, null-distance and eligibility rules are legitimate external policy configuration; include policy hash in every computed explanation.'}
DEFER={
'message':'Defer private messaging from recommended first implementation; original promise retained for team approval, not silently deleted.',
'asset_upload':'Defer arbitrary user dataset uploads and human receipt tracking; current imports are automated. Analytics uses approved pinned datasets first.',
'column':'Defer database-resident upload profiler; existing field profiles remain external files. Needed again if arbitrary uploads approved.',
'statistic':'Defer manual generic numeric evidence; use reviewed typed observations and crash records first. Restore subtype only with a real input contract.'}
COMPUTED={'recommends_user':'Compute eligible user matching and explanation per request; persistent pair cache has invalidation/privacy cost without a requirement.',
'recommends_issue':'Compute issue ranking/explanation per request; no persisted stale score or duplicated total.'}
MERGE={
'source_observation':('observation','Nullable source_record_id and derived-series/input contract encode sourced versus derived observations with no one-to-one witness table.'),
'observation_uncertainty':('observation','Fold optional method/MOE/status/CI attributes into their owning estimate. Keep Method dictionary and constraints.'),
'derived_observation':('observation','A derived-ratio series and role-keyed DerivationInput identify derived values; numerator/denominator remain reproducible external audit fields, not redundant stored arithmetic.'),
'crash':('crash_record','Carry ST_CASE on versioned crash fact, CK(version,ST_CASE) under one-year capture contract. Cross-capture event key is computed from date year+ST_CASE; no second event row.'),
'comment_reply':('comment','Fold nullable parent_comment_id into Comment. Same-issue/cycle constraints still require cross-row enforcement.'),
'contribution_issue':('contribution','Fold nullable direct_issue_id and opportunity_id with XOR. Supported issue is derived through Opportunity when indirect; never copy it.'),
'contribution_opportunity':('contribution','Same XOR support representation; one optional opportunity per contribution, not another table.'),
'opportunity_organization':('opportunity','Fold optional verified organization FK and verification URL/time/note into Opportunity; at-most-one provider is the existing contract.')}
NEW={'local_issue_geography':'Explicit administrator-declared reporting scope; many-to-many, no inference from citations or city.',
'opportunity_geography':'Explicit reviewed action coverage, separate from venue or provider mailing location.'}
