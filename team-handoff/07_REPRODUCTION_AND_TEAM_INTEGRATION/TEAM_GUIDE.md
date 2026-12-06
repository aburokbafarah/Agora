# Safe reproduction and team integration

## Current shared-engine code — RAY-04

Start with [integration code map](../../docs/analytics/EXISTING_ENGINE_INTEGRATION.md) and [current verification](../../docs/analytics/ray_integration_verification.json). Reconcile backend/personalization.py, peer_stats.py, canonical comparison.sql, additive app routes and analytics/engine.py together. The default comparison keeps its four parameter slots and existing types; strict question calls need both marker comments plus the helper, so do not copy only part of this change. The old analytics_comparison.sql is intentionally removed; only our prior addition, not teammate code. Apply a full patch only to an unpatched matching base, or the matching upgrade to an exact prior patch state; always check first and stop on conflict. Existing frontend pages/scoring/grants/migrations/source acceptance remain unchanged. New question/chart UI and actual runtime/data/browser/team/deployment checks remain separate. No force apply, .idea/credential commit, reset or overwrite of teammate work.

## Latest Ray engine continuation — RAY-03

Use [latest guide](../../docs/analytics/RAY_ANALYTICS.md) and [verification](../../docs/analytics/ray_completion_verification.json). Contract version curated-descriptive-v2 now has explicit interpretation/result kinds and a typed src/api/analytics.ts adapter; ACS is tract-only and positive insurance wording requires clarification. Existing pages/scoring/grants/migrations are unchanged. Pinned backend analytics, Node contracts, existing frontend/Auth regression, typecheck/build pass locally. Full and v2-to-v3 transfer variants must not both be applied: first establish whether the previous v2 patch is present, run git apply --check on the matching variant, and stop on any conflict. Do not reset/overwrite teammate files, force-apply, commit .idea/secrets, or assume a patch push deploys the UI. Mac/latest-main applicability, actual runtime/data/grants/timeouts, question/chart integration, PR/team review and deployment remain separate gates, not extra authority granted here.

## Ray analytics integration — 2026-12-05

Start with [RAY_ANALYTICS](../../docs/analytics/RAY_ANALYTICS.md) and [verification](../../docs/analytics/ray_verification.json). This task used an uploaded ZIP snapshot, not a verified current Git checkout. Merge the new backend/analytics directory, six backend/sql/analytics_*.sql files and tests/analytics, and reconcile the small additive app.py/db.py changes against current main. Do not replace teammates' whole files blindly. No new production dependencies, grants, migration or data load are required by this module. Follow the guide to reproduce tests in isolated in-memory SQL, then separately verify actual restricted-runtime permissions/current compatible data/timeouts with existing safe credentials. Farah owns input/chart integration; profiling/upload/subquestions remain separately scoped. No sharing archive, push or deployment was performed or authorized here.

## Review without changing your setup

Read current state and requirements, inspect SQL and saved JSON, then compare the 24-relation subset and backend schema addendum with your existing schema/frontend assumptions. Viewing Markdown/HTML requires no database/account. Do not run migrations to understand them. Do not reset your branch, replace teammate code/tables, run every historical generator, or point these scripts at shared Supabase. The code is uncommitted on the recorded branch, so review exact working-tree files before selecting changes.

Check overlap explicitly: existing user/Auth ownership and username rules, physical app_user naming, issue publication states, scope vs city Location, provider identity and coverage, citation reuse, source capture keys, type/precision/NULL semantics, deleted-content history, API payload naming, active write permissions. Reconcile conflicts as named decisions rather than adding duplicate tables/password stores or silently dropping original features. The original frontend is context, not validated against this SQL yet.

## Inputs and environment, without sharing secrets

Required versions/environment are recorded in acceptance; dependencies are pinned in scripts/data and scripts/database. Do not copy `.venv-data`, `.local`, .env, a password file or database storage. A Census credential is used only for original acquisition and is not a shared handoff input; no reacquisition is requested here. PostgreSQL tooling path currently assumes Homebrew on Apple Silicon; inspect/adapt local tooling under a separately authorized implementation task rather than changing a shared service. A fresh OS/repo path must have its own recognized dedicated target marker, owner-only socket and free port; do not copy a marker from another laptop.

A teammate needs the existing ignored pinned inputs for exact raw-to-curated reproduction; manifests name hashes/relative paths. A moved live URL may no longer match. Request authorized access to matching immutable inputs; do not silently replace them with a latest download. See [data pointers](../data/README.md). The projection alone is insufficient for the current loader's input-pin checks or full 87 regressions.

