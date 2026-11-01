> Historical pre-closure 40-relation review. Current focused recommendation: [DESIGN_CLOSURE.md](DESIGN_CLOSURE.md), closure-v1. Do not run the historical generator over the current model.

# Relation rationalization

**Recommendation: 40 implemented logical relations**, derived from individual needs, not a table-count target. Current proposal: 64. Keep 38 baseline relations, fold eight owner/support projections, externalize 12 audit/configuration relations, defer four feature relations, and compute two recommendation result sets. Add two necessary explicit scope associations. Deferred feature count is four relation contracts; upload/profiling is one coupled capability. No database is implemented.

Classes: A core application/evidence; B necessary association/integrity; C optional operational result; D external reproducibility/configuration; E deferred feature. Placement is separate from classification: a B projection can be folded without removing its integrity meaning.

SourceValue and warnings remain immutable checksummed files, not discarded data. The accepted bundle, original schema and original conceptual files remain untouched. The new candidate manifest references external audit hashes; durable storage/backup is a future publication condition, not a claim that a laptop path is sufficient production durability.

| Original relation | Class | Placement / target | Actual rows → proposed stored rows |
|---|---|---|---|
| dataset | A | application database | 5 → 5 |
| dataset_version | A | application database | 6 → 6 |
| source_asset | A | application database | 32 → 32 |
| source_record | B | restricted relational provenance | 159,993 → 159993 |
| source_value | D | external durable files/configuration | 798,934 → represented externally/folded |
| quality_warning | D | external durable files/configuration | 62,017 → represented externally/folded |
| transformation | D | external durable files/configuration | 1 → represented externally/folded |
| curation_release | D | external durable files/configuration | 1 → represented externally/folded |
| scope | D | external durable files/configuration | 2 → represented externally/folded |
| geography_scheme | D | external durable files/configuration | 3 → represented externally/folded |
| geography | A | application database | 1,789 → 1789 |
| geography_scope | D | external durable files/configuration | 1,872 → represented externally/folded |
| crs | D | external durable files/configuration | 1 → represented externally/folded |
| geometry_layer | D | external durable files/configuration | 2 → represented externally/folded |
| geography_boundary | A | application database | 3,392 → 3392 |
| geography_alignment | D | external durable files/configuration | 5,066 → represented externally/folded |
| indicator | A | application database | 22 → 22 |
| indicator_source | D | external durable files/configuration | 22 → represented externally/folded |
| period | B | application database | 2 → 2 |
| evidence | B | application database | 38,094 → 38094 |
| observation_series | B | application database | 22 → 22 |
| observation | A | application database | 37,246 → 37246 |
| source_observation | B | fold into observation | 33,854 → represented externally/folded |
| observation_uncertainty | B | fold into observation | 37,246 → represented externally/folded |
| uncertainty_method | B | application database | 3 → 3 |
| derived_observation | B | fold into observation | 3,392 → represented externally/folded |
| derivation_input | B | application database | 15,264 → 15264 |
| crash | B | fold into crash_record | 848 → represented externally/folded |
| crash_record | A | application database | 848 → 848 |
| organization | A | application database | 44,650 → 44650 |
| organization_snapshot | A | application database | 44,650 → 44650 |
| location | A | application database | 0 → 0 |
| user | A | application database | 0 → 0 |
| admin | B | application database | 0 → 0 |
| message | E | deferred design | 0 → 0 |
| connects | B | application database | 0 → 0 |
| recommendation_policy | D | external durable files/configuration | 0 → represented externally/folded |
| recommends_user | C | runtime result, not persisted relation | 0 → 0 |
| recommends_issue | C | runtime result, not persisted relation | 0 → 0 |
| issue | A | application database | 0 → 0 |
| local_issue | A | application database | 0 → 0 |
| world_issue | A | application database | 0 → 0 |
| category | A | application database | 0 → 0 |
| belongs_to | B | application database | 0 → 0 |
| interested_in | B | application database | 0 → 0 |
| follows | B | application database | 0 → 0 |
| comment | A | application database | 0 → 0 |
| comment_reply | B | fold into comment | 0 → represented externally/folded |
| report | B | application database | 0 → 0 |
| opportunity | A | application database | 0 → 0 |
| opportunity_organization | B | fold into opportunity | 0 → represented externally/folded |
| volunteer_shift | A | application database | 0 → 0 |
| petition | A | application database | 0 → 0 |
| event | A | application database | 0 → 0 |
| contribution | A | application database | 0 → 0 |
| contribution_issue | B | fold into contribution | 0 → represented externally/folded |
| contribution_opportunity | B | fold into contribution | 0 → represented externally/folded |
| issue_evidence | B | application database | 0 → 0 |
| asset_upload | E | deferred design | 0 → 0 |
| column | E | deferred design | 0 → 0 |
| statistic | E | deferred design | 0 → 0 |
| analysis_query | A | application database | 0 → 0 |
| analysis_input | B | application database | 0 → 0 |
| analysis_result | A | application database | 0 → 0 |

