# Real Auth / local demo preparation — partial, blocked on access and approval

Recorded 2026-10-30 local (test timestamps 2026-10-31 UTC). This is not acceptance of a completed genuine authenticated journey. No deployment, remote account, hosted setting, administrator grant or issue publication occurred.

## Implemented and locally verified

`src/features/labels.ts` and `common.tsx` display internal `exact` as **Source point estimate**, explicitly explaining measurement uncertainty. Friendly ACS and modeled crude prevalence labels retain original `acs5_estimate`/`CrdPrv` codes. `src/pages/Evidence.tsx`/`workspace.css` show the full selected indicator outside the dropdown. Source values, codes, uncertainty, periods and caveats remain visible.

[Verification ledger](real_auth_e2e_verification.json): **33 frontend tests**, **44 backend tests**, **three actual public-browser tests**, typecheck and production build pass. Frontend/provider tests use isolated mocks. Backend tests use actual restricted PostgreSQL login plus signed fixture identities and clean up synthetic civic rows. Public Playwright exercises actual Vite → backend → PostgreSQL; it is not an authenticated Supabase E2E test. Six [public screenshots](real_auth_public_screenshots/) were captured; desktop overview and mobile evidence images were visually inspected. No personal account or token appears in these public screenshots, so no image redaction was needed. Existing ~749 kB JS chunk warning remains. Prior SQL 31/15/regression 87 groups are historical saved evidence, not rerun here.

Commands: `npm test`, `npm run typecheck`, `npm run build`, `AGORA_SCREENSHOT_DIR=docs/implementation/real_auth_public_screenshots npm run test:browser`, `.venv-data/bin/python tests/backend/run_tests.py`. Browser tests need local frontend/backend/PostgreSQL; backend tests need the existing isolated database and private local operator configuration. The ZIP alone has no datasets, environment or running database.

## Exact proposal, not published content

[Housing proposal](LOCAL_HOUSING_DEMO_PROPOSAL.md) and [machine-readable draft](local_housing_demo_proposal.json) contain the exact title/body/category/scope/citations, caveats and proposed genuine demo-comment exercise. Intended administrator remains **UNASSIGNED**; no real identity has been supplied or inferred from login. [Actual read verification](real_auth_proposal_verification.json) confirms the cited CDC 24.7% (95% CI 21.6–28.2) and ACS $1,268 (90% MOE ±$611) facts and source traces. They concern different universes/periods in tract 18141000100; no county aggregate, current-2026 claim or derived ratio is asserted. Scope and draft require explicit approval along with the identified genuine administrator before privileges/publication.

## Single blocker list and next authorized sequence

1. Supply intended Supabase URL, browser-safe publishable/anon key, enabled sign-in method, approved local callback and backend ES256/RS256 configuration. These values were absent when inspected. Never supply a service-role key for browser Auth.
2. Identify a genuine consenting existing account; credentials are entered privately, not recorded in reports. Remote account creation/hosted Auth changes require separate explicit authorization only if needed. No fixture login exists in normal runtime.
3. Identify the verified local administrator profile/subject and explicitly approve local designation and the exact proposed issue before publication through the reviewed workflow. Login alone grants no administrator authority.

After access/approval: privately sign in, verify real subject/profile/provisioning, refresh/logout/account switching and invalid/inactive session behavior; publish only the approved draft locally; exercise genuine labelled comment create → refresh → revision edit → delete and logout state clearing. A second genuine account needs separate consent/authorization; real cross-owner browser testing remains pending, with existing isolated automated coverage retained.

## Boundaries and evidence

Actual readiness reports database ready / Auth unconfigured. No real Supabase sign-in, refresh, callbacks, profile provisioning, expired-session behavior, genuine comment persistence/CRUD or two-account browser flow has been exercised. Provider key rotation, recovery and identity removal were not performed. Hosted routing/deployment/security remain untested. No Auth behavior was weakened to work around missing access.

No SQL migration or source-data transformation changed. Migrations 0001–0012 match backend-v2 review bytes; source count remains conservatively 38,091, with immutable projection manifest pinned in the verification ledger. Existing backend tests verify imported content and clean fixtures; no genuine civic content was added. No shared database, commit or push. Current changes are uncommitted on the existing task branch.

## Saved review inputs

Tests: `tests/frontend/presentation.test.tsx`, `public.test.tsx`, other frontend helpers/tests, `tests/browser/public.spec.ts`, `tests/backend/test_api.py`/`test_auth.py`/runner/support. Results: `frontend_test_results.json`, `frontend_browser_results.json`, `backend_test_results.json`, `backend_reconciliation.json`, `real_auth_proposal_verification.json`, `real_auth_e2e_verification.json`. These distinguish fixture verification from actual public reads and pending genuine Auth; no missing live evidence is reconstructed.
