# Phase 2 — reproducible curation, integration and proposed database design

Phase 1 was accepted by the user for progression. Phase 2 processing is implemented and produces actual machine-readable curated files. The conceptual and relational designs are proposed for review. **Database-loaded rows remain zero.** No SQL schema, migrations, PostgreSQL installation/startup, loader, backend, frontend, authentication system, deployment or cloud resources were created. Nothing was committed or pushed; work remains on `data/phase1-acquisition-profiling`.

## Review package

- [Reproduction commands and proposed loading order](PHASE2_REPRODUCTION.md).
- [Field-by-field mapping](PHASE2_MAPPING.md), [machine-readable mapping](PHASE2_MAPPING.json): 227 observed columns, explicit retained/raw-only/excluded dispositions, formulas and vintage policy.
- [Curated release manifest](../../data/manifests/curated/phase2-v1.json): exact input/output checksums, deterministic transformation identity, environment, all per-relation counts and diagnostics.
- [Conceptual model explanation and catalogue](../model/CONCEPTUAL_MODEL.md), [rendered gallery](../model/conceptual_ER.html), [editable semantic source](../model/conceptual_model.json), editable SVGs and readable PNGs in `docs/model/`.
- [Proposed relational schema and per-relation worksheet](../model/RELATIONAL_SCHEMA.md), [machine-readable specification](../model/relational_schema.json), [FD/normalization/decomposition reasoning](../model/NORMALIZATION.md), [baseline change log](../model/BASELINE_CHANGELOG.md).
- [Independent verification](phase2_verification.json), [individual test results](phase2_test_results.json), [repository/private-file audit](phase2_git_audit.json).

The supplied team diagram, relational PDF, course requirements and playbook were read, including the scanned course pages and the sibling `../Agora-Progress.docx` embedded handoff image. The latter describes an earlier Phase 1 pause; the user's current Phase 2 instruction supersedes it. Original documents, accepted Phase 1 profiles/report and unrelated work are preserved.

## Source scope and reconciliation

Indiana remains the comparison context. Explicit scope membership flags St. Joseph County (18141) and its 82 tracts as the local pilot; IRS mailing city is not used to infer pilot service membership. All original raw captures remain immutable. A separately manifested TIGER 2020 reference layer was acquired for vintage review; it does not replace the pinned 2024 raw layer or historical Phase 1 profiles.

| Source | Raw rows examined | Retained source rows | Excluded source rows | Actual curated facts |
|---|---:|---:|---:|---|
| ACS 2024 five-year, B01003/B19013/B25064/B25070 | 6,784 table rows | 6,784 | 0 | 23,744 estimates/components; 3,392 additional derived-rate records |
| CDC PLACES 2025 release | 67,398 | 10,110 | 57,288 | Six approved measures × 1,685 tracts, reference year 2023 |
| TIGER 2024 Indiana tracts | 1,696 | 1,696 | 0 | All tract identities and source-specific boundaries |
| TIGER 2020 reference | 1,696 | 1,696 reference rows | 0 | Separate reference boundaries; no duplicate Geography identities |
| IRS Indiana EO snapshot | 44,650 | 44,650 | 0 | 44,650 EIN identities and one snapshot each |
| FARS 2023 national accidents | 37,769 | 848 Indiana crashes | 36,921 outside Indiana | 848 crash identities/captured records, 904 fatalities; 28 St. Joseph crashes |

SourceRecord contains all 159,993 source rows with explicit dispositions, asset-scoped source keys and ordinals. Rejected source rows: **0**; `rejected_records.jsonl` is an intentionally empty report. Exclusion is not rejection. All 34 other acquired CDC measures remain raw/profiled and excluded from application observations. No missing measure/geography pairs, issues, opportunities, users, citations, participation, service areas or civic relevance classifications are fabricated.

Pinned captures: ACS `20261029T062040457756Z-acs`; CDC `20261030T000046831896Z-cdc`; TIGER 2024 `20261030T000103862201Z-tiger`; IRS `20261030T000106642583Z-irs`; FARS `20261030T000109067950Z-fars`; TIGER 2020 reference `20261030T003714587632Z-tiger`. Failed acquisition attempts remain in the ledger and are not silently selected. Inputs are pinned in `data/phase2_rules.json` and individually hashed in the curated manifest.

## Cleaning and interpretation decisions

