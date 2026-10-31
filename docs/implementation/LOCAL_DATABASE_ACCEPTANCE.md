# Local database acceptance — review boundary

Implemented closure-v1's 24-relation Stage 3 database slice on an isolated local PostgreSQL target. **31 existing PostgreSQL integration tests, 15 targeted correction tests and 87 existing regressions pass**, with zero failures/errors/skips. This is a storage/query foundation for review, not production readiness or Stage 3 completion. Team policy recommendations remain unapproved.

## Environment and isolation

PostgreSQL 18.6 (Homebrew), Apple Silicon; Python 3.14.2 and psycopg 3.3.6. Dedicated database `agora_stage3_dev`, port `55437`, listen address `127.0.0.1`, UTC. Cluster: `.local/postgres-stage3/data`; owner-only Unix socket: `.local/postgres-stage3/socket`. The dedicated server remains running. No Docker daemon, shared service, remote database or Supabase connection was used.

Installation and isolated startup were permission-gated and approved. Actions: `brew install postgresql@18`, install pinned psycopg into `.venv-data`, then direct `initdb`/`pg_ctl` through the local helper. Homebrew also initialized its new default cluster at `/opt/homebrew/var/postgresql@18`; that cluster was not started or connected. No brew service was enabled. Socket trust is confined by directory/socket permissions to the local OS owner; TCP requires SCRAM and no database password was provisioned. No application password store or fake `auth.users` exists.

Tools reject arbitrary targets, clear inherited PostgreSQL connection overrides during connection, and verify database, data directory and Unix-socket connection. The sandbox denied local socket access; actual database commands were subsequently run with approved local execution permissions. No remote fallback exists.

## Reproduction and implementation

Run from the repository root. Installation/startup requires permission if not already present. Projection directories must be new; existing bundles are deliberately refused.

```sh
.venv-data/bin/python -m pip install -r scripts/database/requirements.txt
.venv-data/bin/python scripts/database/local_cluster.py start
.venv-data/bin/python scripts/database/project_stage3.py --output data/curated/stage3-v1
.venv-data/bin/python scripts/database/project_stage3.py --output data/curated/stage3-v1-repeat
.venv-data/bin/python scripts/database/migrate.py
.venv-data/bin/python scripts/database/load.py --projection data/curated/stage3-v1
.venv-data/bin/python scripts/database/accept_local.py
.venv-data/bin/python scripts/database/regressions.py
.venv-data/bin/python scripts/database/read.py evidence --geography 18141000100 --indicator DIABETES --limit 1
.venv-data/bin/python scripts/database/read.py fars --county 18141
.venv-data/bin/python scripts/database/read.py trace EVIDENCE_ID_FROM_EVIDENCE_OUTPUT
```

For an already built bundle, skip its two projection commands; the migration and load commands safely verify identical reruns. Stop only this cluster with `scripts/database/local_cluster.py stop` using the same Python interpreter.

Explicit SQL migrations run in filename order `0001` through `0009`, each atomic and checksum-locked. The physical schema is `agora`; logical `user` maps to `app_user`, and projection `geometry_wkb_hex` maps losslessly to `geometry_wkb BYTEA`. Other names follow the logical snake-case names. Two operational tables under `agora_meta` record migrations and import publication; they are outside the 24 model relations and substantive counts. Managed Auth remains separate in [managed_auth/README](../../db/managed_auth/README.md).

COPY order: dataset → dataset_version → source_asset → source_record → geography → uncertainty_method → period → indicator → observation_series → evidence → geography_boundary → observation → crash_record. The eleven civic/configuration relations are required empty only for the initial import, and are never seeded by this loader. Deferred constraints, full typed-field reconciliation and publication-ledger insertion complete inside the same transaction. Advisory locks serialize migrations/loads. An identical rerun verifies every imported table and field while allowing independently authorized civic rows; a changed manifest, conflicting evidence or unsupported additional release fails without repair, overwrite, drop or truncation.

## Measured loaded counts

| Logical relation | Actual rows |
|---|---:|
| `admin` | 0 |
| `belongs_to` | 0 |
| `category` | 0 |
| `comment` | 0 |
| `crash_record` | 848 |
| `dataset` | 4 |
| `dataset_version` | 5 |
| `evidence` | 34,702 |
| `geography` | 1,789 |
| `geography_boundary` | 1,696 |
| `geography_compatibility` | 0 |
| `indicator` | 20 |
| `issue` | 0 |
| `issue_evidence` | 0 |
| `local_issue` | 0 |
| `local_issue_geography` | 0 |
| `location` | 0 |
| `observation` | 33,854 |
| `observation_series` | 20 |
| `period` | 2 |
| `source_asset` | 28 |
| `source_record` | 19,438 |
| `uncertainty_method` | 2 |
| `user` | 0 |

