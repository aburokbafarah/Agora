# Ray's Data Analytics Engine contribution

Date: December 5, 2026, America/Indianapolis. Implemented locally in the uploaded Agora snapshot. No commit, push, deployment, Supabase access, schema migration or data import was performed. The ZIP identifies snapshot `caa10d229db7b8fc7f52cb38bcaa766aad84ac07`; it is not a Git checkout. The latest remote code could not be verified, so merge against current main before deploying.

Latest RAY-04: question routes now extend the existing personalization.py service; peer questions and original priority cards share the team's canonical comparison.sql through peer_stats.py. Existing provenance is reused and the duplicate analytics_comparison.sql is removed. **77 backend analytics/integration, 16 cross-language contract, 181 frontend and 6 fixture Auth checks pass**, plus full typecheck/build. [Shared architecture and changes](EXISTING_ENGINE_INTEGRATION.md) · [current verification](ray_integration_verification.json). Existing 6/3/2 and 70/30 formulas/default comparison fields/types remain intact. No new question/chart UI, real hosted-data audit or deployment is claimed.

Historical RAY-03: backend version `curated-descriptive-v2` added human-readable interpretations, result kinds/units/axes and reconciled missingness. Positive insurance-coverage wording is not treated as the uninsured rate. Current ACS is tract-only. The 63-test [verification](ray_completion_verification.json) and older 48-test [verification](ray_verification.json) remain historical; their test populations are not added to current counts. API payload version remains v2; patch implementation revision is v4.

## What is implemented

| Assigned responsibility | Implementation |
|---|---|
| SQL aggregations | Count eligible reporting units, minimum, median, maximum, and population totals with explicit coverage |
| SQL group comparisons | Same-cohort median, absolute gap, midrank percentile, and deterministic highest/lowest rankings |
| Trends over time | SQL reference-window retrieval plus compatibility checks; reports unavailable when multiple suitable periods do not exist |
| Python correlations | Pearson correlation over all eligible same-area observation pairs, with missingness, zero-variance and compatibility checks |
| Plain-language question interpretation | Deterministic supported-language parser producing an inspectable typed plan; unsupported or ambiguous questions request clarification |
| Backend integration | Three new public, no-store API endpoints using the existing restricted database boundary |

Existing recommendation/priority formulas, civic-route behavior, frontend pages, accepted sources, migrations and production data are preserved. The existing personalization service is now explicitly extended; both old/new peer calculations use the same original SQL, whose default four-parameter logic changes only by comments. The only frontend addition is a standalone typed API adapter and tests. This is a curated-data extension, not completion of the entire team's original analytics proposal. Uploads, profiling, subquestions, chart UI, a general chatbot and LLM translation are not implemented here.

## Code map

| File | Purpose |
|---|---|
| [interpret.py](../../backend/analytics/interpret.py) | Supported vocabulary, grammar, county resolution, safety and ambiguity checks |
| [counties.json](../../backend/analytics/counties.json) | The existing 92 Indiana county names/GEOIDs, copied from the frontend county catalogue |
| [engine.py](../../backend/analytics/engine.py) | Validates cohorts and source contexts; returns statistical results, evidence identifiers and limits |
| [analytics_contexts.sql](../../backend/sql/analytics_contexts.sql) | Selects a unique latest loaded reference window or an explicit end year |
| [analytics_summary.sql](../../backend/sql/analytics_summary.sql) | Coverage, duplicate detection and SQL distribution/population aggregates |
| [personalization.py](../../backend/personalization.py) | Existing engine service extended with question capabilities/interpretation/execution; original scoring retained |
| [peer_stats.py](../../backend/peer_stats.py) | Shared comparison query loader; optional parameterized series pin and descriptive numeric aliases |
| [comparison.sql](../../backend/sql/comparison.sql) | Team's original compatible-cohort median/percentile/uncertainty query, shared by old and new callers |
| [analytics_values.sql](../../backend/sql/analytics_values.sql) | Bounded, deterministic ranking with source uncertainty |
| [analytics_pairs.sql](../../backend/sql/analytics_pairs.sql) | Same-geography complete pairs; excludes ambiguous duplicate observations |
| [analytics_trend.sql](../../backend/sql/analytics_trend.sql) | Observed reference windows, not fabricated annual values |
| [app.py](../../backend/app.py) | Strict request model and the three additive routes |
| [db.py](../../backend/db.py) | Optional repeatable-read/read-only transaction mode; existing callers keep their defaults |
| [analytics.ts](../../src/api/analytics.ts) | Types, discriminated results and runtime shape checks over existing ApiClient.request |
| [export_contract.py](../../tests/analytics/export_contract.py) | Synthetic in-memory SQL/FastAPI contract generator, never a live URL or configured DB |
| [client.test.mjs](../../tests/analytics/client.test.mjs) | Standalone Node checks against actual synthetic HTTP payloads |
| [tests/analytics](../../tests/analytics/test_sql_engine.py) | Parser, real embedded SQL, statistical known-answer, HTTP and transaction-mode tests |

