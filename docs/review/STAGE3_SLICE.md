# Smallest honest Stage 3 slice — closure-v1

This is a recommended future implementation slice of the selected model, not implementation authorization or a Stage 3 completion claim. Its relation list comes from real workflow/FK dependencies, not a preferred table count. The existing course requires >10,000 real **loaded** records across ≥5 meaningful relations, application-code insert/search/update/delete, and specific plans for two advanced functions. Finished engines and completed volunteering are not required for this initial demo.

## Data and exact relation scope

Load a separately versioned, dependency-closed **selection** of existing accepted data only after approval: the 33,854 sourced observations (CDC six approved + ACS 14 variables), source-only 20 indicators/series, 1,789 reporting geographies, one 1,696-polygon TIGER **2020** representation, and 848 county-level Indiana FARS records. No IRS registrations are needed for the threshold. Keep attached uncertainty/quality and immutable source/version/row references. Exclude derived observations/definitions from this slice until DerivationInput is implemented; they remain accepted files for the final scope. Keep both raw boundary versions intact; selecting one for this slice is not deleting the other.

Five substantive relations are Observation (33,854 records; 33,738 ordinary usable numeric values), Geography (1,789), GeographyBoundary (1,696 unique chosen representations), Indicator (20 source definitions) and CrashRecord (848 events). Total source/map/definition records: **38,207**, or **38,091** if unavailable/censored measurements are conservatively omitted from the scale count. Do not add Evidence identities, dictionaries, uncertainty fields, snapshots, audit rows or fixtures as extra evidence. These remain **file projections**, not loaded counts. Actual target counts and selected-source checksum manifest must be measured after separately authorized loading; no selection bundle was generated or accepted in this closure.

Exact Stage 3 relations (24):

- Evidence/read dependencies: Dataset, DatasetVersion, SourceAsset, SourceRecord, Geography, GeographyBoundary, Indicator, Period, Evidence, ObservationSeries, Observation, UncertaintyMethod, CrashRecord, GeographyCompatibility.
- Authenticated genuine content/search: User, Admin, Location, Issue, LocalIssue, Category, BelongsTo, LocalIssueGeography, IssueEvidence, Comment.

SourceRecord/Asset/Version rows are selected by FK closure of retained facts/definitions/boundaries, not by cross-product or row inflation. Include actual publication/dictionary metadata needed for those sources. Location may initially be empty; it is included because profile/local-issue optional FKs reference it. County-wide local issues need no invented city Location. GeographyCompatibility may initially have no approvals; guarded map/comparison features remain disabled until genuine reviewed entries exist. Its presence does not mean a policy is approved.

## Genuine content/configuration to author

- A real operator designates actual team administrators after real Auth signup; no seed password or fabricated identity.
- Team-controlled housing, health/access and traffic-safety Category definitions are legitimate reference configuration, not downloaded observations or threshold padding.
- An actual administrator authors one concise housing-evidence issue, explicitly declares county 18141 scope, and cites an exact existing observation with rationale. For example, the already documented `cdc:2025:HOUSINSECU` value for tract `18141000100` has a real evidence ID in workflow_examples.json. Do not present that summary as source-authored issue prose or claim evidence caused a problem.
- The team reviews compatibility operations if it wants a map or comparison demo. Otherwise show exact single-source record/CI/provenance without implying spatial compatibility. No provider, event, capacity, opportunity or participation needs to be fabricated to demonstrate CRUD.

## One multi-relation search and a real CRUD demo

Search published administrator-reviewed housing issues scoped to county 18141 and display their cited source fact, indicator definition/unit/reference period, uncertainty, source URL and natural row key. Path: Issue → IssueEvidence → Evidence → Observation → ObservationSeries → Indicator/Period, plus Observation → SourceRecord → SourceAsset → DatasetVersion. Category and explicit scope are eligibility filters using EXISTS, rather than extra joins multiplying every citation by each category/scope. One result is one citation `(issue,evidence)`; return distinct unique source context by exact FK, not a broad snapshot/geometry join. A multi-tract issue can cite several observations without duplicating each one per matching scope.

This exact-source trace does not redistribute values or compare layers/periods. Any optional comparison or polygon shading calls the separate compatibility guard with a live approved operation/revision; no fallback from a missing policy. Do not offer arbitrary raw SQL.

For CRUD, an actual active team tester posts a **genuine question/comment**, such as asking how to interpret the displayed adult housing-insecurity estimate. Insert a root Comment on the published issue (no CommentReply yet). Search/display it through application code; correct the wording to clarify the reference year/universe; then delete that same unreported leaf at the owner's request. That is real intentional user-authored content even if later removed; label it a demo comment, not historical resident testimony. Also permissible: create/edit/remove an owned unreferenced draft issue, resolving its owned scope/category/citation rows first. Do not require or invent completed volunteering. No such rows are created during this closure review.

## Final-application relations beyond the slice

The remaining 18 closure-v1 relations are explicitly listed in stage3_scope.json: derivation lineage/rates; organization identities/IRS snapshots and verified opportunities/coverage/scheduled subtypes; real contributions; reply relationships; world issues, directed connections, interests/follows, reports and persisted analysis requests/inputs/results. These preserve original features but are not all demanded for the first CRUD slice. Private messaging, arbitrary uploads/profiling and manual Statistic remain previously proposed deferrals requiring team approval.

Retain the two specific advanced-function plans in REQUIREMENTS_MATRIX.md: (1) privacy/eligibility-aware issue and user matching with explainable ranking and missing-data behavior, (2) a bounded semantic analytics planner that checks measure/unit/window/universe/grain and explains safe results/rejections. Neither a basic SQL query nor an API call alone meets the final course challenge requirement. Stage 3 demonstrates the plans, not completed engines.

## Acceptance that necessarily follows implementation

- Measure >10,000 actual loaded records in the five substantive relations, reconcile selected raw/candidate/loaded counts and checksums, and reject duplicate keys/orphans/partial publication.
- Show real application-code parameterized insert/search/update/delete and transaction rollback, not only a DB console or file test.
- Impersonation/other-owner edits/deletes fail; suspended/closing/deleted profiles and stale tokens cannot write. Username/subject uniqueness and Auth deletion mapping work as designed.
- Failed content publication (missing scope/reviewer/citation integrity) rolls back atomically; archive hides public search without deleting evidence/history.
- Compatibility absence, expiry, wrong operation, corrupted revision and direct-role bypass attempts fail for guarded reads. Privileged import/DB owner access is separate and audited.
- Flat-comment insertion/edit/delete works; referenced/reported parent deletion cannot destroy threads when replies are later enabled. Before final reply support, test same-issue, cycles and concurrent moves/edge insertion.
- Participation remains test fixtures until real user activity exists. Later tests cover owner correction/deletion, XOR targets, no future activity, immutable opportunity association after contributions and failed transaction rollback.

No network, database connection, CRUD endpoint or SQL enforcement has been tested here.