## Individual decisions

### dataset

A publisher product, independent of releases, files or uploaders.

**Serves / decision:** Publisher attribution and product browse

**Keys:** (dataset_id); (namespace). **Significant original FDs:** dataset_id → name,namespace,publisher; namespace → dataset_id,name,publisher.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### dataset_version

One immutable acquisition snapshot of a product; release labels alone are not unique.

**Serves / decision:** Pin comparison/citation to actual capture and declared geometry CRS

**Keys:** (version_id). **Significant original FDs:** version_id → captured_at,dataset_id,geographic_basis,release_label.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### source_asset

One exact received asset within a capture; identical hashes do not collapse distinct receipts.

**Serves / decision:** Open source URL/hash from a citation; essential file identity

**Keys:** (asset_id); (version_id,asset_name); (raw_path). **Significant original FDs:** asset_id → asset_name,byte_count,format,raw_path,role,sha256,url,version_id; version_id,asset_name → asset_id,byte_count,format,raw_path,role,sha256,url; raw_path → asset_id,asset_name,byte_count,format,role,sha256,url,version_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### source_record

One physical source row within an asset, including excluded rows and their disposition.

**Serves / decision:** Trace actual row/natural key without exposing its personal raw fields; restricted provenance

**Keys:** (record_id); (asset_id,source_key); (asset_id,row_ordinal). **Significant original FDs:** record_id → asset_id,disposition,reason,row_ordinal,source_key; asset_id,source_key → disposition,reason,record_id,row_ordinal; asset_id,row_ordinal → disposition,reason,record_id,source_key.

**Cost:** Retain 159,993 compact row locators including excluded-row disposition; restrict access and indexes. Removing it would make each source trace depend on parsing external catalogues. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### source_value

One restricted raw reader-value scalar for a retained source field; JSON is a typed scalar encoding.

**Serves / decision:** Retain exact scalar tokens in checksummed JSONL, resolved by asset/row key; avoid 798,934 audit cells in application joins.

**Keys:** (record_id,field_name). **Significant original FDs:** record_id,field_name → raw_json.

**Cost:** Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### quality_warning

One distinct source-row / field / warning-code diagnostic; not an extra substantive observation.

**Serves / decision:** Retain 62,017 diagnostics externally; observation quality remains queryable in-app.

**Keys:** (record_id,field_name,code). **Significant original FDs:** .

**Cost:** Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### transformation

One exact processing specification identified by pinned code/rules/review/environment hash mapping.

**Serves / decision:** Code/rules/environment hashes belong in the durable release manifest; immutable transform identity remains on derivation metadata externally.

**Keys:** (transformation_id). **Significant original FDs:** transformation_id → implementation_sha256,policy_version,rules_sha256.

**Cost:** Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### curation_release

One reproducible bundle definition. Actor_kind documents automation; no human uploader is fabricated.

**Serves / decision:** Bundle publication/actor record is an external automated release manifest, not a fabricated application User.

**Keys:** (curation_id); (transformation_id,input_fingerprint). **Significant original FDs:** curation_id → actor_kind,actor_user_id,input_fingerprint,transformation_id; transformation_id,input_fingerprint → actor_kind,actor_user_id,curation_id.

**Cost:** Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### scope

One declared comparison or pilot scope.

**Serves / decision:** Two scope definitions are versioned team configuration, not user-generated civic facts.

**Keys:** (scope_code). **Significant original FDs:** scope_code → label.

**Cost:** Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### geography_scheme

A geographic identifier namespace/type/definition-vintage, separating type metadata from each geography.

