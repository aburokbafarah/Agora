# Chronological milestone history

## RAY-04: implemented existing-engine integration — 2026-12-05

- Date/timezone: 2026-12-05, America/Indianapolis. Local uploaded snapshot caa10d2; no remote HEAD/Git checkout verified.
- Goal/authority: user requested writing code on top of teammates' engine. Existing service/canonical SQL reused, not replacement scoring or a new framework.
- Implementation: personalization.py exposes question capabilities/interpretation/execution; app.py delegates there. Existing comparison() delegates to peer_stats.py; old default canonical SQL is unchanged except optional comment markers. New questions bind validated series and receive separate descriptive numeric aliases without changing legacy median types. Existing queries.provenance() shared. Deleted our earlier duplicate analytics_comparison.sql; recoverable from prior saved patches. No original teammate source file removed.
- Evidence: [integration verification](../../docs/analytics/ray_integration_verification.json). Final pinned Python/PGlite backend run **77 passed, 0 failures/errors/skips, 11.033s**, concurrent with frontend/build; initial 77-pass run was 6.979s before extra no-session-leak/policy assertions. Fourteen new regressions check frozen-original SQL parity, 6/3/2 and 70/30 arithmetic (76.5 and 94.2 fixture scores), old/new API agreement, citations, crash/containment ranking, direct four-param execution and bound-series/year isolation. Frozen oracle and default SQL both normalize to uploaded original.
- Other actual checks: fresh integrated SQL/HTTP payloads pass 16 Node contracts (159.411729ms); 181 frontend tests in 22 files pass (11.26s), original report preserved; six fixture Auth tests pass (0.077s). Full typecheck/fresh adapter compile/Python compile and fresh production build pass (695ms, same chunk warning). No historical counts added or tests silently skipped. Old guarded real-Postgres harness was not bypassed or reported as run.
- Source/model/policy: original ranking/source SQL, query/Auth/client/cards, manifests/lock and 16 migrations byte-identical to uploaded snapshot. Existing score/measure policies preserved. No new sources, rows, accounts, grants, dependencies, migration, GitHub/Vercel/Supabase write, commit, push or deployment.
- Decision/status: D33; locally implemented/verified only. Remaining: actual restricted-runtime/current data/grants/timing, new question/chart UI/browser acceptance, Mac/latest-main applicability/PR/team review/deployment; real trends need separately reviewed additional periods. Broader original upload/profiling/subquestion obligations preserved.
- Handoff: source architecture/current state/coverage/decisions/attribution/guide/evidence and offline companion updated. Preparing new non-overwriting transfer patches for the already requested IntelliJ workflow; user Mac application is not claimed.

## Existing-engine structure review — 2026-12-05

User requested extending teammates' engine and explaining its structure. Read original personalization.py, public query helpers, ranking/comparison/source SQL, central ApiClient, saved dashboard/cards and Vercel entrypoint; verified original engine/SQL/client/cards/auth files against uploaded ZIP (unchanged; app/db are the previously documented additive extensions). Identified layered functional services, two existing rule-based algorithms (6/3/2 issue score; 70/30 area percentile/interval separation), current use of public views and provenance. Clarified that Ray's module shares infrastructure but still has separate descriptive comparison SQL and no new question UI. Recommendation: preserve existing APIs/score policies, extend current service layer and consolidate common cohort/statistics logic with regression checks rather than replace teammate code. Inspection only; no engine change or test execution, no new package/patch/push/deployment. Updated current/coverage notes and offline guide.

## RAY-03: engine hardening and typed integration — 2026-12-05

- Date/timezone: 2026-12-05, America/Indianapolis; same uploaded snapshot caa10d229db7b8fc7f52cb38bcaa766aad84ac07, no Git checkout/remote HEAD verified.
- Goal/authority: user asked to continue finishing Ray's engine; local changes and previously requested transfer only, no remote writes/commit/push/deployment.
- Work: fix reversed insurance alias/year ambiguity, use actual ACS tract grain and runtime unit/MOE literals in baseline fixtures, add interpretation/result.kind/unit/universe/axes and missingness, typed ApiClient adapter, synthetic HTTP contract exporter and 16 Node checks, three frontend transport checks. Existing UI/scoring/source/migrations unchanged.
- Actual evidence: [RAY-03 verification](../../docs/analytics/ray_completion_verification.json). Pinned Python environment (all 23 pins), Python 3.12.16, Node 24.22.3, PGlite 0.3.14; 63 analytics passes / 0 failures/errors/skips, 4.343s. Existing Auth 6 passes, 0 failures/errors/skips, 0.037s. TypeScript 6.0.2 standalone/full typecheck pass. Node contract 16/16 (104.691196ms). Frontend Vitest 181/181 in 22 files (10.73s); historical report not overwritten. Vite 8.3.5 build to fresh scratch output passes, 949ms, chunk warning retained. Targeted lint/Python compile pass. No historical groups added to current counts.
- Review corrections: first standalone TS6 invocation needed --ignoreConfig; actual compiler then found narrowing errors, fixed guard ordering and reran compile/full typecheck. Preinstalled Python run 62 passed; pinned run 62 passed; whitespace test added before final 63-pass pinned run. Former 101-pair test had out-of-range synthetic percentages; rescaled into valid range without changing statistical expectation. No skipped tests hidden.
- Source/model/API: existing six SELECT templates/public views/grants remain; no schema/source/pin/lock changes. Public analytics capability contract is now curated-descriptive-v2. Current ACS migration allows 2020–2024 tracts only; real trends remain unavailable. Two-window successes are explicitly hypothetical in-memory fixtures.
- Decision: D32; preserves wider original proposal and teammate UI/profiling/storage duties. Remaining: Mac/latest-main applicability/tests/PR, actual restricted psycopg and current data/grants/timeouts, real question/chart/browser acceptance, team approval and deployment.
- Handoff: guide/current state/requirements/decision/evidence/attribution pointers and offline HTML updated. Preparing replacement full and v2-upgrade patches for previously requested transfer; neither is applied to the user's Mac or GitHub by this work.

## RAY-02: requested IntelliJ/GitHub transfer preparation — 2026-12-05

User requested guidance to update GitHub and showed the correct remote plus `ray/analytics-engine`; only `.idea/` was untracked. Prepared an explicit 29-file patch allowlist covering the new analytics module/SQL/tests, additive app/db edits, integration documentation and maintained handoff. No raw source data, environments, secrets, migration changes or IDE settings. A candidate generated with full-index Git diff passed `git apply --check`, actual application with byte-identical postimages, and reverse check against original uploaded preimages; this does not verify the Mac's newer clone. No runtime source/statistical semantics changed, no test suite was rerun, and the previous 48/6 fixture results are not new executions. User must check applicability on the Mac before applying; commit/push/PR/deployment remain unperformed. Offline guide refreshed. Transfer is requested by the user; prior no-export statements belong to earlier implementation stages.

## Read-only live deployment comparison — 2026-12-05

User requested uploaded-code/live-site parity review. Public HTTPS GET diagnostics only, using Python urllib from this local environment; no credentials, writes, commit or deployment. Live health/ready/indicators/housing For You/county comparison/county FARS returned JSON 200; new /api/v1/analytics/capabilities returned JSON 404. Comparison returned non-null data. Exact deployed source SHA, all UI features and private workflows were not verified. This is not a full smoke/E2E test and does not alter the 48 local analytics / 6 fixture Auth test ledger. Local current-state/coverage notes and offline guide updated; earlier historical deployment evidence preserved.

## Milestone RAY-01: statistics and question interpretation — 2026-12-05

