# Current state — 2026-10-30 local, frontend review boundary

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