**Serves / decision:** Fold namespace/type/vintage into Geography identity; scheme registry/width rules external. No WKT or repeated scheme label in Geography.

**Keys:** (scheme_id); (namespace,geo_type,definition_vintage). **Significant original FDs:** scheme_id → definition_vintage,geo_type,namespace; namespace,geo_type,definition_vintage → scheme_id.

**Cost:** Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### geography

One reporting-unit identity within a scheme, not its polygon representation.

**Serves / decision:** Local scope, ancestry filtering, geography-specific evidence

**Keys:** (geography_id); (scheme_id,geoid). **Significant original FDs:** geography_id → geoid,parent_geography_id,scheme_id; scheme_id,geoid → geography_id,parent_geography_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### geography_scope

Membership of an existing reporting geography in a scope; not evidence of service coverage.

**Serves / decision:** Pilot/comparison membership remains checksummed configuration; query exact county ancestry, not city inference.

**Keys:** (geography_id,scope_code). **Significant original FDs:** .

**Cost:** Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### crs

One registered CRS definition, here the fixed EPSG:4269 definition.

**Serves / decision:** Registered WKT and QC toolchain external; declared CRS code on DatasetVersion for geometry captures.

**Keys:** (crs_id). **Significant original FDs:** crs_id → definition_wkt.

**Cost:** Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### geometry_layer

Geometry-bearing DatasetVersion ISA subset; one polygon layer per selected capture, with declared CRS/storage.

**Serves / decision:** Geometry-bearing capture is a DatasetVersion with nullable declared_crs; no identityless subtype table.

**Keys:** (version_id). **Significant original FDs:** version_id → crs_id,geometry_storage.

**Cost:** Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### geography_boundary

One reporting geography in one polygon layer, sourced by exactly one raw shapefile record.

**Serves / decision:** Choose a reviewed map layer for a reporting identity

**Keys:** (geography_id,version_id); (source_record_id). **Significant original FDs:** geography_id,version_id → geometry_status,geometry_wkb_hex,internal_latitude,internal_longitude,label,land_area_m2,source_record_id,water_area_m2; source_record_id → geography_id,geometry_status,geometry_wkb_hex,internal_latitude,internal_longitude,label,land_area_m2,version_id,water_area_m2.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### geography_alignment

One source version/reporting geography/candidate boundary layer correspondence with an explicit status.

**Serves / decision:** Keep explicit capture-pair/GEOID compatibility gate in durable external registry; application must validate it before comparison/map joins.

**Keys:** (source_version_id,geography_id,boundary_version_id). **Significant original FDs:** source_version_id,geography_id,boundary_version_id → alignment_status.

**Cost:** Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### indicator

One namespace/code/definition-version measure; definitions/universes/units are not repeated in observations.

**Serves / decision:** Interpret evidence definition, universe and unit

**Keys:** (indicator_id); (namespace,code,definition_version). **Significant original FDs:** indicator_id → case_definition_period,code,definition,definition_url,definition_version,interpretation_limit,label,namespace,unit,universe,value_kind; namespace,code,definition_version → case_definition_period,definition,definition_url,indicator_id,interpretation_limit,label,unit,universe,value_kind.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### indicator_source

A measure-definition reference to an acquired dictionary asset; local reviewed rules are also bundle inputs.

**Serves / decision:** One reviewed definition asset per initial Indicator; fold definition_asset_id into Indicator. Additional references remain external registry.

**Keys:** (indicator_id,asset_id). **Significant original FDs:** .

**Cost:** Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### period

One kind/start-defined reference window; kind fixes duration in this bounded design.

**Serves / decision:** Reject unlike reference windows; one dictionary defines each actual period

**Keys:** (period_id); (period_kind,start_date). **Significant original FDs:** period_id → end_date,label,period_kind,start_date; period_kind,start_date → end_date,label,period_id.

**Cost:** Only two real rows; separate duration/window meanings are useful and avoid conditional date FDs in each series. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### evidence

A citable source/derived fact identity; total disjoint Observation, CrashRecord or manual Statistic subtype.

**Serves / decision:** One typed immutable citation target shared by observations and crash facts; no duplicate numeric values

**Keys:** (evidence_id). **Significant original FDs:** evidence_id → evidence_kind.

**Cost:** 38,094 identity/type rows but a single FK target for citations. Eliminating it requires target XOR across every citation; keep the integrity benefit. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### observation_series

