# Detailed logical domains, keys, FDs and constraints

**Version: closure-v1 — recommended, not approved.** Existing row counts refer to preserved pre-closure files, not full conformance to newly proposed fields.

See FD_ANALYSIS.md for actual decomposition arguments and non-FD assertions. No boilerplate proof from surrogate identity.

## dataset

A publisher product, independent of releases, files or uploaders.

PK dataset_id; AK namespace

| Attribute | Logical domain | Nullable |
|---|---|---|
| dataset_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| name | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| namespace | acs  /  cdc  /  tiger  /  irs  /  fars | False |
| publisher | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |

FDs: dataset_id → name,namespace,publisher; namespace → dataset_id,name,publisher

FKs:

Rules:

FD assumption: Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

## dataset_version

One immutable acquisition snapshot of a product; release labels alone are not unique.

PK version_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| captured_at | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | False |
| dataset_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| geographic_basis | documented reporting-cohort/capture description; no equality from labels | False |
| release_label | nonempty version/capture label; never a substitute for immutable capture identity | False |
| version_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| declared_crs | EPSG:4269 for retained polygon captures; NULL for nongeometry capture | True |

FDs: version_id → captured_at,dataset_id,geographic_basis,release_label,declared_crs

FKs: dataset_id → dataset(dataset_id), RESTRICT

Rules:

FD assumption: Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

## source_asset

One exact received asset within a capture; identical hashes do not collapse distinct receipts.

PK asset_id; AK version_id,asset_name; raw_path

| Attribute | Logical domain | Nullable |
|---|---|---|
| asset_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| asset_name | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| byte_count | nonnegative integer; area m², bytes octets; zero not missing | False |
| format | publisher MIME/validated asset format string | False |
| raw_path | immutable repository-relative asset path, unique per captured receipt; no secret paths | False |
| role | data  /  dictionary  /  documentation  /  metadata  /  geography_reference; exact pinned acquisition role required | False |
| sha256 | 64 lowercase hexadecimal SHA-256 characters | False |
| url | absolute HTTPS publisher/source URL, no credential query values; NULL=not supplied, never a synthetic verification | False |
| version_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |

FDs: asset_id → asset_name,byte_count,format,raw_path,role,sha256,url,version_id; version_id,asset_name → asset_id,byte_count,format,raw_path,role,sha256,url; raw_path → asset_id,asset_name,byte_count,format,role,sha256,url,version_id

FKs: version_id → dataset_version(version_id), RESTRICT

Rules:

FD assumption: A raw_path names one immutable received asset; URL and SHA256 are deliberately not assumed candidate keys.

## source_record

One physical source row within an asset, including excluded rows and their disposition.

PK record_id; AK asset_id,source_key; asset_id,row_ordinal

| Attribute | Logical domain | Nullable |
|---|---|---|
| asset_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| disposition | accepted  /  accepted_reference_geometry  /  excluded_measure  /  excluded_scope  /  rejected | False |
| reason | nullable exclusion diagnostic string | True |
| record_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| row_ordinal | positive integer; source row ordinal 1-based | False |
| source_key | canonical JSON scalar-string encoding of asset-scoped natural key; exact mapping in PHASE2_MAPPING.json | False |

FDs: record_id → asset_id,disposition,reason,row_ordinal,source_key; asset_id,source_key → disposition,reason,record_id,row_ordinal; asset_id,row_ordinal → disposition,reason,record_id,source_key

FKs: asset_id → source_asset(asset_id), RESTRICT

Rules: Disposition is accepted, accepted_reference_geometry, excluded_measure, excluded_scope or rejected; reason is null only where no explanation is needed.; Data-row source count = accepted + excluded + rejected; do not count unpivoting as new source rows.

FD assumption: Source_key and row_ordinal each uniquely locate a record within its particular physical asset; neither is global.

## geography

One reporting-unit identity within a scheme, not its polygon representation.

PK geography_id; AK namespace,geo_type,definition_vintage,geoid

| Attribute | Logical domain | Nullable |
|---|---|---|
| geography_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| geoid | ASCII digits as text; state=2, county=5, tract=11 characters; scheme-qualified | False |
| parent_geography_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | True |
| namespace | US_CENSUS | False |
| geo_type | state  /  county  /  tract | False |
| definition_vintage | four ASCII digits, currently 2020 | False |

FDs: geography_id → geoid,parent_geography_id,namespace,geo_type,definition_vintage; namespace,geo_type,definition_vintage,geoid → geography_id,parent_geography_id

FKs: parent_geography_id → geography(geography_id), RESTRICT

Rules: Parent must be an existing less-granular unit in the compatible definition scheme; no self-parent/cycles.; geoid remains width-validated text; never float-convert or pad a malformed source identifier.

FD assumption: Scheme metadata is factored out; scheme/type/vintage are not repeatedly stored or inferred as extra candidate keys from this snapshot.

## geography_boundary

One reporting geography in one polygon layer, sourced by exactly one raw shapefile record.

PK geography_id,version_id; AK source_record_id