## Supported questions

Use one task per question. County names need the word `County`; a selected county/tract GEOID can instead be supplied as `area`. Unknown wording and filters are not silently ignored.

| Question | Interpretation |
|---|---|
| Summarize housing insecurity across Indiana counties | Area distribution, not statewide prevalence |
| Which 5 Indiana counties have the highest housing insecurity? | Highest five available point estimates; tied values ordered by GEOID |
| Compare housing insecurity in St. Joseph County with other Indiana counties | St. Joseph versus the same-series county cohort, including St. Joseph |
| Is housing insecurity correlated with mental health across tracts in St. Joseph County? | Exploratory Pearson r of compatible complete tract pairs |
| What is the total population across tracts in St. Joseph County? | Sum of available non-overlapping tract population estimates; explicitly partial if coverage is incomplete |
| Show the trend in median income in tract 18141000100 | Multiple compatible non-overlapping ACS windows, or an honest unavailable result |
| Summarize housing insecurity across Indiana counties in 2023 | Reference window ending in 2023, not capture/release year |

Supported measures: HOUSINSECU, MHLTH, LACKTRPT, ACCESS2, DIABETES, OBESITY, B01003_001, B19013_001 and B25064_001. Friendly aliases include housing insecurity, mental health, transportation, uninsured, diabetes, obesity, population, median income and median rent. Exact definitions, universes and units come from database metadata, not these short aliases.

ACCESS2 is adults aged 18–64 **without** health insurance. Use `uninsured`, `uninsured rate` or `lack of health insurance`; positive `insured`, `health insurance` or `insurance coverage` wording requires clarification. Reference years need explicit wording such as `in 2023` or `reference year 2023`; `Top 2023` is not silently treated as a year plus default limit. Extra ordinary spaces are normalized; controls are rejected.

The selected `area` is a five-digit Indiana county GEOID or an eleven-digit tract GEOID. A comparison examines that area against its same-grain parent cohort. Other operations on selected counties examine their tracts. A selected tract defines its parent county's tract cohort. Without an area, explicitly request Indiana counties. Mixing counties and tracts, naming two focus areas or conflicting with the selected area is rejected.

CDC supports county and tract observations. **ACS currently supports tracts only** (migration 0015): `Summarize median income across tracts in St. Joseph County` is supported, but `Compare median income in St. Joseph County` is not a published county estimate. No county median is fabricated from tract medians. Current reviewed ACS periods are restricted to 2020–2024, so genuine trends require separately reviewed source periods/migrations. Two-period test success is hypothetical fixture coverage, not a production time series.

## API contract for Farah

| Method | Route | Purpose |
|---|---|---|
| GET | /api/v1/analytics/capabilities | Supported measures, operations, patterns and limits; no database read |
| POST | /api/v1/analytics/interpret | Parse and display the proposed question meaning; no database read |
| POST | /api/v1/analytics/query | Re-parse and execute fixed parameterized SQL in a read-only consistent snapshot |

POST request body:

```json
{
  "question": "Compare housing insecurity with peers",
  "area": "18141"
}
```

`area` is optional. `question` is required, printable, nonblank and at most 500 characters. Extra fields, arbitrary SQL and client-authored plans are not accepted. Invalid request shape returns HTTP 422. Valid questions with unsupported wording return HTTP 200 with `status: "needs_clarification"`, an explanation and examples. A valid plan without sufficient compatible data returns HTTP 200 with `status: "unavailable"`, `code`, `message` and `result: null`. Successful computation returns `status: "ok"`, the plan, result, sources, caveats and (except trends) coverage. Database failures retain the existing sanitized HTTP error handling.

Using the existing frontend client, without adding another HTTP client:

```typescript
const body = {
  question: 'Compare housing insecurity with peers',
  area: '18141',
}
const interpretation = await api.request(
  '/analytics/interpret', { signal }, 'POST', body,
)
// Display the plan for review. Query only after the user confirms the meaning.
const analysis = await api.request(
  '/analytics/query', { signal }, 'POST', body,
)
```

The server does not store interpretation state or enforce a confirmation handshake; that review step is a frontend responsibility. Always branch on `status` before reading `result`. Render `message`, coverage, source reference dates, units/universe and caveats alongside charts. Do not label clarification or missing data as a zero result. Types and an adapter are implemented; actual input/chart UI wiring remains Farah's work. The adapter rejects legacy/incomplete responses, forwards cancellation/errors and does not store credentials or add another HTTP client. Shape checks do not independently prove statistical correctness or replace server validation.

Prefer the typed adapter over raw generic requests:

```typescript
import { analyticsClient } from '../api/analytics'
import { api } from '../api/client'
const analytics = analyticsClient(api)
const proposed = await analytics.interpret(body, signal)
// Render proposed.interpretation when ready; ask the user to confirm its meaning.
const answer = await analytics.query(body, signal)
if (answer.status === 'ok') {
  switch (answer.result.kind) {
    case 'correlation':
      console.log(answer.result.axes, answer.result.r)
      break
    case 'summary':
      console.log(answer.result.minimum, answer.result.median, answer.result.maximum)
      break
    // Handle ranking, comparison, total and trend separately.
  }
} else {
  console.log(answer.message) // Clarification/unavailable is not zero.
}
```

Result shapes:

Every successful result includes `kind` matching `plan.operation`. Ready interpretations and computed/unavailable replies include `interpretation` text. Single-measure successes include canonical source `measure` (code/label/unit/universe); correlation results contain explicit `axes.x`/`axes.y`. Coverage adds `missing_areas = expected - reported` and `excluded_reported_areas = reported - usable`. Correlations also report usable x-without-y and y-without-x counts.

| Operation | Result fields |
|---|---|
| summary | minimum, median, maximum |
| total | sum_of_available_population_estimates, complete_reporting_coverage |
| ranking | items with geoid/value/uncertainty/evidence_id/area_name; tie_policy |
| comparison | selected observation; peer_median; gap_from_area_median; gap_unit; midrank_percentile; below; tied_including_selected; cohort_includes_selected |
| correlation | method, r, paired_areas, points, points_returned, display_limit_only |
| trend | points with dates/value/MOE/evidence_id; absolute_change; unit |

Database numeric values serialize as decimal strings, preserving the existing API convention; calculated r, percentile and gap are JSON numbers. Dates are ISO strings. Convert only for charting, retain source values for display. Correlation returns at most 100 chart points but computes r over all eligible pairs (up to 2,000); `display_limit_only` identifies a limited display, not a sampled estimate. Both full paired evidence-ID lists remain in `sources`.

Each source includes source-context metadata, all contributing evidence IDs and a first-row provenance witness from `agora.trace_fact`. Resolve any individual evidence ID through the existing URL-encoded `/api/v1/evidence/<id>/provenance` endpoint for its exact source row. The first witness is not a substitute for the complete list of contributors.

## Statistical rules

1. Choose a unique observation series within the latest loaded reference window, or an explicitly requested reference end year. Multiple releases for that same window are ambiguous and require resolution, not arbitrary selection. Latest does not mean current conditions.
2. Compare only the same measure/series, reporting geography type, 2020 vintage and immediate parent. Missing, suppressed, censored, duplicate-area and non-finite values are excluded, never turned into zero. Return expected, reported, usable and duplicate-area counts.
3. Median and percentile describe the distribution of reporting areas, not pooled people. Midrank percentile is `100 × (number below + 0.5 × number tied) / usable count`; the selected area is included. At least five usable areas are required for a peer comparison. This minimum is a product safeguard, not proof of inferential reliability.
4. Sum only B01003_001 population counts over non-overlapping units. Never sum percentages, median incomes or median rents. Do not report an unweighted tract mean as county prevalence. Population sums keep missing coverage explicit and have no invented combined MOE.
5. Correlation requires the same release, period, estimate type, universe and confidence level, plus the same geographic cohort. Use unique exact complete pairs, at least five, and reject zero variance. Python's standard-library Pearson implementation computes r; no new production dependency is needed. Report exploratory ecological association, not causation, individual relationships or statistical significance. There is no confounder adjustment, uncertainty propagation, spatial correction or p-value.
6. CDC trends are not approved for this loaded snapshot. An ACS trend needs at least two non-overlapping windows with unchanged indicator identity, universe, stored units, estimate type, geography and confidence level. Same-period repeated releases, overlapping windows, changed definitions/units or missing points are rejected. The existing loaded single ACS window cannot establish a trend. These checks do not authorize loading new data or establish scientific comparability of a future release; review definitions and methods before extending inputs.
7. Rankings use point estimates; overlapping source intervals can prevent a significant difference claim. Equal estimates use GEOID ordering; ties at the requested limit may be omitted.

## Safety and resource boundaries

User text is never interpolated into SQL identifiers, expressions, table names or sort clauses. Only validated plan values reach fixed `%s` parameters. Numeric ranking limits are 1–20. SQL/command syntax, unknown qualifiers, unsupported demographic filters, multi-task requests, invalid totals, causal questions, forecasts, arbitrary uploads and unsupported sources are refused.

The query route uses the existing restricted `agora_backend` connection, public views and provenance function. It explicitly starts `REPEATABLE READ, READ ONLY` before setting the transaction-local subject. The consistent snapshot prevents an import between statements from changing the cohort mid-answer. Existing backend pool/timeouts and sanitized errors remain in force. No new grants, migrations, LLM keys or user data are introduced. Requests over 2,000 input rows/reporting units are refused; no truncated sample is silently used for inference. This is not a new public rate-limiting service or production performance guarantee.