One released indicator and estimate type, with one declared reference period for the accepted sources.

**Serves / decision:** Pin one product/indicator/type/reference window without repeating context 37,246 times

**Keys:** (series_id); (version_id,indicator_id,estimate_type). **Significant original FDs:** series_id → estimate_type,indicator_id,period_id,version_id; version_id,indicator_id,estimate_type → period_id,series_id.

**Cost:** 22 contexts; low-cost lookup prevents unit/period/version fanout and metadata repetition. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### observation

One series/reporting-geography fact. Numeric point estimate optional; censoring and missingness explicit.

**Serves / decision:** Browse/compare usable values with censor/uncertainty and source witness

**Keys:** (evidence_id); (series_id,geography_id). **Significant original FDs:** evidence_id → censor_threshold,geography_id,quality_status,series_id,value; series_id,geography_id → censor_threshold,evidence_id,quality_status,value.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### source_observation

Source Observation subtype: each observation links to exactly one original source row; one ACS row supports many variables.

**Serves / decision:** Nullable source_record_id and derived-series/input contract encode sourced versus derived observations with no one-to-one witness table.

**Keys:** (evidence_id). **Significant original FDs:** evidence_id → source_record_id.

**Cost:** Fewer one-to-one joins; nullable/conditional checks become visible on owner. Original normalized projections remain external for audit. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### observation_uncertainty

At most one attached uncertainty tuple per observation; never counted as another estimate.

**Serves / decision:** Fold optional method/MOE/status/CI attributes into their owning estimate. Keep Method dictionary and constraints.

**Keys:** (evidence_id). **Significant original FDs:** evidence_id → ci_high,ci_low,method_id,moe,moe_status.

**Cost:** Fewer one-to-one joins; nullable/conditional checks become visible on owner. Original normalized projections remain external for audit. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### uncertainty_method

An uncertainty method with its confidence level; no invented derived confidence.

**Serves / decision:** Shared 90/95%/not-computed semantics, not a table per uncertainty column

**Keys:** (method_id). **Significant original FDs:** method_id → confidence_level,description.

**Cost:** Three rows, stable shared confidence meaning; merge would repeat method→confidence non-key dependency. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### derived_observation

Derived Observation subtype, with retained numerator/denominator and exact transformation.

**Serves / decision:** A derived-ratio series and role-keyed DerivationInput identify derived values; numerator/denominator remain reproducible external audit fields, not redundant stored arithmetic.

**Keys:** (evidence_id). **Significant original FDs:** evidence_id → denominator,numerator,transformation_id.

**Cost:** Fewer one-to-one joins; nullable/conditional checks become visible on owner. Original normalized projections remain external for audit. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### derivation_input

One named original component role within a derived observation.

**Serves / decision:** Trace original ACS roles and recompute rates; role-key permits same component in different roles

**Keys:** (derived_evidence_id,input_role). **Significant original FDs:** derived_evidence_id,input_role → component_evidence_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### crash

A FARS crash identity across captures, year plus source case number.

**Serves / decision:** Carry ST_CASE on versioned crash fact, CK(version,ST_CASE) under one-year capture contract. Cross-capture event key is computed from date year+ST_CASE; no second event row.

**Keys:** (crash_id); (year,st_case). **Significant original FDs:** crash_id → st_case,year; year,st_case → crash_id.

**Cost:** Fewer one-to-one joins; nullable/conditional checks become visible on owner. Original normalized projections remain external for audit. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### crash_record

One versioned description of a crash, including known date, optional time components and fatalities.

**Serves / decision:** County/year fatal crash evidence with unknown time preserved

**Keys:** (evidence_id); (crash_id,version_id); (source_record_id). **Significant original FDs:** evidence_id → county_geography_id,crash_id,fatalities,hour,minute,occurred_on,source_record_id,version_id; crash_id,version_id → county_geography_id,evidence_id,fatalities,hour,minute,occurred_on,source_record_id; source_record_id → county_geography_id,crash_id,evidence_id,fatalities,hour,minute,occurred_on,version_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### organization

An institution identifier; EIN is text. Names and mailing attributes belong to captures, not immutable identity.

**Serves / decision:** Stable IRS reference identity; not provider verification

