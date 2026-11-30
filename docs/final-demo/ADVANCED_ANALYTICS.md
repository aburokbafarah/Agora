# Community priority analytics

Open the [local submission preview](http://127.0.0.1:5179/for-you?submission=1). Choose the same-area housing and mental health profiles to isolate the preference change, then choose Neighborhood organizer to see ranked interests side by side.

| Stored username | Profile | Focus area | Saved interests |
|---|---|---|---|
| demo_housing_north | Housing advocate | 18141000100 | Housing |
| demo_health_north | Mental health volunteer | 18141000100 | Mental health |
| demo_cross_topic | Neighborhood organizer | 18141000200 | Housing and mental health |
| demo_road_housing | Safe streets advocate | 18141000200 | Road safety and housing |

These four synthetic records and their preferences are seeded in local PostgreSQL by `scripts/testing/final_demo_local.py seed-demo`. The loopback test server lists their saved preferences to the submission picker. The picker requires no credentials. These identities have no Supabase passwords. Hosted sign-in for reviewer accounts will require separately approved provider provisioning.

## Algorithm

For each selected topic with a supported CDC measure, find comparable observations with the same source series, period, place type, geographic parent, boundary vintage, unit, and population. Exclude suppressed and duplicate observations. Use at least five eligible observations. Compute the point-estimate percentile as `100 × (below + 0.5 × tied) / N`. Use the original compatible observations to calculate the median.

Among other areas in that group with the same confidence level and both interval bounds, compute `S = 100 × count(peer upper bound < selected lower bound) / interval peer count`. Require at least five of these peers and a valid selected interval. Agora’s priority score is `round(0.70 × percentile + 0.30 × S, 1)`. The 70/30 split is an explicit product choice. It makes the observed position the main input and gives additional weight to directional separation. Sort by score, then topic ID for ties. The score describes relative area burden, serves as a starting point for exploration, and has no clinical or individual interpretation. Interval separation is descriptive. Road safety has a separate county crash count in the signed-in dashboard because comparable prevalence and intervals are unavailable for this score.

CDC cautions against relying on point estimates alone in small-area comparisons. NIST explains the connection between order statistics, percentiles, and the median. [CDC PLACES guidance](https://www.cdc.gov/places/faqs/index.html) · [NIST percentiles](https://www.itl.nist.gov/div898/handbook/prc/section2/prc262.htm)

## Database and application

The existing private preference table has one row per active profile. Existing signup, profile provisioning, and preference saving feed the authenticated `/api/v1/me/insights` route. The request derives the account from the verified bearer token. PostgreSQL computes peer counts, coverage and median from the public views. Python applies the explicit formula and React renders ranked cards with a score bar, prevalence, percentile, source interval, peer separation count, and original source. The anonymous preview uses the same engine with explicit synthetic inputs. The local-only picker and seed are in the disposable test harness and no new migration is required.

## Verified in the local preview

Housing advocate scored 80.7 on housing. Neighborhood organizer scored 73.5 on housing and 51.5 on mental health. Chromium exercised all four persisted profiles, checked the order, and checked for overflow at 390px. The real signed-token API test provisions new profiles through the normal application endpoint, saves different preferences, and verifies personalized analytics, formula arithmetic, anonymous rejection, and parity with explicit preview inputs. The signed test uses fixture JWKS. Browser signup using the live provider remains pending.



## Reading a personalized insight

Each card explains the interest and focus area that put the result in the user's dashboard, translates prevalence into estimated adults per 100, shows the percentage-point gap from the peer median, and gives a high-to-low peer position by prevalence. With N comparable areas, B estimates below the focus area, and T equal estimates, the tied positions run from N−B−T+1 to N−B. This peer position describes the focus area. The topic's priority position describes the user's scored interests.

The takeaway follows the sign of the peer-median gap. Each card can offer a verified county-and-topic action, independent of score, because a community estimate cannot establish individual eligibility. When a local listing is unavailable, the card links to the broader action section.

Verified example for the Neighborhood organizer. Housing was first among two scored interests. Its tract estimate was 20.7%, 9.9 percentage points above the peer median, and ranked 19 of 82 areas. The card linked to REAL Services energy assistance. The local 390px Chromium check, build, 70 frontend tests, and signed-account PostgreSQL/API regression passed.

## Issue ranking (For You recommendations)

`backend/sql/ranking.sql` scores every published issue that has at least one traceable citation, using three yes/no features with weights from `backend/personalization.py` (`WEIGHTS`):

| Feature | Points | True when |
|---|---|---|
| Topic match | 6 | the issue belongs to a category the user follows (`housing`, `health`, `road_safety`) |
| Area match | 3 | the issue's reporting scope is a *related place* |
| Evidence match | 2 | the issue cites an exact CDC/ACS observation, or a FARS crash record, located in a related place |

A **related place** is the focus area itself, the areas directly inside it (a county's tracts) and the area directly containing it (a tract's county). Containment comes from `api_geography.parent_geography_id`; no distance or boundary geometry is used. Results sort by score, then issue ID. `backend/sql/recommendation_sources.sql` returns up to five cited facts per issue, putting a fact that earned the evidence feature first.

Changed 2026-11-29: previously only the focus area and the areas inside it counted, and only observations counted as evidence, so a county-wide road-safety issue citing crash records could not reach users who chose one of the county's tracts. Crash records are read through the read-only view `agora.api_crash_record` ([migration 0016](../../db/migrations/0016_ranking_crash_view_and_publish_reset.sql)). Known-answer tests: `tests/backend/test_personalization_sql.py`.
