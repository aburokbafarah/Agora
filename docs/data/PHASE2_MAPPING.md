# Phase 2 source-to-target field mappings

Every observed column in the curated release source_columns.json has an explicit mapping or raw-only disposition.

Initial scope: Indiana comparisons, St. Joseph County pilot, six accepted CDC measures; ACS components and two explicit rates; county-level Indiana FARS; IRS identity/snapshot facts.
All original assets stay unchanged. SourceRecord retains canonical source keys and row locators; SourceValue retains selected raw tokens/annotations. Raw-only exclusions are intentional projections, never a claim of recovering omitted fields from app outputs.
See data/phase2_rules.json for pinned captures and policy version, and data/manifests/curated/phase2-v1.json for file hashes/counts.

| Source | Field | Target/disposition | Rule |
|---|---|---|---|
| acs:B01003 | B01003_001E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B01003 | B01003_001EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B01003 | B01003_001M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B01003 | B01003_001MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B01003 | NAME | SourceValue audit only | Do not overwrite TIGER boundary labels or invent Location/civic records. |
| acs:B01003 | county | Geography + SourceRecord + SourceValue | Width-validate text; concatenate state+county+tract; join only unique reporting identities. |
| acs:B01003 | state | Geography + SourceRecord + SourceValue | Width-validate text; concatenate state+county+tract; join only unique reporting identities. |
| acs:B01003 | tract | Geography + SourceRecord + SourceValue | Width-validate text; concatenate state+county+tract; join only unique reporting identities. |
| acs:B19013 | B19013_001E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B19013 | B19013_001EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B19013 | B19013_001M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B19013 | B19013_001MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B19013 | NAME | SourceValue audit only | Do not overwrite TIGER boundary labels or invent Location/civic records. |
| acs:B19013 | county | Geography + SourceRecord + SourceValue | Width-validate text; concatenate state+county+tract; join only unique reporting identities. |
| acs:B19013 | state | Geography + SourceRecord + SourceValue | Width-validate text; concatenate state+county+tract; join only unique reporting identities. |
| acs:B19013 | tract | Geography + SourceRecord + SourceValue | Width-validate text; concatenate state+county+tract; join only unique reporting identities. |
| acs:B25064 | B25064_001E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B25064 | B25064_001EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25064 | B25064_001M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B25064 | B25064_001MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25064 | NAME | SourceValue audit only | Do not overwrite TIGER boundary labels or invent Location/civic records. |
| acs:B25064 | county | Geography + SourceRecord + SourceValue | Width-validate text; concatenate state+county+tract; join only unique reporting identities. |
| acs:B25064 | state | Geography + SourceRecord + SourceValue | Width-validate text; concatenate state+county+tract; join only unique reporting identities. |
| acs:B25064 | tract | Geography + SourceRecord + SourceValue | Width-validate text; concatenate state+county+tract; join only unique reporting identities. |
| acs:B25070 | B25070_001E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B25070 | B25070_001EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_001M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B25070 | B25070_001MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_002E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B25070 | B25070_002EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_002M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B25070 | B25070_002MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_003E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B25070 | B25070_003EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_003M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B25070 | B25070_003MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_004E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B25070 | B25070_004EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_004M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B25070 | B25070_004MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_005E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B25070 | B25070_005EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_005M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B25070 | B25070_005MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_006E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B25070 | B25070_006EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_006M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B25070 | B25070_006MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_007E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B25070 | B25070_007EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_007M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B25070 | B25070_007MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_008E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B25070 | B25070_008EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_008M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B25070 | B25070_008MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_009E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B25070 | B25070_009EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_009M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B25070 | B25070_009MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_010E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B25070 | B25070_010EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_010M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B25070 | B25070_010MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_011E | Observation + SourceValue | Decode reviewed sentinel/annotation policy; unavailable/suppressed/censored value NULL. Valid components retained separately for rates. |
| acs:B25070 | B25070_011EA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | B25070_011M | ObservationUncertainty + SourceValue | Keep MOE attached; decode special codes; never count as another estimate or manufacture derived MOE. |
| acs:B25070 | B25070_011MA | SourceValue + parsed quality/censor status | Preserve exact annotation including null/blank. Top/bottom-code markers are not exact numbers. |
| acs:B25070 | NAME | SourceValue audit only | Do not overwrite TIGER boundary labels or invent Location/civic records. |
| acs:B25070 | county | Geography + SourceRecord + SourceValue | Width-validate text; concatenate state+county+tract; join only unique reporting identities. |
| acs:B25070 | state | Geography + SourceRecord + SourceValue | Width-validate text; concatenate state+county+tract; join only unique reporting identities. |
| acs:B25070 | tract | Geography + SourceRecord + SourceValue | Width-validate text; concatenate state+county+tract; join only unique reporting identities. |
| cdc | category | raw_only_initial_exclusion | Retain immutable raw context; not necessary for the six initial application measures. No population totals, category labels or representative points are counted as extra health observations. |
| cdc | categoryid | raw_only_initial_exclusion | Retain immutable raw context; not necessary for the six initial application measures. No population totals, category labels or representative points are counted as extra health observations. |
| cdc | countyfips | Scope validation + SourceValue | Validate code composition with tract; no patient location interpretation. |
| cdc | countyname | raw_only_initial_exclusion | Retain immutable raw context; not necessary for the six initial application measures. No population totals, category labels or representative points are counted as extra health observations. |
| cdc | data_value | Observation.value + SourceValue | Finite decimal percentage; modeled point estimate, not patient data. |
| cdc | data_value_type | Estimate-type review/context | Raw-only label; normalized CrdPrv code retained. |
| cdc | data_value_unit | Indicator.unit + SourceValue | Verify source %; normalized unit name percent is a documented transformation. |
| cdc | datasource | raw_only_initial_exclusion | Retain immutable raw context; not necessary for the six initial application measures. No population totals, category labels or representative points are counted as extra health observations. |
| cdc | datavaluetypeid | ObservationSeries.estimate_type + SourceValue | Retain CrdPrv; no synthetic age-adjusted rows. |
| cdc | geolocation | raw_only_initial_exclusion | Retain immutable raw context; not necessary for the six initial application measures. No population totals, category labels or representative points are counted as extra health observations. |
| cdc | high_confidence_limit | ObservationUncertainty.ci_high + SourceValue | Keep publisher interval; validate ordering. |
| cdc | locationid | Geography + SourceRecord | Validate 11-digit text; resolve reporting identity; no missing geography rows invented. |
| cdc | locationname | raw_only_initial_exclusion | Retain immutable raw context; not necessary for the six initial application measures. No population totals, category labels or representative points are counted as extra health observations. |
| cdc | low_confidence_limit | ObservationUncertainty.ci_low + SourceValue | Keep publisher interval; validate ordering. |
| cdc | measure | Indicator via pinned review registry | Registry retains acquired label; raw source field stays in immutable assets. |
| cdc | measureid | Indicator.code + SourceRecord | Allow only six documentation-approved codes for initial outputs. |
| cdc | short_question_text | raw_only_initial_exclusion | Retain immutable raw context; not necessary for the six initial application measures. No population totals, category labels or representative points are counted as extra health observations. |
| cdc | stateabbr | Scope validation | Require IN; not an extra observation. |
| cdc | statedesc | raw_only_initial_exclusion | Retain immutable raw context; not necessary for the six initial application measures. No population totals, category labels or representative points are counted as extra health observations. |
| cdc | totalpop18plus | raw_only_initial_exclusion | Retain immutable raw context; not necessary for the six initial application measures. No population totals, category labels or representative points are counted as extra health observations. |
| cdc | totalpopulation | raw_only_initial_exclusion | Retain immutable raw context; not necessary for the six initial application measures. No population totals, category labels or representative points are counted as extra health observations. |
| cdc | year | Period through ObservationSeries + SourceValue | Preserve 2023 reference for selected measures; do not substitute 2025 release. |
| fars:accident | ARR_HOUR | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | ARR_HOURNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | ARR_MIN | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | ARR_MINNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | CITY | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | CITYNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | COUNTY | CrashRecord.county_geography_id + SourceValue | Known numeric GSA county code padded to three digits under documented FARS code domain, prefixed 18. Special codes are not invented counties. |
| fars:accident | COUNTYNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | DAY | CrashRecord.occurred_on + SourceValue | Validate real calendar date with source YEAR. No timestamp/timezone derived. |
| fars:accident | DAYNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | DAY_WEEK | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | DAY_WEEKNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | FATALS | CrashRecord.fatalities + SourceValue | Positive count; count crash rows separately from summed fatalities. |
| fars:accident | FUNC_SYS | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | FUNC_SYSNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | HARM_EV | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | HARM_EVNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | HOSP_HR | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | HOSP_HRNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | HOSP_MN | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | HOSP_MNNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | HOUR | CrashRecord optional components + SourceValue | Known 24-hour components retained; 99 -> NULL with warning. Never create 99:99 or guess timezone. |
| fars:accident | HOURNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | LATITUDE | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | LATITUDENAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | LGT_COND | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | LGT_CONDNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | LONGITUD | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | LONGITUDNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | MAN_COLL | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | MAN_COLLNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | MILEPT | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | MILEPTNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | MINUTE | CrashRecord optional components + SourceValue | Known 24-hour components retained; 99 -> NULL with warning. Never create 99:99 or guess timezone. |
| fars:accident | MINUTENAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | MONTH | CrashRecord.occurred_on + SourceValue | Validate real calendar date with source YEAR. No timestamp/timezone derived. |
| fars:accident | MONTHNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | NHS | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | NHSNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | NOT_HOUR | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | NOT_HOURNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | NOT_MIN | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | NOT_MINNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | PEDS | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | PERMVIT | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | PERNOTMVIT | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | PERSONS | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | PVH_INVL | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | RAIL | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | RAILNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | RD_OWNER | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | RD_OWNERNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | RELJCT1 | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | RELJCT1NAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | RELJCT2 | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | RELJCT2NAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | REL_ROAD | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | REL_ROADNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | ROUTE | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | ROUTENAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | RUR_URB | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | RUR_URBNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | SCH_BUS | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | SCH_BUSNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | SP_JUR | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | SP_JURNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | STATE | Scope validation + SourceValue | Only numeric state code 18 retained; other national rows explicitly excluded by scope. |
| fars:accident | STATENAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | ST_CASE | Crash identity + SourceRecord + SourceValue | Year + six-character source case identifies event across captures; versioned facts live on CrashRecord. |
| fars:accident | TWAY_ID | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | TWAY_ID2 | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | TYP_INT | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | TYP_INTNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | VE_FORMS | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | VE_TOTAL | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | WEATHER | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | WEATHERNAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | WRK_ZONE | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | WRK_ZONENAME | raw_only_initial_exclusion | Not exposed in initial county-level fatal-crash scope; coordinates, vehicles/persons/weather/context need their own review. |
| fars:accident | YEAR | Crash identity + SourceRecord + SourceValue | Year + six-character source case identifies event across captures; versioned facts live on CrashRecord. |
| irs | ACCT_PD | raw_only_initial_exclusion | Not retained for current application use; original bytes remain private and immutable. |
| irs | ACTIVITY | raw_only_initial_exclusion | Not retained for current application use; original bytes remain private and immutable. |
| irs | AFFILIATION | raw_only_initial_exclusion | Not retained for current application use; original bytes remain private and immutable. |
| irs | ASSET_AMT | OrganizationSnapshot financial attribute + SourceValue | Empty != zero; finite integer-valued decimal; retain legitimate signed income/revenue. |
| irs | ASSET_CD | raw_only_initial_exclusion | Not retained for current application use; original bytes remain private and immutable. |
| irs | CITY | OrganizationSnapshot.mailing_city + SourceValue | Retain source meaning; empty -> NULL where allowed; never infer service area, eligibility or verified civic relevance. |
| irs | CLASSIFICATION | raw_only_initial_exclusion | Not retained for current application use; original bytes remain private and immutable. |
| irs | DEDUCTIBILITY | raw_only_initial_exclusion | Not retained for current application use; original bytes remain private and immutable. |
| irs | EIN | Organization + SourceRecord + SourceValue | Exactly nine text digits; stable ein: identity, no float conversion/padding. |
| irs | FILING_REQ_CD | raw_only_initial_exclusion | Not retained for current application use; original bytes remain private and immutable. |
| irs | FOUNDATION | raw_only_initial_exclusion | Not retained for current application use; original bytes remain private and immutable. |
| irs | GROUP | raw_only_initial_exclusion | Not retained for current application use; original bytes remain private and immutable. |
| irs | ICO | raw_only_privacy_exclusion | No contact/residential-address fields in application snapshots or duplicated SourceValue audit output. |
| irs | INCOME_AMT | OrganizationSnapshot financial attribute + SourceValue | Empty != zero; finite integer-valued decimal; retain legitimate signed income/revenue. |
| irs | INCOME_CD | raw_only_initial_exclusion | Not retained for current application use; original bytes remain private and immutable. |
| irs | NAME | OrganizationSnapshot.name + SourceValue | Retain source meaning; empty -> NULL where allowed; never infer service area, eligibility or verified civic relevance. |
| irs | NTEE_CD | OrganizationSnapshot.ntee_code + SourceValue | Retain source meaning; empty -> NULL where allowed; never infer service area, eligibility or verified civic relevance. |
| irs | ORGANIZATION | raw_only_initial_exclusion | Not retained for current application use; original bytes remain private and immutable. |
| irs | PF_FILING_REQ_CD | raw_only_initial_exclusion | Not retained for current application use; original bytes remain private and immutable. |
| irs | REVENUE_AMT | OrganizationSnapshot financial attribute + SourceValue | Empty != zero; finite integer-valued decimal; retain legitimate signed income/revenue. |
| irs | RULING | OrganizationSnapshot period/status + SourceValue | Distinguish missing, 000000 zero token, valid YYYYMM and invalid tokens; do not invent a day. |
| irs | SORT_NAME | raw_only_privacy_exclusion | No contact/residential-address fields in application snapshots or duplicated SourceValue audit output. |
| irs | STATE | OrganizationSnapshot.mailing_state + SourceValue | Retain source meaning; empty -> NULL where allowed; never infer service area, eligibility or verified civic relevance. |
| irs | STATUS | OrganizationSnapshot.status_code + SourceValue | Retain source meaning; empty -> NULL where allowed; never infer service area, eligibility or verified civic relevance. |
| irs | STREET | raw_only_privacy_exclusion | No contact/residential-address fields in application snapshots or duplicated SourceValue audit output. |
| irs | SUBSECTION | OrganizationSnapshot.subsection_code + SourceValue | Retain source meaning; empty -> NULL where allowed; never infer service area, eligibility or verified civic relevance. |
| irs | TAX_PERIOD | OrganizationSnapshot period/status + SourceValue | Distinguish missing, 000000 zero token, valid YYYYMM and invalid tokens; do not invent a day. |
| irs | ZIP | raw_only_privacy_exclusion | No contact/residential-address fields in application snapshots or duplicated SourceValue audit output. |
| tiger | ALAND | GeographyBoundary.land_area_m2 + SourceValue | Integer m², not polygon-computed area. |
| tiger | AWATER | GeographyBoundary.water_area_m2 + SourceValue | Integer m², not a derived prevalence denominator. |
| tiger | COUNTYFP | Geography hierarchy + SourceValue | Validate width; derive county identity and local-pilot scope 18141. |
| tiger | FUNCSTAT | SourceValue audit/raw only | Retain raw attribute; not an initial application identity or statistical measure. |
| tiger | GEOID | Geography + SourceRecord | One 11-digit tract identifier within 2020 definition scheme; core identity not duplicated across polygon versions. |
| tiger | GEOIDFQ | SourceValue audit/raw only | Retain raw attribute; not an initial application identity or statistical measure. |
| tiger | INTPTLAT | GeographyBoundary.internal_latitude + SourceValue | Source internal point; not a guaranteed centroid. |
| tiger | INTPTLON | GeographyBoundary.internal_longitude + SourceValue | Source internal point; not a geocoded address. |
| tiger | MTFCC | SourceValue audit/raw only | Retain raw attribute; not an initial application identity or statistical measure. |
| tiger | NAME | SourceValue audit/raw only | Retain raw attribute; not an initial application identity or statistical measure. |
| tiger | NAMELSAD | GeographyBoundary.label + SourceValue | Version-specific boundary label. |
| tiger | STATEFP | Geography hierarchy + SourceValue | Validate width; derive existing state reporting identity. |
| tiger | TRACTCE | Geography composition validation + SourceValue | Preserve six-digit text; never float-convert. |
| tiger2020_reference | ALAND | GeographyBoundary.land_area_m2 + SourceValue | Integer m², not polygon-computed area. |
| tiger2020_reference | AWATER | GeographyBoundary.water_area_m2 + SourceValue | Integer m², not a derived prevalence denominator. |
| tiger2020_reference | COUNTYFP | Geography hierarchy + SourceValue | Validate width; derive county identity and local-pilot scope 18141. |
| tiger2020_reference | FUNCSTAT | SourceValue audit/raw only | Retain raw attribute; not an initial application identity or statistical measure. |
| tiger2020_reference | GEOID | Geography + SourceRecord | One 11-digit tract identifier within 2020 definition scheme; core identity not duplicated across polygon versions. |
| tiger2020_reference | INTPTLAT | GeographyBoundary.internal_latitude + SourceValue | Source internal point; not a guaranteed centroid. |
| tiger2020_reference | INTPTLON | GeographyBoundary.internal_longitude + SourceValue | Source internal point; not a geocoded address. |
| tiger2020_reference | MTFCC | SourceValue audit/raw only | Retain raw attribute; not an initial application identity or statistical measure. |
| tiger2020_reference | NAME | SourceValue audit/raw only | Retain raw attribute; not an initial application identity or statistical measure. |
| tiger2020_reference | NAMELSAD | GeographyBoundary.label + SourceValue | Version-specific boundary label. |
| tiger2020_reference | STATEFP | Geography hierarchy + SourceValue | Validate width; derive existing state reporting identity. |
| tiger2020_reference | TRACTCE | Geography composition validation + SourceValue | Preserve six-digit text; never float-convert. |

