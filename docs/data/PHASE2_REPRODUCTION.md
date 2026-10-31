# Phase 2 reproduction and proposed PostgreSQL loading order

## Pinned inputs and environment

Run from the repository root on the existing task branch. `data/phase2_rules.json` pins successful acquisition captures, the approved CDC registry and a separate 2020 TIGER reference capture. The final curated manifest lists SHA-256 checksums of every source asset, manifest, policy, relevant curation source and dependency lock. The raw captures must already exist locally: retain these ignored immutable files when handing the project over. Re-fetching a publisher's current URL is not guaranteed to recover a historical IRS/CDC/FARS file. A checksum mismatch aborts curation; do not silently update pins.

The observed interpreter was Python 3.14.2. Dependencies are pinned in `scripts/data/requirements-phase2.txt`. An existing isolated `.venv-data` was used. For a new environment, create that virtual environment and install the lock; do not install PostgreSQL:

```bash
python3 -m venv .venv-data
.venv-data/bin/python -m pip install -r scripts/data/requirements-phase2.txt
```

Curation uses pyshp, Shapely and pyproj; it does not need a database, API credentials, network or browser. pyproj network downloads are disabled and ballpark CRS transformations are refused. PNG diagram rendering additionally needs an available native Cairo library. On this Mac it already existed in `/opt/homebrew/lib`; the environment variable below makes it discoverable. Other systems can use their existing native-library path or retain the provided SVGs without PNG rendering. Library/platform versions are recorded in the bundle; identical pinned inputs/code/environment reproduce the demonstrated bytes. Byte identity across different GEOS/PROJ/Python environments is not claimed.

## Exact commands used for the accepted candidate

The two output directories must **not already exist**. The curator refuses replacement. Preserve an earlier bundle and choose fresh output paths for a new run; tests below intentionally target these release-candidate names. No timestamps, absolute output paths or random IDs enter canonical output bytes.

```bash
.venv-data/bin/python scripts/data/curate.py --output data/curated/phase2-v1-final
.venv-data/bin/python scripts/data/curate.py --output data/curated/phase2-v1-repeat
.venv-data/bin/python scripts/data/relational_design.py --bundle data/curated/phase2-v1-final
.venv-data/bin/python scripts/data/map_phase2.py --bundle data/curated/phase2-v1-final
DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib .venv-data/bin/python scripts/data/design_phase2.py --png
.venv-data/bin/python scripts/data/verify_phase2.py --bundle data/curated/phase2-v1-final --repeat data/curated/phase2-v1-repeat
.venv-data/bin/python scripts/data/run_phase2_tests.py
.venv-data/bin/python scripts/data/audit_phase2.py
```

`conceptual_model.json` is an editable design source; the renderer preserves it. `relational_design.py` is the editable relational specification generator; its JSON/Markdown outputs must be regenerated after specification edits. A failed curation directory is an unpublished diagnostic artifact, never a release; rerun to a fresh directory after fixing a task-related cause. Earlier task-owned draft iterations were moved reversibly to `/private/tmp/agora-phase2-iterations`, outside the delivered release, without changing raw files.

Machine-readable JSONL relations and diagnostics live under ignored `data/curated/phase2-v1-final/`. [The versioned curated manifest](../../data/manifests/curated/phase2-v1.json) records their counts/checksums; [verification](phase2_verification.json), [test results](phase2_test_results.json) and [repository audit](phase2_git_audit.json) are reviewable tracked artifacts. The curator never reads `.local/census.json`. SourceRecord includes source keys and ordinal positions; asset identities include capture and content checksums. SourceValue is restricted audit material, not a public application endpoint.

## Proposed loading order — documentation only

No loader, DDL, migrations, server or database connection is implemented. A future PostgreSQL review should select physical types, geometry extension strategy, assertions/triggers, access rules and authentication ownership before loading. The supplied course sheet names MySQL; confirm the intended database platform with the team/instructor first.

1. Verify the release/input checksums, explicit data authorization and reviewed schema version. Load in a transaction into an approved empty target; do not merge unreviewed captures by label.
2. Load Dataset, DatasetVersion; CRS and GeometryLayer; Transformation, CurationRelease (automated actor NULL), SourceAsset. Optional AssetUpload stays empty unless a real uploader exists.
3. Load GeographyScheme and Scope; Geography in parent order (state, counties, tracts), then GeographyScope and GeographyAlignment. Load SourceRecord before GeographyBoundary; preserve both layers, original declared EPSG:4269, geometry type and source identity. Any future display reprojection creates another representation.
4. Load Indicator, IndicatorSource, Period, ObservationSeries and UncertaintyMethod. Resolve semantic alternate keys as well as deterministic IDs. Never infer a missing CDC pair or duplicate an estimate to represent MOE.
5. Load Evidence, Observation, SourceObservation and DerivedObservation, then ObservationUncertainty and DerivationInput after all component observations exist. Validate the total/disjoint subtype contract and same-geography/period/capture derivation inputs before commit.
6. Load Crash identity before CrashRecord (whose parent Evidence already exists); retain nullable hour/minute without timezone/timestamp fabrication. Load Organization before OrganizationSnapshot. No mailing-city→service-area relation is inferred.
7. Load SourceValue and QualityWarning against SourceRecord with restricted access; audit and recheck all candidate keys, FK targets, source dispositions, counts, row checksums and exclusions before publication. The source-row audit catalogue includes excluded rows without exposing their excluded measures as observations.
8. Keep all User/Admin/Issue/Comment/Opportunity/Contribution, citation, recommendation and analysis-activity relations empty. Their later real events must follow the reviewed authorization and integrity rules. SQL-level same-issue replies, report-target XOR, subtype coverage and contribution XOR need separately implemented and tested enforcement; Python contracts are not a substitute.

Rollback on a failed target constraint, checksum mismatch or reconciliation. Decide deletion/access policy before production; immutable source/evidence references default to RESTRICT as listed in the worksheet. No automatic cascades should erase imported evidence merely because a user deletes an issue citation.