Conservative substantive total: **38,091 across five meaningful relations**: 33,738 exact source observations + 1,789 reporting geographies + 1,696 TIGER 2020 boundary facts + 20 indicators + 848 crashes. All 33,854 source observations are retained: 113 unavailable, two top-coded and one bottom-coded supplement the exact observations. Counting those statuses would give 38,207; they are excluded from the conservative numeric subtotal. Evidence identities, uncertainty fields, source witnesses, duplicate snapshots and fixtures contribute no additional substantive count.

CDC has 10,110 rows with attached 95% confidence intervals; ACS has 23,744 with attached 90% MOEs. All 848 FARS rows and 904 fatalities are retained, including 28 St. Joseph County crashes. The one unknown hour/minute pair remains SQL NULL; dates are DATE values, not invented timestamps.

Projection manifest: [stage3-v1.json](../../data/manifests/curated/stage3-v1.json), SHA-256 `0cd763cc9e3265196d425a73135b7b9720690f42663c2dfda27a43ac2f10647e`. Both new builds' 24 files and manifests are byte-identical. Accepted Phase 2/review-v3 bundles and pinned inputs verify against their checksums. Both original boundary versions remain outside this selected projection; only TIGER 2020 boundary facts were loaded. The 3,392 derived observations and IRS identities/snapshots are excluded from this slice. Six reviewed CDC measures and fourteen ACS indicators supply the twenty source indicators.

## Verification and constraints

[Database results](database_test_results.json) enumerate the 31 existing SQL tests; [correction results](correction_test_results.json) enumerate 15 additional actual SQL tests; [regression results](regression_results.json) enumerate all 87 existing file-level tests. [Load results](load_results.json) and [attempt history](load_attempts.json) retain actual outcomes. [Read examples](read_tool_examples.json) record successful CLI evidence, trace and county queries. [Local audit](local_audit.json) records separate clean unstaged/staged whitespace checks, ignored/untracked credentials and generated files, trackable implementation/manifests/docs, no detected credential leakage, deterministic projection and accepted-input preservation.

Implemented database checks cover primary/alternate/partial keys, semantic JSON source-row keys, nonempty identifiers, FKs and deletion actions, exact finite numeric scale, integer count units, null/censoring rules, reviewed source/series/definition/capture/period context, geography hierarchy, source witness identity, FARS county/year/date/time, and deferred total/disjoint Evidence subtypes for this source-only slice. No LocalIssue/WorldIssue totality or exclusivity was invented. Invalid values, duplicate keys, wrong captures and missing parents actually fail in PostgreSQL. All projection fields reconcile to actual typed database values. Actual retrieved geometry bytes are valid under Shapely for all 1,696 polygons with declared EPSG:4269; SQL checks bytes/header/context, not full PostGIS topology.

A deliberately interrupted initial COPY rolls back source rows and publication metadata. Duplicate batch failure, conflicting manifest and privileged simulated content corruption fail without partial publication. All synthetic fixtures and corruption simulations run in rollback-only transactions; final profile/admin/content/configuration/approval counts remain zero. Tests include partial Auth-subject uniqueness without creating managed Auth or identities.

Roles `agora_owner`, `agora_loader`, `agora_reader` are NOLOGIN/non-superuser roles. Loader has bounded import privileges, no source UPDATE/DELETE or civic INSERT; reader has only bounded SECURITY DEFINER inspection functions with fixed search paths and no raw table access. Normal owner source UPDATE/DELETE/TRUNCATE is also blocked by immutable-source triggers. Actual denial tests pass. A privileged OS/database operator can still change DDL: this is not a defense against the migration owner. The developer reader is not a future Supabase end-user role.

Map/comparison/aggregation operations explicitly raise unavailable errors. Approved compatibility rows remain zero; there is no positive approved comparison path yet. Equal GEOIDs do not authorize compatibility. Returned inspection facts could be recombined outside these tools; the database does not claim to prevent arbitrary external analysis.

## Corrections and deferred enforcement

The first real load rejected accepted geometry status `valid_original` because the draft CHECK used `valid`; the transaction rolled back. Migration 0005 corrects the SQL domain without changing source data. An initial measurement attempt could not read a restricted server setting as owner; environment inspection now uses the existing local bootstrap connection, without expanding application privileges. Final review also aligned deletion actions with closure-v1, added semantic JSON-key uniqueness, rejected empty anchors and pinned this one-year crash slice explicitly to 2023. All nine migrations are applied and checksum-verified. No conceptual relation or policy scope changed.

