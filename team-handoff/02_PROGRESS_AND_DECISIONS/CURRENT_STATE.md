# Current local contribution — 2026-12-05, Ray analytics

RAY-04 now implements the requested shared-engine integration: app routes call existing personalization question-service functions; analytics peer comparison calls existing comparison() with a bound series; peer_stats.py loads canonical comparison.sql for both callers; queries.provenance() is reused. Our separate analytics_comparison.sql is deleted (recoverable in old patches). Legacy default SQL is identical to uploaded original after comments/formatting, retains four placeholders/default median type; original 6/3/2 recommendation and 70/30 priority formulas remain unchanged. **77/77 backend checks (14 new integration), 16/16 fresh HTTP/TypeScript contracts, 181/181 frontend tests and 6/6 fixture Auth tests pass**, full typecheck/compile/build pass. [Exact evidence](../../docs/analytics/ray_integration_verification.json) and [shared architecture](../../docs/analytics/EXISTING_ENGINE_INTEGRATION.md). Earlier “not shared yet” review is superseded for computation/service/provenance only, not new question/chart UI. Real restricted psycopg/hosted contexts/grants/timeouts, Mac transfer/PR and actual browser/team/deployment acceptance remain open. No remote writes, migration, dependency or source-data changes.

Existing-engine architecture review: user's direction is to build on teammates' code. Confirmed original personalization.py (ranking/comparison/insights), queries.py, auth.py, ranking/comparison/recommendation_sources SQL, ApiClient and For You cards remain byte-identical to the uploaded ZIP. Existing design is React/ApiClient -> FastAPI -> functional Python service + parameterized SQL -> restricted psycopg/public PostgreSQL views. Original algorithms are 6/3/2 issue matching and 70/30 percentile/interval-separation priority. Ray's analytics currently reuses transport/runtime/views/provenance but has separate descriptive comparison SQL; shared comparison implementation and actual dashboard integration are not yet complete. Preserve old endpoint/formula semantics when consolidating; no runtime code or tests changed in this inspection.

RAY-03 engine continuation: fixed insurance-direction ambiguity and explicit year syntax, aligned examples/fixtures with the actual tract-only ACS contract, added review text/result kinds/canonical measure units/axes/reconciled coverage, and supplied a typed adapter over the existing HTTP client. Actual current verification: **63/63 backend analytics, 16/16 cross-language contracts, 181/181 frontend tests, 6/6 existing fixture Auth tests pass**. Full typecheck, production build, targeted adapter lint and Python compile pass. All 23 pinned backend packages verified; no requirement/lockfile changes. [Current detailed evidence](../../docs/analytics/ray_completion_verification.json). Existing pages/scoring, accepted sources and all migrations remain unchanged. Real restricted psycopg/grants/data/timeouts, question/chart UI/browser acceptance, Mac transfer, team review and deployment remain open. Earlier 48-test table/transfer notes below describe prior boundaries and are superseded only by this local subset.

Transfer preparation follow-up: user requested guided GitHub upload through IntelliJ and supplied a screenshot showing remote `https://github.com/aburokbafarah/Agora.git`, branch `ray/analytics-engine`, and only untracked `.idea/`. These are screenshot observations, not direct access to the Mac. Preparing a reviewed 29-file Git patch for the requested code transfer; no datasets, environments, credentials, migration edits or IDE settings. Candidate patch application/postimage/reverse checks pass against the uploaded snapshot. The Mac's HEAD, patch applicability, tests, commit, push, PR and deployment remain unverified. Earlier “no export” statements describe the implementation stage before this transfer request.

Deployment comparison follow-up, 2026-12-05: user requested whether all uploaded code is implemented on the live site. Credential-free GET checks against https://agora-seven-livid.vercel.app returned JSON HTTP 200 for health, ready (database ready/auth configured), indicators (20), housing For You (5 items), county housing relates (non-null result) and county FARS (one summary). GET /api/v1/analytics/capabilities returned JSON 404. These observations establish sampled public endpoint availability and absence of the new analytics capabilities route, not exact deployment-commit parity, complete feature correctness or authenticated workflows. Production Git source SHA remains unverified; no remote writes or deployment occurred.