**Keys:** (organization_id); (ein). **Significant original FDs:** organization_id → ein; ein → organization_id.

**Cost:** 44,650 IDs; separate stable provider key earns cost once verified matches exist; names not keys. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### organization_snapshot

One organization/source-version snapshot of IRS facts, not verified civic relevance or service eligibility.

**Serves / decision:** View a captured registration without treating current name/city as timeless

**Keys:** (organization_id,version_id); (source_record_id). **Significant original FDs:** organization_id,version_id → asset_amount,income_amount,mailing_city,mailing_state,name,ntee_code,revenue_amount,ruling_period,ruling_status,source_record_id,status_code,subsection_code,tax_period,tax_period_status; source_record_id → asset_amount,income_amount,mailing_city,mailing_state,name,ntee_code,organization_id,revenue_amount,ruling_period,ruling_status,status_code,subsection_code,tax_period,tax_period_status,version_id.

**Cost:** 44,650 captured states; retaining temporal grain prevents future IRS capture overwrite. Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence.

### location

Baseline named city-context label, separate from census reporting geography.

**Serves / decision:** Original city/venue browse and optional representative coordinates; never a tract match

**Keys:** (location_id); (city,state,country). **Significant original FDs:** location_id → city,state,country,latitude,longitude; city,state,country → location_id,latitude,longitude.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### user

Baseline application profile, with auth ownership deferred.

**Serves / decision:** Ownership, real contributions and opt-in matching; profile not auth password store

**Keys:** (user_id); (username); (email). **Significant original FDs:** user_id → username,email,display_name,bio,latitude,longitude,map_visibility,joined_on,location_id; username → user_id,email,display_name,bio,latitude,longitude,map_visibility,joined_on,location_id; email → user_id,username,display_name,bio,latitude,longitude,map_visibility,joined_on,location_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### admin

Baseline optional User ISA moderator role; inactive roles preserve review identity.

**Serves / decision:** Authorize scope curation and moderation, not dummy importer

**Keys:** (user_id). **Significant original FDs:** user_id → role_active.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### message

One private message.

**Serves / decision:** Defer private messaging from recommended first implementation; original promise retained for team approval, not silently deleted.

**Keys:** (message_id). **Significant original FDs:** message_id → body,sent_at,read_at,sender_id,recipient_id.

**Cost:** No first-scope implementation; team approval needed because original capability remains promised. Reintroduction needs domain/ownership review. 0 actual civic rows; grows only through real transactions.

### connects

One directed social-request pair as in baseline.

**Serves / decision:** Original directed requester/addressee requests; reverse pair independent

**Keys:** (requester_id,addressee_id). **Significant original FDs:** requester_id,addressee_id → status,since.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### recommendation_policy

One declared recommendation formula/version; no policy or weights are fabricated.

**Serves / decision:** Versioned weights, algorithm, null-distance and eligibility rules are legitimate external policy configuration; include policy hash in every computed explanation.

**Keys:** (policy_id); (algorithm_name,version). **Significant original FDs:** policy_id → algorithm_name,version,interest_weight,distance_weight,activity_weight; algorithm_name,version → policy_id,interest_weight,distance_weight,activity_weight.

**Cost:** Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable. 0 actual civic rows; grows only through real transactions.

### recommends_user

Current recommendation component cache for a baseline user/issue recommendation feature.

**Serves / decision:** Compute eligible user matching and explanation per request; persistent pair cache has invalidation/privacy cost without a requirement.

**Keys:** (viewer_id,suggested_id). **Significant original FDs:** viewer_id,suggested_id → policy_id,interest_score,distance_score,activity_score.

**Cost:** Avoid stale/private pair cache; recompute eligible candidates and include policy hash. Add cache only with measured need. 0 actual civic rows; grows only through real transactions.

### recommends_issue

Current recommendation component cache for a baseline user/issue recommendation feature.

**Serves / decision:** Compute issue ranking/explanation per request; no persisted stale score or duplicated total.

**Keys:** (user_id,issue_id). **Significant original FDs:** user_id,issue_id → policy_id,interest_score,distance_score,activity_score.

**Cost:** Avoid stale/private pair cache; recompute eligible candidates and include policy hash. Add cache only with measured need. 0 actual civic rows; grows only through real transactions.

### issue

Baseline civic issue created by a real User.

**Serves / decision:** Actual authored civic issue description and poster

