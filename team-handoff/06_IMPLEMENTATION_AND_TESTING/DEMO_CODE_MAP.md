# Demo code map — backend-v2

The HTTP layer, SQL calls and migration SQL are intentionally separate. No ORM hides queries. The frontend now has the callers mapped below; real provider/genuine content setup is still pending. No fixture UI login is enabled.

| Demo concern | Exact file / function | What to inspect |
|---|---|---|
| Server-only configuration | [backend/config.py](../../backend/config.py), `Settings.environment`, `connection` | Variable names, private mode-0600 config, fixed local host/database/login; no secrets in browser |
| Actual DB connection/pool | [backend/db.py](../../backend/db.py), `_connect`, `transaction` | TCP psycopg login `agora_backend`; bounded slots/timeouts; no bootstrap import or SET ROLE |
| SELECT/search/joins | [backend/queries.py](../../backend/queries.py), `evidence`, `issues`, `issue_detail`, `issue_citations`, `comments` | SQL placeholders, deterministic cursor ordering; EXISTS avoids category/scope fanout; lateral provenance join |
| Actual INSERT | [0010 SQL](../../db/migrations/0010_backend_runtime.sql), `backend_create_comment`, `backend_provision` | INSERT Comment/profile and operational idempotency reservation; caller identity derived from subject context |
| Actual UPDATE | Same migration, `backend_change_comment` | Ownership/state/revision check, body update, revision + 1; client cannot choose moderation/timestamps |
| Actual DELETE | Same migration, `backend_change_comment` with `p_delete=true` | Physically removes the owned unreferenced root comment; keeps request reservation so a retry cannot resurrect it |
| Query-to-write function calls | [queries.py](../../backend/queries.py), `create_comment`, `change_comment`, `provision` | Explicit parameterized SELECT of bounded database functions; actual DML is visible in 0010 |
| Commit/rollback | [db.py](../../backend/db.py), `transaction` | psycopg transaction context commits success, rolls back exception; DISCARD ALL resets pooled session state |
| Token verification | [auth.py](../../backend/auth.py), `TokenVerifier.verify`, `_refresh` | Signature/claims and trusted-config JWKS URL, fixed algorithm, bounded cache/rotation handling; never decode alone |
| Subject/ownership enforcement | [app.py](../../backend/app.py), `subject`; [0010](../../db/migrations/0010_backend_runtime.sql), `backend_profile`, `backend_change_comment` | Verified subject is transaction-local; live active profile and actual author must match |
| Review transitions | [0009](../../db/migrations/0009_publication_protocol.sql) | Published edits/child mutations require review, coarse competing-write rejection stays intact |
| Identity removal safety | [0011](../../db/migrations/0011_auth_subject_retirement.sql) | Retire old subject before tombstoning/unlinking, preventing stale-token provisioning |
| API routes → SQL | [app.py](../../backend/app.py), `evidence`, `issues`, `create_comment`, `edit_comment`, `delete_comment`, `provision` | Route validates inputs, authenticates writes, opens transaction, invokes Q function and builds safe JSON |
| New schema change | `db/migrations/<NEW_VERSION>_description.sql`, runner [migrate.py](../../scripts/database/migrate.py) | New migration only; applied checksums must not be edited |
| Evidence verification | [API tests](../../tests/backend/test_api.py), [saved results](../../docs/implementation/backend_test_results.json) | Actual restricted login + ASGI requests, ephemeral signed JWT fixtures, complete cleanup; not live provider tests |

## One request → route → SQL → response

Read-only actual source example:

`GET /api/v1/evidence?geography=18141000100&indicator=DIABETES&limit=1`

1. `app.evidence` validates lengths/page bound and calls `Database.transaction()`.
2. `queries.evidence` runs a SELECT against `agora.api_observation` with `%s` placeholders and separate values. SQL joins Observation → Series → Indicator/Period/UncertaintyMethod and Geography through the migration-defined view. No source update occurs.
3. PostgreSQL authenticates the real backend login, grants only approved view/function access and applies query timeout. One source fact is one result, not repeated per issue category.
4. Response is `{items: [...], next: <cursor-or-null>}` with source value/quality/unit/universe/reference dates/MOE or CI. Exact decimal measurements are JSON strings, not rounded binary floats. Trace the returned evidence_id via its provenance route.

For a genuine comment POST, the route additionally verifies a bearer token, binds the verified subject to this transaction, calls `backend_create_comment`, and returns comment ID/revision/ETag. `Idempotency-Key` prevents duplicate insertion; PATCH/DELETE require the current quoted revision in `If-Match`. Placeholder tokens in practice instructions are not credentials or test Auth bypasses.

The backend credential is trusted to set subject context; the database does not independently verify JWTs. Bootstrap/operator helpers are outside runtime and must never be imported into it. Full request/error/config contracts are in [BACKEND_ACCEPTANCE](../../docs/implementation/BACKEND_ACCEPTANCE.md).

## Focused v2 additions

Authenticated comment listing: app.comments → Q.comments(personalized=True) → [0012 backend_comments](../../db/migrations/0012_comment_ownership.sql), deriving is_owner from the active subject/profile and author UUID. Anonymous listing still uses the public view without flags. app.no_store applies Cache-Control/Pragma/Vary; CORS does not authorize access. auth.verify/_refresh use one per-verifier retry gate and single-flight lock. [Complete runner](../../tests/backend/run_tests.py), [JWKS tests](../../tests/backend/test_auth.py), [clock helper](../../tests/backend/support.py) and original API tests are now packaged with verified source hashes.

## Actual frontend → API → SQL map