User authorized implementing Ray's statistics layer and plain-language question interpretation. Work is local to uploaded ZIP snapshot `caa10d229db7b8fc7f52cb38bcaa766aad84ac07`; no Git checkout/branch or latest remote main was verified. No Supabase access, commit, push, deployment, import or schema change occurred.

| Area | Current contribution and verification |
|---|---|
| Interpretation | Bounded question-to-plan parser for nine curated measures; rejects ambiguity, invalid rollups, unsupported qualifiers, causal claims and commands |
| SQL statistics | Six parameterized SELECT templates for contexts, distribution/population aggregate, ranking, peers, same-area pairs and reference windows |
| Python statistics | Complete-pair Pearson r; compatibility/zero-variance checks; conservative trend-window validation |
| API | GET capabilities; POST interpret; POST query in repeatable-read/read-only mode; legacy transaction defaults unchanged |
| Tests | 48/48 analytics checks on synthetic in-memory PostgreSQL/HTTP; 6/6 existing fixture Auth checks. [Environment and limits](../../docs/analytics/ray_verification.json) |
| Preservation | All 16 migrations match uploaded ZIP byte-for-byte; accepted inputs, recommendation code and frontend unchanged |
| Remaining | Merge with latest main; pinned dependencies; real runtime grants/current data/timeouts; Farah UI; uploads/profiling/subquestions; integrated regression/browser checks and deployment |

[Code map, semantics, API examples and integration steps](../../docs/analytics/RAY_ANALYTICS.md). D31 records scope and authority. Fixture success does not establish hosted correctness or full advanced-engine/course completion. Earlier statuses below are historical milestones, not newly reverified counts or deployment claims.

# Historical state — 2026-10-30 local, frontend review boundary

**Stop: local frontend integrated and tested; no deployment.** Branch data/phase1-acquisition-profiling, HEAD 4852dde3ae38d892d917064253461458e513e657. All implementation is uncommitted working-tree material; no merge/team approval/deployment is implied. Browser timestamps use UTC (some runs are 2026-10-31 UTC, still October 30 locally).

| Area | Current state / evidence |
|---|---|
| Sources/model/database | Accepted inputs unchanged; 42 proposed / 24 implemented domain relations + four operational tables; migrations 0001–0012 unchanged during frontend phase |
| Source counts | 33,854 observations, 1,789 Geography, 1,696 Boundary, 20 Indicator, 848 CrashRecord; conservative substantive 38,091. Exact source fields preserved, no test fixtures remain |
| Frontend public | Existing visual identity retained; real evidence/definitions/uncertainty/provenance, county FARS counts, published issue search/detail/citations, real empty states |
| Frontend Auth/private | SDK password/confirmation/recovery/session/refresh/logout and /me provisioning implemented; server-derived ownership, idempotency/revision-aware root-comment CRUD; **isolated mocks only** while real configuration/content is missing |
| Runtime correction | Browser found SQLSTATE 26000 from prepared names after DISCARD ALL. prepare_threshold=None fixes it without SQL/schema/grant changes; 60/60 pooled + 30/30 HTTP reads pass |
| Tests this stage | **30 frontend unit/component + three actual local-browser + 44 actual-login backend tests pass**. Prior 31/15/87 SQL/correction/regression ledgers remain saved historical evidence, not rerun this stage |
| Build/audit | Typecheck/build pass; Vite/source-map compatible security patches, npm audit zero; eight non-failing React lint warnings and a ~749 kB main JS chunk warning remain visible |
| Visual inspection | Six desktop/mobile screenshots captured; actual images inspected at 1365×900 and 390×844; keyboard/mobile public smoke passes, not a full accessibility audit |
| Genuine civic state | No real or fixture accounts/Admin/issues/categories/comments/compatibility approvals left; no synthetic production content added. Published issue view honestly empty |
| Hosted / course | Real Supabase config/session/provider tests, genuine authenticated UI/demo, hosted routing/security/performance/deployment and both advanced engines remain incomplete. Neither Stage 3 nor production readiness claimed |

