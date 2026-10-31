# Backend acceptance — v2 focused correction review

Implemented a small FastAPI/psycopg backend with explicit SQL, public evidence/civic reads, verified-bearer profile provisioning and owned root-comment CRUD. **43 backend tests, 31 existing SQL tests, 15 correction SQL tests and 87 existing regressions pass**. This is local verification, not hosted Supabase verification, production readiness or Stage 3 completion. No frontend, shared database, deployment, real account/admin designation, commit or push changed.

## Baseline, environment and files

Inspected AGENTS/handoff, closure-v1/Stage 3/lifecycle/compatibility contracts, migrations 0001–0009 and existing React/Vite/Vercel configuration. No functioning Auth/backend or Supabase configuration existed; the drawer is UI only. Existing SPA rewrite configuration is unchanged. Asked for the intended public Supabase project URL/algorithm; none was supplied during implementation. Public endpoints work locally; normal authenticated runtime fails closed until configured.

Existing isolated PostgreSQL 18.6 at loopback port 55437 / `agora_stage3_dev` remains the sole DB target. Installed approved dependencies only into `.venv-data`; exact pins in [backend/requirements.txt](../../backend/requirements.txt), referenced by root requirements.txt. Python 3.14.2. No new web/key-server service was started: HTTP requests were exercised through ASGI TestClient against actual TCP database connections. Starlette emits an HTTPX-test-client deprecation warning; tests pass, and no extra dependency was installed just to suppress it.

| Separation | Current files |
|---|---|
| Runtime connection/pool and commit/rollback | [backend/db.py](../../backend/db.py), [config.py](../../backend/config.py) |
| Parameterized SELECT/function calls | [backend/queries.py](../../backend/queries.py) |
| Routes, body/query validation, safe errors/CORS | [backend/app.py](../../backend/app.py) |
| JWT/JWKS verification | [backend/auth.py](../../backend/auth.py) |
| Actual DML/constraints/grants | [0010](../../db/migrations/0010_backend_runtime.sql), [0011](../../db/migrations/0011_auth_subject_retirement.sql), [0012](../../db/migrations/0012_comment_ownership.sql); prior migrations preserved |
| Operator-only login setup and inspection | [provision_backend.py](../../scripts/database/provision_backend.py), [inspect_backend.py](../../scripts/database/inspect_backend.py), existing migrate.py |
| HTTP + real-login tests | [run_tests.py](../../tests/backend/run_tests.py), [test_api.py](../../tests/backend/test_api.py), [test_auth.py](../../tests/backend/test_auth.py), [support.py](../../tests/backend/support.py) |
| Future ASGI hosting adapter | [api/index.py](../../api/index.py); no routing/deployment change executed |

## Request/response contract

Prefix `/api/v1`. Public endpoints do not require a token. Lists use deterministic ascending keyset `after` cursors and `limit` (1–100). Response `{items: [...], next: <key-or-null>}`; default limits 20 or geography 50. No client SQL/sort expression is accepted. Decimal source values/MOEs/CIs are strings to preserve exactness; unavailable/censored numeric values remain NULL with explicit status/threshold. Dates remain reference dates. Root comments only; no replies/report/moderation endpoint. All responses explicitly use Cache-Control: no-store and Pragma: no-cache, with Vary including Authorization and Origin. This deliberately avoids API response caching in this phase; deployed intermediary behavior remains untested.

