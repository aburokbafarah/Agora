# Agora

Agora is a civic participation web app for Indiana, piloted in St. Joseph County. It helps people **find a community issue → see the public evidence behind it → compare their area with similar places → discuss it and find a local next step.** Every number shown traces back to a specific row in an official public dataset.

**Live site:** https://agora-seven-livid.vercel.app
**Stack:** React 19 + Vite (frontend) · FastAPI (Python API) · PostgreSQL on Supabase (data + Auth) · hosted on Vercel

---

## What the app does

| Page | Path | What you can do |
|---|---|---|
| Home | `/` | Search for a concern, jump to a topic (Housing, Health, Road safety), read how Agora works |
| Community issues | `/issues` | Browse and search published issues by title/description; filter by topic |
| Issue detail | `/issues/:id` | Read the issue, its area and category, every cited fact with its source and provenance; signed-in users comment |
| For you | `/for-you` | Save a focus area (county or census tract) and topics; get ranked recommendations, Community Priority Scores, area comparisons, county crash counts and local next steps |
| Community facts | `/evidence` | Pick any of 20 indicators and any Indiana county or tract; see estimates with uncertainty, period, population and source trace |
| Account | `/account` | Sign up / sign in (email + password), set username and display name |
| Development plan | `/devplan` | Course development plan |

**Signed-out visitors** can read everything. **Signed-in users** can comment (create, edit, delete their own) and save private For You preferences. **Administrators** also see a form on `/issues` to publish a new issue with cited evidence.

### The two advanced functions

1. **Community Priority Score** (`/api/v1/insights`, `/api/v1/me/insights`). For each topic a user follows, compares their area with comparable areas — other tracts in the same county, or the other 91 Indiana counties — using the same source, period, unit and population. Score = `0.70 × mid-rank percentile + 0.30 × share of peers whose 95% interval lies entirely below the area's interval`. Requires ≥5 usable peers. Example: St. Joseph County housing insecurity 12.0% → 81st percentile → score 58.1.
2. **Explained issue ranking** (`/api/v1/for-you`, `/api/v1/me/recommendations`). Scores every published issue: +6 if it matches a followed topic, +3 if it concerns the focus area, a place inside it or the county containing it, +2 if it cites an observation or FARS crash record located in one of those places. Each recommendation states why it matched and shows the supporting facts.

Full method, formulas and worked examples: [docs/final-demo/ADVANCED_ANALYTICS.md](docs/final-demo/ADVANCED_ANALYTICS.md).

---

## Data

All facts are loaded from pinned captures of official sources, with SHA-256 hashes and a row-level trace (`dataset → dataset_version → source_asset → source_record → evidence`).

| Source | What is loaded |
|---|---|
| **CDC PLACES 2025** (tract release `cwsq-ngmh`) | 10,110 modeled 2023 adult estimates with 95% CIs: uninsured 18–64, diabetes, obesity, frequent mental distress, lack of reliable transportation, housing insecurity — 1,685 Indiana tracts |
| **CDC PLACES 2025** (county release `swc5-untb`) | 552 county estimates, same six measures — all 92 counties |
| **ACS 2020–2024 5-year** (Census Bureau) | 23,744 tract estimates with margins of error: population, median household income, median gross rent, rent-burden distribution |
| **FARS 2023 Final** (NHTSA) | 848 Indiana fatal crashes (904 deaths), by county |
| **TIGER/Line 2020** (Census Bureau) | 1,696 tract boundaries; 1 state, 92 counties, 1,696 tracts as geography |
| IRS EO BMF | Acquired and profiled for later provider work; not loaded |

Live database totals: 34,406 observations, 35,254 evidence records, 19,990 source records, 1,789 geographies, 848 crash records, 20 indicators.

Details: [team-handoff/03_DATA_SOURCES/CATALOGUE.md](team-handoff/03_DATA_SOURCES/CATALOGUE.md) · measure definitions: [docs/data/CDC_MEASURES.md](docs/data/CDC_MEASURES.md).

---

## Architecture

```
Browser (React SPA, src/)
   │  /api/v1/*  (same origin)                 Supabase Auth (email + password, PKCE)
   ▼                                                │ issues ES256 JWT
Vercel Python function  api/index.py ──► backend/app.py (FastAPI)
   │  verifies JWT against Supabase JWKS (backend/auth.py)
   │  logs in to Postgres ONLY as restricted role agora_backend
   ▼
PostgreSQL (Supabase) — schemas agora (data) and agora_meta (ledgers)
   • reads through api_* views and SECURITY DEFINER backend_* functions
   • agora_backend has no direct INSERT/UPDATE/DELETE on any civic table
```