| Attribute | Logical domain | Nullable |
|---|---|---|
| geography_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| geometry_status | valid  /  repaired_make_valid | False |
| geometry_wkb_hex | nonempty valid Polygon/MultiPolygon WKB hex in capture declared_crs; not EPSG:4326 by inference | False |
| internal_latitude | finite decimal degrees [-90,90]; NULL only if attribute nullable | False |
| internal_longitude | finite decimal degrees [-180,180]; NULL only if attribute nullable | False |
| label | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| land_area_m2 | nonnegative integer; area m², bytes octets; zero not missing | False |
| source_record_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| version_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| water_area_m2 | nonnegative integer; area m², bytes octets; zero not missing | False |

FDs: geography_id,version_id → geometry_status,geometry_wkb_hex,internal_latitude,internal_longitude,label,land_area_m2,source_record_id,water_area_m2; source_record_id → geography_id,geometry_status,geometry_wkb_hex,internal_latitude,internal_longitude,label,land_area_m2,version_id,water_area_m2

FKs: geography_id → geography(geography_id), RESTRICT; version_id → dataset_version(version_id), RESTRICT; source_record_id → source_record(record_id), RESTRICT

Rules: Polygon/MultiPolygon must be valid and nonempty; repairs explicit, raw untouched.; SourceRecord identifies the same GEOID and source version; WKB uses layer CRS.; Internal point is not necessarily a centroid; area units m²; zero not missing.

FD assumption: Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

## indicator

One namespace/code/definition-version measure; definitions/universes/units are not repeated in observations.

PK indicator_id; AK namespace,code,definition_version

| Attribute | Logical domain | Nullable |
|---|---|---|
| case_definition_period | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| code | reviewed namespace code: six CDC codes, 14 ACS variables or two derived rate codes | False |
| definition | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| definition_url | absolute HTTPS publisher/source URL, no credential query values; NULL=not supplied, never a synthetic verification | False |
| definition_version | nonempty version/capture label; never a substitute for immutable capture identity | False |
| indicator_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| interpretation_limit | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| label | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| namespace | CDC_PLACES  /  ACS  /  AGORA_DERIVED | False |
| unit | persons  /  renter_occupied_housing_units  /  USD_2024  /  USD_per_month  /  percent; retain exact source unit label in Indicator mapping | False |
| universe | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| value_kind | modeled_prevalence  /  source_estimate  /  derived_rate | False |
| definition_asset_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |

FDs: indicator_id → case_definition_period,code,definition,definition_url,definition_version,interpretation_limit,label,namespace,unit,universe,value_kind,definition_asset_id; namespace,code,definition_version → case_definition_period,definition,definition_url,indicator_id,interpretation_limit,label,unit,universe,value_kind,definition_asset_id

FKs: definition_asset_id → source_asset(asset_id), RESTRICT

Rules: Only the six accepted CDC codes are initial; other 34 remain excluded. ACS has 14 source variables plus two declared Agora rate definitions.

FD assumption: Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

## period

One kind/start-defined reference window; kind fixes duration in this bounded design.

PK period_id; AK period_kind,start_date

| Attribute | Logical domain | Nullable |
|---|---|---|
| end_date | ISO calendar date YYYY-MM-DD; FARS date has no timezone; windows inclusive | False |
| label | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| period_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| period_kind | survey_reference_year  /  acs_five_year | False |
| start_date | ISO calendar date YYYY-MM-DD; FARS date has no timezone; windows inclusive | False |

FDs: period_id → end_date,label,period_kind,start_date; period_kind,start_date → end_date,label,period_id

FKs:

Rules: survey_reference_year is Jan 1–Dec 31; acs_five_year is a calendar five-year interval. Under these definitions (kind,start) determines end.; A future irregular period kind needs its own key/window rules, never silently reuse an existing kind.

FD assumption: Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

## evidence

A citable source/derived fact identity; total disjoint Observation, CrashRecord or manual Statistic subtype.

PK evidence_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| evidence_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| evidence_kind | observation  /  crash_record | False |

FDs: evidence_id → evidence_kind

FKs:

Rules: Exactly one Observation or CrashRecord, matching evidence_kind; manual Statistic deferred.

FD assumption: Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

## observation_series

One released indicator and estimate type, with one declared reference period for the accepted sources.

PK series_id; AK version_id,indicator_id,estimate_type

| Attribute | Logical domain | Nullable |
|---|---|---|
| estimate_type | CrdPrv  /  acs5_estimate  /  derived_ratio | False |
| indicator_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| period_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| series_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| version_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| method_id | acs_moe_90  /  cdc_simulation_95  /  derived_moe_not_computed | False |

FDs: series_id → estimate_type,indicator_id,period_id,version_id,method_id; version_id,indicator_id,estimate_type → period_id,series_id,method_id

FKs: version_id → dataset_version(version_id), RESTRICT; indicator_id → indicator(indicator_id), RESTRICT; period_id → period(period_id), RESTRICT; method_id → uncertainty_method(method_id), RESTRICT