| Method / path | Behavior |
|---|---|
| GET `/health` | Process liveness only, no server identifiers |
| GET `/ready` | Actual restricted DB SELECT readiness; Auth is labelled configured/unconfigured, not provider-verified; no host/password/project disclosed |
| GET `/indicators` | Twenty reviewed source indicator definitions/units/universes |
| GET `/geographies` | Reporting identities; optional kind/parent filters, no polygons/maps |
| GET `/evidence?geography=...&indicator=...` | Bounded source facts + quality, unit, universe, capture/series, period, uncertainty; county filter includes its tract records without aggregating |
| GET `/evidence/{id}/provenance` | Exact capture/release URL/asset hash/natural row key/ordinal, no raw paths/private audit values |
| GET `/fars?county=18141` | County/capture/year crash and fatality counts without joins multiplying crashes |
| GET `/issues` | Published-only search; q/category/geography filters via EXISTS, preventing fanout |
| GET `/issues/{id}` | Published body, categories/scopes and up to 100 traceable citations; explicit citations_next cursor |
| GET `/issues/{id}/citations` | Paginated citations/provenance; drafts/archives return 404 |
| GET `/issues/{id}/comments` | Anonymous: visible root comments only. Valid bearer + active profile: same rows plus server-derived is_owner; no private profile fields. Invalid supplied credentials are rejected, never downgraded |
| GET `/me` | Verified subject → active own profile, limited fields |
| PUT `/me` | Provision once; canonical ASCII username/display name; existing active profile returned unchanged; cannot grant Admin or choose user_id |
| POST `/issues/{id}/comments` | JSON `{body}`; UUID Idempotency-Key required; verified active author derived server-side, 201/new or 200/replayed with ETag |
| PATCH `/comments/{id}` | JSON `{body}`, quoted integer If-Match required; owner/visibility/issue/account checked, revision increments |
| DELETE `/comments/{id}` | Same ownership/state/precondition checks; physical root-comment deletion, JSON deleted/id response |

POST retries with the same author/key/payload return the existing current visible comment; changed payload or a deleted/withheld submission returns 409. Reservations persist after deletion, preventing resurrection; no blind retry. Missing precondition 428, stale revision 412, ownership/inactive profile 403, hidden/missing content 404, bounded civic-write collision 409/retryable, invalid/forged fields 422, oversized body 413/query 414. Structured `{error:{code,...}}` responses omit SQL, token, private input and stack traces. No unrestricted SQL route exists.

Bodies capped at 16 KiB; comments 1–2,000 nonblank characters; display names 1–80; canonical username `[a-z0-9_]{3,32}` after ASCII trimming/lowercasing, no Unicode folding into ASCII. Query strings capped at 4 KiB; NUL/path/query bounds and per-field/page bounds enforced. Local CORS only localhost/127.0.0.1:5173 by default; explicit production origins are configuration, no wildcard credentialed access. CORS is browser-origin policy, not authentication or authorization; verified tokens/live profiles/ownership govern access. **Bearer header only; cookies are ignored**, so ambient cookie CSRF is not used. XSS/token storage and future frontend sign-in remain separate work.

## Runtime security and Auth trust boundary

`agora_backend` is an actual distinct LOGIN authenticated over local TCP/SCRAM, connection limit 6, NOINHERIT/NOSUPERUSER/NOCREATEDB/NOCREATEROLE/NOREPLICATION/NOBYPASSRLS and no memberships. It owns no schema/database/domain table. It cannot create public schemas/temp objects, access raw/private tables, mutate imported evidence, publish issues, grant Admin, or invoke owner-only helpers. It receives SELECT on bounded public views and EXECUTE on a small function allowlist. SECURITY DEFINER routines are owner-owned with fixed search paths and qualified objects; PUBLIC function execution is revoked, including default privileges. Actual catalogs/grants/ownership/checksums are saved in [security inspection](backend_security_inspection.json).

Server-only credential lives in ignored `.local/backend-runtime.json`, mode 0600 and owned by the OS user; no values are in this report/package. Pool: default two slots (maximum four), bounded checkout/connect timeouts, 2-second statement timeout, 1-second lock timeout, 5-second idle transaction timeout. Runtime has no bootstrap import, SET ROLE or privileged fallback; incorrect password actually fails. Transaction-local subject is set only after token verification and reset via rollback/DISCARD ALL, including failed requests. A holder of the backend credential **can set any subject**: this is a trusted application-tier boundary, not independent JWT verification by PostgreSQL or a browser-facing Supabase role. Owner/OS DDL can still bypass protections. RLS/end-user direct DB access is not claimed.