Read [FRONTEND_ACCEPTANCE](../../docs/implementation/FRONTEND_ACCEPTANCE.md), [checks](../../docs/implementation/frontend_verification.json), [pool correction](../../docs/implementation/frontend_pool_integration.json), [backend reconciliation](../../docs/implementation/backend_reconciliation.json) and [demo map](../06_IMPLEMENTATION_AND_TESTING/DEMO_CODE_MAP.md).

Local review servers: frontend http://127.0.0.1:5173 and backend http://127.0.0.1:8000, loopback only. No shared Supabase changes, real account/admin designation, deployment, commit or push. No dataset export/whole-handoff snapshot; only the explicitly requested sanitized frontend technical review package under docs/implementation/packages. Maps/comparisons/opportunities/participation/messaging/uploads/advanced engines remain outside this phase. No upload/external-review gate is added before the next separately authorized task.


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

Branch feat/homepage-hero-navbar (not merged, not pushed, not deployed). [navbar.css](../../navbar.css) keeps the same rgb(26, 23, 20) with white text, at lower opacity: 0.3 over the hero and 0.72 in the solid state. The Get started panel is unchanged.

Actual checks: build, typecheck and oxlint exit 0; 63 frontend tests pass (10 files). Screenshots taken at 1440 and 390px against Vite with no backend. Computed white-text contrast in the solid state is 7.52:1 on the page background and 7.08:1 on white. Over the hero, the lowest contrast sampled behind the bar was 12.86:1 (hero.mp4 sampled every 0.5s, 10 frames, 1440x900 crop only). A brighter replacement video could fall as low as 1.95:1 on pure white, against 2.93:1 before this change. Not run: tests/browser/public.spec.ts (needs the local backend and PostgreSQL).
## Administrator designated; housing issue published on Supabase — 2026-11-03

With explicit approval from the profile owner (Zelalem, username `zola`, active, Auth-linked), one operator transaction on hosted Supabase: designated that profile as active administrator; created category `housing` / Housing; created issue `housing-tract-18141000100` with the exact title, description and citation rationales from [LOCAL_HOUSING_DEMO_PROPOSAL](../../docs/implementation/LOCAL_HOUSING_DEMO_PROPOSAL.md) (description split into its two paragraphs), content_origin administrator_curated; local_issue status open; explicit scope geo:2020:tract:18141000100 reviewed by the same administrator; citations HOUSINSECU (24.7%, CI 21.6–28.2) and B25064_001 ($1,268, MOE ±611), both values re-verified on Supabase beforehand; draft → pending_review → published 2026-11-03 15:44:10 UTC. The same SQL was first dry-run on a throwaway local PostgreSQL 17 restore with a stand-in profile. Verified: 1 active admin; /api/v1/issues lists the issue; citations endpoint returns 2. Sole administrator, author and reviewer are the same person: team should review whether another member should also review or hold admin. Genuine browser comment create/edit/delete is next. No commit/push/deployment.


## Administrator issue publishing in the web app — 2026-11-03

Requested by Zelalem. New migration [0013_admin_issue_publishing.sql](../../db/migrations/0013_admin_issue_publishing.sql): `backend_me()` now also returns `is_admin` (active_admin); new SECURITY DEFINER `agora.backend_publish_issue(title, description, category_id, category_name, geoid, citations jsonb)` requires the live active administrator, validates fields (title ≤200, description ≤4000, 1–5 citations, rationale ≤500), resolves an Indiana county/tract by GEOID, creates the category on first use, then follows the 0009 protocol (draft, local_issue open, explicit scope reviewed by the same admin, category, citations, pending_review, published) and runs `SET CONSTRAINTS ALL IMMEDIATE` so deferred 0002/0009 checks fire as the definer; at commit they would run as agora_backend and fail with permission denied (found in testing). Execute granted only to agora_backend; agora_backend still has no civic table DML. This adds an admin write HTTP endpoint, which OPERATOR_WORKFLOW described as absent in the prior phase; administrator designation itself remains operator-only.

