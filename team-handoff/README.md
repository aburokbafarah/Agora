# Agora team handoff

Latest RAY-04 — **2026-12-05**: implemented the requested integration on teammates' engine. New question routes use personalization.py; both original and question peer comparisons share the original comparison.sql via peer_stats.py, and provenance reuses queries.py. Removed our duplicate runtime comparison query. Original ranking/priority formulas and default comparison fields/types remain verified. **77 backend, 16 contract, 181 frontend and 6 fixture Auth tests pass**; typecheck/build pass. [Architecture](../docs/analytics/EXISTING_ENGINE_INTEGRATION.md) · [current evidence](../docs/analytics/ray_integration_verification.json). Previous notes about parallel comparison implementation are superseded; new question/chart UI and actual hosted/browser acceptance still remain open. No commit/push/deployment or remote DB change.

Latest local update — **2026-12-05, RAY-03**: hardened Ray's curated interpreter/statistics engine and added a typed API adapter without changing frontend pages. Positive insurance wording no longer reverses into uninsured ranking; ACS is explicitly tract-only; response metadata includes interpretation/kind/units/axes/coverage. **63 analytics, 16 cross-language contract, 181 frontend and 6 existing fixture Auth checks pass**, all 23 pinned backend packages verified, full typecheck/build pass. [Guide](../docs/analytics/RAY_ANALYTICS.md) · [current verification](../docs/analytics/ray_completion_verification.json). Earlier 48-test result is historical, not an extra current population. Actual restricted runtime/current data, UI/browser integration, Mac transfer, team acceptance and deployment remain pending. Requested code-transfer patches are separate from source/data acceptance; no remote writes occurred. Earlier overview/milestones below remain historical.

Last updated: **2026-10-30**, after real Auth preparation (genuine Auth/demo blocked). This is a living, uncommitted working-tree contribution on `data/phase1-acquisition-profiling`, HEAD `4852dde3ae38d892d917064253461458e513e657`. It has not been merged, team-approved or deployed by this work.

## Five-minute orientation

Agora aims to help people **discover a civic issue → inspect traceable public evidence → find reviewed actions/providers → record genuine participation**. This contribution establishes real Indiana public evidence, a St. Joseph County pilot, a reviewed conceptual/relational design and an isolated local PostgreSQL foundation. It does not replace the original social/civic product with a data dashboard.

The **full recommended model has 42 relations**. The **implemented local slice has 24 domain relations**, plus four operational metadata tables. It contains 33,854 sourced observations, 1,789 reporting geographies, 1,696 TIGER 2020 boundary facts, 20 indicators and 848 fatal crashes. The conservative substantive loaded total is **38,091** across five meaningful relations. Genuine profiles/admin/content/compatibility approvals remain empty. Local backend endpoints and server-side asymmetric JWT verification are implemented. Local React/Vite public evidence/issues and owner-controlled comment/profile interfaces are integrated. Real Supabase configuration/verification, genuine authenticated civic demonstration and hosted deployment remain pending.

Latest saved verification: **33 frontend tests + three actual public-browser tests + 44 backend tests pass** in the frontend stage. Prior saved SQL/correction/regression groups remain 31/15/87; those were not rerun this phase. JWTs/JWKS in tests are signed fixtures; SQL uses an actual restricted TCP login, not bootstrap SET ROLE. Local database acceptance is not Stage 3 completion or production readiness. Public frontend browsing is exercised against actual PostgreSQL; Auth-dependent frontend flows are isolated mocks, not live Supabase E2E. Genuine user/content demonstration and both advanced engines remain incomplete.

## Choose a reading path

- [Reading guide / terminology](00_START_HERE/READING_GUIDE.md) or open **[self-contained HTML guide](READING_GUIDE.html)** in any browser.
- Product/course: [objectives and coverage](01_REQUIREMENTS_AND_OBJECTIVES/REQUIREMENTS_COVERAGE.md), [supplied originals](01_REQUIREMENTS_AND_OBJECTIVES/ORIGINALS.md).
- Status/history: [current state](02_PROGRESS_AND_DECISIONS/CURRENT_STATE.md), [milestones](02_PROGRESS_AND_DECISIONS/CHANGELOG.md), [decisions](02_PROGRESS_AND_DECISIONS/DECISION_LOG.md), [contribution scope](02_PROGRESS_AND_DECISIONS/CONTRIBUTION_SCOPE.md).
- Data: [catalogue](03_DATA_SOURCES/CATALOGUE.md), [cleaning and integration](04_CLEANING_AND_INTEGRATION/PIPELINE.md), [existing data and exact inputs](data/README.md).
- Design/SQL: [design index and exact slice](05_DATABASE_DESIGN/README.md), [implementation and test index](06_IMPLEMENTATION_AND_TESTING/README.md).
- Frontend: [acceptance](../docs/implementation/FRONTEND_ACCEPTANCE.md), [browser results](../docs/implementation/frontend_browser_results.json), [unit results](../docs/implementation/frontend_test_results.json), [screenshots](../docs/implementation/screenshots/).
- Backend review/demo: [acceptance](../docs/implementation/BACKEND_ACCEPTANCE.md), [code map](06_IMPLEMENTATION_AND_TESTING/DEMO_CODE_MAP.md), [practice](06_IMPLEMENTATION_AND_TESTING/DEMO_PRACTICE.md).
- Integration: [safe team reproduction/merge guide](07_REPRODUCTION_AND_TEAM_INTEGRATION/TEAM_GUIDE.md).
- Remaining work: [limitations and team decisions](08_LIMITATIONS_AND_NEXT_STEPS/README.md).
- Maintain this folder: [update protocol](UPDATE_PROTOCOL.md) and [milestone template](02_PROGRESS_AND_DECISIONS/MILESTONE_TEMPLATE.md).

Markdown is authoritative. The HTML is an offline, generated companion. Code, models, original requirements and saved evidence remain in their existing repository locations and are linked from this folder; they are not duplicated. Historical reports speak as of their milestone: their old “zero loaded/not authorized” statements do not override current status. No team snapshot or data export is created. The separately requested frontend/backend technical-review ZIPs lives under repository docs/implementation/packages/, outside this folder. Existing data stays in place; `data/` contains a pointer document only. No credentials, environment, database storage or raw/private audit records are included.

Current follow-up: [real Auth preparation/status](../docs/implementation/REAL_AUTH_E2E_ACCEPTANCE.md), [unpublished housing proposal](../docs/implementation/LOCAL_HOUSING_DEMO_PROPOSAL.md). Real Auth access/consent and explicit local administrator/publication approvals remain missing.

Latest 2026-10-31: issue-first home/search and plain-language labels locally verified (35 frontend tests, four public-browser checks, build/typecheck pass). Genuine Auth and approved content remain pending; see current state.

Latest discovery/Stage 3 check: 38 frontend / five public-browser / 44 backend tests pass; actual conservative count 38,091. [Stage 3 readiness, remaining gates and rehearsal](../docs/implementation/STAGE3_READINESS.md). Genuine browser CRUD and instructor demo remain unfinished.
