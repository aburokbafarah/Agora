# Recommended compact relational reference

**Version: closure-v1 — recommended, not approved.** Existing row counts refer to preserved pre-closure files, not full conformance to newly proposed fields.

Proposed logical contract; no SQL or database loaded. PK under `PK`; alternate keys under `AK`. NULL semantics and precise domains are in relational_schema.json / FD_WORKSHEET.md.

| Relation | Attributes | Keys | Rows on disk |
|---|---|---|---:|
| dataset | dataset_id, name, namespace, publisher | PK dataset_id; AK namespace | 5 |
| dataset_version | captured_at, dataset_id, geographic_basis, release_label, version_id, declared_crs? | PK version_id; AK  | 6 |
| source_asset | asset_id, asset_name, byte_count, format, raw_path, role, sha256, url, version_id | PK asset_id; AK version_id,asset_name; raw_path | 32 |
| source_record | asset_id, disposition, reason?, record_id, row_ordinal, source_key | PK record_id; AK asset_id,source_key; asset_id,row_ordinal | 159,993 |
| geography | geography_id, geoid, parent_geography_id?, namespace, geo_type, definition_vintage | PK geography_id; AK namespace,geo_type,definition_vintage,geoid | 1,789 |
| geography_boundary | geography_id, geometry_status, geometry_wkb_hex, internal_latitude, internal_longitude, label, land_area_m2, source_record_id, version_id, water_area_m2 | PK geography_id,version_id; AK source_record_id | 3,392 |
| indicator | case_definition_period, code, definition, definition_url, definition_version, indicator_id, interpretation_limit, label, namespace, unit, universe, value_kind, definition_asset_id | PK indicator_id; AK namespace,code,definition_version | 22 |
| period | end_date, label, period_id, period_kind, start_date | PK period_id; AK period_kind,start_date | 2 |
| evidence | evidence_id, evidence_kind | PK evidence_id; AK  | 38,094 |
| observation_series | estimate_type, indicator_id, period_id, series_id, version_id, method_id | PK series_id; AK version_id,indicator_id,estimate_type | 22 |
| observation | censor_threshold?, evidence_id, geography_id, quality_status, series_id, value?, source_record_id?, moe?, moe_status, ci_low?, ci_high? | PK evidence_id; AK series_id,geography_id | 37,246 |
| uncertainty_method | confidence_level?, description, method_id | PK method_id; AK  | 3 |
| derivation_input | component_evidence_id, derived_evidence_id, input_role | PK derived_evidence_id,input_role; AK  | 15,264 |
| crash_record | county_geography_id?, evidence_id, fatalities, hour?, minute?, occurred_on, source_record_id, version_id, st_case | PK evidence_id; AK version_id,st_case; source_record_id | 848 |
| organization | ein?, organization_id, display_name, official_url?, verification_state, identity_checked_at?, identity_reviewer_id?, verification_note? | PK organization_id; AK  | 44,650 |
| organization_snapshot | asset_amount?, income_amount?, mailing_city?, mailing_state?, name, ntee_code?, organization_id, revenue_amount?, ruling_period?, ruling_status, source_record_id, status_code?, subsection_code?, tax_period?, tax_period_status, version_id | PK organization_id,version_id; AK source_record_id | 44,650 |
| location | location_id, city, state, country, latitude?, longitude? | PK location_id; AK city,state,country | 0 |
| user | user_id, username?, display_name, bio?, latitude?, longitude?, map_visibility, joined_on, location_id?, auth_subject?, account_state | PK user_id; AK  | 0 |
| admin | user_id, role_active | PK user_id; AK  | 0 |
| connects | requester_id, addressee_id, status, since | PK requester_id,addressee_id; AK  | 0 |
| issue | issue_id, title, description, created_at, poster_id, content_origin, publication_state, publisher_id?, published_at? | PK issue_id; AK  | 0 |
| local_issue | issue_id, status, photo_url?, location_id? | PK issue_id; AK  | 0 |
| world_issue | issue_id, scope | PK issue_id; AK  | 0 |
| category | category_id, name, description | PK category_id; AK name | 0 |
| belongs_to | issue_id, category_id | PK issue_id,category_id; AK  | 0 |
| interested_in | user_id, category_id, weight | PK user_id,category_id; AK  | 0 |
| follows | user_id, issue_id, followed_at | PK user_id,issue_id; AK  | 0 |
| comment | comment_id, body?, created_at, author_id, issue_id, visibility_state | PK comment_id; AK  | 0 |
| report | report_id, reason, details?, status, filer_id, reviewer_id?, comment_id?, issue_id? | PK report_id; AK  | 0 |
| opportunity | opportunity_id, title, description, url?, organization_display_text, approval_status, issue_id, location_id?, organization_id?, verification_url?, verified_at?, verification_note?, curator_user_id, publication_state, publisher_id?, published_at?, route_state, route_checked_at? | PK opportunity_id; AK  | 0 |
| volunteer_shift | opportunity_id, shift_date, hours_needed | PK opportunity_id; AK  | 0 |
| petition | opportunity_id, signature_goal, deadline | PK opportunity_id; AK  | 0 |
| event | opportunity_id, start_time, end_time, venue | PK opportunity_id; AK  | 0 |
| contribution | contribution_id, type, hours?, notes?, occurred_on, user_id, direct_issue_id?, opportunity_id? | PK contribution_id; AK  | 0 |
| issue_evidence | issue_id, evidence_id, author_id, rationale, linked_at | PK issue_id,evidence_id; AK  | 0 |
| analysis_query | query_id, question, status, asked_at, asker_id, dataset_id | PK query_id; AK  | 0 |
| analysis_input | query_id, input_role, version_id | PK query_id,input_role; AK  | 0 |
| analysis_result | query_id, result_no, sub_question, method, value?, p_value? | PK query_id,result_no; AK  | 0 |
| local_issue_geography | issue_id, geography_id, reviewer_id, source_url?, note, reviewed_at | PK issue_id,geography_id; AK  | 0 |
| opportunity_geography | opportunity_id, geography_id, reviewer_id, source_url, note, reviewed_at | PK opportunity_id,geography_id; AK  | 0 |
| comment_reply | child_comment_id, parent_comment_id | PK child_comment_id; AK  | 0 |
| geography_compatibility | compatibility_id, source_version_id, geography_id, target_version_id, operation, policy_revision, decision, valid_from, valid_until, reviewer_id?, rationale | PK compatibility_id; AK source_version_id,geography_id,target_version_id,operation,policy_revision | 0 |