Token verification uses PyJWT/cryptography, one configured ES256 or RS256 algorithm, cryptographic signature, exact issuer `<SUPABASE_URL>/auth/v1`, exact authenticated audience, required numeric expiry/issued-at, UUID subject, authenticated role and no anonymous session. Missing/malformed/expired/wrong issuer/audience/signature/algorithm are rejected. Keys come only from trusted origin `/auth/v1/.well-known/jwks.json`, never token-controlled URLs; redirects and oversized/duplicate/mismatched key sets fail. Local cache TTL 60 seconds; successful refresh imposes a five-second minimum refresh interval. Failure backoff is 5/10/20/40/60 seconds (capped at 60), measured from completion, under the same per-verifier lock for both expired-cache and missing-kid requests. Concurrent waiters recheck the gate: one refresh flight, not one retry per waiting request. Failure never extends key expiry; missing/expired keys fail closed during backoff. Unexpired known keys remain usable until their original expiry. Injected monotonic clocks exist for tests; normal runtime uses time.monotonic. Backoff/single-flight are process-local, not distributed rate limiting. Upstream caching can extend rotation/revocation visibility; no instant revocation guarantee. HS256/legacy shared secrets are unsupported, with no shared-secret fallback.

This follows official [Supabase JWT guidance](https://supabase.com/docs/guides/auth/jwts) and [signing-key guidance](https://supabase.com/docs/guides/auth/signing-keys), checked during this phase. Backend compares live profile/account state for every authenticated write. Coordinated removal reserves an old subject before unlink so a valid old token cannot create a replacement profile; operator procedure is documented, not executed for real accounts. No password store, fake auth.users or signup-admin permission exists.

## Migrations, review corrections and model differences

0010 adds restricted views/functions/login grants, Comment.revision and workload indexes, plus two restricted operational tables: comment_submission (dedup reservations) and retired_auth_subject (identity-removal replay denial). 0011 enforces old-subject reservation/tombstoning before unlinking and rejects subject reassignment. New 0012 adds only a bounded active-profile comment-listing function with is_owner derived from the real author UUID and transaction-bound verified subject; it grants no raw author/profile table access and changes no table or domain count. Domain count stays **24**; full conceptual recommendation stays **42**; operational metadata count becomes **four**. See [schema/FD addendum](BACKEND_SCHEMA_NOTES.md). All 0001–0011 prior applied bytes/hashes remain unchanged; source selection/bundles/values are unchanged.

Review corrected county identifier browsing/citation pagination, explicit cursor-key selection, ASCII canonicalization and NUL/query bounds. The initial inherited acceptance-report count table had four storage-size rows in its count section; it was corrected from saved actual counts, not data repair. All final tests pass. 0009 review/child guards remain intact. Comment writes acquire the same coarse lock before state reads; conflicting transactions fail rather than claiming scalable concurrency. Runtime cannot publish or edit issue content; genuine operator workflows are in [OPERATOR_WORKFLOW.md](../../backend/OPERATOR_WORKFLOW.md).

## Actual verification and limitations

- **43 backend tests passed (37 API/security + 6 JWKS-clock tests):** ASGI HTTP plus actual restricted PostgreSQL login; ephemeral ES256/RS256 signatures and mocked fixed-origin JWKS. Includes valid/invalid/expired/issuer/audience/algorithm/signature checks, rotation/failure/duplicate keys, inactive/deleted/unmapped profiles, owned CRUD, forged fields/other ownership rejection, public visibility, exact decimals, pagination/parameterization/bounds, idempotency/deletion replay, stale/overlapping writes, rollback, denied source/Admin/private access, role reset/escalation, wrong password and pooled subject isolation. [Exact results](backend_test_results.json), including executed source hashes. Nine added tests cover repeated/throttled JWKS failure/recovery/single-flight/rotation without sleeps, same-name ownership, anonymous versus inactive reads, pooled viewer isolation and no-store/Vary headers.
- **31 existing SQL + 15 correction SQL + 87 regressions passed** after applicable changes; exact ledgers remain [database](database_test_results.json), [corrections](correction_test_results.json), [regressions](regression_results.json). Earlier historical populations are not extra tests.
- [Backend reconciliation](backend_reconciliation.json): every imported typed field matches pinned projection, actual counts unchanged, zero synthetic civic or new operational rows. Temporary committed labelled civic fixtures were needed for independent API-login transactions and removed in cleanup; they are not real activity or substantive evidence. Other SQL suites use rollback-only fixtures. Conservative substantive count stays **38,091**.
- No real Supabase project, live user/session, provider JWKS rotation, actual sign-in/deletion, hosted TLS/pooler/RLS, network HTTP server, frontend caller or deployment was tested. No remote user/admin created. Public reads are usable against current data; genuine issue/comment journey still requires authorized real identities and authored content.
- API list/transaction behavior is tested locally, not production load/availability. Coarse write lock and low pool limits are intentional development bounds. Operational reservation retention/erasure policy, nonanonymous sign-in requirements and team lifecycle choices remain subject to team review.

## Local run and future integration

Existing completed local steps: apply 0010/0011/0012 with `migrate.py`, then operator-only `provision_backend.py` (no secrets printed), then backend/SQL tests. For a fresh machine, first follow the isolated database/pinned-input instructions; do not copy local credential/cluster files.

Configuration variable names only: `AGORA_DB_CONFIG` (absolute private local JSON path), `SUPABASE_URL` (trusted public project origin), `SUPABASE_JWT_ALGORITHM` (ES256 or RS256), `AGORA_CORS_ORIGINS` (explicit origins). [config.example.json](../../backend/config.example.json) contains placeholders. No service-role key is required/accepted. Normal runtime enables only the recognized local target; hosted DB connection/TLS configuration is intentionally not implemented without access/review.

Local commands after authorized environment setup, from repository root:

```sh
.venv-data/bin/python -m pip install -r backend/requirements.txt
.venv-data/bin/python scripts/database/migrate.py
.venv-data/bin/python scripts/database/provision_backend.py
# Set AGORA_DB_CONFIG privately to the existing local credential-file path.
# Set the actual SUPABASE_URL / permitted algorithm when available.
.venv-data/bin/python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

The HTTP-server command is provided, not executed. Tests: `tests/backend/run_tests.py` (canonical complete suite; test_api.py delegates to it), then `scripts/database/test_corrections.py`, `scripts/database/accept_local.py`, `scripts/database/regressions.py`, and read-only `scripts/database/inspect_backend.py`, using the same Python. Tests require private local login configuration and accepted pinned inputs; ZIP alone cannot reproduce data/DB tests. Migration runner/provisioning/inspection are developer tools, **never runtime imports**.

Future Vercel Python/ASGI compatibility is supported by its [official runtime documentation](https://vercel.com/docs/functions/runtimes/python); `api/index.py` is an adapter only. Existing SPA rewrite would need a separately reviewed API routing change, hosted requirements/connection/TLS/secret setup and actual platform testing. No Vercel config/frontend deployment change was made.

Next blockers: actual Supabase origin and signing algorithm/configuration; genuine authorized user/admin/content setup; live provider sign-in/rotation/removal tests; frontend caller integration and real application CRUD/search demo; hosted least-privilege connection/security adaptation; team lifecycle/retention/privacy decisions. Maps/comparisons, opportunities/participation, replies, uploads, private messaging and both advanced engines remain outside this phase. Stop at backend review.

## v1 external-review correction and evidence inventory

The actual original tests/backend/test_api.py existed at correction preflight with 34 test names matching the saved v1 results. v1 packaging omitted the tests directory; the test source was not missing/reconstructed. [Preflight inventory](backend_v1_test_inventory.json) records the observed source hash/names and omission. That hash was observed at this correction, not retroactively attested as the hash at prior execution. The v2 package includes the current actual test source, new JWKS tests, clock helper, complete runner and required local helpers. Newly executed results hash those sources; packaging rejects missing/mismatched sources and verifies every README-referenced test path in the archive. Prior v1 ZIP/index are preserved.

No real provider/account, frontend, shared Supabase or deployment work occurred. All 43 backend tests passed with cleaned temporary fixtures; relevant 31/15/87 checks pass. Source evidence remains 38,091 conservatively counted substantive rows with unchanged imported fields, while civic/operational fixture rows remain zero. This closes the focused corrections locally, not production readiness or hosted cache/Auth acceptance.

## Later frontend integration correction

Actual browser traffic reproduced SQLSTATE 26000 from psycopg cached prepared names after DISCARD ALL. backend/db.py now disables automatic preparation (prepare_threshold=None), preserving parameterized SQL, identity cleanup and all grants/migrations. New actual-login repeated-checkout test brings the complete backend suite to **44 passing tests**. The read-only probe passes 60/60 pool + 30/30 HTTP reads; see FRONTEND_ACCEPTANCE and frontend_pool_integration.json. Current frontend/public browser integration is locally verified; real provider/genuine Auth CRUD still pending. This does not rewrite the historical 43-test backend-v2 review evidence.