**ACS.** Source tokens and annotations remain typed scalar JSON in restricted SourceValue, linked to their original table row. Estimates are separate from attached 90% MOEs. Reviewed sentinel/annotation parsing distinguishes missing, unavailable, suppressed, not applicable, controlled MOE and censored values; unreviewed/conflicting tokens are not silently usable. Actual source estimates include 113 unavailable values (20 income, 93 rent), two top-coded and one bottom-coded median. The 250,000+, 3,500+ and 100- records have NULL ordinary numeric values, explicit censor status and retained thresholds; they are not exact measurements. Corresponding special MOEs remain nonnumeric with explicit status. `exact` in the quality vocabulary means an ordinary usable source numeric token, not zero sampling error or scientific certainty.

B01003 is total population; B19013 is households; B25064 is cash-rent renter-occupied units; B25070 is renter-occupied housing units. Definitions and official URLs are retained with Indicator metadata and mapping. Rent burden ≥30% uses (007+008+009+010)/(001−011)×100; ≥50% uses 010/(001−011)×100. The derived universe excludes the not-computed category. All input components and 15,264 role-labelled derivation links remain. Only valid components, a positive denominator and a numerator within the denominator produce a rate. Decimal rates use six places and half-even rounding. Of 3,392 derived rows, 3,352 contain valid rates; 40 rows (20 tracts × two rates) explicitly have `nonpositive_denominator` and NULL value. No derived MOEs are invented.