- **Security model.** The browser never talks to the database. The API sets the verified user ID as a transaction-local setting; database functions look up the live profile and enforce ownership (comments), administrator status (publishing) and privacy (preferences). Imported evidence is insert-only (triggers reject UPDATE/DELETE).
- **Integrity in the database.** Deferred constraint triggers check that every observation matches its source record, series and geography; that issues are only published from `pending_review` with a category, an area and at least one citation; and that published issues are withheld before any edit.
- **Serverless.** In hosted mode each request opens and closes its own connection (Supabase session pooler, TLS) so idle Vercel instances do not hold connections.

---

## Repository layout

```text
src/                       React app
  App.tsx, Navbar.tsx        routes and navigation
  pages/                     Home, Issues, IssueDetail, Evidence, PersonalizedForYou (For you), ForYou (explore), Account, DevPlan
  features/                  IssueDiscovery, Comments, PublishIssue, ProfileInsights, AreaComparison, NextSteps, CountyCrashes, localActions
  api/client.ts, types.ts    typed API client (refuses to send tokens to untrusted origins)
  auth/                      Supabase Auth client and session context
  components/                hero, get-started panel, auth forms
public/                    favicon; homepage hero video and poster (public/videos/)
backend/                   FastAPI app
  app.py                     routes, validation, error mapping
  auth.py                    Supabase JWT verification
  config.py, db.py           runtime target (local or Supabase pooler) and connections
  queries.py                 evidence/issue/comment SQL
  personalization.py, sql/   ranking, comparison and priority-score SQL
api/index.py               Vercel entry point
db/migrations/             0001–0016 schema migrations (checksum-locked)
db/hosting/                Supabase access overlay (grants for agora_backend)
scripts/data/              acquisition, profiling, curation, county loader
scripts/database/          migrate, load, provision (local and Supabase), checks
scripts/testing/           live smoke test, final-demo harness, reviewer provisioning
tests/                     backend (Python), frontend (Vitest), browser (Playwright)
docs/                      data reports, model, implementation evidence, final-demo docs
team-handoff/              living project handoff (status, decisions, data, design)
todo.md                    current finish list and release checklist
```

---

## API (`/api/v1`)

All responses are JSON with `Cache-Control: no-store`. Lists use keyset pagination (`after`, `limit` → `next`).

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health`, `/ready` | – | Liveness; database and Auth configuration |
| GET | `/indicators`, `/geographies` | – | Indicator catalogue; state/county/tract list |
| GET | `/evidence?geography=&indicator=` | – | Observations for an area (and its tracts) |
| GET | `/evidence/{id}/provenance` | – | Source release, URL, file hash, source key, row |
| GET | `/fars?county=` | – | Fatal crash and death counts for a county |
| GET | `/issues`, `/issues/{id}`, `/issues/{id}/citations` | – | Published issues, search (`q`), category/area filters |
| GET | `/issues/{id}/comments` | optional | Comments (marks your own when signed in) |
| GET | `/for-you?topic=&area=` | – | Explained issue ranking for any topic/area |
| GET | `/insights?area=&topic=` | – | Community Priority Scores for any area |
| GET | `/relates?area=&measure=` | – | Area comparison for one measure |
| GET/PUT | `/me` | user | Read / create your profile |
| GET/PUT | `/me/preferences` | user | Saved focus area and topics |
| GET | `/me/insights`, `/me/recommendations`, `/me/comparison`, `/me/road-safety` | user | Personalized versions of the above |
| POST | `/issues/{id}/comments` | user | Create comment (`Idempotency-Key` header) |
| PATCH / DELETE | `/comments/{id}` | owner | Edit / delete (`If-Match` revision) |
| POST | `/issues` | admin | Publish an issue with 1–5 citations |

---

## Database migrations

Apply in order; each is recorded with its SHA-256 in `agora_meta.schema_migration`.

| # | Purpose |
|---|---|
| 0001 | Core schema: provenance, geography, indicators, observations, crashes, users, issues, categories, citations, comments |
| 0002 | Integrity triggers (source/series/geography checks, immutable imports, admin/profile/publication rules) |
| 0003 | Developer read tools (`trace_fact`, `county_fars`, …) and local reader/loader roles |
| 0004–0008 | Explicit delete rules, geometry status, semantic source keys, non-empty keys, FARS 2023 capture |
| 0009 | Issue publication protocol (draft → pending_review → published → archived) |
| 0010 | Backend runtime: `api_*` views, `backend_*` functions, idempotent comment submission |
| 0011–0012 | Auth subject retirement, comment ownership listing |
| 0013 | Administrator issue publishing (`backend_publish_issue`) |
| 0014 | Private personalization preferences (area + topics) |
| 0015 | CDC county observations |
| 0016 | `api_crash_record` view for ranking; publish function resets constraint mode |

On a fresh Supabase restore, run [db/hosting/supabase_access.sql](db/hosting/supabase_access.sql) to restore `agora_backend` grants, then `scripts/database/provision_supabase_backend.py` to set its login.

---

## Running locally

Requirements: **Node ≥ 20.19** (Vite 8 / Vitest; Node 24 recommended), **Python 3.12**, PostgreSQL client tools.

```sh
npm install
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
```

Create a Git-ignored `.env` (never commit it):

| Variable | Used by | Value |
|---|---|---|
| `AGORA_DATABASE_URL` | backend | Supabase **session pooler** URL logging in as `agora_backend.<project-ref>` |
| `SUPABASE_URL`, `SUPABASE_JWT_ALGORITHM` | backend | Project URL; `ES256` |
| `AGORA_CORS_ORIGINS` | backend | e.g. `http://127.0.0.1:5173` |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | frontend | Project URL; publishable (browser-safe) key |
| `VITE_AUTH_METHOD`, `VITE_AUTH_REDIRECT_URL` | frontend | `email_password`; `http://127.0.0.1:5173/auth/callback` |
| `SUPABASE_SESSION_POOLER_URL` | operator scripts only | Operator connection for migrations/loads — never used by the app |

