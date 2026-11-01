# Phase 1 reproduction

Scope: South Bend / St. Joseph County pilot with Indiana comparisons. Acquisition
and profiling only. No PostgreSQL, cloud resources, migrations, production schema,
authentication, or UI changes are included. See SOURCE_INVENTORY.md, MAPPING.md,
PHASE1_REPORT.md, and the generated profiles.json.

From the repository root, using Python 3.14:

```bash
python3 -m venv .venv-data
.venv-data/bin/python -m pip install -r scripts/data/requirements.txt
.venv-data/bin/python -m unittest discover -s scripts/data -p 'test_*.py' -v
git check-ignore .local/census.json data/raw/probe.zip .venv-data/bin/python
git ls-files -- .local/census.json
.venv-data/bin/python scripts/data/acquire.py cdc tiger irs fars
.venv-data/bin/python scripts/data/profile.py
```

The isolated environment installs a pinned certifi CA bundle for verified HTTPS.
The downloader explicitly uses that bundle when available, avoiding a broken local
Python default trust store. Certificate and hostname verification stay enabled.
The remaining pipeline uses Python's CSV, JSON, ZIP, HTTP, decimal, hashing, and
binary-attribute readers. It does not read shapefile geometry or claim spatial validation.

## Private Census configuration

The check-ignore command above must print the private path; ls-files must not print
it. To enter an authorized key, run this interactively in a trusted local Terminal:

```bash
.venv-data/bin/python scripts/data/configure_census.py
```

Type/paste the key into the hidden prompt. Do not put it in a shell command, shell
history, conversation, environment example, screenshot, or tracked file. The helper
checks Git exclusion and writes .local/census.json with mode 0600 inside a 0700
directory. It prints no value. No credentials file is created until you run it.

Then acquire ACS and regenerate profiles:

```bash
.venv-data/bin/python scripts/data/acquire.py acs
.venv-data/bin/python scripts/data/profile.py
```

ACS requests include selected estimates, matching MOEs, and annotations present in
group metadata, with fewer than 50 requested variables per call. All Indiana
tracts are requested. Tables must have identical unique geography sets. No derived
rent-burden rates are calculated in Phase 1.

## What a run preserves

- `data/raw/<UTC-run-id>-<source>/`: original response bytes, written once, SHA256
  recorded, permissions set read-only. Invalid received content remains raw but is
  marked failed, never a successful dataset. Raw directories are ignored by Git.
- `data/manifests/<run-id>.json`: public provenance, redacted URLs, response metadata,
  bytes/checksums when a body was received, per-asset failures, reconciliation, and
  run status. Failed requests have no invented HTTP status, checksum, or byte count.
- Documentation is acquired separately, so missing terms or dictionaries remain
  visible. `acquired` means structurally validated data, not semantic readiness.
- CDC extraction uses ordered pages, key uniqueness, exact page lengths, counts
  before/after, and publisher metadata version fields before/after. This detects
  common changing-extract failures but cannot guarantee a server-side transaction.
- `docs/data/profiles.json`: latest successful acquired snapshot per source; fields,
  missingness, numeric diagnostics, code frequencies, keys, quality checks, and full
  statewide/local CDC–TIGER matched and unmatched ID sets when available.
- `data/staging/<FARS-run-id>/indiana-accident-unmodified-values.csv`: ignored scope
  extract, retaining field strings. It is not a cleaned or curated release; exact
  archive bytes remain authoritative.

Downloads are new immutable snapshots, not guaranteed to reproduce a mutable IRS
file or changed Socrata extract byte-for-byte. Retain the original raw directory
with its manifest to reproduce a historical profile. No large files enter Git.
Do not commit manifests generated from untrusted URLs without reviewing redaction.

Acquisition exits nonzero if a selected source fails or needs credentials; other
selected sources still run. Use individual source names to retry only failures.
Profiling cannot substitute historical playbook counts for absent source records.

To refresh documentation without downloading data again:

```bash
.venv-data/bin/python scripts/data/acquire_docs.py acs tiger
```

These runs use status `documentation_only` and never replace the profiler's latest
successful data snapshot. Their manifests record each document result separately;
the data snapshot's documentation flag remains a historical result.

## Known profiling limits

Identifier alignment is not proof of boundary compatibility. Geometry validity,
overlaps, CRS transformation and crash point assignment need a GIS reader in a
later reviewed phase. Numeric parseability is descriptive: identifiers stay text;
negative ACS sentinels remain raw and are not treated as valid estimates. FARS
unknown categories are counted as codes, not recoded until the year-specific manual
is verified. No raw IRS street addresses or example records are printed in reports.


## Phase 1 acceptance evidence

Read PHASE1_REPORT.md, CDC_MEASURES.md and FARS_REVIEW.md for bounded initial-use
approval, exact sources and remaining limits. cdc_measure_acceptance.json distinguishes
all acquired measures from the six initial descriptive measures. Review documents
are not schema or loaded-data artifacts.

```bash
.venv-data/bin/python scripts/data/verify_phase1.py
.venv-data/bin/python scripts/data/extract_fars_manual.py data/manifests/20261030T001320654750Z-fars.json
.venv-data/bin/python scripts/data/extract_fars_manual.py data/manifests/20261030T002125391848Z-fars.json --asset analytical-cited.pdf --filename 813794.pdf --record FARS_ANALYTICAL_DOCUMENTATION.json
```

The audit privately compares the existing Census key in memory and prints only
safe counts/paths/status, never values or excerpts. It checks actual ignored files,
trackable artifacts, tracked and untracked whitespace, repository logs and manifest
redaction. git_verification.json records its measured scope. Exit 0 means all audit
checks passed; expected Git no-match statuses are interpreted separately.
MIME extraction verifies raw SHA256, extracts the sole named PDF attachment, and
retains raw responses unchanged. Derivatives are documentation only, not curated
source-data records. All 17 existing tests and their assertion limits are listed
in PHASE1_REPORT.md; test_results.json records the acceptance rerun.

## Completed Phase 2 processing and design review

Read [PHASE2_REPORT.md](PHASE2_REPORT.md) for actual curated results and limitations, and [PHASE2_REPRODUCTION.md](PHASE2_REPRODUCTION.md) for pinned commands and the proposed loading order. Editable conceptual diagrams, the 64-relation worksheet and baseline change log are under `docs/model/`. Phase 1 reports remain historical acquisition snapshots. Database loading and implementation remain deferred.
