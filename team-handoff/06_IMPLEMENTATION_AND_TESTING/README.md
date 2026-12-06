# Current frontend stage

Latest RAY-04: [shared-engine integration](../../docs/analytics/EXISTING_ENGINE_INTEGRATION.md), [actual checks](../../docs/analytics/ray_integration_verification.json). 77 backend tests include 14 original-engine parity/regression tests; fresh integrated payloads pass 16 Node checks; all 181 frontend and six fixture Auth tests pass; full typecheck/build/Python compile pass. Frozen original SQL is test-only; runtime has one canonical comparison implementation. No guarded real-Postgres harness bypass, live Auth, current hosted-data/browser audit, new input/chart UI or deployment claim. Earlier source/verification notes are historical.

Latest RAY-03 verification: [engine guide](../../docs/analytics/RAY_ANALYTICS.md), [current results](../../docs/analytics/ray_completion_verification.json). 63 analytics SQL/parser/HTTP, 16 cross-language contract, all 181 frontend tests and 6 fixture Auth tests pass; full typecheck/build and targeted adapter lint pass. All 23 backend pins verified. New src/api/analytics.ts is a transport/type/shape-check helper only; existing pages and recommendation code unchanged. Real restricted psycopg, current-data audit, actual question/chart/browser integration and deployment remain unverified. The older 48-test pin-matrix limitation below belongs to RAY-01, not the latest run.

Latest separate backend contribution (2026-12-05): [Ray analytics guide](../../docs/analytics/RAY_ANALYTICS.md), [actual verification](../../docs/analytics/ray_verification.json). 48 analytics tests pass on synthetic embedded PostgreSQL/HTTP; six existing fixture Auth tests pass. No current real database, frontend/build/browser or full backend suite was run. Production-pinned versions and actual restricted runtime remain unverified. Earlier frontend/backend groups below are historical, not newly executed.

Read [FRONTEND_ACCEPTANCE](../../docs/implementation/FRONTEND_ACCEPTANCE.md), [actual frontend tests](../../docs/implementation/frontend_test_results.json), [actual browser results](../../docs/implementation/frontend_browser_results.json), [verification/source hashes](../../docs/implementation/frontend_verification.json), [screenshots](../../docs/implementation/screenshots/) and [demo file map](DEMO_CODE_MAP.md). Current stage: 30 frontend + three browser + 44 backend passes; provider/Auth UI flows are mocks, public browser reads use real PostgreSQL. Typecheck/build pass, eight lint/large-chunk warnings documented, audit zero. Earlier backend/SQL results below remain historical context.

---

# Current backend stage

[Backend acceptance](../../docs/implementation/BACKEND_ACCEPTANCE.md), [actual 43-test results](../../docs/implementation/backend_test_results.json), [security inspection](../../docs/implementation/backend_security_inspection.json), [demo map](DEMO_CODE_MAP.md) and [safe practice](DEMO_PRACTICE.md) are the current implementation entry points. Migrations 0010/0011 add the real restricted-login runtime boundary, Comment revision/request reservations and coordinated subject retirement. Four operational tables; 24 domain relations unchanged. Existing 31/15/87 tests also reran successfully. No hosted Auth/frontend/deployment claim.

The foundation details below remain useful; statements that runtime writes were not implemented describe the prior v2 boundary and are superseded by the linked backend addendum.

---

# Local implementation and saved verification

Read the authoritative [LOCAL_DATABASE_ACCEPTANCE.md](../../docs/implementation/LOCAL_DATABASE_ACCEPTANCE.md), [PUBLICATION_PROTOCOL.md](../../docs/implementation/PUBLICATION_PROTOCOL.md), [correction reconciliation](../../docs/implementation/correction_reconciliation.json) and [actual measurements](../../docs/implementation/measurements.json). These are existing saved artifacts, not newly executed results. Exact test names/results: [31 original SQL](../../docs/implementation/database_test_results.json), [15 correction SQL](../../docs/implementation/correction_test_results.json), [87 regressions](../../docs/implementation/regression_results.json). They are the latest saved groups inspected for this handoff; zero failures/errors, no recorded skips. Earlier historical tests are contained in the 87, not extra current executions.

## Actual code and execution order

| Order | File | Purpose |
|---|---|---|
| 1 | [0001](../../db/migrations/0001_foundation.sql) | 24 relations, types, PK/alternate/partial keys, nullability/checks/FKs/indexes |
| 2 | [0002](../../db/migrations/0002_integrity.sql) | Imported immutability, source context/subtype/deferred geography/civic checks |
| 3 | [0003](../../db/migrations/0003_read_tools_and_roles.sql) | NOLOGIN role permissions, default privileges, bounded reader functions |
| 4 | [0004](../../db/migrations/0004_reviewed_deletion_actions.sql) | Explicit reviewed RESTRICT/CASCADE actions |
| 5 | [0005](../../db/migrations/0005_preserve_geometry_status.sql) | Accepted `valid_original` geometry status; correct draft SQL rather than data |
| 6 | [0006](../../db/migrations/0006_semantic_source_keys.sql) | Semantic JSON natural-key uniqueness/string-token domain |
| 7 | [0007](../../db/migrations/0007_nonempty_anchor_keys.sql) | Nonempty anchor identifiers |
| 8 | [0008](../../db/migrations/0008_stage3_fars_year.sql) | Pin selected FARS capture/date to 2023 |
| 9 | [0009](../../db/migrations/0009_publication_protocol.sql) | Explicit review transitions, child guards, coarse concurrent mutation rejection |