**Keys:** (issue_id). **Significant original FDs:** issue_id → title,description,created_at,poster_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### local_issue

Baseline Issue ISA local subclass.

**Serves / decision:** Local issue status; explicit Geography bridge supplies reporting scope

**Keys:** (issue_id). **Significant original FDs:** issue_id → status,photo_url,location_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### world_issue

Baseline Issue ISA wider-scope subclass.

**Serves / decision:** Preserve original national/global issue capability; no acquired world data yet

**Keys:** (issue_id). **Significant original FDs:** issue_id → scope.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### category

Baseline civic classification, not a statistical indicator.

**Serves / decision:** Team-controlled taxonomy supporting discovery/matching

**Keys:** (category_id); (name). **Significant original FDs:** category_id → name,description; name → category_id,description.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### belongs_to

Issue–Category membership.

**Serves / decision:** Issue/category many-to-many without duplicating issue text

**Keys:** (issue_id,category_id). **Significant original FDs:** .

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### interested_in

User–Category interest with relationship weight.

**Serves / decision:** Real user topic preferences for explainable matching

**Keys:** (user_id,category_id). **Significant original FDs:** user_id,category_id → weight.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### follows

Baseline User–Issue follow relationship.

**Serves / decision:** Original following function and real interaction signal

**Keys:** (user_id,issue_id). **Significant original FDs:** user_id,issue_id → followed_at.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### comment

One baseline comment on exactly one issue.

**Serves / decision:** Real issue discussion and same-issue parent constraint

**Keys:** (comment_id). **Significant original FDs:** comment_id → body,created_at,author_id,issue_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### comment_reply

Optional child→parent relationship, at most one parent per child.

**Serves / decision:** Fold nullable parent_comment_id into Comment. Same-issue/cycle constraints still require cross-row enforcement.

**Keys:** (child_comment_id). **Significant original FDs:** child_comment_id → parent_comment_id.

**Cost:** Fewer one-to-one joins; nullable/conditional checks become visible on owner. Original normalized projections remain external for audit. 0 actual civic rows; grows only through real transactions.

### report

Baseline moderation report with exclusive optional target roles.

**Serves / decision:** Original moderation with exactly-one target and optional pending reviewer

**Keys:** (report_id). **Significant original FDs:** report_id → reason,details,status,filer_id,reviewer_id,comment_id,issue_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### opportunity

Baseline opportunity belonging to one Issue; organization caption remains distinct from institutional identity.

**Serves / decision:** Reviewed issue-linked action listing; verified provider and venue optional facts

**Keys:** (opportunity_id). **Significant original FDs:** opportunity_id → title,description,url,organization_display_text,approval_status,issue_id,location_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### opportunity_organization

Optional verified provider relationship, one organization per opportunity in this bounded proposal.

**Serves / decision:** Fold optional verified organization FK and verification URL/time/note into Opportunity; at-most-one provider is the existing contract.

**Keys:** (opportunity_id). **Significant original FDs:** opportunity_id → organization_id,verification_url,verified_at,verification_note.

**Cost:** Fewer one-to-one joins; nullable/conditional checks become visible on owner. Original normalized projections remain external for audit. 0 actual civic rows; grows only through real transactions.

### volunteer_shift

Baseline Opportunity ISA volunteer subtype.

**Serves / decision:** Original scheduled shift fields only when real dates/hours exist

**Keys:** (opportunity_id). **Significant original FDs:** opportunity_id → shift_date,hours_needed.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### petition

Baseline Opportunity ISA petition subtype.

**Serves / decision:** Original petition goal/deadline only from real listing

**Keys:** (opportunity_id). **Significant original FDs:** opportunity_id → signature_goal,deadline.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### event

Baseline Opportunity ISA event subtype, never a fatal crash.

**Serves / decision:** Original scheduled event subtype; never confuse FARS accident with civic Event

**Keys:** (opportunity_id). **Significant original FDs:** opportunity_id → start_time,end_time,venue.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### contribution

Baseline real contribution, with nonredundant support path.

**Serves / decision:** Real owner-recorded participation; direct issue XOR opportunity support

**Keys:** (contribution_id). **Significant original FDs:** contribution_id → type,hours,notes,occurred_on,user_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### contribution_issue

Direct issue support, exclusive of contribution-through-opportunity.

