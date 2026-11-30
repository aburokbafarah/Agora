# Agora — finish list

Working branch: `finish/final-release` (from `main` @ `1b95ebb`, after PRs #5–#7).
Live site: https://agora-seven-livid.vercel.app
Started: 2026-11-29. Original team target (Nov 28) has passed.

Legend: **[You]** needs your keys, accounts or decision · **[Claude]** can be done here once approved · **[Team]** Zola/Farah/Appo

## Status found on 2026-11-29

- PR #6 (personalized insights, migration 0014) and PR #7 merged to `main` by their author with no GitHub review; both deployed to Vercel production (`6889ed9`, `1b95ebb`).
- Live: health/ready OK, `/for-you` page and new `/api/v1/for-you`, `/api/v1/insights` routes respond.
- Community Priority Score works for tracts (e.g. 18141000100 housing 80.7, health 71.7; 18141000200 housing 73.5, health 51.5) but returns nothing for counties (18141, 18003). Road safety is never scored.
- Issue ranking is only 3 yes/no checks (topic +6, area +3, evidence +2) over 2 public issues, one of which is the leftover "Test 0".
- The four demo profiles in `docs/final-demo/ADVANCED_ANALYTICS.md` exist only in a local test DB with no passwords. No hosted reviewer accounts exist yet.
- Team handoff on `main` has no entry for PRs #5–#7 or migration 0014.

## 1. Clean up production

- [x] Archive the "Test 0" issue (`test-0-5ecb34f8`) on Supabase — it is public and shows up in For You. **[Claude, approved 2026-11-29]**
- [x] Re-check live issue list, For You and insights after the cleanup. **[Claude]**

## 2. Fix the advanced functions

- [x] Decide on counties → **make county comparisons work** (decided 2026-11-29). **[You]**
- [x] Cause found: no county-level observations were ever loaded (all CDC/ACS data is tract-only), and 0002 triggers only allowed tract observations.
- [x] Captured official CDC PLACES 2025 **county** release (`swc5-untb`): 552 rows = 92 counties × 6 measures, 2023, CrdPrv with 95% CI. Manifest `data/manifests/20261130T010821886138Z-cdc-county.json`; raw files in Git-ignored `data/raw/`. **[Claude]**
- [x] Wrote migration `db/migrations/0015_cdc_county_observations.sql` (CDC-only: allow county observations and reuse of the 2025 indicator definitions; ACS stays tract-only) and loader `scripts/data/load_cdc_county.py` (`acquire` / `load <run>`, single transaction, idempotent, verifies hashes, counts and every stored value). **[Claude]**
- [x] Tested on a throwaway local copy of Supabase (PostgreSQL 17): 0015 applied; load + rerun verified (1 version, 5 assets, 552 records/evidence/observations, 6 series); 5 bad inserts rejected (ACS on county, CDC key mismatch, CDC on state, ACS series in CDC version, update of imported row); real backend returns county insights (St. Joseph 18141: housing 58.1, health 54.4 vs 92 counties; Allen 18003: housing 51.6, health 19.4); tract results unchanged (18141000100: 80.7 / 71.7). **[Claude]**
- [x] Fixed For You score wording ("this tract’s" → "your area’s", explains tract vs county comparison) in `src/features/ProfileInsights.tsx`. Frontend: 70/70 tests, typecheck and build pass (Node 24.22.3 via mise; system Node 20.18 is too old for vitest). Lint: existing warnings only. **[Claude]**
- [x] **Applied to Supabase** (approved 2026-11-29): 0015 + ledger row, then `load_cdc_county.py load 20261130T010821886138Z-cdc-county` — verified 1 version, 5 assets, 552 records/evidence/observations, 6 series, all values match the capture. **[Claude]**
- [x] Live re-probe (anonymous `/api/v1/insights`): St. Joseph 18141 housing 58.1 / health 54.4; Allen 18003 51.6 / 19.4; 18097 (Marion) 80.2 / 33.4 — all vs 92 counties. Tracts unchanged (18141000100 80.7 / 71.7; 18141000200 73.5 / 51.5). No redeploy needed. **[Claude]**
- [ ] Signed-in check of For You with "Whole county" saved (needs an account — do with section 3). **[You or Claude]**
- [ ] Merge the wording fix in `src/features/ProfileInsights.tsx` (not deployed until merged to `main`). **[You]**
- [x] Published 4 real issues on Supabase (approved 2026-11-29), text and citations in `docs/final-demo/ISSUES_2026-11-29.json`, through `agora.backend_publish_issue` as admin `zola` (same function and checks as the admin form), each dry-run first. Live site now lists 5 issues across 3 categories (new: `health`, `road_safety`): **[Claude]**
  - Frequent mental distress, Census Tract 2.00 (18141000200) — health, 2 citations (tract 20.8%, county 18.6%)
  - Adults without health insurance, Census Tract 22.00 (18141002200) — health, 2 citations (tract 29.9%, county 9.0%)
  - Fatal crashes in St. Joseph County in 2023 — road safety, county 18141, 3 FARS crash records (28 crashes / 31 deaths)
  - Housing insecurity in Marion County — housing, county 18097, 2 citations (14.2% housing insecurity, 9.5% lack of transportation)
- [x] Live For You check: each topic/area pair now puts its matching issue first (score 11, or 9 for road safety), with partial matches next. **[Claude]**
- [x] Ranking gaps fixed in code: (a) county-scoped issues now area-match users whose focus area is a tract in that county ("related place" = area, areas inside it, area containing it); (b) cited FARS crash records now earn `evidence_match`. Files: `backend/sql/ranking.sql`, `backend/sql/recommendation_sources.sql`, new view `agora.api_crash_record` in migration `0016_ranking_crash_view_and_publish_reset.sql`, UI wording in `src/pages/ForYou.tsx` and `src/pages/PersonalizedForYou.tsx`, rule documented in `docs/final-demo/ADVANCED_ANALYTICS.md`. **[Claude]**
- [x] Tests: personalization SQL suite 11/11 (9 original + 2 new: county-wide crash issue reaches tract users; crash outside area earns nothing), run on scratch PostgreSQL 17 with a copy of the test file minus Appo's data-directory guard. Frontend 70/70, typecheck, build pass (browser spec string updated, not run). Real backend on local Supabase copy: St. Joseph road-safety issue scores 11 for tract 18141000100 with a crash record as first witness. **[Claude]**
- [x] **Applied 0016 on Supabase** (approved 2026-11-29): ledger sha256 `00a2aa3a…7a6a`; `agora_backend` can read `api_crash_record` (848 rows) and execute the publish function; `anon`/`authenticated` cannot. Live site unaffected (ready, issues, for-you, insights all 200). **[Claude]**
- [ ] Then merge `finish/final-release` → Vercel deploys the new ranking; re-probe `/api/v1/for-you`. **[You merge; Claude verifies]**
- [ ] Optional: feed the priority score into issue ranking so it is more than three yes/no checks. **[Claude]**
- [x] Quirk in 0013 fixed in migration 0016: `backend_publish_issue` now starts with `SET CONSTRAINTS ALL DEFERRED` (all deferrable constraints in agora/agora_meta are INITIALLY DEFERRED, verified on Supabase), so several publishes in one transaction work. Verified locally: 4 publishes in one transaction succeeded. Goes live with 0016. **[Claude]**
- [ ] Run frontend, backend and browser tests on latest `main`. Frontend 70/70 done (see above). Not run yet: `tests/backend/test_personalization_sql.py` and `test_account_preferences.py` need Appo's harness (`scripts/testing/final_demo_local.py`, cluster at `/private/tmp/agora-final-demo-pg`, socket 55449); the older 44 backend tests need Appo's `.local` cluster; browser tests. **[Claude]**

### Housekeeping found along the way

- [ ] Migration 0014 was recorded only in Supabase's own `supabase_migrations.schema_migrations` (version `20261122182601`), not in `agora_meta.schema_migration` like 0001–0013. Add the 0014 ledger row (with its SHA-256) so `migrate.py` stays consistent. **[Claude, needs OK]**
- [x] `db/hosting/supabase_access.sql` now also grants 0013 (`backend_publish_issue`), 0014 (`backend_preferences`, `backend_save_preferences`) and 0016 (`api_crash_record`) to `agora_backend`. Rerun on the local copy: grants present, `anon` has none. Not rerun on Supabase (not needed; grants already exist there). **[Claude]**

## 3. Professor test accounts

- [ ] Four email addresses you control (e.g. `you+agora1@…` … `+agora4`). **[You]**
- [ ] Supabase Auth admin key and publishable key, provided privately as env vars — never in chat or the repo. **[You]**
- [ ] Run `scripts/testing/provision_hosted_reviewers.mjs`; credentials go to Git-ignored `.local/`. **[Claude or You]**
- [ ] On the live site, sign in as each account, save its For You preferences, confirm insights are correct and survive reload. Use scoring tracts (18141000100, 18141000200). **[You or Claude in browser]**

## 4. Release check

### 4a. Before merge (done 2026-11-29)

- [x] `origin/main` still at `1b95ebb`, no open PRs → `finish/final-release` merges cleanly. **[Claude]**
- [x] Supabase already has everything the new code needs: 0015 (county data) and 0016 (`api_crash_record`, publish fix) applied and recorded. **[Claude]**
- [x] Local checks on the branch: frontend 70/70, typecheck, build; personalization SQL suite 11/11. **[Claude]**
- [x] New read-only smoke test `scripts/testing/live_smoke.py` (public pages + API, no credentials). Baseline on current production with `--ranking old`: **14/14 pass**. **[Claude]**

### 4b. Merge and deploy

- [ ] Commit everything on `finish/final-release`, open a PR to `main`, have one teammate review, merge. **[You]**
- [ ] Confirm Vercel production deployment for the merge commit succeeded (`gh api repos/:owner/:repo/deployments`). **[Claude]**
- [ ] Run `python3 scripts/testing/live_smoke.py --ranking new` → expect 14/14 (road safety @ tract 18141000100 scores 11 with a crash record first). **[Claude]**
- [ ] If anything fails: redeploy the previous Vercel production deployment (`1b95ebb`). 0015/0016 can stay — the old code ignores them. **[You]**

### 4c. GO / NO GO walkthrough on the live site (signed in) — **[Zola or Farah]**

Desktop and phone width. Mark each ✅ / ❌ with a note.

- [ ] Home: hero loads, concern search goes to `/issues?q=…`, topic shortcuts work.
- [ ] Issues: 5 issues listed; search "marion" finds the Marion issue; each issue page shows description, area, citations with "source" links.
- [ ] Evidence: pick St. Joseph County + housing insecurity → county 12.0% and tract values with intervals; provenance opens.
- [ ] Sign up / sign in / sign out / password reset email (Supabase Auth); profile setup on first sign-in.
- [ ] Comments on an issue: create, edit, delete your own; cannot edit someone else's; reload keeps changes.
- [ ] For You: save interests + **Whole county** (St. Joseph) → priority scores appear (housing 58.1, mental health 54.4); switch to tract 1.00 → 80.7 / 71.7; recommendations list the matching issue first; preferences survive reload.
- [ ] Admin (as `zola`): publish form visible only to admins; a non-admin account does not see it. (Optional: publish then archive a test issue — tell Claude to archive it.)
- [ ] Road safety card shows St. Joseph 2023 crash counts (28 crashes, 31 deaths).
- [ ] Nothing broken or confusing on a phone-width screen.
- [ ] **Decision:** GO / NO GO, by whom, date.

## 5. Course deliverables

- [ ] Final report: ER + relational schema, provenance, both advanced functions (algorithm + examples), multi-table searches, CRUD, testing, limitations, contributor attribution. Share the four logins privately, not in the repo. **[Team; Claude can draft]**
- [ ] Two-minute product video of the final release. **[Team]**
- [ ] Update `team-handoff/` with PRs #5–#7, migration 0014 and current state. **[Claude]**

## Log

- 2026-11-29 — Created `finish/final-release` from `main` @ `1b95ebb`. Old `feature/next-work` (no commits, based on `hosting/supabase-vercel`) left in place.
- 2026-11-29 — Archived `test-0-5ecb34f8` ("Test 0", desc "Desc", 1 citation, 1 comment "test comment 1" by `zola`) on Supabase. Dry run with ROLLBACK first, then one transaction as operator: `UPDATE agora.issue SET publication_state='archived' WHERE issue_id='test-0-5ecb34f8' AND publication_state='published'` + `SET CONSTRAINTS ALL IMMEDIATE`. Nothing deleted; publisher/published_at kept per 0009 rules. Undo if ever needed: set it to `pending_review`, then republish as an admin.
- 2026-11-29 — Live re-check: issue list now shows only `housing-tract-18141000100`; `/issues/test-0-5ecb34f8` and its comments return 404; For You (housing, 18141000100) returns only the real issue (score 11); insights for 18141000100 unchanged (housing 80.7, health 71.7).
- 2026-11-29 — County comparisons: captured CDC county release (run `20261130T010821886138Z-cdc-county`, data page SHA-256 `48484c0b…fc54b`), wrote 0015 (SHA-256 `6ae934d7c6c3a97aedf4218d12313df0ca18fd9e9610d60fb9da00452ae00990`) and loader, verified everything on a throwaway local copy (`pg_dump` of agora/agora_meta from Supabase into the session scratchpad). Nothing written to Supabase yet.
- 2026-11-30 01:29 UTC — Applied 0015 on Supabase (ledger sha256 `6ae934d7…0990`) and loaded run `20261130T010821886138Z-cdc-county` (import_release `cdc-county-v1`). Supabase totals now: 34,406 observations, 35,254 evidence, 19,990 source records. Live county insights confirmed.
- 2026-11-29 — Published 4 issues on Supabase as `zola` (one transaction each; a first combined dry run exposed the 0013 SET CONSTRAINTS quirk, then per-issue dry runs passed with no changes). IDs: `frequent-mental-distress-in-census-tract-2-00-st-joseph-coun-c7f8c103`, `adults-without-health-insurance-in-census-tract-22-00-st-jos-3636741d`, `fatal-crashes-in-st-joseph-county-in-2023-d98a52e3`, `housing-insecurity-in-marion-county-1638ca23`. New categories `health`, `road_safety`. Same admin is author, scope reviewer and publisher (as with the first housing issue).
- 2026-11-29 — Ranking + publish fixes written and verified locally (see section 2). Migration 0016 SHA-256 `00a2aa3adfca4ab9e9bf7c99c9692c7f6372c773bb931f521428e43e337d7a6a`. Applying it on Supabase was blocked by the permission classifier. To apply from the repo root (operator URL from `.env`, never printed):

  ```sh
  set -a; . ./.env; set +a
  D=$(shasum -a 256 db/migrations/0016_ranking_crash_view_and_publish_reset.sql | cut -d' ' -f1)
  psql "$SUPABASE_SESSION_POOLER_URL" -X -v ON_ERROR_STOP=1 -1 \
    -f db/migrations/0016_ranking_crash_view_and_publish_reset.sql \
    -c "INSERT INTO agora_meta.schema_migration(version,sha256) VALUES('0016_ranking_crash_view_and_publish_reset.sql','$D')"
  ```
- 2026-11-29 — Applied 0016 on Supabase after approval; grants verified; live endpoints 200. New ranking code goes live when `finish/final-release` is merged.
- 2026-11-29 — Section 4 prep: added `scripts/testing/live_smoke.py`; baseline on production (`1b95ebb`, old ranking) 14/14 pass. Waiting for merge of `finish/final-release`.