Migration 0009 implements the bounded publication protocol in [PUBLICATION_PROTOCOL.md](PUBLICATION_PROTOCOL.md): reviewed edits require withholding/review, publication requires an active administrator, category, evidence citation and explicit local scope, and overlapping review mutations fail immediately. Historical publisher attribution survives administrator retirement. They do **not** implement managed Auth verification, session identity, RLS, ownership authorization, complete moderation/account deletion, or concurrency-safe application lifecycle workflows. No application write role is exposed. Those require team policy approval and later transactional/concurrency tests; Python contracts are not substituted for enforcement. No opportunities/contributions/recommendation engine is implemented in this slice.

Raw tokens, source annotations and detailed row-level audit artifacts remain in immutable external bundles; retained SQL status/uncertainty/values trace through source record → asset → capture. The trusted import protocol validates checksums and typed fields; SQL triggers do not independently reread raw files for every DML operation. Published identical reruns now ignore civic state and verify all thirteen imported relations. The first-import clean-target check still rejects civic rows. [Correction reconciliation](correction_reconciliation.json) verifies complete field digests, unchanged counts and manifest, preserved 0001–0008 checksums, and zero fixtures after tests. Supporting a second imported release also needs an explicit version-selection/load policy rather than overwriting this one.

## Measured storage and bounded queries

Actual 24-relation heap/index/TOAST total: **90,349,568 bytes (86.16 MiB)**, excluding operational metadata, cluster catalog, WAL and free disk overhead. Full per-table sizes and EXPLAIN ANALYZE/BUFFERS plans are in [measurements.json](measurements.json).

| Largest relation | Heap bytes | Index bytes | TOAST bytes | Total bytes |
|---|---:|---:|---:|---:|
| `source_record` | 10,240,000 | 23,953,408 | 8,192 | 34,234,368 |
| `observation` | 10,616,832 | 19,267,584 | 8,192 | 29,925,376 |
| `geography_boundary` | 811,008 | 393,216 | 11,567,104 | 12,804,096 |
| `evidence` | 4,071,424 | 6,758,400 | 8,192 | 10,870,784 |

After VACUUM ANALYZE, one bounded evidence query executed in 0.135 ms and the county FARS aggregate in 0.121 ms. The former uses the geography/series index; the latter uses the county/capture index and aggregates crashes without observation/boundary fanout. These are warm local samples, not production latency guarantees or concurrency benchmarks. The first successful full transaction, including reconciliation, took 11.162 seconds; the latest identical rerun took 3.781 seconds.

## Targeted correction review

The 15 correction tests passed with rollback-only civic fixtures. Identical reruns preserve complete fixture snapshots; conflicting manifests, unsupported releases and corrupted evidence fail without touching them. Publication metadata substitution, reviewed child edits, missing publication dependencies, same-transaction administrator retirement and overlapping publication/content-edit transactions are rejected. Valid pending-review edits/republication and rollback pass. Source counts, all typed imported fields, pinned projection and old applied migration checksums are unchanged. Saved physical storage sizes changed after rollback test activity; this is not a source-content change. No new failures occurred in the final 31 + 15 + 87 test runs.

**Security boundary:** `common.connect()` uses local bootstrap privileges and SET ROLE solely for developer/migration/test tooling. Backend runtime must never import or reuse it. A separately authorized least-privilege runtime connection and authenticated transaction layer are still required; no login, Auth adapter or application write grants were added.

## Next concrete blockers

1. Review this local implementation and approve or correct outstanding team lifecycle/Auth policies before enabling genuine profile/admin/content setup.
2. Implement and test managed-Auth mapping, RLS/ownership and authorized civic CRUD transaction paths, including concurrent writes and deletion/rollback behavior. This task supplies no endpoints or application demo.
3. Author genuine reference categories/issues/citations under the approved publication contract; do not seed fictitious activity.
4. Obtain genuine geographic compatibility review and implement/test positive guards before enabling maps or comparisons.
5. Review the later final-application relations and provider/opportunity verification when that phase is authorized.

No shared Supabase writes, endpoints, frontend, deployment, commits or pushes were performed. Work remains on `data/phase1-acquisition-profiling`; the database review boundary is the current stop.

## Later backend addendum

The prior count-table formatting error (storage sizes in four count rows) was corrected from saved actual reconciliation during backend review. Backend migrations 0010–0011, actual restricted-login API tests and current status are documented in [BACKEND_ACCEPTANCE.md](BACKEND_ACCEPTANCE.md). This foundation report retains its historical stage scope; current runtime privileges and operational metadata differ as explicitly listed in the addendum.