**Serves / decision:** Fold nullable direct_issue_id and opportunity_id with XOR. Supported issue is derived through Opportunity when indirect; never copy it.

**Keys:** (contribution_id). **Significant original FDs:** contribution_id → issue_id.

**Cost:** Fewer one-to-one joins; nullable/conditional checks become visible on owner. Original normalized projections remain external for audit. 0 actual civic rows; grows only through real transactions.

### contribution_opportunity

Support through an opportunity; issue is derived rather than duplicated.

**Serves / decision:** Same XOR support representation; one optional opportunity per contribution, not another table.

**Keys:** (contribution_id). **Significant original FDs:** contribution_id → opportunity_id.

**Cost:** Fewer one-to-one joins; nullable/conditional checks become visible on owner. Original normalized projections remain external for audit. 0 actual civic rows; grows only through real transactions.

### issue_evidence

Ternary conceptual citation: Issue + Evidence identifies one User-authored citation and its attributes.

**Serves / decision:** Issue/evidence many-to-many citation with actual author and rationale

**Keys:** (issue_id,evidence_id). **Significant original FDs:** issue_id,evidence_id → author_id,rationale,linked_at.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### asset_upload

Optional human-upload provenance only when an actual human upload occurred.

**Serves / decision:** Defer arbitrary user dataset uploads and human receipt tracking; current imports are automated. Analytics uses approved pinned datasets first.

**Keys:** (asset_id). **Significant original FDs:** asset_id → user_id,uploaded_at.

**Cost:** No first-scope implementation; team approval needed because original capability remains promised. Reintroduction needs domain/ownership review. 0 actual civic rows; grows only through real transactions.

### column

Baseline Column weak entity, corrected to belong to a physical source asset.

**Serves / decision:** Defer database-resident upload profiler; existing field profiles remain external files. Needed again if arbitrary uploads approved.

**Keys:** (asset_id,position); (asset_id,name). **Significant original FDs:** asset_id,position → name,data_type,numeric_min,numeric_max,distinct_count,null_count; asset_id,name → position,data_type,numeric_min,numeric_max,distinct_count,null_count.

**Cost:** No first-scope implementation; team approval needed because original capability remains promised. Reintroduction needs domain/ownership review. 0 actual civic rows; grows only through real transactions.

### statistic

Baseline generic/manual Statistic retained as Evidence subtype.

**Serves / decision:** Defer manual generic numeric evidence; use reviewed typed observations and crash records first. Restore subtype only with a real input contract.

**Keys:** (evidence_id). **Significant original FDs:** evidence_id → label,value,unit,year,version_id.

**Cost:** No first-scope implementation; team approval needed because original capability remains promised. Reintroduction needs domain/ownership review. 0 actual civic rows; grows only through real transactions.

### analysis_query

Baseline analytical request with primary product context.

**Serves / decision:** Original real question and owned analysis request

**Keys:** (query_id). **Significant original FDs:** query_id → question,status,asked_at,asker_id,dataset_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### analysis_input

Exact dataset-version inputs for reproducible analysis; no existing feature is removed.

**Serves / decision:** Pin each analysis role to exact input capture

**Keys:** (query_id,input_role). **Significant original FDs:** query_id,input_role → version_id.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

### analysis_result

Baseline AnalysisResult weak entity owned by the query.

**Serves / decision:** Original weak result sequence with methods and bounded outputs

**Keys:** (query_id,result_no). **Significant original FDs:** query_id,result_no → sub_question,method,value,p_value.

**Cost:** Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract. 0 actual civic rows; grows only through real transactions.

## New associations

- `local_issue_geography`: Explicit administrator-declared reporting scope; many-to-many, no inference from citations or city. Expected current rows: 0; real administrator declarations required.
- `opportunity_geography`: Explicit reviewed action coverage, separate from venue or provider mailing location. Expected current rows: 0; real administrator declarations required.

## Intentional Comment redundancy

Folding CommentReply saves an optional one-row join but introduces conditional parent_comment_id → issue_id for nonroot comments. That partition is not 3NF. Retaining explicit issue membership supports roots and direct issue discussion queries; a mandatory same-issue database assertion prevents divergence. This is a pragmatic controlled redundancy, not a BCNF argument. The detailed FD worksheet records it explicitly.