Rules: Accepted publisher contract: (version,indicator,estimate_type) identifies one reference period; pipeline rejects a conflicting period.; No functional dependency from release year to all source reference years is assumed.

FD assumption: One reference period per released indicator/type is an explicit accepted-source constraint, not an accidental inferred FD.

## observation

One series/reporting-geography fact. Numeric point estimate optional; censoring and missingness explicit.

PK evidence_id; AK series_id,geography_id

| Attribute | Logical domain | Nullable |
|---|---|---|
| censor_threshold | finite base-10 decimal; unit inherited from Indicator; percent in [0,100], USD medians nonnegative, counts nonnegative integers; MOE≥0; NULL=explicit unavailable/censored/no uncertainty per status | True |
| evidence_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| geography_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| quality_status | exact  /  unavailable  /  suppressed  /  not_applicable  /  missing  /  top_coded  /  bottom_coded  /  nonpositive_denominator; reject unpublished invalid tokens | False |
| series_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| value | finite base-10 decimal; unit inherited from Indicator; percent in [0,100], USD medians nonnegative, counts nonnegative integers; MOE≥0; NULL=explicit unavailable/censored/no uncertainty per status | True |
| source_record_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | True |
| moe | finite base-10 decimal; unit inherited from Indicator; percent in [0,100], USD medians nonnegative, counts nonnegative integers; MOE≥0; NULL=explicit unavailable/censored/no uncertainty per status | True |
| moe_status | exact  /  moe_unavailable  /  moe_unavailable_censored_median  /  not_provided  /  not_computed; future parser statuses require review | False |
| ci_low | finite base-10 decimal; unit inherited from Indicator; percent in [0,100], USD medians nonnegative, counts nonnegative integers; MOE≥0; NULL=explicit unavailable/censored/no uncertainty per status | True |
| ci_high | finite base-10 decimal; unit inherited from Indicator; percent in [0,100], USD medians nonnegative, counts nonnegative integers; MOE≥0; NULL=explicit unavailable/censored/no uncertainty per status | True |

FDs: evidence_id → censor_threshold,geography_id,quality_status,series_id,value,source_record_id,moe,moe_status,ci_low,ci_high; series_id,geography_id → censor_threshold,evidence_id,quality_status,value,source_record_id,moe,moe_status,ci_low,ci_high

FKs: evidence_id → evidence(evidence_id), RESTRICT; series_id → observation_series(series_id), RESTRICT; geography_id → geography(geography_id), RESTRICT; source_record_id → source_record(record_id), RESTRICT

Rules: Source observations have source_record_id; derived_ratio series have NULL source_record_id and complete original-role inputs. No redundant source-kind flag stored.; Censored/unavailable/suppressed values NULL, threshold only for censored; exact numeric values retain source unit through Indicator.; MOE/CI attach to one estimate, method controls confidence. Derived method not_computed, no fabricated MOE.; Same-grain derivation, role cover and source-disposition checks need cross-row enforcement.

FD assumption: Only (series,geography) identifies the estimate; geography alone, indicator alone and an observed unique numeric value are not keys.

## uncertainty_method

An uncertainty method with its confidence level; no invented derived confidence.

PK method_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| confidence_level | decimal probability: 0.90 ACS, 0.95 CDC, NULL for not-computed derived method | True |
| description | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| method_id | acs_moe_90  /  cdc_simulation_95  /  derived_moe_not_computed | False |

FDs: method_id → confidence_level,description

FKs:

Rules:

FD assumption: Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

## derivation_input

One named original component role within a derived observation.

PK derived_evidence_id,input_role; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| component_evidence_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| derived_evidence_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| input_role | B25070_001  /  B25070_007  /  B25070_008  /  B25070_009  /  B25070_010  /  B25070_011, unique within derivation | False |

FDs: derived_evidence_id,input_role → component_evidence_id

FKs: derived_evidence_id → observation(evidence_id), RESTRICT; component_evidence_id → observation(evidence_id), RESTRICT

Rules: PK(derived_evidence_id,input_role). Same component_evidence_id may appear under distinct roles; no uniqueness on the component pair.; Derived target series estimate_type=derived_ratio; components have a real source_record_id; same version/period/geography and exact required role set.

FD assumption: Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

## crash_record

One versioned description of a crash, including known date, optional time components and fatalities.

PK evidence_id; AK version_id,st_case; source_record_id

| Attribute | Logical domain | Nullable |
|---|---|---|
| county_geography_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | True |
| evidence_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| fatalities | positive integer; source row ordinal 1-based | False |
| hour | integer 0..23 or NULL=source unknown 99 | True |
| minute | integer 0..59 or NULL=source unknown 99 | True |
| occurred_on | ISO calendar date YYYY-MM-DD; FARS date has no timezone; windows inclusive | False |
| source_record_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| version_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| st_case | exactly 6 ASCII digits as text; 18 prefix in Indiana; one-year release key context | False |