Runner: [migrate.py](../../scripts/database/migrate.py). Import: [project_stage3.py](../../scripts/database/project_stage3.py), [load.py](../../scripts/database/load.py). Developer connection/type helpers: [common.py](../../scripts/database/common.py); cluster: [local_cluster.py](../../scripts/database/local_cluster.py). Read CLI and parameterized SQL: [read.py](../../scripts/database/read.py). Dependencies: [psycopg pin](../../scripts/database/requirements.txt), [curation/GIS dependencies](../../scripts/data/requirements-phase2.txt).

Tests: [accept_local.py](../../scripts/database/accept_local.py), [test_corrections.py](../../scripts/database/test_corrections.py), [regressions.py](../../scripts/database/regressions.py), [read-only correction verifier](../../scripts/database/verify_corrections.py). The acceptance driver may perform fixture writes/VACUUM and overwrite saved result files; it is not a harmless documentation viewer.

## Current source counts and measurement scope

| Logical relation | Saved actual rows |
|---|---:|
| `admin` | 0 |
| `belongs_to` | 0 |
| `category` | 0 |
| `comment` | 0 |
| `crash_record` | 848 |
| `dataset` | 4 |
| `dataset_version` | 5 |
| `evidence` | 34,702 |
| `geography` | 1,789 |
| `geography_boundary` | 1,696 |
| `geography_compatibility` | 0 |
| `indicator` | 20 |
| `issue` | 0 |
| `issue_evidence` | 0 |
| `local_issue` | 0 |
| `local_issue_geography` | 0 |
| `location` | 0 |
| `observation` | 33,854 |
| `observation_series` | 20 |
| `period` | 2 |
| `source_asset` | 28 |
| `source_record` | 19,438 |
| `uncertainty_method` | 2 |
| `user` | 0 |

Conservative substantive **38,091** = 33,738 ordinary numeric observations + 1,789 Geography + 1,696 Boundary + 20 Indicator + 848 CrashRecord. All 33,854 observations are preserved, including 113 unavailable and three censored. Current table/index/TOAST total **90,349,568 bytes (86.16 MiB)** excludes ledger/catalog/WAL/cluster overhead. Actual environment: PostgreSQL 18.6 Homebrew, ARM64 macOS, UTC, isolated `agora_stage3_dev`, port 55437, loopback/owner-only Unix socket. Saved warm post-VACUUM ANALYZE execution times: evidence 0.135 ms, county FARS 0.121 ms. Query SQL, parameters and plans are in measurements.json. These are bounded local samples, not production or concurrent latency guarantees. Rolled-back test activity can change physical storage without changing data.

## What actually passed, and what did not run

Original 31 SQL tests cover loaded typed-field equality, keys/orphans, subtype/capture/series integrity, missing/censored/zero/uncertainty, crash identities/NULL time/year, WKB round-trip/GIS validation, invalid inserts, rollback, identical/conflicting reruns and actual reader/loader denials. Fifteen correction tests cover civic-preserving reruns, conflicting/corrupt/extra release rejection, first-target emptiness, timestamp/publisher substitution, reviewed child/category edits, required scope/citation/category/admin, review/republication, retired historical publishers, transaction rollback and rejection in two overlapping PostgreSQL sessions. All fixtures roll back, final civic rows zero.

0009 requires pending_review before publication/child edits, active admin and required dependencies; later admin retirement preserves unchanged historical publisher attribution. A global transaction advisory lock rejects overlapping mutations to relevant issue/child/category/admin/profile tables with 55P03; this is conservative rejection, not a finished concurrent write workflow. Only bounded profile/root-comment functions are granted to the restricted runtime; issue publication and Admin writes remain operator-only. SQL verifies supplied active publisher identity; runtime token verification derives comment ownership, while genuine administrative review intent remains an operator/team responsibility.

The 87 regressions are file/model/cleaning contracts, not hosted SQL/RLS tests. Full raw audit bytes, terminal transcripts, an independently signed attestation, hosted Supabase verification, cold-cache benchmark and production concurrency testing are not recorded here. Backend endpoints and transaction subject mapping now have local actual-login tests; real provider sessions, hosted RLS, interface and deployment remain unverified. **Bootstrap + SET ROLE is developer-only; backend runtime must not import/reuse common.connect.** Separate runtime credentials/roles and managed-Auth integration are a later task, not hidden in these scripts.

New backend SQL: [0010](../../db/migrations/0010_backend_runtime.sql) and [0011](../../db/migrations/0011_auth_subject_retirement.sql); actual HTTP routes and runtime tests are mapped in DEMO_CODE_MAP.

Current v2: 0012 adds safe optional-auth comment ownership, auth.py uses bounded clock-tested failure backoff/single-flight, API replies/errors are no-store, and tests/backend/run_tests.py runs/records all 43 backend tests with source hashes. Actual test code/helpers are present in the corrected package; original SQL/correction/regression 31/15/87 checks also pass. No source/count changes or remaining fixtures.


## Real Auth preparation — 2026-10-30 local

Presentation refinements locally implemented: Source point estimate explanation, friendly estimate labels with original codes, full selected indicator. Current recorded tests: **33 frontend + 44 backend + three actual public-browser tests pass**, typecheck/build pass; authenticated provider flows remain fixture-only. Exact factual housing proposal verified with actual local public reads, but **not inserted or published**; administrator unassigned. Missing real project configuration, consenting identity and explicit administrator/content approval block genuine Auth/comment E2E. No migration/source/evidence changes or remote actions. See [acceptance](../../docs/implementation/REAL_AUTH_E2E_ACCEPTANCE.md) and [exact proposal](../../docs/implementation/LOCAL_HOUSING_DEMO_PROPOSAL.md). Prior frontend-stage 30-test evidence remains historical; current frontend total is 33. No Stage 3/production completion claimed.
