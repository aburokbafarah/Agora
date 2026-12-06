# Ray analytics integrated with the existing engine

December 5, 2026, America/Indianapolis. Local implementation in uploaded snapshot caa10d2; not applied to the user's Mac, committed, pushed or deployed.

## Shared structure

The project keeps its original React / ApiClient / FastAPI / functional Python services / explicit SQL / restricted PostgreSQL architecture. No new service framework, ORM, database or external AI dependency is introduced.

```mermaid
flowchart TD
  A["FastAPI routes"] --> B["personalization.py service"]
  B --> C["Question interpretation and statistics"]
  B --> D["Existing comparison function"]
  C --> D
  D --> E["Shared comparison.sql via peer_stats.py"]
```

| Caller | Actual service path |
|---|---|
| Existing For You recommendations | Original rank_topics() -> ranking.sql and recommendation_sources.sql |
| Existing priority cards | Original insights() -> comparison() -> peer_stats.comparison_row() -> comparison.sql |
| Existing /relates and /me/comparison | comparison() -> same shared comparison SQL and original response wrapper |
| Question capabilities/interpretation | question_capabilities() / interpret_question() on the existing personalization service |
| Question execution | answer_question() -> analytics engine; a peer question calls existing comparison() with an explicit source series |
| Source tracing | Both comparison and question sources reuse queries.provenance() |

## What changed

- Extended backend/personalization.py with the three question-service functions. FastAPI routes call that service instead of importing the standalone question engine directly.
- Added backend/peer_stats.py, which loads the team's existing backend/sql/comparison.sql. Both old insights and new peer questions use it.
- Kept the default canonical query's four placeholders, chosen-release ordering, cohort criteria, original fields and double-precision peer_median type. The only changes to its default SQL text are two comments serving as optional integration markers.
- For a validated question context, the helper adds a fixed `AND o.series_id=%s` fragment and binds the series value. This makes an explicit older-year request use that source series instead of falling back to the latest observation.
- The strict question path excludes non-finite inputs defensively and adds numeric descriptive_peer_median/descriptive_gap aliases. The aliases preserve the question API's decimal-string contract without changing the legacy API's peer_median type.
- Removed backend/sql/analytics_comparison.sql, which was introduced by the earlier patch. There is now one runtime implementation of peer median/percentile/cohort calculations. The removed file can be recovered from the previous v2/v3 patch if needed; no original teammate file was deleted.
- Reused the existing queries.provenance() function instead of duplicating its SQL in the new engine.

All optional fragments are fixed source strings. The question text and series identifier are not interpolated SQL. No per-session/global series setting is used, so one pinned question cannot change the next legacy request.

## What is preserved

Issue ranking remains `6 × topic match + 3 × related-area match + 2 × local-evidence match`. Priority remains `round(0.70 × area percentile + 0.30 × interval separation, 1)`. The existing two priority measures, road-safety handling, citation checks and minimum-peer behavior remain intact. Original ranking/source SQL, public query/Auth modules, HTTP client, existing frontend pages/cards, package/lock files, all 16 applied migrations and accepted source data are unchanged.

No current database data or accounts were modified. Question payloads remain curated-descriptive-v2; patch version v4 names this implementation revision, not a new API version.

## Verification

See [exact current results](ray_integration_verification.json).

- 77 backend analytics/integration checks pass, including 14 new original-engine regressions.
- Legacy comparison output is checked against a frozen copy of the original SQL across ties, missing/suppressed/duplicate values, issue citation scope and incompatible units/population/period/vintage.
- The current default SQL and the frozen oracle both match the uploaded original after removing comments/formatting. The frozen copy is test-only, never a runtime query.
- Known priority scores remain 76.5 for the fixture housing case and 94.2 for mental health; 6/3/2 recommendation weights, uncited exclusion, crash citations and county-to-tract recommendations remain verified.
- Explicit-year selection is verified independently from the latest default, including no effect on a subsequent legacy request.
- Existing four-parameter direct SQL execution remains valid. Malicious-looking series text remains a bound value.
- Both HTTP comparison paths agree on the same eligible data. New question routes demonstrably pass through the existing personalization service.
- Re-exported real synthetic SQL/FastAPI payloads pass 16 TypeScript contract checks. All 181 frontend tests, 6 fixture Auth checks, full typecheck, Python compilation and production build pass.

These are synthetic in-memory PostgreSQL / mocked frontend/provider checks. The old guarded real-PostgreSQL harness was not bypassed or claimed as run. Real restricted psycopg login, hosted grants/current data/query timing, new question/chart UI, actual browser acceptance and team review/deployment remain pending. Real trends still require separately reviewed additional periods; no historical observations are invented.

## Files to review in IntelliJ

Review backend/personalization.py, backend/peer_stats.py, backend/sql/comparison.sql, backend/analytics/engine.py and the additive backend/app.py routes first. Then inspect tests/analytics/test_existing_engine.py and the test-only fixtures/legacy_comparison.sql. Keep .idea/ and credentials out of commits. Apply only the patch matching your current baseline, run git apply --check first and stop on conflicts; do not overwrite teammate changes or apply multiple full patches.
