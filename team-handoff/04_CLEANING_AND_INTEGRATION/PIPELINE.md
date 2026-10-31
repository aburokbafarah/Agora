# Cleaning and integration

## End-to-end flow and exact code

Immutable raw captures + acquisition manifests → staging/profile checks → accepted `data/curated/phase2-v1-final` / repeat build → separately versioned review-v3 projection → new `stage3-v1` / repeat source-only selection → transactional COPY into isolated PostgreSQL → typed-field/ledger reconciliation. Accepted bundles are never overwritten. Consolidation means compatible linked relations, not one flattened CSV multiplying facts at different grains.

Read [Phase 2 mapping](../../docs/data/PHASE2_MAPPING.md) and [machine-readable field mapping](../../docs/data/PHASE2_MAPPING.json), [review mapping](../../docs/review/REVIEW_MAPPING.md), [cleaning rules](../../data/phase2_rules.json), [curate.py](../../scripts/data/curate.py), [verify_phase2.py](../../scripts/data/verify_phase2.py), [Stage 3 selector](../../scripts/database/project_stage3.py) and [load.py](../../scripts/database/load.py). The historical Phase 2 mapping covers 227 observed source columns, including excluded/raw-only fields; SQL intentionally does not import its entire audit design.

| Source columns | Selected target / grain | Transformation |
|---|---|---|
| ACS table E, M, EA/MA annotations + state/county/tract | Observation value/MOE/status + Series/Indicator/Geography + source row | Estimate and 90% MOE stay attached; tokens/sentinels decoded by reviewed guidance; annotations retained externally |
| CDC locationid, measureid, year, datavaluetypeid, data_value, low/high confidence limits | Source Observation per series/geography | Six reviewed measures only; percent/reference year/universe and 95% CI retained; no missing-pair filling |
| TIGER GEOID, ALAND/AWATER, NAME, INTPTLAT/LON and polygon/.prj | Geography identity + versioned GeographyBoundary | Text identifiers preserved; NAD83 declared; WKB bytes, validity status and source witness retained |
| FARS YEAR/ST_CASE, MONTH/DAY, HOUR/MINUTE, COUNTY, FATALS | CrashRecord per source capture/case | Indiana only; actual date and NULL unknown time; county/date/year/fatality integrity |
| IRS EIN/name/codes/mail city/state/selected financial tokens | External identity/snapshot curation, future Organization mapping | Text EIN; signed decimal values; missing vs zero; no inferred service/contact publication |

## Quality and identifiers

No integer conversion strips GEOID/EIN/ST_CASE leading zeros. SourceRecord natural keys are scoped by source asset; canonical nonempty JSON string-token objects have semantic uniqueness in SQL, so whitespace/key ordering does not permit duplicates. Generated evidence IDs are stable source identifiers, not uploaded rows by fake users. Candidate-key duplicates and invalid rows are checked; Phase 2 reports zero rejected source records, with separate scope/measure exclusions. Warnings are not dropped rows or extra evidence.

Unavailable/suppressed/missing/not-applicable differ from exact zero. Top-/bottom-coded medians have NULL ordinary value and explicit threshold/status; special MOEs stay nonnumeric with status. Numeric SQL rejects nonfinite/overprecision rather than rounding accepted measurements. A source label “exact” means ordinary usable token. Raw per-field SourceValue/QualityWarning artifacts are external/restricted, not copied to the handoff or counted as facts.

## Derivations and safe joins

Rent burden ≥30% = (B25070_007 + 008 + 009 + 010)/(001 − 011) × 100; ≥50% = 010/(001 − 011) × 100. Valid components, positive denominator and numerator bounded by denominator are required. The derived universe excludes not-computed households. Decimal rates use six places / half-even rounding. Of 3,392 derived records, 3,352 have valid rates and 40 have NULL/nonpositive_denominator. Input components and 15,264 role-labelled lineage links exist in accepted external curation. No derived MOE is fabricated. Derived rows are excluded from SQL until their lineage support is implemented.

Observation→Series→Indicator/Period/Version and Observation→Geography are many-to-one. GeoID equality alone does not authorize comparisons. Both 2020/2024 layers contain 1,696 IDs but differ in representation. ACS matches 1,696 TIGER identities; CDC matches 1,685, CDC-only zero, TIGER-only eleven. Local CDC/TIGER sets both match 82. The eleven IDs are recorded in PHASE2_REPORT; absence causes are unknown. Both polygon layers were valid, no repairs; QC CRS transformation to EPSG:5070 did not replace originals or authorize redistribution. Current SQL boundary selection is 2020 only; actual reporting-reference and source periods stay explicit.

Preaggregate crashes at capture/year/county before display. Do not join every crash to every tract observation; do not average percentages/medians into totals; do not compare CDC adult 2023 prevalence to ACS household 2020–2024 burden as one universe. No opportunity/provider coverage is inferred from city or IRS mailing address.

## Determinism and loader semantics

Pinned input/output SHA-256 manifests and byte-identical repeated builds establish reproducibility for the recorded inputs/tool versions, not a guarantee that a moving live URL returns identical bytes. Projector refuses an existing output directory. Loader checks file sizes/hashes, expected counts and input pins; COPY occurs in dependency order with deferred constraints forced before one publication-ledger commit. Initial target must be empty. For an already published identical manifest, all thirteen imported tables/fields are verified and civic rows left untouched. Altered evidence, conflicting manifests, extra source release or source count discrepancy fails; no overwrite/truncate/repair. Correction tests verify those properties against PostgreSQL, including civic fixtures that fully roll back.