(Alternatively the backend can target an isolated local cluster via `AGORA_DB_CONFIG`; see `backend/config.example.json`.)

```sh
# terminal 1 — API on :8000
set -a; . ./.env; set +a
.venv/bin/python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000

# terminal 2 — app on :5173 (proxies /api to :8000)
npm run dev
```

Open **http://127.0.0.1:5173** (use `127.0.0.1`, not `localhost`, so the Auth redirect matches).

---

## Testing

```sh
npm test                    # Vitest frontend unit/component tests (70)
npm run typecheck && npm run build && npm run lint
python3 scripts/testing/live_smoke.py --ranking new   # 14 read-only checks against the live site
FINAL_DEMO_TEST_DSN=postgresql://…/agora_final_demo_unit \
  .venv/bin/python -m unittest tests.backend.test_personalization_sql   # ranking/score SQL (disposable DB)
npm run test:browser        # Playwright public-browser checks (needs local app + API)
```

Older backend suites (`tests/backend/run_tests.py`) target the isolated local cluster built by `scripts/database/`.

---

## Deployment and operations

- **Deploy:** merging to `main` triggers a Vercel production deployment (frontend build + `api/index.py` Python function; `vercel.json` routes `/api/*` to the API and everything else to the SPA). Vercel needs the backend and `VITE_*` variables above.
- **Schema changes:** apply new migrations on Supabase **before** merging code that depends on them, and record each in `agora_meta.schema_migration`.
- **Administrators** are designated only by an operator in the database ([backend/OPERATOR_WORKFLOW.md](backend/OPERATOR_WORKFLOW.md)); there is no admin sign-up.
- **Publishing** happens through the admin form (or `agora.backend_publish_issue`); withdrawing an issue is done by an operator setting it to `archived` (nothing is deleted).
- **Loading the CDC county release:** `scripts/data/load_cdc_county.py acquire` then `load <run>`.

---

## Documentation

- [todo.md](todo.md) — current finish list, release checklist and GO / NO GO results
- [team-handoff/](team-handoff/README.md) — current state, changelog, decisions, data catalogue, design, limitations
- [docs/final-demo/](docs/final-demo/) — advanced analytics, release checklist, published issue texts
- [docs/model/](docs/model/) — conceptual model, relational schema, normalization
- [docs/data/](docs/data/) — source inventory, profiling and mapping reports

## Known limitations

- Estimates are modeled survey values for groups of adults, not counts of people, diagnoses or eligibility decisions; periods differ between sources (CDC 2023, ACS 2020–2024, FARS 2023).
- Road safety has county crash counts but no priority score (no comparable prevalence with intervals).
- Area relations use the census hierarchy (tract ⊂ county ⊂ state), not distance or boundaries.
- Local next-step resources are curated for St. Joseph County only.
- A single administrator currently authors, reviews and publishes issues.