FDs: evidence_id → county_geography_id,fatalities,hour,minute,occurred_on,source_record_id,version_id,st_case; version_id,st_case → county_geography_id,evidence_id,fatalities,hour,minute,occurred_on,source_record_id; source_record_id → county_geography_id,evidence_id,fatalities,hour,minute,occurred_on,version_id,st_case

FKs: evidence_id → evidence(evidence_id), RESTRICT; version_id → dataset_version(version_id), RESTRICT; county_geography_id → geography(geography_id), RESTRICT; source_record_id → source_record(record_id), RESTRICT

Rules: ST_CASE six digits, source year equals occurred_on year and one-year DatasetVersion contract; CK(version_id,st_case).; hour 0..23 or NULL, minute 0..59 or NULL; unknown source tokens retained externally. No invented timestamp.; county FK resolves official reporting code; fatalities positive; RESTRICT immutable source/evidence deletion.

FD assumption: Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

## organization

An institution identifier; EIN is text. Names and mailing attributes belong to captures, not immutable identity.

PK organization_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| ein | exactly 9 ASCII digits as text, including leading zeros | True |
| organization_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| display_name | nonempty plain Unicode text; no executable markup | False |
| official_url | HTTPS official identity source; nullable until actually verified | True |
| verification_state | registry_only  /  pending_review  /  identity_verified  /  rejected  /  archived | False |
| identity_checked_at | UTC instant; validity evaluated per operation, not only at process startup | True |
| identity_reviewer_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | True |
| verification_note | nonempty plain Unicode text; no executable markup | True |

FDs: organization_id → ein,display_name,official_url,verification_state,identity_checked_at,identity_reviewer_id,verification_note

FKs: identity_reviewer_id → admin(user_id), RESTRICT

Rules: EIN is optional nine-digit text and unique only when present; never invent EIN for government/non-IRS provider.; identity_verified requires official_url, real active reviewer, checked_at and a source-backed identity decision; IRS registration alone remains registry_only.; Identity review establishes existence/identity, not services, coverage, eligibility, route intake or scheduled capacity. Stable organization_id never recomputed after EIN/label correction.

FD assumption: Internal organization identity is the only universal key. EIN uniquely identifies IRS-backed identity only when supplied; names/URLs are not unique. IRS snapshots do not establish present services.

## organization_snapshot

One organization/source-version snapshot of IRS facts, not verified civic relevance or service eligibility.

PK organization_id,version_id; AK source_record_id

| Attribute | Logical domain | Nullable |
|---|---|---|
| asset_amount | signed base-10 USD integer decimal, including valid negatives; NULL=blank, 0=reported zero | True |
| income_amount | signed base-10 USD integer decimal, including valid negatives; NULL=blank, 0=reported zero | True |
| mailing_city | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | True |
| mailing_state | source postal state code text; no inferred service geography | True |
| name | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| ntee_code | original publisher code text, leading zeros retained; blank→NULL, zero token stays text; no service inference | True |
| organization_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| revenue_amount | signed base-10 USD integer decimal, including valid negatives; NULL=blank, 0=reported zero | True |
| ruling_period | YYYY-MM calendar month or NULL; original zero/missing state retained separately | True |
| ruling_status | valid  /  missing  /  zero_token  /  invalid | False |
| source_record_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| status_code | original publisher code text, leading zeros retained; blank→NULL, zero token stays text; no service inference | True |
| subsection_code | original publisher code text, leading zeros retained; blank→NULL, zero token stays text; no service inference | True |
| tax_period | YYYY-MM calendar month or NULL; original zero/missing state retained separately | True |
| tax_period_status | valid  /  missing  /  zero_token  /  invalid | False |
| version_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |

FDs: organization_id,version_id → asset_amount,income_amount,mailing_city,mailing_state,name,ntee_code,revenue_amount,ruling_period,ruling_status,source_record_id,status_code,subsection_code,tax_period,tax_period_status; source_record_id → asset_amount,income_amount,mailing_city,mailing_state,name,ntee_code,organization_id,revenue_amount,ruling_period,ruling_status,status_code,subsection_code,tax_period,tax_period_status,version_id

FKs: organization_id → organization(organization_id), RESTRICT; version_id → dataset_version(version_id), RESTRICT; source_record_id → source_record(record_id), RESTRICT

Rules: EIN/identity is not a service area. Mailing state/city are coarse source facts.; Missing codes, missing dates, zero tokens and invalid date states are distinct; legitimate signed income/revenue retained.; No STREET, ICO, SORT_NAME, ZIP, contact details, geocoded residence, eligibility or fabricated civic relevance.

FD assumption: Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

## location

Baseline named city-context label, separate from census reporting geography.

PK location_id; AK city,state,country

| Attribute | Logical domain | Nullable |
|---|---|---|
| location_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| city | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| state | source postal state code text; no inferred service geography | False |
| country | ISO 3166-1 alpha-2 country code; city label context only | False |
| latitude | finite decimal degrees [-90,90]; NULL only if attribute nullable | True |
| longitude | finite decimal degrees [-180,180]; NULL only if attribute nullable | True |

