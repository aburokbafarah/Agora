> Historical pre-closure 40-relation review. Current focused recommendation: [DESIGN_CLOSURE.md](DESIGN_CLOSURE.md), closure-v1. Do not run the historical generator over the current model.

# Agora pre-implementation design readiness

**Recommendation: review the 40-relation design and its separately versioned file candidate. Implementation remains unauthorized.** The core journey is preserved: discover a civic issue → inspect traceable public evidence → find a relevant opportunity/provider → record real participation. Evidence browsing and bounded compatible comparisons have real data; authored civic content and actual participation do not yet exist.

This package does not claim perfection, Stage 3 completion, loaded records, working connections or database enforcement. No PostgreSQL install/start, SQL migrations, database load, backend/frontend, deployment, accounts, cloud resources, commit or push occurred. Accepted raw/curated files and original team documents are preserved. The original team development plan explicitly selected PostgreSQL/Supabase; its default-MySQL wording is not a platform blocker.

## Finite review package

1. [Exact reproduction commands](REPRODUCTION.md) and [requirements/product matrix](REQUIREMENTS_MATRIX.md): course Stage 3/final obligations, original promises, approvals, deferrals and two specific advanced-function plans.
2. [Individual 64-relation audit](RELATION_RATIONALIZATION.md), [machine-readable audit](relation_audit.json): meanings/grains, workflows, actual/expected rows, keys/FDs, placement and costs.
3. [Workflow and all-indicator coverage](WORKFLOW_DATA_COVERAGE.md), [actual identifier/value examples](workflow_examples.json), [official candidate facts](official_candidates.json).
4. [Recommended conceptual overview](model/overview.png), [editable overview SVG](model/overview.svg), [detailed diagram gallery](model/conceptual_ER.html), [editable semantic model](model/conceptual_model.json), [notation and translation](model/CONCEPTUAL_MODEL.md).
5. [Compact relational reference](model/COMPACT_SCHEMA.md), [detailed domains/keys/FDs](model/FD_WORKSHEET.md), [FD/decomposition analysis](model/FD_ANALYSIS.md), [machine-readable schema](model/relational_schema.json).
6. [Changed mappings](REVIEW_MAPPING.md), [change log](CHANGELOG.md), [open decisions](OPEN_DECISIONS.md), [actual tests](test_results.json), [verification ledger](verification.json), [audit archive index](audit_archive_index.json), [candidate manifest](../../data/manifests/curated/review-v3.json).

## Recommended scope and reductions

Current proposal: **64 relations**. Recommended implemented logical count: **40**, not a target chosen in advance. Keep 38 original contracts; fold eight optional/support/one-to-one projections; move 12 audit/configuration contracts to checksummed external artifacts; compute two recommendation pair results without persistent caches; defer four feature relation contracts. Add LocalIssueGeography and OpportunityGeography. Exact arithmetic: 64−8−12−2−4+2=40. These categories are mutually exclusive per original relation in the audit.

The four deferred relation contracts are Message, AssetUpload, Column and Statistic. This proposes deferring private messaging, arbitrary user uploads/profiling and manual untyped statistics, **subject to team approval**; the original promises remain visible. User/issue matching and analytics are retained, not deferred merely because cache tables are removed. Period and UncertaintyMethod remain small meaningful dictionaries. Essential Dataset/Version/Asset/SourceRecord identity, observation uncertainty, versioned boundaries, organization snapshots, role-keyed derivation and real civic relationships remain.

SourceValue/QualityWarning and full release/geography compatibility metadata remain in accepted external files and a deterministic portable restricted audit archive. Removing these from application SQL is not deleting them. The local archive/index supports exact recovery; off-device storage/backup/access verification remains an operational publication requirement. No cloud resources were created to satisfy it.

## Real-data scale without duplicated evidence

The candidate has **16 populated relation boundaries**, and the recommended schema has 24 additional currently empty application/association contracts. See the manifest for every actual count. The following deliberately conservative projection counts only usable ordinary source measurements, one primary map representation, distinct reporting identities/definitions and actual crash/organization identities. It is **file-level**, not database-loaded.

| Meaningful relation | Count basis | Count |
|---|---|---:|
| Observation | 33,854 sourced estimates minus 113 unavailable and three censored; exclude all derived rates | 33,738 |
| Geography | One state, 92 counties, 1,696 distinct reporting tracts | 1,789 |
| GeographyBoundary | Only primary 2024 map representation; exclude 2020 reference duplicates from this count | 1,696 |
| Indicator | Six CDC + 14 ACS source definitions; exclude two team-derived definitions | 20 |
| CrashRecord | Unique annual-capture/ST_CASE Indiana events; no separate Crash subtype count | 848 |
| Organization | Distinct IRS EIN identities only; no second snapshot count | 44,650 |

**With IRS reference registrations: 82,741 across six meaningful relations. Without IRS: 38,091 across five meaningful relations.** Boundary records are independent map facts used by local browsing, not another copy of a numeric observation; definition rows describe the 20 actual source variables, not fabricated civic activity. If counting only geographic identities, usable source observations, source indicator definitions, events and registrations (excluding map shapes), totals are 81,045 with IRS / 36,395 without. The prior Phase 2 total 81,047 also included two derived-definition configuration rows; the stricter figures here exclude them. No uncertainty, subtype, repeated snapshot, lineage, derived measurement, excluded CDC row, synthetic activity or category configuration is counted as extra evidence. All database-loaded counts remain zero.

## Supported workflows and gaps