| Frontend caller | HTTP route | Python / PostgreSQL operation |
|---|---|---|
| [Evidence](../../src/pages/Evidence.tsx), api.evidence | GET /api/v1/evidence | app.evidence → Q.evidence → api_observation joins |
| EvidenceCard / api.provenance | GET /evidence/{id}/provenance | Q.provenance → trace_fact, SourceRecord/Asset/Version |
| [CountyCrashes](../../src/features/CountyCrashes.tsx), api.fars | GET /fars | Q.crashes → county_fars county/year/capture aggregation only |
| [Issues](../../src/pages/Issues.tsx), api.issues | GET /issues | Q.issues uses published view + EXISTS scope/category filters |
| [IssueDetail](../../src/pages/IssueDetail.tsx), api.issue/citations | GET /issues/{id}, /citations | Q.issue_detail / issue_citations → published scopes/categories + unique citation/lateral trace |
| [AuthContext](../../src/auth/AuthContext.tsx), api.me | GET /me | verified bearer → backend_me → active subject/profile |
| [Account](../../src/pages/Account.tsx), api.provision | PUT /me | backend_provision; SQL INSERT genuine owned profile only |
| [Comments](../../src/features/Comments.tsx), api.comments | GET /issues/{id}/comments | Q.comments → backend_comments is_owner for active bearer; anonymous public view otherwise |
| Comments.create / api.createComment | POST /issues/{id}/comments | backend_create_comment INSERT + request reservation, explicit transaction |
| CommentItem.change / api.changeComment | PATCH or DELETE /comments/{id} | backend_change_comment UPDATE/DELETE under ownership/revision/lifecycle checks |

Central communication: [src/api/client.ts](../../src/api/client.ts); provider Auth only: [src/auth/provider.ts](../../src/auth/provider.ts). Frontend never imports the database credential/tooling. Runtime connection remains [backend/db.py](../../backend/db.py), now with prepare_threshold=None to coexist with DISCARD ALL (actual regression/probe). No SQL/schema changes this frontend stage.

Concrete working public request: React EvidencePage selects county 18141/HOUSINSECU → ApiClient URL parameters and cancellation → Vite /api proxy → app.evidence → Q.evidence + api_observation joins → actual restricted PostgreSQL → decimal strings/NULL/quality/period/uncertainty cards and source trace. Real browser tests cover this path. Comment path is implemented and mock-tested in UI plus actual-login API fixtures; genuine Auth/user/published issue is required before a real UI CRUD demo.

## Real Auth/demo preparation follow-up

`src/features/labels.ts` → `common.tsx` formats quality/estimate labels; `Evidence.tsx` shows full selected indicator. No API/SQL path changed. Exact proposed issue/citations and unassigned administrator: [proposal](../../docs/implementation/LOCAL_HOUSING_DEMO_PROPOSAL.md). Genuine login → backend `/me` → provisioning and approved issue/comment CRUD remain pending real configuration, consent and explicit local administrator/publication approval. Public evidence reads were verified; do not present fixture identities as genuine demo users.


## Plain-language, issue-first interface — 2026-10-31

User authorized usability correction after personally finding the evidence-first interface confusing. Implemented Home concern search → /issues?q=…, visible three-step journey and honest present/planned participation explanation; Issues plain-language search/help/empty state; reordered community issues before community facts in navigation; understandable topic/county/optional small-area labels, source provenance headings, uncertainty/population explanations, full selected topic, readable issue area names and fatal-crash explanation. Exact values, source codes, CI/MOE and technical identifiers remain available. No backend/schema/Auth changes, new civic rows, grants or publication. Current verification: **35 frontend tests + four actual local public-browser tests pass**, production build/typecheck pass (existing >500 kB chunk warning). Sources/results: tests/frontend/home.test.tsx, public.test.tsx, tests/browser/public.spec.ts; docs/implementation/frontend_test_results.json and frontend_browser_results.json. New screenshots in docs/implementation/usability_screenshots; desktop home visually inspected. These tests do not establish comprehension by unfamiliar people; user usability testing and genuine Auth/content/participation remain pending. Previous 44 backend tests are historical, not rerun for this UI-only change. No new package/deployment/commit/push.


## Guided discovery and Stage 3 audit — 2026-10-31

Implemented reusable IssueDiscovery with Housing/Health/Road safety/Browse all navigation and debounced native published-title suggestions via existing bounded public API, six suggestions maximum, cancellation/stale-response isolation and honest empty/failure states. Topic choices are UI configuration, not database Category or fabricated issues. Home/Issues integrated; changed URL topic resets query/pagination. SQL/backend/model unchanged. Actual results: **38 frontend tests, five public local browser checks, 44 restricted-login backend tests pass**, build/typecheck pass; existing chunk-size warning remains. A browser pass during code/HMR editing saw one skip-link focus failure; no permissions/behavior were weakened, and full stable-code rerun passed all five. Added explicit URL reset while reviewing navigation. Saved frontend/backend result JSONs and discovery screenshots; mobile topic screenshot visually inspected. Wider assistive-technology/usability review remains pending.

Direct PDF pages 2–4 review and read-only PostgreSQL audit: **38,091 conservative substantive real rows** across five meaningful relations; no genuine civic rows. See [Stage 3 readiness and rehearsal](../../docs/implementation/STAGE3_READINESS.md) and [current counts](../../docs/implementation/stage3_current_counts.json). Stage 3 requires 15-minute initial demo, real data, project-code insert/search/update/delete and specific advanced plans. Finished engines are Stage 4. Actual original schedule says Monday November 4, 2026 (weekday/date inconsistent); confirm instructor date/slot rather than guessing. Genuine Auth/browser CRUD remains pending project config, consenting existing identity, verified profile then explicit exact administrator/publication approval. Instructor acceptance not claimed. No remote accounts/hosted settings, source changes, grants/publication, package, deployment, commit or push. Prior 31/15/87 groups not rerun.