## Derived rent-burden lineage

`RENT_BURDEN_GE30 = 100*(B25070_007+008+009+010)/(B25070_001-B25070_011)`.
`RENT_BURDEN_GE50 = 100*B25070_010/(B25070_001-B25070_011)`.
Require exact usable component estimates, positive denominator and numerator within [0,denominator]. Retain numerator, denominator, original component observation IDs and formula roles; round half-even to six decimal places. Invalid components or nonpositive denominator produce NULL rate with status. Derived MOE/CI stay NULL, explicitly not computed.

Source B25070 universe is renter-occupied housing units; the derived universe excludes the not-computed category. B25064 instead covers cash-rent units. Do not substitute one universe for the other.

## Geography/version and fanout policy

Geography identity is scheme+GEOID; versioned polygons are separate. CDC has documented 2020 reporting geography and a 2020 map-layer alignment; candidate 2024 joins are explicitly identifier-only. ACS reporting context and 2024 geometry are reviewed with the official 2024 geographic-boundaries documentation. All measured 2020/2024 shape differences remain visible; no areal interpolation or population redistribution is performed.
Observation→Series and Observation→Geography joins must be many-to-one and preserve observation count. County crash summaries preaggregate crashes once by source version/year/county; they are not joined raw to health measures and do not estimate exposure or causal health effects.
IRS city labels never establish service geography. No Issue/Opportunity/User/Contribution/Participation records or membership are generated.