FDs: location_id → city,state,country,latitude,longitude; city,state,country → location_id,latitude,longitude

FKs:

Rules: City/state/country key is an application label-deduplication contract, not proof of unique real-world municipality identity.; Representative coordinates optional; do not infer census membership from city names.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## user

Baseline application profile, with auth ownership deferred.

PK user_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| user_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| username | trim ASCII whitespace, lowercase ASCII [a-z0-9_]{3,32}; NULL only for deleted profile; unique among non-NULL | True |
| display_name | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| bio | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | True |
| latitude | finite decimal degrees [-90,90]; NULL only if attribute nullable | True |
| longitude | finite decimal degrees [-180,180]; NULL only if attribute nullable | True |
| map_visibility | hidden  /  city_only  /  approximate | False |
| joined_on | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | False |
| location_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | True |
| auth_subject | nullable unique UUID referencing Supabase auth.users.id; external managed identity | True |
| account_state | active  /  suspended  /  closing  /  deleted | False |

FDs: user_id → username,display_name,bio,latitude,longitude,map_visibility,joined_on,location_id,auth_subject,account_state

FKs: location_id → location(location_id), RESTRICT

Rules: Active profile requires a real verified Auth subject; no app passwords or email shadow store.; Deleted profile has NULL auth_subject/username/bio/location/coordinates and display_name=Deleted user; profile UUID retained for civic references.; Every authenticated write checks live account_state=active; an unexpired JWT alone does not bypass a closing/suspended profile.

FD assumption: Application UUID is stable; subject and canonical username uniqueness are conditional on non-NULL. Email remains entirely provider-owned.

## admin

Baseline optional User ISA moderator role; inactive roles preserve review identity.

PK user_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| user_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| role_active | boolean; true iff administrator currently authorized | False |

FDs: user_id → role_active

FKs: user_id → user(user_id), RESTRICT

Rules: Admin is a User; role_active controls new assignments; historical reviewers are retained.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## connects

One directed social-request pair as in baseline.

PK requester_id,addressee_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| requester_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| addressee_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| status | pending  /  accepted  /  rejected  /  blocked | False |
| since | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | False |

FDs: requester_id,addressee_id → status,since

FKs: requester_id → user(user_id), RESTRICT; addressee_id → user(user_id), RESTRICT

Rules: Directed requester/addressee pair; requester != addressee. Reverse pair is distinct. Only recipient accepts/rejects request; reciprocal accepted edges are not inferred.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## issue

Baseline civic issue created by a real User.

PK issue_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| issue_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| title | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| description | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| created_at | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | False |
| poster_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| content_origin | administrator_curated  /  user_authored; public datasets never create authored civic issues | False |
| publication_state | draft  /  pending_review  /  published  /  archived | False |
| publisher_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | True |
| published_at | UTC instant; validity evaluated per operation, not only at process startup | True |

FDs: issue_id → title,description,created_at,poster_id,content_origin,publication_state,publisher_id,published_at

FKs: poster_id → user(user_id), RESTRICT; publisher_id → admin(user_id), RESTRICT

Rules: Imported public facts never manufacture issues or posters.; Only real active Admin publishes; ordinary owner creates/edits drafts and submits review. Public reads only published rows.; Published edits that change scope/content/provider/route return to pending_review; archive is reversible withholding, not cascading deletion.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## local_issue

Baseline Issue ISA local subclass.

PK issue_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| issue_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| status | open  /  in_progress  /  resolved | False |
| photo_url | absolute HTTPS publisher/source URL, no credential query values; NULL=not supplied, never a synthetic verification | True |
| location_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | True |

FDs: issue_id → status,photo_url,location_id

FKs: issue_id → issue(issue_id), RESTRICT; location_id → location(location_id), RESTRICT

Rules: status ∈ open/in_progress/resolved; LocalIssue/WorldIssue cover/exclusivity remain unspecified as in baseline; strengthening is optional and requires review.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## world_issue

Baseline Issue ISA wider-scope subclass.

PK issue_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| issue_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| scope | global  /  national | False |

FDs: issue_id → scope

FKs: issue_id → issue(issue_id), RESTRICT

Rules: scope ∈ global/national; no fake local geography required.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## category

Baseline civic classification, not a statistical indicator.

PK category_id; AK name

| Attribute | Logical domain | Nullable |
|---|---|---|
| category_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| name | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| description | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |

FDs: category_id → name,description; name → category_id,description

FKs:

Rules:

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## belongs_to

Issue–Category membership.

PK issue_id,category_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| issue_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| category_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |

FDs:

FKs: issue_id → issue(issue_id), CASCADE; category_id → category(category_id), CASCADE

Rules:

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## interested_in

User–Category interest with relationship weight.

PK user_id,category_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| user_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| category_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| weight | finite decimal [0,1]; policy-normalized, never inferred when missing | False |

FDs: user_id,category_id → weight

FKs: user_id → user(user_id), CASCADE; category_id → category(category_id), CASCADE

