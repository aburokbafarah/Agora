# Geographic compatibility closure — closure-v1

**Recommendation, not existing approval:** retain one small `geography_compatibility` relation. Keep geometry/QC reports external; stop treating an external configuration file as the sole relational-query guard. No approved rows, database enforcement or application planner are implemented here. `compatibility_contract.py` is a file-level executable specification only. Positive fixtures use actual public capture/GEOID identifiers but synthetic reviewer/approval states; they grant no production permission.

## Exact identity and permitted operations

A review is identified by compatibility_id and the alternate tuple `(source_version_id, geography_id, target_version_id, operation, policy_revision)`. Geography is a scheme-qualified **reporting identity**, not a city label. Both versions are exact captured IDs. Each record has proposed/approved/revoked decision, reviewer, bounded UTC validity and rationale citing the durable geometry/documentation review. Approved requires a real Admin reviewer; no automated invented actor. `valid_from <= request_time < valid_until` is checked for each operation. Recommend maximum review interval 90 days, with immediate re-review for source/code/geometry changes; any emergency revocation denies access immediately.

| Operation | Exact permission | Does not permit |
|---|---|---|
| identifier_link | Resolve reporting code to the named capture's record, with changed-representation warning | Polygon shading/display, area comparison, spatial assignment or aggregation |
| display | Display a source value on the explicitly reviewed target polygon capture for that geography | Comparisons or rollups; internal CDC GIS weighting equivalence |
| compare | Each area's approved target is its **same reporting-source capture**; both entries plus identical Series/Indicator/Period/unit/universe/type allow a descriptive comparison between areas | Cross-series/year/universe comparison, population prevalence from tract averages, inference of statistical significance |
| aggregate | Only an explicitly reviewed operation and separately specified formula/denominator would permit a rollup | Any implicit authority from display/compare; currently no aggregate approvals recommended |

CDC→TIGER 2024 entries formerly labelled identifier-only remain **identifier-only evidence**, not approved display. CDC's documented 2020 reporting basis and valid TIGER 2020 geometry support a proposed display review, not proof of exact internal GIS equivalence. ACS/FARS/IRS are not interchangeable geographic scopes. Same GEOIDs alone never authorize an operation. Geometry/QC and prior unmatched sets are unchanged.

## Pin and fail-closed contract

The complete published batch is canonical sorted JSON (UTF-8, sorted keys, compact separators, no policy_revision fields). SHA-256 of that payload is the policy_revision repeated on its entries. `COMPATIBILITY_REVISION` in trusted server deployment configuration pins that digest alongside `MODEL_VERSION=closure-v1`; users cannot choose the pin. A publication transaction must validate unique semantic tuples/review IDs and all source/geography/target references, then expose only that complete revision. No partial batch or mutable “latest” label is accepted.

At application startup **and each guarded operation**, compare the canonical batch digest to the trusted pin, check the exact operation tuple and current validity. Missing pin/batch/entry, unknown format/operation, conflicting duplicates, mixed revision, corruption, stale/expired review, proposed/revoked state, unsupported capture, or incompatible meaning returns a typed unavailable/unsupported result with no fallback. A corrupt batch disables all guarded geo operations. A missing approval disables that combination, not unrelated single-source source-row inspection. A valid zero value is not an error or missing approval.

Revocation may change a row to revoked immediately. This invalidates the old batch digest as well as denying that entry; new guarded requests stop until an intentionally republished, verified revision is pinned. This is deliberately conservative. No background refresh may silently replace a running pin. Cached map/results must be keyed by model+policy revision and invalidated on any denial/revocation; no stale approved result is served. Whether the full digest is calculated in a privileged DB wrapper or a verified immutable batch cache is an implementation choice requiring tests; the contract allows no stale-policy window.

## Query/map boundary and bypass answer

The file contract models exact map selection and same-series comparison. A future SQL/API planner must choose the operation **before** constructing its allowlisted parameterized query, pass source/reporting area/target capture, and refuse unsupported combinations. Map requests name one boundary capture; no “join all boundaries” or client-selected arbitrary layer. Comparisons require two area approvals and semantic equality, not just two valid numeric values. No generic user SQL or arbitrary aggregate endpoint is in the vertical slice.

Recommend restricted base evidence/compatibility tables, with normal application roles granted only reviewed bounded read/write routines or guarded views appropriate to each operation. Every exposed query path, analytics request and map endpoint must use the same live policy check; no normal role gets an unguarded SELECT that lets it manufacture geographic joins. Imports/review publication validate source keys and references; ordinary CRUD cannot edit source/capture/compatibility records. Single-source exact-row trace without mapping/comparison is a separate allowlisted operation and never asserts spatial compatibility.

**A privileged DB owner, migration/import operator or direct administrative SQL can bypass these protections.** This cannot be solved by a Python gate or a small table alone. Such credentials must never be application credentials; privileged changes require controlled audit/republication. Public/anonymous roles, authenticated direct Data API access, service-role paths, security-definer routine grants/search paths and revocation races need exhaustive PostgreSQL/authorization tests later. No claim of unbypassable SQL protection is made now.

## Placement comparison and recommendation

| Choice | Benefit | Reliability cost |
|---|---|---|
| External-only registry | Simple checksummed file, easy distribution; no SQL relation | Cannot supply ordinary FK validity or shared query enforcement; all callers must implement a matching gate; easy to bypass by a new query path |
| One relational compatibility relation + external audit export | Shared operation-specific records, capture/geography/reviewer FKs, transactional publication and one SQL permission boundary; exact export still hash-pinned | One small relation and guarded-routine/privilege tests; table alone is not enforcement |

Choose the second. It adds one relation for a demonstrated integrity need rather than adding another registry/header subsystem. Full WKT/QC reports, code hashes and source documentation remain external. There are **zero actual approved entries**; named reviewer decisions and loaded batch digest are missing evidence before guarded functionality can be enabled. File tests demonstrate intended positive/negative behavior only, not approval or SQL enforcement.