| Workflow | Available now | Still needs real input / later implementation |
|---|---|---|
| Browse local evidence and compare one compatible indicator | 82 local tracts; 492 approved local CDC observations; ACS components/derived rates; exact identifiers/uncertainty and tested file joins | Actual UI/query implementation; selected geometry compatibility gate and user-facing caveats |
| Trace a citation | Every source fact resolves to capture/asset/row; derived inputs recompute | Real administrator-authored issue, explicit scope, citation author/rationale/publication |
| Find action/provider | Official housing/health program descriptions and traffic-safety campaign leads; IRS reference facts | Reviewed current listing, scope, named curator, permission clarification; exact EIN/provider link remains unverified |
| Record/edit/delete own participation | Logical XOR support path, ownership/deletion contract and synthetic checks | Real authenticated user and actual action; SQL authorization/transaction tests; no participation seeded |
| Explain matching | Original feature contract, category/privacy/eligibility/policy plan | Real preferences/users/activity, approved weights and programmed candidate/ranking engine |
| Bounded analytics | Compatible observed values, definitions/windows and file arithmetic | Real question request, semantic planner, parameterized SQL and tested programmed algorithm; no unsupported trends/causal effects |

Administrator issue descriptions, team-controlled category/policy configuration, public-source facts, genuine user activity and test fixtures are explicitly distinct. No downloaded numeric row is repackaged as an authored Issue or completed Contribution. Official research does not verify every IRS organization or prove availability/eligibility.

## Actual verification and changed outputs

**66 tests passed; zero failures, errors or skips.** The 16 candidate JSONL files total 146,213,629 bytes (actual file size, not a database footprint). The verification ledger records exact checks, test names/results, candidate/output hashes and preservation checks. Original 52 regressions plus 14 focused review-contract tests run together; no test merely asserts the desired relation count. Tests cover all original placements, candidate keys/FKs, preservation of observation values/uncertainty/source witness, units/windows/universes/censoring, missing versus zero (regressions), derivation roles/denominators/same grain, explicit scope versus city inference, geographic unmatched/vintage data, directed connections, unknown crash time, owner/XOR examples, no fixtures/provider/activity fabrication and byte repeatability.

The candidate changes boundaries only: source witness/optional uncertainty folded into Observation; method factored into Series; ST_CASE folded into CrashRecord; scheme metadata/declared CRS/primary definition asset moved into owning records. New civic relationships remain empty. No raw measurement or source inclusion policy changes. Both accepted Phase 2 bundles and their hashes are preserved. Candidate `review-v3-candidate` and its separate repeat are not overwrites of accepted releases; earlier task-owned drafts remain unpublished diagnostics.

## Feasibility and major risks

**Estimated effort, not a schedule promise:** approximately 4–7 person-days for schema/loader/SQL constraints and reproducibility checks after design approval; 4–7 for authenticated CRUD/search/permissions and query tests; roughly 3–5 for real curator intake, coverage/identity review and demo integration, partly parallel. Each advanced engine needs at least the course's 3–4 days of substantive team programming and likely more for validation/privacy/question planning. Frontend integration/demo work is additional. A four-person team can parallelize, but authorization, coverage/lifecycle and real-user content are critical-path risks. No claim that the original elapsed timeline is still feasible.

**Estimated database footprint:** likely about **100–350 MB** for retained heap/TOAST data plus **50–200 MB** for a modest PK/FK/workload index set: roughly **150–550 MB total**, excluding raw/audit archives, auth/service storage and WAL/backups. This is an engineering estimate from roughly 38k observation/evidence identities, 45k organizations/snapshots, 160k source locators and two polygon layers, not a PostgreSQL measurement or quota guarantee. JSONL byte size is recorded in verification.json as an actual file measurement; it is not heap size. Long hash text keys and polygon TOAST may dominate. Measure pg_relation_size/pg_total_relation_size and plans only after authorization; reduce indexes from workload evidence, not table count.

**Compatibility/connection contract:** logical scalar keys/decimals/arrays-free relations fit PostgreSQL/Supabase. Recommend numeric decimals (not binary floats) for source measurements and text for EIN/GEOID/ST_CASE; exact physical precision and PostGIS versus WKB storage still require implementation verification. Supabase is PostgreSQL; server/extension versions, storage quota and auth roles have not been inspected. Future local developer connection uses a private development target, TLS/auth settings supplied securely, migration role separate from application role, parameterized SQL via Python and no browser exposure of DB credentials. Shared development never defaults to production. Serverless deployment should use an appropriate Supabase pooler with bounded connections/timeouts and driver compatibility checked; no connection strings/credentials are invented here. See [Supabase connection guidance](https://supabase.com/docs/guides/database/connecting-to-postgres) and [PostgreSQL exact numeric types](https://www.postgresql.org/docs/current/datatype-numeric.html).

**Auth ownership recommendation:** Supabase Auth owns passwords/sessions; User is an application profile keyed/mapped to the authenticated subject, with a private email policy and explicit owner permissions. Preserve existing team auth ownership if already selected; do not implement a second credential store. Supabase auth schema is not a new Agora relation count. Deletion/retention mapping to profiles/activity needs review; Supabase's [user-data guidance](https://supabase.com/docs/guides/auth/managing-user-data) recommends referencing the managed primary identity rather than internal mutable details. This package does not create an auth table, account, secret or RLS policy.

Database/application/network connections, SQL enforcement, RLS/authorization, transaction races, storage, performance, deployment and the course's advanced-function grading can only be verified later. [OPEN_DECISIONS.md](OPEN_DECISIONS.md) separates blocking design decisions, later implementation verification and optional enhancements. Stop at this review boundary.