## Reproduction order — only when separately authorized

1. Review original requirements, model subset and current migration sequence through 0012; inspect migration checksums. Install/start tooling only with appropriate authorization. Current documentation task did none of these.
2. Use a dedicated isolated local target via `scripts/database/local_cluster.py`. Never change unrelated databases or use a shared remote DSN; common.py explicitly refuses arbitrary targets. Existing target initialization is a deliberate guarded action, not a default service command.
3. For full curation, follow [PHASE2_REPRODUCTION](../../docs/data/PHASE2_REPRODUCTION.md) against exact source hashes and new output paths. Preserve existing bundles. For selected projection, use `project_stage3.py --output data/curated/<NEW_DIRECTORY>`; existing directories are refused.
4. Run `migrate.py` for checksum-locked 0001–0012, then `load.py --projection <EXISTING_PINNED_PROJECTION_PATH>`. COPY order is manifest dependency order; publication ledger is last in the atomic transaction. Identical evidence rerun verifies existing content without changing civic state. Conflict fails safely; unsupported extra releases are not incremental ingestion.
5. Actual verification commands: `accept_local.py`, `test_corrections.py`, `regressions.py`, then `verify_corrections.py`. The last verifier also needs the existing v1 review ZIP for historical migration-byte comparison. Do not overwrite saved acceptance ledgers without identifying the new run/environment. All fixture tests must rollback.
6. Inspect bounded read CLI: `read.py evidence --geography <GEOID> --indicator <APPROVED_CODE> --limit 10`, `read.py trace <EVIDENCE_ID>`, `read.py fars --county <COUNTY_GEOID>`. Python scripts use explicit SQL and parameters, not an ORM. These are developer tools, not final user-facing endpoints.

All script paths above are repository-relative. Exact existing commands and local target details are in [acceptance](../../docs/implementation/LOCAL_DATABASE_ACCEPTANCE.md). **Do not reuse developer bootstrap plus SET ROLE for a backend**. The local backend now uses a separate restricted connection, verified subject mapping and transaction/precondition policy; hosted adaptation is pending. Private local runtime credentials exist only in ignored mode-0600 configuration; never copy/share them.

## Decide what to merge, amend or defer

Use a reviewed diff/isolated branch or worktree at your discretion; preserve other work and accepted data. Select migrations/tooling/docs only after reconciling schema ownership and current frontend assumptions. Never edit already-applied migration bytes: new corrections get new migrations. Do not blindly run these against Supabase; ordinary PostgreSQL has no auth.users, and the managed adapter/RLS/session lifecycle remains unimplemented. Hosted adaptation needs separate authorization and tests.

The backend phase is now locally implemented and reviewed: follow BACKEND_ACCEPTANCE for separate restricted-login setup and tests. The next integration task requires its own authorization. This handoff is support for development, **not a new upload/external-review gate**. Team policy questions should be surfaced at the affected implementation boundary; already selected PostgreSQL is not reopened without contrary evidence. Record actual decisions and test results in the living files after the next completed stage.

## Backend reproduction addendum

Read [BACKEND_ACCEPTANCE](../../docs/implementation/BACKEND_ACCEPTANCE.md). Operator-only provision_backend.py creates a dedicated private local login, then runtime imports only backend/config/db/auth/queries/app, never bootstrap common.py. API tests require accepted inputs and this actual login; they temporarily commit labelled fixtures for independent connections and clean every fixture afterward. Real Supabase config remains missing, so no normal-runtime test-token bypass exists. ASGI adapter is prepared; existing SPA routing is unchanged and hosted TLS/pooler deployment remains untested.

Backend v2 canonical suite: `tests/backend/run_tests.py`, including the original API test source and six virtual-clock JWKS tests; saved results pin exact source hashes. The new technical ZIP has an explicit test-source inventory/member check; no whole-handoff/data export was made.

## Frontend local integration

Use FRONTEND_ACCEPTANCE commands/config template. Defaults proxy /api from loopback Vite 5173 to backend 8000; no private database credentials enter VITE_* variables. Actual Supabase origin/browser-safe key/method/redirect and backend algorithm must be supplied together; no service-role browser key. Run npm typecheck/test/build, browser tests with local services, and inspect saved distinctions between real public reads and mocked Auth flows. No deploy/shared rewrite changes were made. Runtime auto-prepares are disabled because DISCARD ALL invalidates them; the correction has an actual-login repeated-checkout regression.