Rules: weight domain declared by recommendation policy.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## follows

Baseline User–Issue follow relationship.

PK user_id,issue_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| user_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| issue_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| followed_at | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | False |

FDs: user_id,issue_id → followed_at

FKs: user_id → user(user_id), CASCADE; issue_id → issue(issue_id), CASCADE

Rules:

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## comment

One baseline comment on exactly one issue.

PK comment_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| comment_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| body | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | True |
| created_at | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | False |
| author_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| issue_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| visibility_state | visible  /  hidden  /  tombstoned | False |

FDs: comment_id → body,created_at,author_id,issue_id,visibility_state

FKs: author_id → user(user_id), RESTRICT; issue_id → issue(issue_id), RESTRICT

Rules: Roots have no CommentReply row; parent relation does not duplicate issue_id.; Hard deletion only of an unreferenced leaf, otherwise tombstone body and keep identity, replies and report targets.; Only own visible content may be corrected by ordinary author; moderation hides, it does not rewrite authorship.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## report

Baseline moderation report with exclusive optional target roles.

PK report_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| report_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| reason | spam  /  harassment  /  misinformation  /  off_topic  /  other | False |
| details | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | True |
| status | pending  /  action_taken  /  dismissed | False |
| filer_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| reviewer_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | True |
| comment_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | True |
| issue_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | True |

FDs: report_id → reason,details,status,filer_id,reviewer_id,comment_id,issue_id

FKs: filer_id → user(user_id), RESTRICT; reviewer_id → admin(user_id), RESTRICT; comment_id → comment(comment_id), RESTRICT; issue_id → issue(issue_id), RESTRICT

Rules: Exactly one of comment_id/issue_id is present; do not also copy a comment target’s owning issue into the other target field.; reviewer optional for pending; resolved review requires a real Admin reviewer. No fabricated reviewer.; reason ∈ spam/harassment/misinformation/off_topic/other; status ∈ pending/action_taken/dismissed.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## opportunity

Baseline opportunity belonging to one Issue; organization caption remains distinct from institutional identity.

PK opportunity_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| opportunity_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| title | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| description | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| url | absolute HTTPS publisher/source URL, no credential query values; NULL=not supplied, never a synthetic verification | True |
| organization_display_text | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| approval_status | pending  /  approved  /  rejected | False |
| issue_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| location_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | True |
| organization_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | True |
| verification_url | absolute HTTPS publisher/source URL, no credential query values; NULL=not supplied, never a synthetic verification | True |
| verified_at | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | True |
| verification_note | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | True |
| curator_user_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| publication_state | draft  /  pending_review  /  published  /  archived | False |
| publisher_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | True |
| published_at | UTC instant; validity evaluated per operation, not only at process startup | True |
| route_state | unverified  /  listed  /  withdrawn | False |
| route_checked_at | UTC instant; validity evaluated per operation, not only at process startup | True |

FDs: opportunity_id → title,description,url,organization_display_text,approval_status,issue_id,location_id,organization_id,verification_url,verified_at,verification_note,curator_user_id,publication_state,publisher_id,published_at,route_state,route_checked_at

FKs: issue_id → issue(issue_id), RESTRICT; location_id → location(location_id), RESTRICT; organization_id → organization(organization_id), RESTRICT; curator_user_id → user(user_id), RESTRICT; publisher_id → admin(user_id), RESTRICT

Rules: approval_status ∈ pending/approved/rejected; organization_display_text is an independent presentation caption, not a key or canonical Organization.name.; Verified institutional link is optional and separate. Mailing addresses cannot populate it automatically.; Only real active Admin publishes; ordinary owner creates/edits drafts and submits review. Public reads only published rows.; Published edits that change scope/content/provider/route return to pending_review; archive is reversible withholding, not cascading deletion.; Published requires approval_status=approved, verified Organization identity, official association verification, route_state=listed, current route check and reviewed coverage intersecting declared issue scope.; Freeze issue_id and organization_id once any real Contribution references listing; archival/new listing is the correction path. No automatic reassignment.; Scheduled availability is not implied by a published route; no capacities/slots introduced.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## volunteer_shift

Baseline Opportunity ISA volunteer subtype.

PK opportunity_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| opportunity_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| shift_date | ISO calendar date YYYY-MM-DD; FARS date has no timezone; windows inclusive | False |
| hours_needed | finite decimal hours >0; hours NULL unless volunteered | False |

FDs: opportunity_id → shift_date,hours_needed

FKs: opportunity_id → opportunity(opportunity_id), RESTRICT

Rules: hours_needed > 0.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## petition

Baseline Opportunity ISA petition subtype.

PK opportunity_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| opportunity_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| signature_goal | positive integer; source row ordinal 1-based | False |
| deadline | ISO calendar date YYYY-MM-DD; FARS date has no timezone; windows inclusive | False |

FDs: opportunity_id → signature_goal,deadline

FKs: opportunity_id → opportunity(opportunity_id), RESTRICT

Rules: signature_goal > 0.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## event