- Date/timezone: 2026-12-05, America/Indianapolis.
- Branch/HEAD/scope: local uploaded ZIP `caa10d229db7b8fc7f52cb38bcaa766aad84ac07`; no Git checkout or verified remote HEAD. No commit/push.
- Goal/authority: user asked to implement Ray's statistics layer and question interpretation; no remote writes, deployment or teammate-feature replacement authorized.
- Work/artifacts: backend/analytics parser/catalogue/engine, six backend/sql/analytics_*.sql templates, additive app routes and optional db read-only mode, tests/analytics and [integration guide](../../docs/analytics/RAY_ANALYTICS.md).
- Status: locally implemented/fixture-verified only; no team approval or deployment.
- Results/environment: [saved verification](../../docs/analytics/ray_verification.json); Python 3.12.16, Node 24.22.3, PGlite 0.3.14, preinstalled FastAPI 0.141.1/Pydantic 2.13.4 (not repository pins). Final analytics run 48 passed / 0 failures/errors/skips, 4.126s; existing fixture Auth run 6 passed / 0 failures/errors/skips, 0.032s. No historical populations added to these counts.
- Findings/corrections: initial 46-test expansion had one numeric string-format assertion failure; stabilized SQL numeric median and asserted numeric equivalence. Added a 101-pair full-sample/display-cap check and moved peer calculations into SQL. Final 48-test run passed. Existing TestClient/httpx deprecation warning remains disclosed.
- Source/model/API: no new data/model/grants/migrations; all 16 migration files byte-identical to uploaded ZIP. Three public analytics routes; original recommendation scoring/frontend untouched.
- Decision: D31, bounded curated subset, not silent removal of wider proposal. Attribution describes this new module only.
- Remaining/next boundary: latest-main merge, actual restricted psycopg/current-data/timeout verification, pinned dependencies, UI wiring and isolated integrated regression/browser checks. No automatic external-write authority.
- Handoff: current state, requirements, decisions, contribution/integration pointers and generated offline guide updated. No sharing archive/export created.

Dates below use actual capture metadata where available. Review/implementation entries are ordered by repository reports and saved results, **not invented exact execution dates**; exact timestamps/author effort were not recorded in those ledgers. This reconstruction is dated 2026-10-30. Each historical report remains in the original repository files with its then-current claims.

| Milestone | Goal / work / artifacts | Measured result and review correction | Unresolved / next dependency |
|---|---|---|---|
| Acquisition/profiling, 2026-10-29–30 UTC | Pin ACS, CDC, TIGER, FARS, IRS; profile raw keys/scope; PHASE1_REPORT, manifests, source configuration | ACS 6,784 table rows; CDC 67,398; TIGER 1,696; IRS 44,650; FARS 37,769 national/848 IN. Original combined status-1 traced to rg no-match; Git checks split | Close official definitions/FARS year-specific/reuse gaps before curation |
| Phase 1 acceptance follow-up, documented 2026-10-30 | CDC six-measure registry; FARS revised coding and applicable analytical docs; credential checks | 17 tests; CDC six reviewed measures/10,110 source rows, other 34 excluded; FARS final 2026-04-01 release hash confirmed | Geography/cleaning/model review |
| Phase 2 curation, report order | Deterministic scripts, mappings, two vintages validated, raw audit/lineage kept; PHASE2_REPORT | 52 tests; 37,246 observations incl. 3,392 derived; 31 populated file boundaries; accepted/repeat hashes; zero DB rows then | Review large 64-relation proposal, not SQL authorization |
| Initial model and rationalization | Original team features preserved; individual 64-relation audit; core/association/operational/external/deferred classifications | 40-relation recommendation, 66 tests at that stage; move SourceValue/QualityWarning audit external, consolidate uncertainty while preserving meaning | Close geographic compatibility, replies/provider identity/lifecycle, package exact model |
| closure-v1 | Return small relational compatibility table, separate reply relationship, stable provider identity/optional EIN; 42 full/24 slice | 87 file-level regressions; exact conceptual/relational sources/renderings; zero actual approvals, source-only scale projection | Local SQL implementation after explicit user authorization; team policies remain proposals |
| Local implementation / v1 review package | Eight explicit migrations, source-only projection, isolated PostgreSQL, COPY/ledger/reconciliation, reader CLI | 31 actual SQL + 87 regressions; actual 38,091 conservative count, 86 MiB initial measured storage. First geometry-status CHECK mismatch rolled back then 0005 corrected; restricted settings measured via developer bootstrap, not expanded role grants | External review found civic rerun coupling and publication-transition loopholes; Auth/runtime not authorized |
| v2 targeted corrections | New 0009; source-only identical rerun; review transition/child guards/coarse lock; no change to 0001–0008 | 15 additional SQL tests pass, existing 31/87 pass; exact source fields/counts/hashes preserved; no fixtures. Overlapping publication/edit transactions rejected | Authenticated transaction/ownership/runtime connection and genuine content still need approval/implementation |
| Living handoff, 2026-10-30 | Navigable Markdown/offline HTML, linked original requirements/code/evidence, catalogue and maintenance protocol; no data copy/export or new archive | Documentation link/content/credential checks only. No new DB or test execution | Team review and separately authorized backend/Auth stage |

Read exact results rather than adding historical test totals together: the 87 regressions already contain earlier 17/52/66-era tests. Current distinct execution groups are 31 + 15 + 87, not their historical sum.

## Backend/Auth boundary stage — 2026-10-30

Implemented FastAPI/explicit-SQL routes, restricted actual TCP login, bounded pool, cryptographic JWT/JWKS verification, active owned profile/comment writes, public visibility, idempotency and revisions. Applied new 0010 and 0011, preserving old migrations and all sources. Review corrected explicit county/citation pagination, cursor keys, ASCII normalization/query bounds and stale-token provisioning after unlink. Actual 34 backend + 31 SQL + 15 correction + 87 regressions pass; zero fixture rows remain. Fixed the old acceptance report's count-table formatting from saved counts. No live provider/project or frontend/deployment verification. Next dependency: supplied Supabase config and genuine setup/integration under separate authorization. See BACKEND_ACCEPTANCE and demo guides. Only the explicitly requested technical backend ZIP is prepared outside this folder; no team/data export or snapshot.

## Focused backend v2 corrections — 2026-10-30

Restored actual test source/helpers to technical package after identifying v1's tests-directory omission; did not reconstruct historical test execution. Added per-verifier bounded JWKS failure backoff and lock-protected single-flight with controllable-clock tests. New 0012 adds bounded active-viewer ownership flags without raw profile/author access. All API responses/errors now no-store with Authorization/Origin Vary. Actual 43 backend (37 API/security + six JWKS), 31 SQL, 15 correction and 87 regression tests pass; source fields/counts unchanged, no fixtures. Applied 0001–0011 preserved. Technical ZIP/index outside handoff includes README test-path verification and current executed source hashes. No frontend/deployment/shared/real-account action.

## Local frontend integration — October 30 local / October 31 UTC test artifacts

Retained existing theme/home/navbar/drawer identity; added centralized typed API client, evidence and county-FARS browsing, published issues/detail/citations, configuration-gated Supabase SDK/profile flow and owner-controlled comment CRUD. Account/filter scoping cancels stale reads and clears private drafts on logout/switch; retained idempotency keys and revision preconditions protect retries/edits. Initial browser errors exposed cached prepared-statement names after DISCARD ALL; prepare_threshold=None plus actual regression eliminated SQLSTATE 26000 (before: four/60 pool and two/30 HTTP failures; after: all pass). Compatible Vite/source-map patches address initial dependency advisories. Final actual 30 frontend / three real public browser / 44 backend tests pass; typecheck/build pass; eight lint warnings and large-chunk warning documented. Real Auth/content remain missing, no synthetic production activity. Captured/inspected desktop/mobile screenshots; no deployed or provider-E2E claim. Current technical frontend ZIP is outside handoff and excludes data/secrets.


## Real Auth preparation — 2026-10-30 local

Presentation refinements locally implemented: Source point estimate explanation, friendly estimate labels with original codes, full selected indicator. Current recorded tests: **33 frontend + 44 backend + three actual public-browser tests pass**, typecheck/build pass; authenticated provider flows remain fixture-only. Exact factual housing proposal verified with actual local public reads, but **not inserted or published**; administrator unassigned. Missing real project configuration, consenting identity and explicit administrator/content approval block genuine Auth/comment E2E. No migration/source/evidence changes or remote actions. See [acceptance](../../docs/implementation/REAL_AUTH_E2E_ACCEPTANCE.md) and [exact proposal](../../docs/implementation/LOCAL_HOUSING_DEMO_PROPOSAL.md). Prior frontend-stage 30-test evidence remains historical; current frontend total is 33. No Stage 3/production completion claimed.


