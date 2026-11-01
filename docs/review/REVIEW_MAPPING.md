# Revised mapping and output changes

The accepted [Phase 2 source-column map](../data/PHASE2_MAPPING.json) remains authoritative for 227 observed raw fields, sentinel/censor decisions, exclusions and physical source keys. This review changes relation boundaries, not source measurements. Its separately versioned candidate is `data/curated/review-v3-candidate`; the accepted `phase2-v1-final`/repeat and original documents are unchanged.

| Accepted relation / fields | Recommended target / disposition | Value or semantic change |
|---|---|---|
| Observation + SourceObservation.evidence_id/source_record_id | Observation.source_record_id optional | Same source witness; NULL only for derived-series observations with required role inputs. No stored source-kind flag. |
| ObservationUncertainty.moe/moe_status/ci_low/ci_high | Same owning Observation attributes | Exact values/status preserved; never another estimate. |
| ObservationUncertainty.method_id | ObservationSeries.method_id → UncertaintyMethod | Validate constant per series before factoring; method/CI confidence definitions unchanged. |
| DerivedObservation numerator/denominator/transformation | Durable external audit + component recomputation | Derived value/quality remains Observation; DerivationInput remains role-keyed relational lineage. No stored duplicate arithmetic inputs on Observation. |
| Crash.year/st_case/crash_id + CrashRecord | CrashRecord.st_case; date supplies year, source version pins annual capture | Evidence identity, county, date, nullable time and fatalities unchanged; old stable event mapping preserved externally. No duplicate event row. |
| Geography.scheme_id → GeographyScheme metadata | Geography namespace/geo_type/definition_vintage + GEOID | Identity/parent preserved; original scheme registry external. No new or dropped geography. |
| GeometryLayer.crs_id | DatasetVersion.declared_crs optional | EPSG:4269 for both polygon versions; raw WKB unchanged. Full CRS definition/QC/Alignment remain external and checksummed. |
| IndicatorSource.asset_id | Indicator.definition_asset_id | One reviewed primary definition asset per initial indicator; other reference URLs remain approved registry. |
| SourceValue, QualityWarning and release/policy/compatibility catalogues | Checksummed accepted JSONL + portable audit archive/index | External/restricted, not destroyed or exposed as public data. App quality flags/source-row trace remain. |
| Organization / OrganizationSnapshot | Retained with exact IDs/attributes | No verified-provider inference and no duplicated snapshot count. |
| CommentReply / contribution support / provider association | Fold into owning Comment/Contribution/Opportunity | Currently zero rows; future transactions governed by XOR, same-issue and verified-provider rules; no fake records generated. |
| RecommendsUser/RecommendsIssue/RecommendationPolicy | Computed request results + versioned policy config | Original functions retained; no persisted score cache or fabricated preferences. |
| LocalIssueGeography / OpportunityGeography | New explicit many-to-many reviewed assertions | Zero rows until actual authorized review; never inferred from citations, city, IRS or shapes. |
| Issue.content_origin / Opportunity.curator_user_id | New logical fields for actual authored/curated records | Zero rows; distinguishes administrator curation from real user authorship; not synthetic public evidence. |

Candidate manifest records all 16 populated relation counts/checksums and references the external artifacts. The compact schema describes 40 recommended relations including 24 currently empty application/association contracts. There is no database load. The exact projection generator, policy, baseline manifest hash and repeat byte checks make the changed contract reviewable.

Configuration (taxonomy, compatibility registry, ranking policy) may be authored by the team and legitimately used by the application. It is never counted as downloaded civic evidence or actual user participation. Proposed category configuration is labelled in requirements/workflow coverage; there are no generated Category rows in the candidate.