Baseline Opportunity ISA event subtype, never a fatal crash.

PK opportunity_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| opportunity_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| start_time | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | False |
| end_time | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | False |
| venue | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |

FDs: opportunity_id → start_time,end_time,venue

FKs: opportunity_id → opportunity(opportunity_id), RESTRICT

Rules: end_time ≥ start_time; opportunity subclasses may overlap as baseline did not assert exclusivity.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## contribution

Baseline real contribution, with nonredundant support path.

PK contribution_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| contribution_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| type | volunteered  /  signed  /  donated  /  attended  /  other | False |
| hours | finite decimal hours >0; hours NULL unless volunteered | True |
| notes | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | True |
| occurred_on | ISO calendar date YYYY-MM-DD; FARS date has no timezone; windows inclusive | False |
| user_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| direct_issue_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | True |
| opportunity_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | True |

FDs: contribution_id → type,hours,notes,occurred_on,user_id,direct_issue_id,opportunity_id

FKs: user_id → user(user_id), RESTRICT; direct_issue_id → issue(issue_id), RESTRICT; opportunity_id → opportunity(opportunity_id), RESTRICT

Rules: Exactly one direct_issue_id/opportunity_id is non-NULL. If indirect, resolve the issue through Opportunity; do not persist a duplicate supported issue.; Owner user alone can edit/delete; administrator moderation policy explicit. Delete only owned contribution, never Opportunity/Issue.; Hours > 0 only for volunteered; otherwise NULL. occurred_on cannot be future at transaction date.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## issue_evidence

Ternary conceptual citation: Issue + Evidence identifies one User-authored citation and its attributes.

PK issue_id,evidence_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| issue_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| evidence_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| author_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| rationale | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| linked_at | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | False |

FDs: issue_id,evidence_id → author_id,rationale,linked_at

FKs: issue_id → issue(issue_id), RESTRICT; evidence_id → evidence(evidence_id), RESTRICT; author_id → user(user_id), RESTRICT

Rules: Evidence may support many real issues and each issue many facts. No mandatory issue back-link on bulk observations.; Crash citations target a particular CrashRecord/version; no ambiguity across revised captures.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## analysis_query

Baseline analytical request with primary product context.

PK query_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| query_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| question | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| status | pending  /  complete  /  failed | False |
| asked_at | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | False |
| asker_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| dataset_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |

FDs: query_id → question,status,asked_at,asker_id,dataset_id

FKs: asker_id → user(user_id), RESTRICT; dataset_id → dataset(dataset_id), RESTRICT

Rules: Approved pinned datasets only in first scope; arbitrary upload profiling explicitly deferred for team approval.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## analysis_input

Exact dataset-version inputs for reproducible analysis; no existing feature is removed.

PK query_id,input_role; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| query_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| input_role | B25070_001  /  B25070_007  /  B25070_008  /  B25070_009  /  B25070_010  /  B25070_011, unique within derivation | False |
| version_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |

FDs: query_id,input_role → version_id

FKs: query_id → analysis_query(query_id), RESTRICT; version_id → dataset_version(version_id), RESTRICT

Rules: One version per named input role; source periods and modeled-estimate limits constrain analysis.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## analysis_result

Baseline AnalysisResult weak entity owned by the query.

PK query_id,result_no; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| query_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| result_no | positive integer; source row ordinal 1-based | False |
| sub_question | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| method | correlation  /  group_comparison  /  trend  /  summary; bounded approved analytical methods | False |
| value | finite base-10 decimal; unit inherited from Indicator; percent in [0,100], USD medians nonnegative, counts nonnegative integers; MOE≥0; NULL=explicit unavailable/censored/no uncertainty per status | True |
| p_value | finite decimal probability [0,1] or NULL when no valid statistical test | True |

FDs: query_id,result_no → sub_question,method,value,p_value

FKs: query_id → analysis_query(query_id), CASCADE

Rules: result_no is partial key; method ∈ correlation/group_comparison/trend/summary; p_value optional in [0,1].; Permitted method for a data source must be reviewed; PLACES does not authorize local trend/intervention-effect claims.

FD assumption: Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

## local_issue_geography

Explicit administrator-declared reporting scope; many-to-many, no inference from citations or city.

PK issue_id,geography_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| issue_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| geography_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| reviewer_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| source_url | absolute HTTPS publisher/source URL, no credential query values; NULL=not supplied, never a synthetic verification | True |
| note | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| reviewed_at | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | False |

FDs: issue_id,geography_id → reviewer_id,source_url,note,reviewed_at

FKs: issue_id → local_issue(issue_id), RESTRICT; geography_id → geography(geography_id), RESTRICT; reviewer_id → admin(user_id), RESTRICT

Rules: Explicit administrator-declared reporting scope; many-to-many, no inference from citations or city.

FD assumption: One current reviewed scope assertion per owner/geography; history external until required.

## opportunity_geography

Explicit reviewed action coverage, separate from venue or provider mailing location.