## Real Auth configuration guidance / draft correction — 2026-10-30

User reports housing draft technically reviewed; removed misplaced Census-key sentence from CDC citation only. ACS redaction note retained; issue body/citations otherwise unchanged. Technical review is not approval to designate an administrator or publish. No genuine verified profile yet identified; next step is private local project configuration and real consenting sign-in, then verified subject/profile mapping, then separate explicit approval of exact local targets. No privileges/publication/hosted changes, new package or new tests in this documentation-only correction; prior saved 33 frontend / 44 backend / three public-browser results remain the latest. Configuration values/passwords/tokens must not be posted in documentation.


## Personal local testing preflight — 2026-10-30

Existing PostgreSQL 127.0.0.1:55437, backend 127.0.0.1:8000 and Vite 127.0.0.1:5173 were already listening on loopback; no start/restart/install/import/reset or behavior change. Actual read-only HTTP checks: frontend 200, direct and proxied readiness 200 (database ready / authentication unconfigured), 20 indicators, housing tract 18141000100 returns 24.7% with 95% CI 21.6–28.2, published issues empty. Initial hand-written evidence probe used unsupported parameter names and received expected 422; documented parameters succeeded, requiring no application fix. Personal browser testing is next; no new automated suite or genuine Auth test claimed. Real sign-in/profile/comment writes unavailable pending real configuration and consenting identity; issue publication additionally requires explicit exact-target approval. No credentials displayed, shared changes, PR/commit/push/deployment. Existing services left running for user.


## Plain-language, issue-first interface — 2026-10-31

User authorized usability correction after personally finding the evidence-first interface confusing. Implemented Home concern search → /issues?q=…, visible three-step journey and honest present/planned participation explanation; Issues plain-language search/help/empty state; reordered community issues before community facts in navigation; understandable topic/county/optional small-area labels, source provenance headings, uncertainty/population explanations, full selected topic, readable issue area names and fatal-crash explanation. Exact values, source codes, CI/MOE and technical identifiers remain available. No backend/schema/Auth changes, new civic rows, grants or publication. Current verification: **35 frontend tests + four actual local public-browser tests pass**, production build/typecheck pass (existing >500 kB chunk warning). Sources/results: tests/frontend/home.test.tsx, public.test.tsx, tests/browser/public.spec.ts; docs/implementation/frontend_test_results.json and frontend_browser_results.json. New screenshots in docs/implementation/usability_screenshots; desktop home visually inspected. These tests do not establish comprehension by unfamiliar people; user usability testing and genuine Auth/content/participation remain pending. Previous 44 backend tests are historical, not rerun for this UI-only change. No new package/deployment/commit/push.


## Guided discovery and Stage 3 audit — 2026-10-31

Implemented reusable IssueDiscovery with Housing/Health/Road safety/Browse all navigation and debounced native published-title suggestions via existing bounded public API, six suggestions maximum, cancellation/stale-response isolation and honest empty/failure states. Topic choices are UI configuration, not database Category or fabricated issues. Home/Issues integrated; changed URL topic resets query/pagination. SQL/backend/model unchanged. Actual results: **38 frontend tests, five public local browser checks, 44 restricted-login backend tests pass**, build/typecheck pass; existing chunk-size warning remains. A browser pass during code/HMR editing saw one skip-link focus failure; no permissions/behavior were weakened, and full stable-code rerun passed all five. Added explicit URL reset while reviewing navigation. Saved frontend/backend result JSONs and discovery screenshots; mobile topic screenshot visually inspected. Wider assistive-technology/usability review remains pending.

Direct PDF pages 2–4 review and read-only PostgreSQL audit: **38,091 conservative substantive real rows** across five meaningful relations; no genuine civic rows. See [Stage 3 readiness and rehearsal](../../docs/implementation/STAGE3_READINESS.md) and [current counts](../../docs/implementation/stage3_current_counts.json). Stage 3 requires 15-minute initial demo, real data, project-code insert/search/update/delete and specific advanced plans. Finished engines are Stage 4. Actual original schedule says Monday November 4, 2026 (weekday/date inconsistent); confirm instructor date/slot rather than guessing. Genuine Auth/browser CRUD remains pending project config, consenting existing identity, verified profile then explicit exact administrator/publication approval. Instructor acceptance not claimed. No remote accounts/hosted settings, source changes, grants/publication, package, deployment, commit or push. Prior 31/15/87 groups not rerun.


## PR preparation: whitespace correction — 2026-10-31

User's staged diff check exposed trailing spaces in current/historical FD worksheets and saved frontend output, plus one extra blank line at EOF in the historical relational schema. Corrected only those reported formatting characters; non-whitespace content unchanged. No SQL, model semantics, application/database behavior or prior package changed. Files remain for user to re-stage; no commit/push/PR performed. No tests rerun for whitespace-only correction.


## Hosted Supabase database populated — 2026-11-01

Zelalem created the team's Supabase project (PostgreSQL 17.11) and restored Appo's dump `agora_stage3_dev.dump` (pg_dump 18.6, custom format, Git-ignored) with pg_restore 17 over the Supabase session pooler: `--no-owner --no-privileges --single-transaction --exit-on-error`, exit 0, no errors. A prior trial restore into a throwaway local PostgreSQL 17.11 also succeeded with zero errors. Verified hosted counts: 33,854 observation, 34,702 evidence, 19,438 source_record, 1,789 geography, 1,696 geography_boundary, 848 crash_record, 20 indicator, 12 schema_migration rows; 28 tables, 8 views and 32 functions in agora/agora_meta. Matches the local counts above. Civic tables (app_user, admin, issue, category, comment) are empty, as locally.

Not yet done: owners and grants were stripped, so agora_reader/agora_loader/agora_backend roles and their grants do not exist on Supabase; the backend still accepts only the local target; Vercel does not route /api; Supabase Auth keys are not configured in the frontend; no hosted app verification. Direct connection is IPv6-only and unreachable from the restoring network, so the session pooler was used. Connection strings live only in the Git-ignored .env. No commit/push/deployment.


## Hosted backend access and runtime mode — 2026-11-01

Added [db/hosting/supabase_access.sql](../../db/hosting/supabase_access.sql), a rerunnable hosting overlay (not a schema migration; migrate.py ignores it): creates NOLOGIN agora_backend if missing, revokes all on agora/agora_meta schemas, tables, sequences and functions from PUBLIC, anon, authenticated and service_role, then re-applies the 0010/0012 agora_backend grants (api_* views, trace_fact, county_fars, backend_* functions). agora_reader/agora_loader are not created on Supabase. Operator script [provision_supabase_backend.py](../../scripts/database/provision_supabase_backend.py) applies it with the operator pooler URL from .env, verifies the role is unprivileged with no memberships, sets LOGIN, a random password, connection limit 6 and role defaults (statement_timeout 2s, lock_timeout 1s, idle-in-transaction 5s, search_path pg_catalog, timezone UTC), and writes AGORA_DATABASE_URL to the Git-ignored .env without printing it. Applied to Supabase 2026-11-01. Migrations 0001–0012 unchanged.

Backend: [config.py](../../backend/config.py) accepts AGORA_DATABASE_URL, validated to a Supabase session pooler (port 5432, /postgres) logging in as agora_backend.<ref>; local AGORA_DB_CONFIG mode unchanged; both together is rejected. [db.py](../../backend/db.py) hosted path requires TLS (sslmode=require, not CA-verified) and checks identity, database and search_path; local path unchanged.