## Verification and reproduction

See [current integration verification](ray_integration_verification.json); [RAY-03](ray_completion_verification.json) and [RAY-01](ray_verification.json) are historical. Tests execute actual PostgreSQL SELECTs on synthetic PGlite 0.3.14 fixtures, not a psycopg TCP/Supabase audit. HTTP uses TestClient plus the SQL adapter; the Database wrapper is separately stub-tested. Fourteen additional integration checks verify original SQL parity, 6/3/2 and 70/30 arithmetic, source citations, series pinning and service dispatch. The frozen original SQL is a test-only oracle, never a second runtime implementation. All 23 pinned backend packages were verified in the same isolated environment; no dependency/lockfile changes.

From the repository root, in a disposable test environment with the existing backend dependencies installed:

```bash
npm install --prefix /tmp/agora-ray-test-deps --ignore-scripts --no-audit --no-fund @electric-sql/pglite@0.3.14
AGORA_TEST_PGLITE_MODULE=/tmp/agora-ray-test-deps/node_modules/@electric-sql/pglite/dist/index.js \
  python3 -m unittest discover -s tests/analytics -v
python3 -m unittest discover -s tests/backend -p test_auth.py -v
```

No configured database is needed. The analytics SQL tests fail explicitly if the test-only PGlite module path is absent; they do not silently skip SQL execution. Test fixtures live only in the embedded in-memory database. Do not run old database/bootstrap suites against production to reproduce these checks.

To reproduce the typed adapter checks after activating a dedicated Python 3.12 backend environment with backend/requirements.txt and installing frontend dependencies from the existing lockfile, choose a fresh temporary directory:

```bash
analytics_check_dir=$(mktemp -d)
./node_modules/.bin/tsc --ignoreConfig --strict --target ES2022 --module ES2022 \
  --moduleResolution bundler --outDir "$analytics_check_dir" src/api/analytics.ts
AGORA_TEST_PGLITE_MODULE=/tmp/agora-ray-test-deps/node_modules/@electric-sql/pglite/dist/index.js \
  python3 tests/analytics/export_contract.py --output "$analytics_check_dir/http_contract.json"
AGORA_TEST_ANALYTICS_CLIENT="$analytics_check_dir/analytics.js" \
  AGORA_TEST_ANALYTICS_CONTRACT="$analytics_check_dir/http_contract.json" \
  node --test tests/analytics/client.test.mjs
npm run typecheck
./node_modules/.bin/vitest run --reporter=default --reporter=json \
  --outputFile="$analytics_check_dir/frontend-results.json"
./node_modules/.bin/vite build --outDir "$analytics_check_dir/build"
```

The contract generator is test-only and never connects to configured databases or public URLs. It refuses to overwrite an existing JSON evidence file. The test trend payload deliberately adds a hypothetical older reference window in the embedded fixture; it does not load or authorize that window in Agora. Browser tests and the old real-PostgreSQL SQL/CRUD harness remain separate pending checks. Existing jsdom media, TestClient/httpx and large build-chunk warnings were retained, not suppressed.

## Team integration and remaining work

| Owner | Next integration step |
|---|---|
| Ray | Review supported questions/statistical caveats; demonstrate one valid summary, comparison and correlation, plus honest unsupported/trend states |
| Farah | Add question input, interpretation review, status/coverage/source displays and chart rendering using these routes; keep this module separate from recommendation scoring |
| Zelalem | Align future profiling/sub-question output with this measure/context contract; uploads and generic schemas need a separately reviewed adapter, not arbitrary SQL |
| Appo | Validate the six SELECT templates and provenance calls through the real restricted runtime, current hosted data and statement timeouts; assess indexing/load without altering accepted migration history |

Before deployment: merge with current main and verify the transferred code on the Mac; confirm current CDC universes/releases and actual tract-only ACS coverage/windows; exercise public-view permissions/timeouts through the real restricted psycopg runtime; and run integrated browser and existing real-PostgreSQL backend suites in the proper isolated harness. Pinned backend tests, full frontend unit regression, typecheck and production build now pass locally. No current live-data audit, actual question/chart UI, team approval, deployment or course-rubric completion is claimed by these tests.

Suggested contribution description, to use only after reviewing this work: “I implemented a constrained plain-language question interpreter and a read-only descriptive statistics layer. SQL handles cohort filtering, distribution summaries, population aggregation, ranking and peer comparisons; Python calculates compatible area-level Pearson correlations and validates trend windows. Results include coverage, source lineage and statistical limitations.” This describes the new module, not authorship of teammates' existing data, design or recommendation code.