PK opportunity_id,geography_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| opportunity_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| geography_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| reviewer_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | False |
| source_url | absolute HTTPS publisher/source URL, no credential query values; NULL=not supplied, never a synthetic verification | False |
| note | Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area | False |
| reviewed_at | timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date | False |

FDs: opportunity_id,geography_id → reviewer_id,source_url,note,reviewed_at

FKs: opportunity_id → opportunity(opportunity_id), RESTRICT; geography_id → geography(geography_id), RESTRICT; reviewer_id → admin(user_id), RESTRICT

Rules: Explicit reviewed action coverage, separate from venue or provider mailing location.

FD assumption: One current reviewed scope assertion per owner/geography; history external until required.

## comment_reply

One optional parent relationship for a child Comment; roots have no row.

PK child_comment_id; AK

| Attribute | Logical domain | Nullable |
|---|---|---|
| child_comment_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| parent_comment_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |

FDs: child_comment_id → parent_comment_id

FKs: child_comment_id → comment(comment_id), RESTRICT; parent_comment_id → comment(comment_id), RESTRICT

Rules: Reject self-parent, duplicate child parent, cycles and cross-issue edges; lock coordinated edits/reparenting to prevent races.; No edge deletion as a side effect of parent removal; tombstone parent instead.

FD assumption: Each child has at most one parent; many children may share parent.

## geography_compatibility

One operation-specific compatibility review for reporting area/source/target captures within a pinned policy batch.

PK compatibility_id; AK source_version_id,geography_id,target_version_id,operation,policy_revision

| Attribute | Logical domain | Nullable |
|---|---|---|
| compatibility_id | stable review record identity | False |
| source_version_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| geography_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| target_version_id | nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred | False |
| operation | identifier_link  /  display  /  compare  /  aggregate; no implication hierarchy | False |
| policy_revision | 64 lowercase hex SHA-256 of canonical complete batch excluding revision field; trusted deployment pin | False |
| decision | proposed  /  approved  /  revoked | False |
| valid_from | UTC instant; validity evaluated per operation, not only at process startup | False |
| valid_until | UTC instant; validity evaluated per operation, not only at process startup | False |
| reviewer_id | stable application UUID, independent of auth-subject lifetime; no imported fake profiles | True |
| rationale | nonempty plain Unicode text; no executable markup | False |

FDs: compatibility_id → source_version_id,geography_id,target_version_id,operation,policy_revision,decision,valid_from,valid_until,reviewer_id,rationale; source_version_id,geography_id,target_version_id,operation,policy_revision → compatibility_id,decision,valid_from,valid_until,reviewer_id,rationale

FKs: source_version_id → dataset_version(version_id), RESTRICT; target_version_id → dataset_version(version_id), RESTRICT; geography_id → geography(geography_id), RESTRICT; reviewer_id → admin(user_id), RESTRICT

Rules: Approve only with actual reviewer and bounded validity. identifier_link never authorizes display/compare/aggregate.; No currently approved production entries are generated by this closure review. Proposed file examples and fixtures confer no authority.; Revision pin, canonical integrity, explicit operation, capture/area membership and live expiry are all fail-closed checks.

FD assumption: Exact tuple approval; compare requires two area entries and identical series semantics; no aggregation approved.


## Per-relation normal form and conditional keys

- **dataset**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **dataset_version**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **source_asset**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **source_record**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **geography**: BCNF under scheme-qualified identity FDs; prefix parent derivation and namespace assumptions require review. Conditional uniqueness: [].
- **geography_boundary**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **indicator**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **period**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **evidence**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **observation_series**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **observation**: Key-FD BCNF for source facts under stated contracts; derived values intentionally materialize cross-row arithmetic, checked against role inputs. Conditional uniqueness: [].
- **uncertainty_method**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **derivation_input**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **crash_record**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **organization**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [{"attributes": ["ein"], "where": "ein IS NOT NULL"}].
- **organization_snapshot**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **location**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **user**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [{"attributes": ["auth_subject"], "where": "auth_subject IS NOT NULL"}, {"attributes": ["username"], "where": "username IS NOT NULL"}].
- **admin**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **connects**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **issue**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **local_issue**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **world_issue**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **category**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **belongs_to**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **interested_in**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **follows**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **comment**: BCNF under comment_id→own content/author/issue/state; parent issue equality is a separate cross-row assertion. Conditional uniqueness: [].
- **report**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **opportunity**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **volunteer_shift**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **petition**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **event**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **contribution**: Key-FD BCNF on direct/indirect support partitions; XOR and inferred indirect issue are nonlocal semantic constraints. Conditional uniqueness: [].
- **issue_evidence**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **analysis_query**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **analysis_input**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **analysis_result**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **local_issue_geography**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **opportunity_geography**: BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md Conditional uniqueness: [].
- **comment_reply**: BCNF for child→parent; equality of their issue values and acyclicity are cross-row assertions. Conditional uniqueness: [].
- **geography_compatibility**: BCNF under review identity and complete semantic tuple; revision is batch identity, not duplicated separate hash metadata. Conditional uniqueness: [].