Backend: `POST /api/v1/issues` (strict IssueBody; GEOID pattern ^18\d{3}(\d{6})?$). Frontend: [PublishIssue.tsx](../../src/features/PublishIssue.tsx) on the Issues page for `is_admin` profiles only (topics Housing/Health/Road safety); Evidence page shows fact IDs to administrators for citing.

Actual checks: on a throwaway local PostgreSQL 17 restore, admin publishes to county and tract scopes (new `health` category created); non-admin, anonymous, unknown GEOID, unknown evidence, empty citations and duplicate evidence rejected; HTTP route via FastAPI TestClient against that database with a stub verifier: me is_admin true/false, publish 201 and read-back, non-admin 403, no token 401, bad GEOID/empty citations/extra field 422. Frontend: `npm run build` passes; vitest 38/38 pass (results written to scratch, saved docs/implementation/frontend_test_results.json left unchanged). No new automated tests were added. 0013 applied to Supabase 2026-11-03 by Zelalem, recorded in agora_meta.schema_migration with its SHA-256; agora_backend has execute, anon does not. No issue published through the new endpoint on Supabase yet. Apply 0013 before deploying this backend. No commit/push/deployment.

**Update 2026-11-04 (Vercel):** API live on agora-seven-livid.vercel.app; parallel requests hit agora_backend's connection limit (503). Hosted mode now closes connections per request (backend/db.py, uncommitted); role limit to be 12. Redeploy and re-probe needed.


## Homepage branch synced with main — 2026-11-05

Merged origin/main (a7beb20, administrator issue publishing) into feat/homepage-hero-navbar. Only team-handoff files conflicted; both sides' entries were kept, so the homepage entries appear above the 2026-11-03 administrator entries. Actual checks on the merged code: build, typecheck and oxlint exit 0; 63 frontend tests pass (10 files). Backend tests and tests/browser/public.spec.ts were not run. The redesign is not yet on main or deployed.


## Final-release audit; test issue archived on Supabase — 2026-11-29