Actual checks (manual, not saved test suites): access SQL applied twice to a throwaway local PostgreSQL 17 restore without error; anon has no schema usage or function execute. On Supabase, restricted login denied SELECT on agora.observation and INSERT on agora.comment; role defaults active. Local uvicorn on Supabase: health, ready (database ready, authentication unconfigured), indicators, county geographies, fars 18141 (2023: 28 crashes, 31 fatalities), tract evidence all 200; issues empty. Config validation rejected operator login, port 6543, non-Supabase host and dual targets. Existing 44 backend tests not run: they require Appo's local cluster (.local absent here). Vite dev server not run: local Node 20.18 is below Vite 8's ^20.19 requirement. Remaining: Vercel /api routing and Python packaging, Vercel environment variables, frontend Supabase Auth keys, hosted verification, demo content. No commit/push/deployment.


## Real Auth verified locally; Vercel API routing prepared — 2026-11-01

Local Supabase Auth configured (.env: SUPABASE_URL, SUPABASE_JWT_ALGORITHM=ES256, VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_AUTH_METHOD=email_password, VITE_AUTH_REDIRECT_URL=http://127.0.0.1:5173/auth/callback). Project JWKS publishes one ES256 key; Auth settings: email enabled, signup allowed, confirmation required. Zelalem performed a genuine sign-up, email confirmation and profile provisioning against hosted Supabase via local Vite (Node 24.22.2) and local uvicorn: backend log shows GET /me 403 before provisioning, PUT /me 200, GET /me 200; agora.app_user now holds 1 genuine row. No administrator designated, no issue published.

Vercel preparation (not yet deployed): [vercel.json](../../vercel.json) pins framework vite, rewrites /api/(.*) to the api/index.py FastAPI function before the SPA fallback, and excludes docs/data/tests/scripts/db/frontend sources from the function bundle; existing root requirements.txt (-r backend/requirements.txt) unchanged. Local `npm run build` passes (existing chunk-size warning); `api.index` imports a FastAPI app. Untested until deployed: Vercel Python install via nested requirements, path preservation through the rewrite, pooled connection behavior under serverless concurrency (agora_backend connection limit 6). Production also needs Vercel env vars and the production redirect URL in Supabase. No commit/push/deployment.


## Homepage redesign step 1: video hero, floating navbar, rising panel — 2026-11-05

Branch feat/homepage-hero-navbar (not merged, not pushed, not deployed). Replaced the homepage hero with [HomeHero.tsx](../../src/components/HomeHero.tsx): full-screen video from public/videos, reduced-motion poster, pause/play button, headline and subline. Replaced the navbar on all pages with a floating dark bar in [Navbar.tsx](../../src/Navbar.tsx): wordmark, Get started or My account, issue search link, and a slide-out menu at every width. Its scroll state now lives in Navbar.tsx, so public/navbar-scroll.js was removed. Existing homepage content moved unchanged into a panel that scrolls over the sticky hero, except the intro paragraph above the search, which was removed with the tagline block. No API, auth, route table, src/features, src/auth or backend code changed.

Actual checks: npm run build, typecheck and oxlint pass (0 errors, 10 existing warnings, none in changed files); 51 frontend tests pass (38 existing unedited, 13 new); 52 real-browser checks pass at 1440, 390 and 320px against Vite with no backend. Not run: tests/browser/public.spec.ts, because the local backend and PostgreSQL were down. Signed-in navbar states are mock-tested only. public/videos/hero.mp4 and hero-poster.jpg are not supplied yet, so real footage is unverified. This entry does not record the production changes after 2026-11-01 (deployment, administrator, published issues), which remain undocumented.


## Homepage redesign step 2: video loop, Get started panel, local sign-in diagnosis — 2026-11-05

Branch feat/homepage-hero-navbar (not merged, not pushed, not deployed). [HomeHero.tsx](../../src/components/HomeHero.tsx) now plays hero.mp4 once and repeats its final two seconds from the ended event, with a guard for short videos. Coded hero text was removed because the text is baked into the video; a visually hidden h1 remains for screen readers. A light top gradient replaces the bottom one. [GetStartedPanel.tsx](../../src/components/GetStartedPanel.tsx) adds a full-screen MUI Dialog that calls the existing onOpenAuth prop, so the existing LoginSignupDrawer opens above it, unchanged. public/videos/hero.mp4 is a re-encode of the supplied file with a keyframe at 3s and faststart; hero-poster.jpg is its last frame.

Local sign-in was disabled because no .env or .env.local exists; src/auth/provider.ts turns auth off when values are missing. Added [.env.local.example](../../.env.local.example) and a .gitignore exception. Confirmed with placeholder values on a throwaway dev server that the forms return.

Actual checks: build, typecheck and oxlint pass (0 errors, 10 existing warnings); 63 frontend tests pass; 61 real-browser checks pass at 1440, 390 and 320px with the real video. Not run: tests/browser/public.spec.ts (backend and PostgreSQL down). Real sign-in was not exercised. Known visual limits: the globe position differs between 3s and 5s, so the loop visibly snaps, and portrait phones crop the baked-in text.

## Navbar color lightened — 2026-11-05

Branch feat/homepage-hero-navbar (not merged, not pushed, not deployed). Lowered the opacity of the existing navbar color in [navbar.css](../../navbar.css): 0.45 to 0.3 over the hero, 0.92 to 0.72 in the solid state. No new color. Build, typecheck, oxlint and 63 frontend tests pass; screenshots checked at 1440 and 390px. tests/browser/public.spec.ts not run.
## Administrator designated; housing issue published on Supabase — 2026-11-03

With explicit approval from the profile owner (Zelalem, username `zola`, active, Auth-linked), one operator transaction on hosted Supabase: designated that profile as active administrator; created category `housing` / Housing; created issue `housing-tract-18141000100` with the exact title, description and citation rationales from [LOCAL_HOUSING_DEMO_PROPOSAL](../../docs/implementation/LOCAL_HOUSING_DEMO_PROPOSAL.md) (description split into its two paragraphs), content_origin administrator_curated; local_issue status open; explicit scope geo:2020:tract:18141000100 reviewed by the same administrator; citations HOUSINSECU (24.7%, CI 21.6–28.2) and B25064_001 ($1,268, MOE ±611), both values re-verified on Supabase beforehand; draft → pending_review → published 2026-11-03 15:44:10 UTC. The same SQL was first dry-run on a throwaway local PostgreSQL 17 restore with a stand-in profile. Verified: 1 active admin; /api/v1/issues lists the issue; citations endpoint returns 2. Sole administrator, author and reviewer are the same person: team should review whether another member should also review or hold admin. Genuine browser comment create/edit/delete is next. No commit/push/deployment.


## Administrator issue publishing in the web app — 2026-11-03

Requested by Zelalem. New migration [0013_admin_issue_publishing.sql](../../db/migrations/0013_admin_issue_publishing.sql): `backend_me()` now also returns `is_admin` (active_admin); new SECURITY DEFINER `agora.backend_publish_issue(title, description, category_id, category_name, geoid, citations jsonb)` requires the live active administrator, validates fields (title ≤200, description ≤4000, 1–5 citations, rationale ≤500), resolves an Indiana county/tract by GEOID, creates the category on first use, then follows the 0009 protocol (draft, local_issue open, explicit scope reviewed by the same admin, category, citations, pending_review, published) and runs `SET CONSTRAINTS ALL IMMEDIATE` so deferred 0002/0009 checks fire as the definer; at commit they would run as agora_backend and fail with permission denied (found in testing). Execute granted only to agora_backend; agora_backend still has no civic table DML. This adds an admin write HTTP endpoint, which OPERATOR_WORKFLOW described as absent in the prior phase; administrator designation itself remains operator-only.

Backend: `POST /api/v1/issues` (strict IssueBody; GEOID pattern ^18\d{3}(\d{6})?$). Frontend: [PublishIssue.tsx](../../src/features/PublishIssue.tsx) on the Issues page for `is_admin` profiles only (topics Housing/Health/Road safety); Evidence page shows fact IDs to administrators for citing.

Actual checks: on a throwaway local PostgreSQL 17 restore, admin publishes to county and tract scopes (new `health` category created); non-admin, anonymous, unknown GEOID, unknown evidence, empty citations and duplicate evidence rejected; HTTP route via FastAPI TestClient against that database with a stub verifier: me is_admin true/false, publish 201 and read-back, non-admin 403, no token 401, bad GEOID/empty citations/extra field 422. Frontend: `npm run build` passes; vitest 38/38 pass (results written to scratch, saved docs/implementation/frontend_test_results.json left unchanged). No new automated tests were added. 0013 applied to Supabase 2026-11-03 by Zelalem, recorded in agora_meta.schema_migration with its SHA-256; agora_backend has execute, anon does not. No issue published through the new endpoint on Supabase yet. Apply 0013 before deploying this backend. No commit/push/deployment.


## Vercel API live; serverless connection exhaustion fixed in code — 2026-11-04

Farah's deployment of main (c9d4b27, requirements inlined in root requirements.txt) now serves the API: live /api/v1/health 200, /ready {"database":"ready","authentication":"configured"}, /issues returns the published housing issue. Under parallel requests (home page; 24 concurrent probes) most calls returned 503 database_unavailable; the cause, confirmed, was `FATAL: too many connections for role "agora_backend"`: each Vercel instance kept up to 2 pooled sessions open while idle/frozen, exceeding the role's CONNECTION LIMIT 6. Fix in [backend/db.py](../../backend/db.py): in hosted mode (AGORA_DATABASE_URL set) every connection is closed after its transaction and never reused; local mode keeps the DISCARD ALL reuse. Provisioning script limit raised 6 → 12; the live role limit is raised and stuck sessions ended by a one-time operator step run by Zelalem. Pending: commit/redeploy, then re-run the concurrency probe. No commit/push by the assistant.


## Final-release audit; test issue archived — 2026-11-29

Audited merged PRs #6/#7 against the live site and archived the leftover public "Test 0" issue on Supabase (no deletion, no schema/code change). Findings and remaining finish list: [CURRENT_STATE](CURRENT_STATE.md), [todo.md](../../docs/archive/todo-2026-11-29.md).

## County comparisons live — 2026-11-29/30

Migration 0015 and 552 CDC PLACES 2025 county observations loaded on Supabase; Community Priority Score now works for whole counties (compared with all 92 Indiana counties). Details: [CURRENT_STATE](CURRENT_STATE.md), [catalogue](../03_DATA_SOURCES/CATALOGUE.md).

## Four real issues published — 2026-11-29

Health (two tracts), road safety (St. Joseph County) and housing (Marion County) issues published on Supabase via the admin publish function; five public issues across three categories. [CURRENT_STATE](CURRENT_STATE.md).

## Homepage topic cards — 2026-12-02

Branch frontend/home-redesign (on 561fc71, uncommitted). The homepage "What matters to you?" section now shows three number-led topic cards, with a compact issue search under them. Each figure comes live from the existing API for St. Joseph County (18141); no number is hardcoded:
- Housing: CDC PLACES HOUSINSECU, county row, 12.0%.
- Health: CDC PLACES ACCESS2, county row, 9.0%.
- Road safety: NHTSA FARS fatalities, latest year (31 in 2023).

Issue counts come from `/issues?category=`. No backend, route or database change. The Road safety topic now searches "crash" (it was "traffic", which found none of the published issues); see D29. Checks: tsc and oxlint pass, vitest 15 files / 87 tests pass, and the cards were checked in a browser against the live API through a read-only proxy at 1440 and 390 px. The Playwright spec was updated but not run. [CURRENT_STATE](CURRENT_STATE.md).

## Homepage US map and area card — 2026-12-02

Branch frontend/us-map, from main at 199092b; uncommitted. The homepage now has a "Find your community" US map under the hero:
- Indiana is live and every other state shows as coming soon.
- Clicking Indiana opens a card where you find your county by ZIP code or by browser location. Both lookups run in the browser.
- The card shows the county's priority scores, its top issues (from `/for-you` with `area_match`, topic tags from the issue details), and a comparison with other Indiana counties (`/relates`).
- Comment counts and "Save as my area" (`/me/preferences`) need an account; signed-out visitors see a locked preview with placeholders only.

New frontend-only data:
- an Indiana ZIP→county lookup from the Census 2020 ZCTA file;
- Indiana county shapes from us-atlas.

New dependencies: d3-geo, topojson-client and us-atlas. They load in a separate lazy chunk, and the main JS bundle grows by 2.8 kB. No backend, route or database change.

Checks: tsc and oxlint pass; vitest 15 files / 97 tests pass. The map was checked in a browser at 1440 and 390 px against the live API through a read-only proxy. See D30.

## Homepage slide-over scenes — 2026-12-02

Branch feat/scene-transitions, from main at 1affc43; uncommitted.

The hero → cream-panel slide-over is now a shared pattern:
- `.scene-pinned` and `.scene-cover` in `src/index.css`;
- `SceneStage`, which pins a section only while it fits on one screen and the window is at least 1024px wide.

The hero's computed styles are unchanged.

The "Find your community" map now stays pinned while a new trees scene ("What matters to you?" with the topic cards) slides over it. The trees scene reuses the Get Started tree video through `BackgroundVideo`:
- loaded only when near the viewport;
- paused when off screen;
- a still poster for reduced motion.

It has white text, a white search button and frosted-glass topic cards. Contrast meets AA against the brightest video frames.

Checks: tsc and oxlint pass; vitest 17 files / 118 tests pass. Checked in a browser at 1440×900, 1280×720, 1366×600, 1024×768, 768 and 390. No backend change.

## My Agora account dashboard — 2026-12-02

Branch feat/my-agora, from main at 121f70d; uncommitted.

The signed-in account page is now a dashboard:
- header: "Hi, [first name]", initials, @handle, member since, saved-area tag;
- setup checklist for area and topics, hidden once both are done;
- My area: compact priority meters from `ProfileInsights`, or a ZIP lookup that saves through `/me/preferences`;
- topic chips that save immediately;
- top 3 issues from `/me/recommendations`, with why each matches;
- My activity placeholder;
- settings: email, change password (the existing reset email), sign out, and the privacy line;
- an admin-only "Publish an issue" card linking to `/issues`.

The existing profile-setup and password-recovery flows are kept. Not built, because no endpoint exists:
- profile editing (`PUT /me` only creates a profile);
- a member's own comments and their count (needs a new `GET /me/comments`).

Checks: tsc and oxlint pass; vitest 18 files / 126 tests pass. Checked in a browser at 1440 and 390 with mocked `/me` responses, because sign-in is unavailable locally. No backend change.
## Trees scene for "What matters to you?" — 2026-12-02

Branch feat/topic-trees-scene, from main at 0d64c75 (follows PR #12, which shipped the earlier full-page version).

The map → topic-section slide-over is removed. The map scrolls normally again, and `SceneStage` is deleted; the shared `.scene-pinned` / `.scene-cover` classes are now used only by the hero → panel transition, which is unchanged.

Layout after the map:
- extra cream space (`clamp(64px, 12vh, 140px)`), with no gradient fade;
- then a rounded `.trees-backdrop` holding only "What matters to you?" (topic cards and search).

That section has a single trees video through `BackgroundVideo` (lazy, paused off screen, poster for reduced motion) and one overlay, `--trees-section-overlay`. Its text is white, the topic cards are frosted glass, and the search button is white. Latest issues, How it works, the call to action and the footer are back on cream with their normal styles. Sections fade up once on entry (`Reveal`).

Checks: tsc and oxlint pass; vitest 17 files / 113 tests pass. Checked in a browser at 1440×900, 1280×720, 768 and 390.


## For You page reorganised and navbar icons — 2026-12-02

Branch feat/for-you-redesign, from main at b6be990. Same API calls, ranking and preference saving; layout, wording and deduplication only.

The signed-in For You page now reads, top to bottom:
1. a heading ("Here's what matters in [area]") and a preference bar, with an Edit panel (a bottom drawer on phones) holding the existing county and tract picker, shared topic chips, Save, and Clear with a confirmation;
2. "Your area at a glance": one card per followed topic from `/me/insights`, plus a road-safety card from `/me/road-safety`, with "Compare with another county" (the existing `/me/comparison` scenario);
3. "Issues for you": `/me/recommendations` split by `area_match`, with topic, area and source tags from `/issues/{id}`;
4. a single "What you can do";
5. a collapsed "About this data".

No raw area codes and no ISO dates appear on the page. Shared pieces added: `TopicChips` / `topicChoices` (also used by My Agora) and `profileInitials`.

Navbar: a For You sparkle icon for everyone; for signed-in members an initials avatar (a person icon while the profile loads) linking to My Agora; tooltips; `aria-current` on the active icon. Order: For You, Search, Profile or Get started, Menu.

Checks: tsc and oxlint pass; vitest 19 files / 130 tests pass. Checked in a browser at 1440 and 390, and the navbar at 360, with mocked `/me` responses built from live public data. No backend change.

## Conversation page and "Join the conversation" — 2026-12-04

Branch feat/conversation, from feat/for-you-redesign at 6395f5f (PR #15, not yet merged; chosen by Farah so the page reuses the redesign's AreaPicker, topic chips and card styles). Not merged, not deployed. No backend, migration or route change.

- Map card: the Conversation section has a "Join the conversation" link to `/conversation?area=<county>` in the empty and has-comments states (primary button) and under Log in / Sign up in the signed-out locked preview (secondary, decided by Farah). The signed-out card still loads no comments.
- New route `/conversation` ([Conversation.tsx](../../src/pages/Conversation.tsx), [features/conversation](../../src/features/conversation/)). Area from `?area=`, else the saved area from `/me/preferences`, else the existing county picker. Heading by name, never by code. Topic filter (All, Housing, Health, Road safety). Composer: required issue select, 2,000-character counter (the existing API and database limit), Post through the existing create-comment route with an `Idempotency-Key`; the comment shows at once and is confirmed by the server, and a failed post keeps the text and retries with the same key. Signed out: composer disabled with Log in / Sign up opening the existing auth drawer (password sign-in happens in place, so the visitor stays on the page). Feed: one card per issue with comments, newest activity first, 3 latest comments (display name, relative time, plain text), Show all, Open issue. Edit/Delete only on own comments (`is_owner`), through the existing `If-Match` revision check, with a delete confirmation. Side column: community guidelines and the area's issues.
- Data: `/for-you?area=` (area_match) + `/issues/{id}` for topics + every page of `/issues/{id}/comments` per issue (comments come back in id order, so they are sorted by time in the browser).
- Not built, because the backend has no support: replies, reporting/flagging, an "edited" marker (no updated-at column), an area-wide comments endpoint.

Checks: `npx tsc -b` passes; `npx oxlint` exits 0 (11 warnings, all in files this change does not touch); `npx vitest run --reporter=default` 20 files / 147 tests pass (17 new in [conversation.test.tsx](../../tests/frontend/conversation.test.tsx)); no tracked file under docs/ or dist/ changed. Screenshots at 1440 and 390 against the local dev server with stubbed API responses (sample comments, not real data); the local server has no auth configuration, so the signed-out locked composer and signed-in posting were verified by tests only. Independent reviewer agent: PASS on all 14 request criteria after two fix rounds (a post made before the feed loaded could vanish and be re-posted; one new color; misleading issue-load and no-issue states; counter live region; silent saved-area failure).

## Community issues page redesign — 2026-12-04

Branch feat/issues-redesign, from main at ace4882 (which already includes the Conversation page). Merged to main as 702cbd2 (#17); Vercel production deploy succeeded. Live check on https://agora-seven-livid.vercel.app/issues at 1440 and 390: the five published issues show with topic bands, areas, source and comment counts; the Road safety tile filters to the crash issue; "Join the conversation" opens /conversation for the issue's county with the issue preselected; no page errors. No backend, route or database change.

- [Issues.tsx](../../src/pages/Issues.tsx) rewritten: hand-lettered heading (Caveat Brush, as "Find your community"), one "Find an issue" panel with topic tiles (All, Housing, Health, Road safety, each with its published-issue count from `api.issueCount`), a live keyword search (300 ms debounce, two-letter minimum as before) and a "Matched to your interests" toggle. Topic, keyword and toggle live in the URL (`?topic=housing&q=rent&matched=1`).
- Topics now filter on the real issue category (`/issues?category=`, already supported by the backend) instead of a keyword; the client's `api.issues()` gained an optional `category` argument.
- Issue cards ([features/issues](../../src/features/issues/)): topic band, title without raw codes, area name, published date, source count (issue detail) and comment count (comment pages), "Join the conversation" and "Read more". No summary paragraph.
- "Join the conversation" goes to `/conversation?area=<issue county>&issue=<id>` (decided by Farah). The Conversation page now preselects that issue in the composer, highlights and scrolls to its thread, and finds the area from the issue when only `?issue=` is given.
- Interests toggle (decided by Farah): signed in, the For You ranking (`/me/recommendations`) with score above 0, in rank order, filtered by topic and keyword in the browser; no saved interests shows a link to For You; signed out opens the sign-in drawer. "Health" stays the topic name here; "Mental health" stays on the priority-score labels, which measure mental distress (decided by Farah).
- Removed: the "Not sure what to search for?" topic links (`TopicLinks`), helper lines, "Browse all issues" card and the standalone For You link. The homepage keeps `IssueSearchInput`; homepage topic cards still link to `/issues?q=...` keyword searches, which keep working.
- White text on each topic color passes WCAG AA (housing 5.7:1, health 5.5:1, road safety 5.4:1); no color changed.

Checks: `npx tsc -b` passes; `npx oxlint` exits 0 (11 warnings, none in changed files); `npx vitest run --reporter=default` 21 files / 164 tests pass (17 new in [issuesPage.test.tsx](../../tests/frontend/issuesPage.test.tsx); discovery and public tests updated for the removed UI); no tracked file under docs/ or dist/ changed. Screenshots at 1440 and 390 against the local dev server with stubbed API responses shaped like the five live issues. Known cost: each card makes its own detail and comment-count requests (about 2 per card); fine for the five live issues, worth an aggregated endpoint if the list grows.

## Issues page: centered heading and area filter — 2026-12-05

Branch feat/issues-area-filter, from main at ed73bae. No backend, route or database change.

- The hand-lettered heading and its intro line are centered; the two lines still stagger on desktop (first nudged left, second right).
- New area filter in the "Find an issue" panel: a pill select with "All areas" and the 92 Indiana counties by name, kept in the URL as `?area=<county geoid>` (invalid values are ignored) and reset by Clear filters. It uses `/for-you?area=` (`area_match`), the same rule as the map card and Conversation page, so a county includes issues about its census tracts; `/issues?geography=` matches only the exact place (St. Joseph County: 1 of its 4 issues). The filter applies to the results, the topic tile counts (tiles now count via `api.issues` pages per topic) and the matched-to-your-interests list. The results line and empty state name the area. With an area chosen, every page of `/issues` is read before filtering.
- Known limits of using the ranking for areas: it returns at most 50 issues and only issues with a traceable citation, and a county also matches issues scoped to its parent (the whole state). Fine for the five live issues; a backend area filter that includes child tracts would remove these limits.

Checks: `npx tsc -b` passes; `npx oxlint` exits 0 (11 warnings, none in changed files); `npx vitest run --reporter=default` 21 files / 171 tests pass (7 new area-filter tests, including later-page matches, a failing later page and the area-lookup error); no tracked file under docs/ or dist/ changed. Screenshots at 1440 and 390 with stubbed API responses shaped like the five live issues.

## Filters no longer add browser history entries — 2026-12-05

Branch fix/filter-back-navigation, from main at 2c5d5e2. Decided by Farah: one Back (the page's Back button or the browser's) leaves a page however many filters were changed. This replaces the earlier rule that starting a search added one history entry.

- [Issues.tsx](../../src/pages/Issues.tsx): every filter URL update (topic tile, keyword search, county select, interests toggle, clearing the search, Clear filters, dropping an invalid `?area=`) uses `setSearchParams(..., { replace: true })`.
- [Conversation.tsx](../../src/pages/Conversation.tsx): the area picker now replaces too (finding the area from `?issue=` already did).
- Checked and unchanged: For You, My Agora/preferences and the map section keep their choices in component state or save them through the API and never write the URL. Links that open a different view (e.g. "How this relates to you →", issue pages, `/devplan.html` redirect) stay real navigation.
- The BackButton is unchanged: React Router's history index (`idx`) survives a replace, so a direct landing followed by filter changes still uses the fallback (Home).

Checks: `npx tsc -b` passes; `npx oxlint` exits 0 (10 warnings, none in changed files); `npx vitest run --reporter=default` 22 files / 177 tests pass (7 new in [filterHistory.test.tsx](../../tests/frontend/filterHistory.test.tsx) using BrowserRouter over the real `window.history`; with the old push behavior 5 of them fail); no tracked file under docs/ or dist/ changed. Real browser (Playwright, local dev server): Home → Issues → 3 topics + a search keeps history length 3 → 3, and both the Back button and browser Back return to `/`; a direct landing on `/issues?topic=housing` → Health → Back returns to `/`.

## Homepage: "The bigger picture" and "How Agora works" — 2026-12-05

Branch feat/home-bigger-picture, from main at 5a5d200. No backend change. The hero, map section and everything after the trees backdrop are unchanged.

- The "What matters to you?" section (three St. Joseph County number cards and the keyword search) is replaced, on the same trees backdrop (wrapper, overlay, Reveal, frosted cards), by two sections:
  - **The bigger picture** ([NationalStats.tsx](../../src/features/home/NationalStats.tsx)): "These aren't just local problems." with three national cards that reuse the old card layout, topic colors, icons, count-up and hover. Figures, labels, sources, data years and `lastChecked` live in one file, [nationalStats.ts](../../src/content/nationalStats.ts). Only the number counts up ("million" stays still; the full value is read once by screen readers). Source links open in a new tab (`noopener noreferrer`); footers link to `/issues?topic=<topic>` and stretch over the card, so clicking anywhere on it opens that topic (the source link sits above and opens its own tab); "Explore all issues →" links to `/issues`.
  - **How Agora works** ([AgoraSteps.tsx](../../src/features/home/AgoraSteps.tsx)): Caveat Brush heading in #F3E3C7, the Athens intro, four frosted step circles joined by a dashed line. The line is measured from the circle positions, so it follows the row (desktop), 2×2 (tablet) and vertical (phone) layouts; it draws in 1.2 s (linear) and each step pops in as it arrives; static with reduced motion. "Find your community" scrolls to the map section (via its heading `find-community-title`, smooth unless reduced motion) and focuses its heading; signed out "Join Agora" opens the sign-up drawer, signed in "Go to For You".
- **Figures:** the Census figure (26.7 million uninsured all of 2025) was confirmed on its page on 2026-12-05. The Harvard JCHS (22.7 million) and NHTSA (39,254) pages refused automated checks, so those two are as supplied by Farah and marked `lastChecked: null` until someone confirms them.
- **Contrast:** measured on the actual video (2 fps) and poster, brightest ~10 px spots: with the existing 50% overlay, white text is ≥ 8.7:1 and 85% white ≥ 6.8:1 (AA). Overlay unchanged.
- **Removed (now unused):** `src/features/TopicCards.tsx` (the St. Joseph County figure loaders from CDC PLACES evidence and NHTSA FARS, plus issue counts), `src/features/topics.ts`, `src/features/IssueDiscovery.tsx` (`IssueSearchInput`), their tests, and the search-row and `.home-panel-lead` CSS. The count-up and seen-once hooks moved to `src/hooks/useCountUp.ts` and `src/hooks/useSeenOnce.ts`. `api.issueCount` is now unused by the app but kept (it has its own client test). The minified `workspace.css` still has old `.home-search` / `.issue-search-field` rules, left alone.
- Known overlap: the cream "How it works" section further down (unchanged by request) now covers similar ground.

Checks: `npx tsc -b` passes; `npx oxlint` exits 0 (10 warnings, none in changed files); `npx vitest run --reporter=default` 21 files / 178 tests pass (9 new in [homeSections.test.tsx](../../tests/frontend/homeSections.test.tsx); home and scene tests updated; topicCards and discovery tests removed with their components); no tracked file under docs/ or dist/ changed. The Playwright browser suite's two homepage tests were updated but not run (it needs the local backend and writes its JSON report under docs/); its `/issues` empty-state test has been stale since the Issues redesign (#17). Browser checks (local dev server, stubbed API): 1440×900, 1280×720, 820 and 390 render without errors or horizontal overflow; line draw and step timing sampled; reduced motion shows everything at once; clicking a card's text opens `/issues?topic=health` and its source link opens the Census page in a new tab. `npx vite build` (output to a scratch folder, not `dist/`) passes; the >500 kB chunk warning predates this change. Reviewer agent: every requested behavior passes.

## Homepage cleanup: one trees section below the map — 2026-12-05

Branch feat/home-cleanup, from main at caa10d2. No backend change; hero, map section and "The bigger picture" unchanged.

- New order below the map, all inside the single `.trees-backdrop`: The bigger picture → Latest issues → How Agora works; the footer stays on cream after it. "How Agora works" is the closing call to action (its "Find your community" and "Join Agora"/"Go to For You" buttons) with extra bottom padding (120 px, 72 px on phones).
- Removed: the old three-column "How it works" (Find an issue / Check the facts / Speak up) and the dark closing band ("See what matters most in your area.", "Find your area", "Now covering Indiana…"). Both were inline in [Home.tsx](../../src/pages/Home.tsx); also removed their CSS (`.how-it-works*`, `.home-cta*`), the old Latest-issues card (`.latest-issue-card*`, `.evidence-tag`, `.home-section-head`) and the now-unused icon imports. Nothing else linked to them (no anchors or nav items); the hero's own "Find your area" button stays.
- Latest issues now uses the shared [IssueCard](../../src/features/issues/IssueCard.tsx) (same as the Issues page): topic band, title, area, published date, source and comment counts, "Join the conversation" and "Read more". The "Evidence" pill is gone. Card styles moved from the Issues page stylesheet to [issueCard.css](../../src/features/issues/issueCard.css) so both pages load the same rules; the card gained a `headingLevel` prop (h2 on the Issues page, h3 under "Latest issues"). On the trees backdrop the cards are frosted glass; three per row from 1024 px (buttons stacked full width), one per row below (buttons side by side, stacked on phones). Heading in white with "See all issues →" as a light outline button. Data loading, skeletons and hide-on-error/empty are unchanged.

Checks: `npx tsc -b` passes; `npx oxlint` exits 0 (no warnings in changed files); `npx vitest run --reporter=default` 21 files / 177 tests pass (tests for the removed sections deleted; new tests for the order, the shared cards with both buttons, and the closing band not rendering); `npx vite build` (to a scratch folder) passes; no tracked file under docs/ or dist/ changed. Browser (local dev server, stubbed API): 1440×900, 1280×720, 820 and 390 render without errors or horizontal overflow, footer outside the backdrop; the Issues page looks the same after the CSS move.

## Ray's analytics engine integrated; "Ask the data" page — 2026-12-06

Branch integrate/analytics-engine, from main at 0739b47. PR #23 merged by Farah as 23b4012 on 2026-12-06; Vercel production deploy succeeded. Ray (`zyang5-hash`, the account on his commit) could not be added as a formal reviewer because that account is not a repository collaborator.

- **Merge:** `origin/ray/analytics-engine` (one commit, 15add1a, Zihui Yang) merged with a merge commit to keep its history. Only conflict: the generated `team-handoff/READING_GUIDE.html`, regenerated from the merged Markdown; CHANGELOG.md auto-merged with both sets of entries. No code conflicts; Ray's logic unchanged.
- **What Ray's engine is:** three public routes (`GET /api/v1/analytics/capabilities`, `POST /api/v1/analytics/interpret`, `POST /api/v1/analytics/query`), a rule-based question interpreter (regex/keywords, no external AI), read-only parameterized SQL for summaries, rankings, peer comparisons and population totals, Python standard-library Pearson correlations, and a trend check that refuses single-window or CDC trends. No migrations, no new environment variables, no new dependencies.
- **New page `/explore` ("Ask the data")** ([Explore.tsx](../../src/pages/Explore.tsx), [features/explore](../../src/features/explore/)): Caveat Brush heading, a large question box with example chips (wordings checked against the interpreter), plain-language answers with bar charts (comparisons, rankings, summaries) or a scatter chart (correlations, with weak/moderate/strong, the number of counties and "Related doesn't mean one causes the other."), sources by dataset and year, and the engine's own notes under "How this was calculated". Trends the data cannot support show an info card and a follow-up county (or tract) comparison the page asks itself; unmatched questions show the example chips again. In-memory history of this visit; skeleton, empty state and inline error with Retry. County and tract ids are shown as names and counties link to `/issues?area=&topic=`. Question text and area go in the URL with replace. Uses Ray's typed client (`src/api/analytics.ts`) over the existing API transport; no sign-in needed (the engine has no member-only feature).
- **Links in:** navbar "Explore data" icon (QueryStats) next to For You and a menu link; the navbar is a little more compact under 600 px and 360 px so all five items fit (checked at 320, 360, 390). Homepage step 2 "Ask the data →"; "Explore this data →" on issue pages and For You topic cards opens `/explore?topic=&area=` with a matching question filled in (not sent). Road safety has no engine measure, so it gets no link.

Checks: `npx tsc -b` passes; `npx oxlint` exits 0 (10 warnings, none in changed files); `npx vitest run --reporter=default` 23 files / 201 tests pass (18 new in [explore.test.tsx](../../tests/frontend/explore.test.tsx) using synthetic engine responses from Ray's `tests/analytics/export_contract.py`, plus navbar, For You and homepage link tests); `vite build` passes (to a scratch folder); Ray's backend analytics suite 77/77 and auth 6/6 pass (Python 3.14, PGlite). Not run: `tests/backend/test_api.py`, `test_account_preferences.py` (need a real local PostgreSQL) and `test_personalization_sql.py` (needs a disposable test database and writes under docs/). The engine has not yet been run against real Supabase data.

## Ask the data: first run on real data, and a growing question box — 2026-12-06

- **Live check** (https://agora-seven-livid.vercel.app, production 23b4012, read-only public requests): the engine's first run on real Supabase data. Comparison: St. Joseph County housing insecurity 12.0% vs Indiana county median 10.6%, ~82nd percentile of 92 counties (matches For You). Ranking of highest uninsured rate: Elkhart 12.6%, Cass 12.3%, LaGrange 12.0%, Clinton 11.6%, Daviess 10.8%. Correlation of housing insecurity and frequent mental distress across 92 counties: r = 0.75 (strong positive), 92 scatter points. Trend question: info card plus a St. Joseph comparison. Unmatched question: example chips. Issue page link prefills without sending; navbar icon active on /explore; all navbar items fit at 375 px; five questions added no history entries and one Back returned home; no page errors. Sources are CDC PLACES 2023 (`swc5-untb`).
- **Fix** (branch fix/explore-question-box): the question box grows with its text up to 220 px (then scrolls), so long questions are not cut off on phones; in the stacked phone layout it no longer flexes to a fixed height. Checked at 375 and 1440 px.

## Final polish from the site-wide quality check — 2026-12-09

Branch fix/final-polish, from main at 500401e; one commit per area, not pushed, merged or deployed. Farah approved all ten areas after the read-only quality check of the live site. No backend, migration, data or environment change; the national figures' lastChecked values are untouched.

- **For You signed out:** a preview with a county select (all 92, default All Indiana), topic chips and a Log in / Sign up banner (hidden for signed-in people exploring the preview); issues use the shared [IssueCard](../../src/features/issues/IssueCard.tsx). The old area comparison block was removed.
- **Site basics:** Agora favicon and apple-touch-icon, meta description and theme colour, a title on every page ([useDocumentTitle](../../src/hooks/useDocumentTitle.ts)) and a [404 page](../../src/pages/NotFound.tsx).
- **Issue detail:** area names instead of codes, the source record folded under "Technical details", leftover labels and links removed, a primary "Join the conversation" button to the Conversation page, comment Refresh link and a signed-out "Log in to join the conversation" prompt.
- **My Agora signed out:** a locked card with what you get and Log in / Sign up.
- **External links:** all open in a new tab with `rel="noopener noreferrer"` (a test scans `src/`).
- **Community facts:** heading "Understand your community", county names, years instead of dates, the caveat once, text source links.
- **Consistency:** the hero "Find your area" scrolls to the map; shared topic names; About wording; sentence case; one number format ([numbers.ts](../../src/features/numbers.ts)).
- **Performance:** hero video `preload="metadata"` (a phone-sized encode is wired but not yet made); Explore, Evidence, Development plan, My Agora, Conversation and 404 load lazily. The main bundle went from 929 kB to 762 kB (225 kB gzip).
- **Docs:** README rewritten; todo.md archived as [docs/archive/todo-2026-11-29.md](../../docs/archive/todo-2026-11-29.md); "What we built (December 2026)" on the Development plan.
- **Dead code and polish:** stub auth forms, `public/videos/README.md`, `api.issueCount` and unused CSS removed. Seven of ten lint warnings fixed without behaviour change; three skipped (`usePaged.ts:23`, `AuthContext.tsx:41` and `:60`, core loading/auth logic). The Explore scatter chart has tick values and axis labels, and "Ask the data" is centered.

Checks: `npx tsc -b` passes; `npx oxlint` shows 3 warnings (the skipped ones); `npx vitest run --reporter=default` 29 files / 231 tests pass; `vite build` (to a scratch folder) passes; backend analytics 77/77 and auth 6/6 pass (PGlite). No tracked file under docs/ or dist/ changed by the test runs. Browser (local dev server, stubbed API; signed-out views with dummy non-secret auth settings): home, For You, issue detail, My Agora, Community facts, Explore, Development plan and 404 at 1440×900 and 390×844, no page errors or horizontal overflow.

## Issue page restyle — 2026-12-09

Final polish (PR #25) merged by Farah as a1f3534 on 2026-12-09; Vercel production deploy succeeded.

Branch feat/issue-page-style, from main at a1f3534; not pushed, merged or deployed. Only the issue page each card's "Read more" opens ([IssueDetail.tsx](../../src/pages/IssueDetail.tsx), new [issueDetail.css](../../src/pages/issueDetail.css) scoped to `.issue-page`) and the comment thread used only there ([Comments.tsx](../../src/features/Comments.tsx)) changed.

- Header like the cards: topic band, title, one info row (area links to that county's issues, published date, source and comment counts), description. The "Where this issue applies" box is gone.
- Sticky "Take part" panel from 1024 px (after the facts on phones): Join the conversation, Explore this data, More <topic> issues in <county> (`/issues?area=&topic=`), See what matters in <county> (`/for-you?explore=1&area=&topic=`). Statewide issues get topic-only links.
- Facts as numbered cards in the topic colour, "Load more facts"; equal-height "What you can do" cards; comment dates like "Dec 1, 2026" and a plainer comments intro; skeleton while loading; a missing issue shows "This issue isn't available" with Browse issues.

Checks: `npx tsc -b` passes; `npx oxlint` 3 older warnings; `npx vitest run --reporter=default` 29 files / 238 tests pass; `vite build` (scratch folder) passes. Browser (local dev server, stubbed API) at 1440×900 and 390×844: no page errors or horizontal overflow. Reviewer: all plan items pass; its follow-ups (county from any scope entry, comment count refresh, anchor offset, error heading) are fixed.