Official interpretation basis: [Census special values](https://www.census.gov/data/developers/data-sets/acs-1year/notes-on-acs-estimate-and-annotation-values.html), [B01003](https://data.census.gov/table/ACSDT5Y2024.B01003), [B19013](https://data.census.gov/table/ACSDT5Y2024.B19013), [B25064](https://data.census.gov/table/ACSDT5Y2024.B25064?g=1600000US2401600), [B25070](https://data.census.gov/table/ACSDT5Y2024.B25070?g=0500000US46127). Source universes must not be interchanged. Do not sum tract medians or average modeled percentages as population totals.

**CDC.** Only ACCESS2, DIABETES, OBESITY, MHLTH, LACKTRPT and HOUSINSECU enter curated observations. The pinned [review registry](cdc_measure_acceptance.json) supplies approved definitions, universes, interpretation limits and sources; [CDC_MEASURES.md](CDC_MEASURES.md) distinguishes acquisition from approval. Reference year 2023, CrdPrv estimate type, percentage units and publisher 95% confidence intervals are preserved. All six reviewed measures are present for 1,685 reporting tracts (82 local), with no imputation. These are modeled adult population prevalence estimates, not patient records or intervention effects. Absent optional JSON footnotes remain absent; explicit source nulls in present fields remain source nulls.

**FARS.** Curate only reviewed 2023 fields: stable year/ST_CASE identity, source date components, county code and FATALS. The year-specific documentation/release/terms decisions remain in [FARS_REVIEW.md](FARS_REVIEW.md); curation does not borrow code meanings from other years. All 848 Indiana county identifiers resolve to retained counties, and fatality counts reconcile to 904 without joining crashes to tract-measure rows. One crash has unknown hour and minute; both remain NULL and the original tokens remain in SourceValue. No timestamps or timezone are invented. Point-to-tract assignment was not attempted and does not block the county dataset.

**IRS.** EIN remains nine-character text, with stable identity separate from the captured organization attributes. Original codes/date tokens stay in SourceValue; missing dates/codes and zero tokens remain distinct. The selected financial amounts use signed decimals and preserve legitimate negatives. No financial values, services, eligibility or civic relevance are inferred. Application-facing snapshot fields omit street, ZIP, care-of and sort-name/contact fields; immutable raw assets remain restricted audit inputs. Mailing city/state are labelled mailing attributes, not service geography. Names themselves may identify an individual in the public source; a later publication policy/access review remains necessary, rather than a claim of anonymization.

QualityWarning has 62,017 field-level warnings across 23,006 distinct source records: 61,560 missing, 224 zero-token, 113 unavailable, 113 unavailable MOE, three censored-median MOE, two top-coded, one bottom-coded and one unknown-time warning. Multiple field warnings on one record are not multiple rejected records or additional evidence. Derived invalid denominators are visible on their observations and in `quality_summary.json`.

## Geography validation and safe integration

Both 1,696-polygon layers were validated using pyshp/Shapely, with declared `.prj` CRS checked by pyproj. Each resolves to NAD83 **EPSG:4269**; source-coordinate WKB is retained. All 3,392 polygons are valid; no repairs were needed. Repair behavior is tested with a synthetic invalid polygon without replacing its source. For QC only, pyproj transformed geometries to EPSG:5070 with explicit axis order, disabled network and no ballpark transformation. No same-layer overlaps exceeded the declared 1 m² tolerance. This does not certify sub-metre overlap absence, all GIS topology properties or precise ground boundaries.

The [CDC geography documentation](https://www.cdc.gov/places/about/) specifies 2020 geographies for releases from 2024 onward. The [ACS 2024 boundaries documentation](https://www.census.gov/programs-surveys/acs/geography-acs/geography-boundaries-by-year/2024.html) describes the 2020 statistical cohort and possible related changes. Identical tract identifiers are therefore reviewed alongside actual shapes, not assumed sufficient. The 2020/2024 GEOID sets match all 1,696, but all polygon representations differ topologically. Intersection-over-union is below .999 for 55, .99 for 16, .95 for 11 and .9 for nine. The minimum is .518971527 (18089040100); the local minimum is .997392899. These differences are measured, not attributed to an unverified cause. CDC has a documented 2020-layer alignment; its 2024-layer candidate alignment is explicitly identifier-only with changed representation. No areal interpolation, prevalence redistribution or equivalence claim is made.

The exact matched/unmatched sets are delivered in `geographic_identifier_sets.json` and `geography_validation.json`:

- ACS versus retained TIGER: 1,696 matched; neither side unmatched.
- CDC versus retained TIGER: 1,685 matched; CDC-only zero; TIGER-only 11.
- Local CDC versus TIGER: 82 matched; neither side unmatched.
- TIGER 2024 versus 2020: 1,696 matched; neither side unmatched, with shape differences retained.

The 11 tracts without CDC rows are `18089990000`, `18091990000`, `18097390801`, `18127980001`, `18127980002`, `18127990000`, `18163980100`, `18163980200`, `18163980300`, `18163980500`, `18163980600`. Their absence reason is not inferred. All remain Geography/boundary records.

Observation→Series→Indicator/Period/Version and Observation→Geography joins are many-to-one and preserve 37,246 observations. Duplicate join parents and orphan children fail. County crashes are preaggregated once per source-version/year/county before any display join. CDC 2023, ACS 2020–2024 and IRS snapshot periods are not interchangeable; no cross-period or cross-grain causal, exposure or rollup result is generated.

## Design review outcome

The editable conceptual source predates the relational mapping and uses the team's textbook notation, not crow's-foot tables. All ten rendered panels were visually reviewed. The entity/relationship catalogue gives semantic keys, min/max participation, relationship attributes, weak identification and justified ISA. The original 26 relation capabilities are accounted for individually in the baseline change log; optional product changes are separated from necessary data-layer corrections.

There are **64 proposed relations**, including 31 populated curated relation boundaries and zero-row application/metadata capabilities. Every relation has attributes/domains, grain, candidate keys, selected PK, FKs, nullability, deletion behavior, integrity rules, explicit nontrivial FDs and a bounded normal-form conclusion. Normalization D1–D9 addresses lossless joins and dependency preservation; candidate-key closures are checked. BCNF is asserted only relative to the stated semantic FD contracts, not proved by a surrogate key. Cross-row rules, subtype cover, report XOR, same-issue replies/cycles, contribution XOR, authorization and version suitability remain explicit assertions requiring future enforcement, not FD consequences.

Resolved design boundaries include geography beyond city Location; source product/release/asset identity; series/indicator/period and uncertainty; reusable issue–evidence citations; organization identity versus display text; optional true uploader/actor; contribution issue inferred through an opportunity; same-issue reply constraints; optional report targets/reviewers with exactly-one target; and deferred authentication ownership. No competing password system is introduced. Original recommendations and analysis features remain proposed, with no synthetic activity.

## Actual per-relation output counts

The canonical production bundle is `data/curated/phase2-v1-final/`; its independently repeated twin is `phase2-v1-repeat/`. Both are ignored data, not database contents. Each relation is JSONL; scalar numeric measurement strings preserve decimal precision and source spelling stays in SourceValue. The versioned manifest supplies SHA-256 and byte count for every file. Diagnostic files include reconciliation, geography validation/sets, county crash summaries, source-column coverage, quality summary, integrity validation and the empty rejection report.

| Proposed relation | Actual curated rows |
|---|---:|
| crash | 848 |
| crash_record | 848 |
| crs | 1 |
| curation_release | 1 |
| dataset | 5 |
| dataset_version | 6 |
| derivation_input | 15,264 |
| derived_observation | 3,392 |
| evidence | 38,094 |
| geography | 1,789 |
| geography_alignment | 5,066 |
| geography_boundary | 3,392 |
| geography_scheme | 3 |
| geography_scope | 1,872 |
| geometry_layer | 2 |
| indicator | 22 |
| indicator_source | 22 |
| observation | 37,246 |
| observation_series | 22 |
| observation_uncertainty | 37,246 |
| organization | 44,650 |
| organization_snapshot | 44,650 |
| period | 2 |
| quality_warning | 62,017 |
| scope | 2 |
| source_asset | 32 |
| source_observation | 33,854 |
| source_record | 159,993 |
| source_value | 798,934 |
| transformation | 1 |
| uncertainty_method | 3 |

Application relations and other proposed relations absent from this manifest have zero curated rows; the 64-relation worksheet identifies them individually. Evidence/Observation subtypes, uncertainty, lineage and snapshots are not added together as separate substantive evidence.

The conservative Stage 3 projection is **81,047 substantive records across five meaningful relations**: Geography 1,789; Indicator 22; usable ordinary source Observation 33,738; Crash 848; Organization 44,650. This excludes all 3,392 derived rates, the 116 unavailable/censored source estimates, uncertainty rows/columns, repeated boundaries/snapshots, lineage, and all synthetic activity. Geographic dictionaries and identities are retained once; organizations are counted once by EIN. This demonstrates file-level projected scale, not database loading or a guarantee of instructor acceptance of the eventual schema.

## Reproducibility, keys and lineage acceptance

Two complete pinned runs produced identical bytes for all **39 canonical output files plus manifest**. Stable IDs are namespaced SHA-256 hashes of canonical natural identities; Geography/indicator/period codes use documented readable keys. Input checksums include code, policy, registry, acquisition manifests and raw assets; output checksums do not depend on wall-clock time or destination directory. The same pinned environment is required for the demonstrated byte identity.

The independent verifier passed 49 candidate-key checks, checked 2,675,985 non-audit schema values and all 798,934 retained raw scalar fields, and found no duplicate candidate keys or unintended orphan relationships. It checked source-capture/row/key/geography lineage for all 33,854 source observations, 848 crash records, 44,650 organization snapshots and 3,392 boundaries, re-decoded all 23,744 ACS values and attached MOEs from retained source fields, compared all 10,110 CDC values/intervals, all 44,650 organization attribute tuples and all 848 crash attribute tuples to their retained inputs, and recomputed all 3,392 derived rates with required input roles and period/geography/capture agreement. Key domains and additional cross-relation contracts are tested; the release manifest records successful structural reconciliation.

Synthetic fixtures are constructed only in memory or temporary directories; production curation reads only pinned checksummed source assets and approved rules. The production count/reconciliation checks and no-civic-activity test verify they do not enter curated output. Missing fields were corrected to remain absent rather than manufacture CDC footnote nulls. Earlier task-owned drafts are not release candidates; no raw original was replaced.

## Tests and results

**52 passed, 0 failed, 0 errors, 0 skipped.** The first 17 are unchanged Phase 1 regression tests; the remaining 35 target Phase 2 cleaning, integration, design contracts and real curated output. Each full test name, purpose and actual result is recorded below and in the machine-readable test report. Independent verification is additional to this test count.

| Test name | What it verifies | Result |
|---|---|---|
| `test_pipeline.ContentTests.test_duplicate_and_missing_keys_are_reported` | duplicate and missing keys are reported | passed |
| `test_pipeline.ContentTests.test_exception_url_not_logged` | exception url not logged | passed |
| `test_pipeline.ContentTests.test_html_rejected_as_data` | html rejected as data | passed |
| `test_pipeline.ContentTests.test_irs_date_tokens_distinguish_blanks_zero_and_invalid` | irs date tokens distinguish blanks zero and invalid | passed |
| `test_pipeline.ContentTests.test_json_error_not_valid_zip` | json error not valid zip | passed |
| `test_pipeline.ContentTests.test_missing_measure_pairs_are_not_filled` | missing measure pairs are not filled | passed |
| `test_pipeline.ContentTests.test_no_key_in_redacted_url` | no key in redacted url | passed |
| `test_pipeline.ContentTests.test_ragged_csv_rejected` | ragged csv rejected | passed |
| `test_pipeline.ContentTests.test_raw_bytes_and_hash` | raw bytes and hash | passed |
| `test_pipeline.ContentTests.test_real_zip_structure` | real zip structure | passed |
| `test_pipeline.ContentTests.test_special_numeric_values_not_cleaned` | special numeric values not cleaned | passed |
| `test_pipeline.ContentTests.test_tls_verification_enabled` | tls verification enabled | passed |
| `test_pipeline.ContentTests.test_truncated_dbf_rejected` | truncated dbf rejected | passed |
| `test_pipeline.PaginationTests.test_changing_source_rejected` | changing source rejected | passed |
| `test_pipeline.PaginationTests.test_duplicate_page_rejected` | duplicate page rejected | passed |
| `test_pipeline.PaginationTests.test_incomplete_page_rejected` | incomplete page rejected | passed |
| `test_pipeline.PaginationTests.test_reconciliation` | reconciliation | passed |
| `test_phase2.ApplicationDesignTests.test_contribution_issue_is_derived_from_opportunity` | contribution issue is derived from opportunity | passed |
| `test_phase2.ApplicationDesignTests.test_optional_reviewer_and_exactly_one_report_target` | optional reviewer and exactly one report target | passed |
| `test_phase2.ApplicationDesignTests.test_reply_cycles_are_rejected` | reply cycles are rejected | passed |
| `test_phase2.ApplicationDesignTests.test_same_issue_replies_and_cross_issue_rejection` | same issue replies and cross issue rejection | passed |
| `test_phase2.CleaningTests.test_acs_unavailable_suppressed_not_applicable_are_distinct` | acs unavailable suppressed not applicable are distinct | passed |
| `test_phase2.CleaningTests.test_burden_formula_and_retained_inputs` | burden formula and retained inputs | passed |
| `test_phase2.CleaningTests.test_censoring_preserves_bounds_without_exact_values` | censoring preserves bounds without exact values | passed |
| `test_phase2.CleaningTests.test_conflicting_or_unknown_annotations_are_not_used` | conflicting or unknown annotations are not used | passed |
| `test_phase2.CleaningTests.test_identifier_leading_zeros_and_malformed_values` | identifier leading zeros and malformed values | passed |
| `test_phase2.CleaningTests.test_invalid_component_and_overlarge_numerator` | invalid component and overlarge numerator | passed |
| `test_phase2.CleaningTests.test_irs_missing_zero_and_invalid_dates` | irs missing zero and invalid dates | passed |
| `test_phase2.CleaningTests.test_missing_is_distinct_from_numeric_zero` | missing is distinct from numeric zero | passed |
| `test_phase2.CleaningTests.test_moe_specials_are_not_negative_uncertainty` | moe specials are not negative uncertainty | passed |
| `test_phase2.CleaningTests.test_signed_financial_values_and_invalid_numbers` | signed financial values and invalid numbers | passed |
| `test_phase2.CleaningTests.test_stable_identifiers_and_canonical_order` | stable identifiers and canonical order | passed |
| `test_phase2.CleaningTests.test_zero_and_negative_denominators_produce_no_rate` | zero and negative denominators produce no rate | passed |
| `test_phase2.IntegrationTests.test_both_unmatched_sets_are_retained` | both unmatched sets are retained | passed |
| `test_phase2.IntegrationTests.test_declared_crs_is_checked_not_guessed_from_coordinates` | declared crs is checked not guessed from coordinates | passed |
| `test_phase2.IntegrationTests.test_duplicate_and_missing_candidate_keys_fail` | duplicate and missing candidate keys fail | passed |
| `test_phase2.IntegrationTests.test_duplicate_join_parent_and_orphans_fail` | duplicate join parent and orphans fail | passed |
| `test_phase2.IntegrationTests.test_invalid_polygon_repair_is_explicit_and_raw_is_unchanged` | invalid polygon repair is explicit and raw is unchanged | passed |
| `test_phase2.IntegrationTests.test_join_preserves_grain_instead_of_fanout` | join preserves grain instead of fanout | passed |
| `test_phase2.IntegrationTests.test_lineage_checksum_detects_changed_raw_bytes` | lineage checksum detects changed raw bytes | passed |
| `test_phase2.LineageAndDesignTests.test_conceptual_keys_isa_and_ternary_citation_are_explicit` | conceptual keys isa and ternary citation are explicit | passed |
| `test_phase2.LineageAndDesignTests.test_fd_worksheet_uses_semantic_alternate_keys` | fd worksheet uses semantic alternate keys | passed |
| `test_phase2.LineageAndDesignTests.test_wrong_capture_or_excluded_lineage_is_rejected` | wrong capture or excluded lineage is rejected | passed |
| `test_phase2.ProductionAcceptanceTests.test_absent_cdc_footnotes_are_not_invented` | absent cdc footnotes are not invented | passed |
| `test_phase2.ProductionAcceptanceTests.test_actual_keys_lineage_integrity_and_source_reconciliation` | actual keys lineage integrity and source reconciliation | passed |
| `test_phase2.ProductionAcceptanceTests.test_all_geographies_kept_and_missing_cdc_not_filled` | all geographies kept and missing cdc not filled | passed |
| `test_phase2.ProductionAcceptanceTests.test_all_pinned_outputs_and_manifests_repeat_byte_for_byte` | all pinned outputs and manifests repeat byte for byte | passed |
| `test_phase2.ProductionAcceptanceTests.test_both_polygon_layers_valid_and_vintage_difference_visible` | both polygon layers valid and vintage difference visible | passed |
| `test_phase2.ProductionAcceptanceTests.test_censored_and_unavailable_estimates_never_become_exact_numbers` | censored and unavailable estimates never become exact numbers | passed |
| `test_phase2.ProductionAcceptanceTests.test_county_crash_counts_do_not_fanout` | county crash counts do not fanout | passed |
| `test_phase2.ProductionAcceptanceTests.test_exact_scope_counts_and_five_substantive_relations` | exact scope counts and five substantive relations | passed |
| `test_phase2.ProductionAcceptanceTests.test_no_address_or_fake_civic_activity` | no address or fake civic activity | passed |

## Repository and credential checks

`git diff --check` and `git diff --cached --check` were run separately and both exited 0. Separate exclusion checks confirm private Census credentials are ignored and untracked with mode 0600; raw, staging, curated and virtual-environment files are ignored and untracked. Scripts, policies, manifests and documentation remain trackable. The audit scans manifests, documentation/logs and curated source-asset provenance for exact credential values and unredacted credential query tokens, reporting counts only: zero matches. No secret values were printed. See the audit JSON for attributable individual results. The task branch is unchanged and no commit/push occurred.

## Remaining limitations and review decisions

- No SQL, migrations, triggers, actual FK enforcement, row-level access, authorization, concurrency, loading performance, PostgreSQL/PostGIS compatibility, application behavior or deployment has been tested. The Python application-rule contracts are proposed semantics, not an implemented backend or enforcement guarantee.
- Proposed normal forms depend on explicit FD assumptions and source identity contracts. Closure checks do not prove those contracts complete. Review the lossless/dependency-preservation worksheet and conditional/NULL rules before choosing physical constraints.
- Geometry representations differ even when GEOIDs match. Keep compatibility status visible and avoid automatic cross-vintage redistribution. The official 2020 layer is a compatible reporting basis, not a claim to have recovered CDC's exact internal GIS processing. Exact internal source weighting, all geometry topology properties and ground-coordinate accuracy remain unverified.
- The 11 absent CDC tracts remain absent, with no inferred suppression/nonresidential cause. CDC model uncertainty and ACS sampling uncertainty are not equivalent. Derived rent rates have no estimated MOEs. IRS snapshot/city/registration does not establish current services, civic relevance or eligibility. FARS county data does not establish tract exposure.
- Application public-field access and IRS name/privacy publication policy require review. Raw personal/address/contact fields are not copied to application-facing snapshots; SourceValue and immutable raw assets still require restricted handling.
- Team decisions remain on auth ownership, optional subtype cover/exclusivity and the instructor's MySQL-versus-proposed-PostgreSQL platform requirement. The course/playbook date discrepancy remains unresolved. Original advanced features remain preserved; no alternative product scope has been substituted.
- Local execution assumes retained raw archives and the pinned software environment. Re-downloading moving URLs or switching GEOS/PROJ versions is not a historical reproducibility guarantee.

**Stop point:** curation and schema-review deliverables are complete; curated source rows exist on disk, while database-loaded rows, fabricated civic activity and implemented SQL schema remain **zero**. Continue only with the separately authorized schema/implementation stage after review.