Branch finish/final-release from main @ 1b95ebb (PRs #5–#7 merged; #6 and #7 merged by their author without GitHub review; Vercel production deploys 6889ed9 and 1b95ebb succeeded). Read-only live probes: health/ready 200 (authentication configured); `/api/v1/for-you` and `/api/v1/insights` respond. Community Priority Score returns results for tracts (18141000100 housing 80.7 / health 71.7; 18141000200 housing 73.5 / health 51.5, 82 comparable tracts) but "No compatible observation" for counties 18141 and 18003, although 0014 accepts a county focus area; road safety is never scored. The four demo profiles in docs/final-demo/ADVANCED_ANALYTICS.md are local synthetic records only; no hosted reviewer accounts exist. Signed-in live For You was not exercised.

Production correction, approved by Zelalem: archived leftover form-test issue `test-0-5ecb34f8` ("Test 0", one citation, one `zola` comment "test comment 1"), which was public and ranked second in For You. Dry run with ROLLBACK, then one operator transaction: publication_state published → archived, SET CONSTRAINTS ALL IMMEDIATE. Nothing deleted; publisher/published_at kept as 0009 requires. Live afterwards: issue list returns only housing-tract-18141000100; the test issue and its comments 404; For You and insights otherwise unchanged. No schema, migration, code or grant change; no tests run. Remaining work is tracked in [todo.md](../../docs/archive/todo-2026-11-29.md). No commit/push/deployment.


## County comparisons: CDC county release loaded on Supabase — 2026-11-29/30

Requested by Zelalem (choose "make county comparisons work" over restricting focus areas to tracts). Cause of empty county insights: no county-level observations existed (all CDC/ACS data tract-only) and 0002 allowed only tract observations, while the For You picker defaults to "Whole county". Added [0015_cdc_county_observations.sql](../../db/migrations/0015_cdc_county_observations.sql) (CDC-only: county observations allowed; a CDC series may reuse the 2025 indicator definitions captured with the tract release; ACS unchanged; imports stay insert-only) and [load_cdc_county.py](../../scripts/data/load_cdc_county.py) (acquire → manifest; load in one transaction, verifying hashes, counts and every stored value; reruns verify only). Captured CDC `swc5-untb` (run 20261130T010821886138Z-cdc-county, 552 rows). Wording fix in [ProfileInsights.tsx](../../src/features/ProfileInsights.tsx) (score explanation no longer says "tract" for counties).

Actual checks before production: throwaway PostgreSQL 17 restore of a fresh pg_dump of Supabase agora/agora_meta (session scratchpad): 0015 applied; load and rerun verified; five invalid inserts rejected (ACS on county, CDC key/geography mismatch, CDC on state, ACS series in CDC version, update of imported row); local FastAPI returned county insights and unchanged tract insights. Frontend under Node 24.22.3: 70/70 vitest, typecheck, build pass; lint existing warnings only (system Node 20.18 cannot run vitest: ERR_REQUIRE_ESM). Not run: tests/backend/test_personalization_sql.py and test_account_preferences.py (require Appo's final-demo harness), the older 44 backend tests, browser tests.

Production, approved by Zelalem: 0015 applied on Supabase 2026-11-30 01:29 UTC and recorded in agora_meta.schema_migration (sha256 6ae934d7c6c3a97aedf4218d12313df0ca18fd9e9610d60fb9da00452ae00990); load verified 1 dataset_version, 5 source_asset, 552 source_record/evidence/observation, 6 series; import_release `cdc-county-v1`. Supabase totals now 34,406 observations, 35,254 evidence, 19,990 source records. Live anonymous /api/v1/insights: St. Joseph 18141 housing 58.1 / mental health 54.4, Allen 18003 51.6 / 19.4, 18097 80.2 / 33.4 (vs 92 counties); tracts unchanged. No backend redeploy needed; the wording fix deploys only when merged. Signed-in For You with a saved county not yet exercised. Noted: 0014 is recorded only in supabase_migrations, not agora_meta.schema_migration; db/hosting/supabase_access.sql lacks 0013/0014 grants. No commit/push/deployment.


## Four real issues published on Supabase — 2026-11-29

Requested and approved by Zelalem so issue ranking has real content. Text and citations: [ISSUES_2026-11-29.json](../../docs/final-demo/ISSUES_2026-11-29.json), drafted from verified Supabase values and the reviewed [CDC measure definitions](../../docs/data/CDC_MEASURES.md). Published through `agora.backend_publish_issue` (the admin form's function and checks) as administrator `zola`, one operator transaction per issue after per-issue dry runs: frequent mental distress in tract 18141000200 (health; tract 20.8%, county 18.6%); adults 18–64 without health insurance in tract 18141002200 (health; 29.9%, county 9.0%); fatal crashes in St. Joseph County 2023 (road_safety; county 18141; three two-death FARS records of 28 crashes / 31 deaths); housing insecurity in Marion County (housing; county 18097; 14.2%, highest of 92 with Lake 14.1% overlapping; lack of transportation 9.5%). New categories `health` and `road_safety`. Live: 5 published issues; For You puts the matching issue first for each tested topic/area. Author, scope reviewer and publisher are the same administrator, as before.

Found: a combined dry run of several publishes in one transaction fails because 0013's `SET CONSTRAINTS ALL IMMEDIATE` persists for the transaction (not reachable via HTTP, one publish per request). Ranking gaps: county-scoped issues do not area-match tract focus areas, and evidence_match ignores crash records. Both tracked in [todo.md](../../docs/archive/todo-2026-11-29.md). No schema/code change; no commit/push/deployment.


## Ranking and publish fixes — code ready, 0016 not yet on Supabase — 2026-11-29

Requested by Zelalem. Issue ranking now treats a "related place" as the focus area, the areas directly inside it and the area directly containing it, so county-scoped issues reach tract focus areas; cited FARS crash records now earn evidence_match ([ranking.sql](../../backend/sql/ranking.sql), [recommendation_sources.sql](../../backend/sql/recommendation_sources.sql); rule documented in [ADVANCED_ANALYTICS](../../docs/final-demo/ADVANCED_ANALYTICS.md)). New [migration 0016](../../db/migrations/0016_ranking_crash_view_and_publish_reset.sql): read-only view `agora.api_crash_record` (SELECT to agora_backend only; revoked from PUBLIC/anon/authenticated/service_role) and `backend_publish_issue` starting with `SET CONSTRAINTS ALL DEFERRED` so several publishes per transaction work (every deferrable constraint is INITIALLY DEFERRED, checked on Supabase). UI match explanations reworded in ForYou.tsx / PersonalizedForYou.tsx (and the browser spec string). [supabase_access.sql](../../db/hosting/supabase_access.sql) now also grants the 0013/0014/0016 runtime objects.

Actual checks: personalization SQL suite 11/11 (9 existing + 2 new) on scratch PostgreSQL 17, using a copy of the test file without the harness data-directory assertion; frontend 70/70, typecheck, build (Node 24.22.3); browser spec not run. On a local Supabase copy: 0016 applied, four publishes in one transaction succeeded, overlay rerun gives agora_backend the grants and anon none, local FastAPI ranks the St. Joseph road-safety issue 11 for tract 18141000100 with a crash record first. **Not applied to Supabase**: the operator migration was blocked by the session's permission classifier pending Zelalem's approval. 0016 must be applied before the new ranking code deploys (ranking.sql reads api_crash_record). No commit/push/deployment.

**Update 2026-11-29:** 0016 applied on Supabase after Zelalem's approval and recorded in agora_meta.schema_migration (sha256 00a2aa3adfca4ab9e9bf7c99c9692c7f6372c773bb931f521428e43e337d7a6a). Verified: agora_backend SELECT on api_crash_record (848 rows) and EXECUTE on backend_publish_issue; anon/authenticated neither. Live ready/issues/for-you/insights 200 with the currently deployed code. New ranking deploys on merge.


## Release check prepared — 2026-11-29

Added [live_smoke.py](../../scripts/testing/live_smoke.py), a read-only, credential-free smoke test of the deployed site (health/ready/no-store, indicators, counties, tract and county evidence with provenance, FARS, the five published issues, archived test issue hidden, search, priority scores, For You ranking old/new, anonymous refusal of private/write routes, SPA routes). Actual run against production 1b95ebb with `--ranking old`: 14/14 pass. GO / NO GO sign-off sheet is section 4 of [todo.md](../../docs/archive/todo-2026-11-29.md). finish/final-release is not committed or merged; origin/main unchanged at 1b95ebb with no open PRs.


## Homepage topic cards — 2026-12-02 local

Uncommitted on frontend/home-redesign (HEAD 561fc71). The homepage discovery section is now three number-led cards (Housing, Health, Road safety). Each card links to its topic's issue search, and a compact search row sits underneath.

How the figures load:
- Housing and Health use `api.evidence(..., limit 100)` and keep only the county row (geoid 18141); the API also returns that county's tracts.
- Road safety uses `api.fars` and takes the latest crash year.
- Issue counts use the new `api.issueCount(category)`.

If a figure fails to load or doesn't exist, its card shows a plain description instead, never an error. Motion runs only when the user hasn't asked for reduced motion. The county is set once, in `FIGURE_AREA` in [TopicCards.tsx](../../src/features/TopicCards.tsx).

Evidence: tsc, oxlint and vitest (87/87) pass locally. Not deployed.

## Homepage US map — 2026-12-02 local

frontend/us-map (uncommitted, from 199092b) adds the "Find your community" map and an area card for Indiana counties, using only existing public endpoints plus `/me/preferences` for saving.

ZIP and location lookups run in the browser:
- ZIPs use the static Census 2020 ZCTA file in `src/data/`.
- Location uses the us-atlas county shapes.

The lock covers discussion activity and saving, not data. Comment counts are shown only to signed-in users, and names and comment text are never shown in this section. Not deployed.
