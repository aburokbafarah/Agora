# Current stop: frontend integration review

Read [FRONTEND_ACCEPTANCE](../implementation/FRONTEND_ACCEPTANCE.md) and [living handoff](../../team-handoff/README.md). Actual public browsing and empty issue views integrated; Auth/comment UI mock-tested pending real provider/content. 30 frontend + three real public-browser + 44 backend tests pass; sources and migrations unchanged, fixtures removed. Local servers loopback 5173/8000; no hosted/shared/real-account action, commit or push. Older notes below are historical.

---

# Current stop: backend implementation review

Read [BACKEND_ACCEPTANCE.md](../implementation/BACKEND_ACCEPTANCE.md) and the [living handoff](../../team-handoff/README.md). Focused backend v2: actual test source packaged, clock-tested bounded JWKS retries/single-flight, viewer-derived comment ownership, and no-store response protection; 43 backend + 31 SQL + 15 correction + 87 regressions pass. Real Supabase config/provider verification and genuine content remain pending. Stop before frontend/shared changes/deployment; no commit or push. Historical notes below are retained.

---

# Current stop: local database implementation review

Read [LOCAL_DATABASE_ACCEPTANCE.md](../implementation/LOCAL_DATABASE_ACCEPTANCE.md). The authorized 24-relation closure-v1 slice is implemented and loaded in the isolated local PostgreSQL database. 31 existing SQL integration tests, 15 targeted correction tests and 87 existing regressions pass; conservative substantive loaded count is 38,091. Genuine identities/content and compatibility approvals remain empty. Migration 0009 closes publication-transition gaps; identical evidence reruns now permit civic content without changing it. The developer bootstrap connection remains prohibited for backend runtime use. No endpoints/frontend/deployment/shared Supabase/commit/push. Older notes below are historical, superseded only by explicit user authorization.

---

# Current stop: closure-v1 external model review

Read [DESIGN_CLOSURE.md](../review/DESIGN_CLOSURE.md). The focused recommendation is 42 relations; it is **not team-approved**. Accepted bundles/pins remain unchanged. No database/Auth/backend/frontend/deploy/commit/push is authorized. Older notes below are historical.

---

# Current boundary — consolidated design review

PostgreSQL implementation is **not authorized**. Read [DESIGN_READINESS.md](../review/DESIGN_READINESS.md) and its finite package. The recommendation is 40 logical relations, 16 populated file contracts, explicit issue/opportunity geography, and preserved original features with named proposed deferrals. The separate candidate is `data/curated/review-v3-candidate`; accepted Phase 2 bundles/raw originals remain unchanged. Stop at review: no SQL/migrations/server/load/backend/frontend/deploy/commit/push. Older handoffs below are historical.

---

# Current handoff — Phase 2 review candidate

The user accepted Phase 1 for progression and authorized reproducible curation and proposed conceptual/relational design. Read [PHASE2_REPORT.md](PHASE2_REPORT.md), [PHASE2_REPRODUCTION.md](PHASE2_REPRODUCTION.md), the [conceptual gallery](../model/conceptual_ER.html) and the [relational worksheet](../model/RELATIONAL_SCHEMA.md) first. The historical Phase 1 handoff below is retained as history and is no longer the current stop instruction.

Current results: 31 populated JSONL relation boundaries; 81,047 conservatively counted substantive records across five relations; two pinned builds byte-identical; 52 tests pass with no skips. Curated files are under ignored `data/curated/phase2-v1-final/`; their versioned manifest is `data/manifests/curated/phase2-v1.json`. All 1,696 Indiana tracts remain; St. Joseph County is explicitly the local pilot. Database-loaded rows remain zero. No SQL, migrations, database startup, backend/frontend, deployment, cloud resources, commit or push. Remain on the current task branch and stop for schema review. No later implementation authorization has been given.

---

# Agora handoff — October 30, 2026 UTC / October 29 local

The user resumed work by pointing to sibling `../Agora-Progress.docx`. Its embedded
image instructed continuation of Phase 1 acquisition/profiling only, reading this
handoff first. This continuation acquired all four previously missing datasets.

## Scope and preserved state

- Repository `/Users/appolinaire/Developer/Agora`; branch
  `data/phase1-acquisition-profiling`, based on `4852dde`.
- No commits/pushes, schema/backend/frontend/auth implementation, PostgreSQL
  installation/startup, deployments, cloud resources or shared database access.
- Preserve existing tracked frontend and all working/untracked files, including
  the four original design/requirements documents. Do not overwrite raw snapshots.
- Curated rows and loaded rows created by this work: zero.
- Stop for schema review after Phase 1 evidence; do not treat proposed mappings
  as an approved schema. Remaining semantic acceptance gaps are below.

## Read first

1. `PHASE1_REPORT.md`: current consolidated results and acceptance gaps.
2. `profiles.json`: regenerated measured field profiles and full join sets.
3. `SOURCE_INVENTORY.md`, `MAPPING.md`, `ACS_PROFILE.md`, `README.md`.
4. `data/manifests`: authoritative acquisition/documentation attempt ledger.

## Current successful data snapshots

- ACS `20261029T062040457756Z-acs`: four equal sets of 1,696 tract table rows,
  6,784 total table records; sentinels/annotations preserved.
- CDC `20261030T000046831896Z-cdc`: 67,398 Indiana records, 1,685 tracts,
  40 measures, 2022/2023 references, crude prevalence only. Unique complete key.
  Missing MAMMOUSE/TEETHLOST rows for tract 18157010400; no inferred reason.
- TIGER `20261030T000103862201Z-tiger`: 1,696 Indiana DBF records, 82 local
  tracts, no GEOID composition errors; .prj declares NAD83. Geometry not validated.
- IRS `20261030T000106642583Z-irs`: 44,650 unique EINs. Local four-city mailing
  filter has 1,514 candidates, not verified county service providers. NTEE and
  financial/date missingness recorded; 224 ruling zero tokens preserved.
- FARS `20261030T000109067950Z-fars`: 37,769 national accident rows; 848 Indiana
  rows / 904 fatalities; 28 county-141 crashes. 36,921 rows excluded by scope.
  Raw archive retained intact; only accident.csv profiled.
- All five candidate keys have zero missing/duplicate records. Checksums verified.
- CDC/TIGER: statewide 1,685 matches / 0 CDC-only / 11 TIGER-only; local
  82 / 0 / 0. Full lists in profiles.json; no boundary compatibility proof.

## Documentation and tools

- Corrected ACS terms/annotation URLs and TIGER policy URL in sources.json.
- Documentation-only snapshots: `20261030T000250427571Z-acs` and
  `20261030T000259498192Z-tiger`; all selected document requests succeeded.
- `scripts/data/acquire_docs.py` refreshes documentation without replacing a
  successful data snapshot. Status is `documentation_only`, never `acquired`.
- Original data-run documentation flags remain historically accurate; consult
  supplemental manifests for follow-up documents.
- CDC metadata declares Public Domain and attribution. Configured terms 404;
  methodology/definitions 403. Definitions/universes review remains incomplete.
- IRS dictionary and reuse documents acquired; headers agree with field inventory.
- TIGER technical-document sections 1.1–1.2 and Appendix G-4 reviewed.
- FARS candidate manual 813706 returned 404; landing/terms 403. Its identity,
  content, exact final/revised archive status and reuse review remain unresolved.
  A 1975–2024 analytical manual was located in DOT catalogue but not substituted.
- Profiler now records absent CDC tract/measure pairs and IRS YYYYMM format/month
  checks separately from blanks/zero tokens. 17 offline tests passed.

## Network and credentials

Sandbox requests still failed with URLError. Approved network escalation allowed
all public acquisitions to succeed. Use tool escalation on required network errors;
there is no longer a reason to ask the user to download all datasets manually.
The isolated `.venv-data` includes pinned certifi with verified TLS.

Private Census key is already configured in ignored `.local/census.json` with
restricted permissions. Never read/print it, put it in commands, send it to web
search, or expose keyed URLs/errors. No key re-entry needed. ACS was not redownloaded.

## Remaining acceptance and review

Initial-six CDC definitions/universes and FARS 2023 manual/final-release/reuse
are now verified; see the acceptance follow-up below. Next review geographic
vintage, periods/units/uncertainty, exclusions and source-to-target meanings. Schema proposals and actual source volume are in MAPPING.md. Raw scoped
source-row total is 121,376 across different grains, not a loaded-row claim.
The >10,000 genuine loaded records across ≥5 meaningful relations criterion is
not demonstrated despite sufficient source volume.

Preserve mailing-vs-service-area and fatal-vs-all-crash meanings. Do not create fake
users/issues/actions/opportunities/coverage/participation. No geometry validity,
CRS transformation, overlaps or crash spatial assignment was performed. Model
conceptual meanings first, then relational keys/FDs, normalization, lossless join
and dependency preservation; reconcile existing ER/relational designs before later
implementation. Deadline discrepancy remains unresolved (Nov 4 Wednesday versus
playbook Nov 2 Monday). No final normal form or final conceptual diagram is claimed.


## Acceptance follow-up — 2026-10-30 UTC

The user requested closure of documentation/Git acceptance gaps before any schema.
CDC_MEASURES.md and cdc_measure_acceptance.json distinguish all 40 acquired measures
from the six playbook-selected, documentation-approved descriptive initial measures
(10,110 statewide / 492 local source observations). Direct CDC HTML requests still
403, but official pages were verified through web retrieval; no raw HTML is invented.

FARS_REVIEW.md verifies 2023 manual DOT HS 813 695, April 2025 (Revised), 1,391
pages. Its HTTP 200 body wrapped the PDF in MIME despite PDF labeling; original
failed validation/raw response is preserved. extract_fars_manual.py reproduces the
document-only derivative with source/derived hashes in FARS_DOCUMENTATION.json.
The 2023 release notes (pinned run 20261030T001729671553Z-fars) identify final
release 2026-04-01; a fresh 34,174,899-byte ZIP exactly matches the retained hash.
The notes explicitly cite analytical manual 813794; historical 2023-applicable tables
were inspected. Its wrapped raw response is preserved in 20261030T002125391848Z-fars
and derivative hashes in FARS_ANALYTICAL_DOCUMENTATION.json. Terms-use ownership
page permits public-information copying/distribution with liability/endorsement limits.
Unknown 99/99 time is one row; LGT_COND=9 occurs seven times. No recoding was done.

The earlier combined command's exit 1 was final rg no-match, not Git failure.
Separate tracked/staged whitespace, credential exclusion/untracked, actual ignored
bulk/venv and trackable scripts/manifests/docs checks pass. verify_phase1.py records
full results in git_verification.json and privately checks credential leakage
without printing the key; no matches found in scanned workspace/Git logs/manifests.
It reads the private key only in memory for the user-authorized leakage audit;
normal acquisition still never prints it. Do not expose it to tools/logs/web.

All 17 offline tests reran successfully; exact names/assertion limits are in the
Phase 1 report. Curated data rows = 0; loaded rows created = 0. Remaining reviews
are geometry, scope/curation rules, conceptual/schema design, and approval of any
additional measure/field exposure. Do not implement schema/database/backend/frontend.

Current follow-up: [real Auth preparation](../implementation/REAL_AUTH_E2E_ACCEPTANCE.md); independent presentation/tests complete, genuine Auth/demo blocked on configuration/consent/approval.
