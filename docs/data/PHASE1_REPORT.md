# Phase 1 acquisition and profiling report

Updated 2026-10-30 UTC (October 29 local time). All five source datasets are now
acquired and profiled. **Data acquisition and bounded initial-use documentation review passed.
Geometry, curation rules and schema/product decisions remain explicitly deferred.** Stop at review:
no curated data, database loading, backend, frontend or final schema implementation.

## Verified snapshots

| Source | Data run | Acquired source records | Working grain / key |
|---|---|---:|---|
| CDC PLACES 2025 | `20261030T000046831896Z-cdc` | 67,398 Indiana estimates | `(locationid, measureid, year, datavaluetypeid)` |
| TIGER/Line 2024 | `20261030T000103862201Z-tiger` | 1,696 Indiana tracts | `GEOID` within boundary vintage |
| IRS EO BMF | `20261030T000106642583Z-irs` | 44,650 Indiana registrations | `EIN` within retrieval snapshot |
| FARS 2023 | `20261030T000109067950Z-fars` | 37,769 national crashes; 848 Indiana | `(YEAR, ST_CASE)` within source version |
| ACS 2024 five-year | `20261029T062040457756Z-acs` | 6,784 table rows; 1,696 unique tracts | `(state, county, tract)` per table/release |

The scoped source-row total is 121,376, counting ACS's four table responses and
only Indiana FARS crashes. This is an acquisition accounting total across different
grains, not a database or deduplicated entity total. FARS excludes 36,921 national
rows from the Indiana working extract; other archive tables are not counted.
Raw assets remain immutable and ignored by Git. Manifests record retrieval times,
URLs, response metadata, lengths and SHA256. The profiler reverified data checksums.
All five profiled candidate keys have zero duplicates and zero missing keys.
The national FARS accident key was also checked: zero duplicate excess or missing
keys among 37,769 rows. Snapshot uniqueness does not establish semantic FDs.

Retained geographic scope: CDC/TIGER/ACS Indiana statewide comparisons, including
82 St. Joseph County tracts; IRS Indiana mailing-state registrations; FARS national
raw archive retained intact and an Indiana accident working extract. CDC has 3,280
local observations, ACS 328 local table rows, and FARS 28 local crashes. IRS
mailing-city candidates do not establish county or service-area membership.

## Actual quality findings

- CDC: 22 observed columns, 1,685 tracts, 40 measures, crude prevalence only.
  There are 58,975 reference-year 2023 rows and 8,423 reference-year 2022 rows.
  Reported percentages range 0.7–94.1; no out-of-range values or invalid CI ordering.
  Present columns have no blanks, but `MAMMOUSE` and `TEETHLOST` are absent for
  tract `18157010400`. Do not fill absent rows or infer suppression reasons.
  County 18141 has 3,280 records. Release year is distinct from reference year.
- TIGER: 13 DBF columns, 82 county 18141 tracts, no deleted DBF rows, no non-Indiana
  rows or GEOID composition errors. Field layout agrees with technical-document
  Appendix G-4. The stored .prj declares NAD83; geometry itself was not inspected.
  Areas are square meters; internal points are not necessarily centroids.
- IRS: 28 columns matching the November 2023 dictionary field inventory; all EINs
  are nine-digit strings. NTEE is blank in 16,044 rows; tax period in 10,419;
  asset/income amount in 11,123 each; revenue in 12,851. There are 224 `000000`
  ruling-date tokens, retained without interpretation. Other nonblank dates pass
  YYYYMM format/month checks, which do not prove date accuracy. Four mailing-city
  filters yield 1,514 candidates (1,024 South Bend, 261 Mishawaka, 139 Granger,
  90 Notre Dame). These are not verified service areas or county provider counts.
  One negative
  INCOME_AMT and 33 negative REVENUE_AMT values are retained; dictionary permits
  signed amounts. No blank financial values are changed to zero.
- FARS: 80 accident columns, 848 Indiana fatal crashes and 904 summed fatalities;
  28 crashes have county code 141. All working rows say 2023. All coordinates pass
  a broad Indiana bounding-box screen, which proves neither county nor tract
  membership. One row has HOUR=99 and MINUTE=99, verified as unknown using the
  2023 manual
  and explicitly applicable historical analytical tables. Seven LGT_COND=9 rows
  are reported as unknown. CITY has 470 not-applicable, two not-reported and one
  other codes. All Indiana dates are valid calendar dates. No special COUNTY or
  FUNC_SYS codes were observed. Codes remain raw; no timestamps were created.
  TWAY_ID2 is blank in 609 rows. This dataset
  describes fatal crashes, not all crashes, injuries, exposure or near misses.
- ACS: four equal geography sets; 60 columns in the combined inspection profile.
  Income has 20 and rent 93 `-666666666` estimates. MOEs and annotations remain
  attached, not counted as extra facts. See [ACS_PROFILE.md](ACS_PROFILE.md).
  Income MOEs contain 20 `-222222222` and one `-333333333`; rent MOEs have
  93 and two respectively. Income has one `250,000+` annotation; rent has one
  `100-` and one `3,500+`. Blank normal annotations are not suppressed estimates.
  No derived rates or derived MOEs were computed.

All observed field names, reader types, missingness, ranges, code frequencies,
source/scope reconciliation and full identifier sets are in [profiles.json](profiles.json).
Numeric parseability does not change identifier or category types.

## Geography reconciliation

| Scope | Matched CDC/TIGER IDs | CDC only | TIGER only |
|---|---:|---:|---:|
| Indiana | 1,685 | 0 | 11 |
| St. Joseph County 18141 | 82 | 0 | 0 |

The eleven TIGER-only IDs are `18089990000`, `18091990000`, `18097390801`,
`18127980001`, `18127980002`, `18127990000`, `18163980100`, `18163980200`,
`18163980300`, `18163980500`, `18163980600`. Full matched and both unmatched lists
are retained in profiles.json at `cdc_tiger_identifier_sets.indiana` and
`cdc_tiger_identifier_sets.st_joseph`, each with full `matched`, `cdc_only`, and
`tiger_only` arrays. No specific cause for the differences is inferred. All 1,696
ACS geography IDs
also equal TIGER IDs; ACS–TIGER matched=1,696, ACS-only=0, TIGER-only=0.
Matching identifiers does not demonstrate boundary compatibility. Geometry validity,
CRS transformation, overlaps and FARS spatial assignment remain unperformed.

## Documentation acceptance decisions

### CDC: acquired versus approved initial measures

Section 3 of the supplied playbook identifies six initial measures. This technical
review approves **only those six for descriptive initial use**, with definitions,
universes, recall windows and interpretation limits recorded in
[CDC_MEASURES.md](CDC_MEASURES.md) and the all-40-measure status ledger
[cdc_measure_acceptance.json](cdc_measure_acceptance.json). This is documentation
acceptance, not a claim of team product approval or implemented exposure.

| Initial-use measure | Eligible universe | Outcome / case-definition window | Reference year / unit |
|---|---|---|---|
| ACCESS2 | Adults 18–64 | No current insurance | 2023 / crude % |
| DIABETES | Adults ≥18 | Reported lifetime professional diagnosis, excluding pregnancy-only diabetes | 2023 / crude % |
| OBESITY | Adults ≥18 with eligible BMI responses | Current self-reported BMI ≥30; CDC height/weight/BMI exclusions apply | 2023 / crude % |
| MHLTH | Adults ≥18 | Mental health not good on ≥14 of last 30 days | 2023 / crude % |
| LACKTRPT | Adults ≥18 | Transportation prevented appointments/work/daily needs in last 12 months | 2023 / crude % |
| HOUSINSECU | Adults ≥18 | Unable to pay mortgage/rent/utilities in last 12 months | 2023 / crude % |

Each approved measure has 1,685 Indiana and 82 local rows: **10,110 statewide /
492 local approved source observations**. All have values/CIs and unique keys.
The other **34 measures / 57,288 statewide / 2,788 local rows are acquired but not
approved for initial exposure**. The two absent pairs belong to that noninitial set.

Official definition sources: [Prevention](https://www.cdc.gov/places/measure-definitions/prevention.html),
[Health Outcomes](https://www.cdc.gov/places/measure-definitions/health-outcomes.html),
[Health Status](https://www.cdc.gov/places/measure-definitions/health-status.html),
[Social Needs](https://www.cdc.gov/places/measure-definitions/health-related-social-needs.html).
Read alongside [2025 release notes](https://www.cdc.gov/places/current-release-notes/index.html),
[methodology](https://www.cdc.gov/places/methodology/index.html) and
[FAQs](https://www.cdc.gov/places/faqs/index.html). The six are modeled aggregate
prevalence, not patient records; CIs and population differences matter. No individual
inference, intervention-effect evaluation, overall-health ranking, local time-trend
claim, unweighted tract rollup or causal housing-health conclusion is accepted.
Housing insecurity is not the ACS renter-household burden measure. Release 2025,
BRFSS 2023 reference, recall window and ACS contextual period are separate labels.

These official pages were verified via web retrieval; direct downloads still returned
403. The failed-request manifest is retained; no raw HTML/hash is invented.
Acquired dataset metadata declares Public Domain with CDC/NCCDPHP/Division of
Population Health attribution. The initial descriptive-use definition gap is closed;
adding the other 34 measures requires a new definition/universe review.

### FARS: exact year, revision, release and reuse

The actual [2023 coding manual, DOT HS 813 695](https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/813695)
was acquired and inspected: cover **April 2025 (Revised)**, **1,391 PDF pages**.
The received response contained a multipart-wrapped PDF despite application/pdf labeling;
raw validation failure is preserved. Deterministic MIME extraction produced a
verified document derivative in ignored staging. [FARS_REVIEW.md](FARS_REVIEW.md)
records printed pages, checked code meanings and bounded acceptance;
[FARS_DOCUMENTATION.json](FARS_DOCUMENTATION.json) records raw/extracted checksums.
The manual identity and 2023 time/special-code gap is closed, without borrowing
unverified meanings from another data year.

[Official 2023 release notes](https://static.nhtsa.gov/nhtsa/downloads/FARS/2023/FARS2023%20Release%20Notes.txt)
record annual release 2025-04-08, a vehicle ACC_TYPE revision 2025-07-03, and final
release 2026-04-01. The vehicle-table change is not an accepted feature here.
A fresh ZIP in `20261030T001729671553Z-fars` is byte-for-byte equal to the retained
snapshot: **34,174,899 bytes**, SHA256
`edde841eb493e55751961b36bac2d1ce8750f601cb8e6e183a525723bb62bab0`,
Last-Modified **2026-04-01 19:46:54 GMT**. The
[official National directory](https://www.nhtsa.gov/file-downloads?p=nhtsa/downloads/FARS/2023/National/)
links this exact file. Accepted release identity: **FARS 2023 Final**. No later
change is listed in the pinned release notes; final does not guarantee immutability.

The release notes explicitly cite the [1975–2024 analytical manual](https://rosap.ntl.bts.gov/view/dot/89797/dot_89797_DS1.pdf).
Its historical code-table year ranges were checked to include 2023 before use,
including separate HOUR/MINUTE semantics. The actual 2023 coding manual supplies
the year-specific instructions. Analytical capture/extraction provenance is in
[FARS_ANALYTICAL_DOCUMENTATION.json](FARS_ANALYTICAL_DOCUMENTATION.json).
Candidate 813706's prior 404 is historical, not a present acceptance blocker.

[NHTSA Terms of Use](https://www.nhtsa.gov/about-nhtsa/terms-use), Ownership,
permits copying/distribution of website public information. Decision: public FARS
may be reused with NHTSA/FARS credit, release/retrieval/checksum labels, liability
caveats and no implied endorsement. This does not grant logo/trademark rights or
rights to separate third-party/confidential materials. Terms were verified online;
direct requests returned 403, so no local terms snapshot is claimed. Fatal-crash
counts/year/county/fatalities are documentation-accepted; additional 80-column
features, vehicle/person/weather-multiresponses and spatial assignment need review.

### Census and IRS

TIGER's technical document, source reuse/citation provisions and Appendix G-4 were
verified. ACS corrected terms/annotation guidance are in supplemental documentation
run `20261030T000250427571Z-acs`; TIGER policy is in
`20261030T000259498192Z-tiger`. IRS dictionary/terms were acquired and matched to
actual fields. No key re-entry is needed.

Documentation-only manifests never replace successful data snapshots. The false
`documentation_complete` flags in profiles.json describe original data-run download
results, not the current bounded semantic acceptance decision. Supplemental manifests
and these review documents resolve the historical flags without rewriting them.

## Proposed schema review and volume

Review [MAPPING.md](MAPPING.md) for meanings, grains, proposed keys and baseline
comparison. The five substantive candidate relations Geography, Indicator,
Observation, Crash and Organization now have actual source evidence. CDC alone
supplies 67,398 distinct keyed observations; TIGER supplies 1,696 geographies;
FARS 848 crashes; IRS 44,650 registrations; CDC supplies 40 measure codes,
of which six definitions are approved for initial descriptive use.
These are plausible source-supported populations, not approved target counts.
ACS has 14 selected estimate variables per tract, with sentinels/annotations to
review before any unpivoted-observation count is accepted.

There is sufficient raw statewide volume to support a proposal above 10,000 records.
The Stage 3 requirement of >10,000 genuine loaded records across at least five
meaningful relations is **not demonstrated**: curated rows = 0; loaded rows created
by this work = 0. Statewide organizational relevance, statistical universes,
periods and exclusions require review. Provenance, repeated snapshots, MOEs,
annotations, Cartesian products and synthetic user activity do not inflate volume.
No external/shared database was inspected; its independent state is unknown.

Before implementation, reconcile the conceptual meanings/cardinalities with the
existing ER/relational artifacts, establish candidate keys and semantic FDs, then
justify normalization, lossless decomposition and dependency preservation. Preserve
Opportunity/Event/User meanings; no fake issues, actions, service coverage or
participation are generated from public evidence. No final normal form is claimed.

## Git, exclusion and credential verification

The earlier combined shell command was:

```bash
git diff --check && git check-ignore .local/census.json data/raw/probe.zip data/staging/probe.csv .venv-data/bin/python && git ls-files -- .local/census.json && git status --short && rg -n 'remain pending|profiles are blocked|No key file exists|all five sources are|acquisition.*blocked' docs/data
```

Its **final rg exited 1 because it found no stale wording**. It was not a failed
whitespace or credential-exclusion check. The earlier captured output shows that
the preceding commands completed and printed the expected exclusions and status.
The no-match diagnostic was reproduced separately before this report was updated.
The reporting problem was conflating a search's expected no-match exit with failure
of the entire verification. No Git ignore rules or unrelated files needed fixing.

Each current check was run as a separate command:

| Check | Exit / output | Interpretation |
|---|---|---|
| `git diff --check` | 0, no output | Tracked working diff whitespace passes |
| `git diff --cached --check` | 0, no output | Staged diff whitespace passes |
| `git check-ignore -v .local/census.json` | 0; `.gitignore:11:.local/` | Credentials ignored |
| `git ls-files -- .local/census.json data/raw data/staging .venv-data` | 0, no output | No private/bulk/venv paths tracked |
| `git check-ignore -v data/raw/probe.zip data/staging/probe.csv .venv-data/bin/python` | 0; rules at lines 15, 16, 12 | Intended exclusions work |
| `git check-ignore -v scripts/data/verify_phase1.py data/manifests/20261030T001729671553Z-fars.json docs/data/PHASE1_REPORT.md` | 1, no output | Expected: review artifacts are not ignored and remain trackable |
| `git ls-files --error-unmatch -- .local/census.json` | 1; unmatched path | Expected independent confirmation that credentials are not tracked |

A separate full-path audit checks **actual files**, not only probes, and both tracked
and untracked text files. Reproduce with:

```bash
.venv-data/bin/python scripts/data/verify_phase1.py
```

[git_verification.json](git_verification.json) records the latest exact counts,
ignored-path failures, trackability failures and whitespace failures. Untracked
files are checked with `git diff --no-index --check /dev/null <path>`: that mode
implies --exit-code, so status 1 with no diagnostics means file content differs,
not a whitespace defect. The verifier distinguishes that normal result.
No failures remain in the latest audit. Credential file mode is 0600 and directory
mode 0700. All actual raw/staging/venv files are ignored and no protected files are
tracked. All scripts/manifests/documentation remain trackable.

The leakage audit privately compares the configured key in memory, never printing
its value or matched excerpts. It scans workspace artifacts including raw/staging,
all manifests and the four repository Git logs; it also checks long credential
query-token patterns and manifest URL fields. **No key matches, suspicious query
values or unredacted manifest credential fields were found.** Scope excludes the
private configuration itself, venv/node_modules/caches and Git objects; external
shell histories or application/session logs outside this workspace were not read.
This is the measured scope, not a universal claim about every log on the machine.

## All 17 offline tests and current results

Command: `.venv-data/bin/python -m unittest discover -s scripts/data -p 'test_*.py' -v`.
Current rerun: **17 tests, all PASS, 0 failures, 0 errors**; full names/results
and timestamp are preserved in [test_results.json](test_results.json). Fixtures are synthetic
and isolated from production source data. Names below are methods in
`scripts/data/test_pipeline.py`; first 13 are ContentTests, last four PaginationTests.

| Test name | What it verifies | Result |
|---|---|---|
| `test_duplicate_and_missing_keys_are_reported` | Duplicate-key excess, absent key and blank numeric values reported, without dropping zero | PASS |
| `test_exception_url_not_logged` | A fixture secret embedded in an exception URL is not persisted in the manifest | PASS |
| `test_html_rejected_as_data` | HTML error content rejected for JSON, CSV and ZIP inputs | PASS |
| `test_irs_date_tokens_distinguish_blanks_zero_and_invalid` | YYYYMM blanks, zero tokens and invalid months remain separate diagnostics | PASS |
| `test_json_error_not_valid_zip` | JSON error body rejected as a ZIP | PASS |
| `test_missing_measure_pairs_are_not_filled` | Absent tract/measure pair reported; source row count unchanged | PASS |
| `test_no_key_in_redacted_url` | Key query value removed while a REDACTED marker remains | PASS |
| `test_ragged_csv_rejected` | CSV rows with extra fields rejected | PASS |
| `test_raw_bytes_and_hash` | Exact response bytes and byte count retained; fixture key absent from manifest | PASS |
| `test_real_zip_structure` | A valid in-memory ZIP is accepted and member list returned | PASS |
| `test_special_numeric_values_not_cleaned` | Negative ACS sentinel preserved in frequencies; NaN rejected as finite numeric | PASS |
| `test_tls_verification_enabled` | Hostname checking and CERT_REQUIRED remain enabled | PASS |
| `test_truncated_dbf_rejected` | Truncated/unsupported DBF rejected | PASS |
| `test_changing_source_rejected` | CDC before/after count mismatch rejected | PASS |
| `test_duplicate_page_rejected` | Repeated CDC key in a page rejected | PASS |
| `test_incomplete_page_rejected` | Short CDC page rejected | PASS |
| `test_reconciliation` | Complete CDC fixture yields matching counts and unique records | PASS |

Precision limits: the raw-byte test's name mentions hash, but its assertions check
retained bytes/count and redaction; live SHA256 assurance comes from profiler
reverification, not an additional hash assertion in that test. The changing-source
fixture changes counts, not metadata timestamps. These tests do not validate every
live source semantic, all DBF layouts, MIME extraction or geometry. MIME extraction
was separately checksum-checked and the manual pages inspected; live national FARS
keys, date validity and repeated-ZIP equality were independently checked.

## Remaining decisions and stop boundary

The requested initial-six CDC and initial fatal-crash documentation gaps are closed.
There is no current credential, Git-exclusion or whitespace blocker. Remaining
limitations are explicit: some online policy/definition pages are not pinned as raw
HTML because direct retrieval returned 403; the other 34 CDC measures and FARS
extensions remain unapproved for initial exposure. Preserve reviewed documentation
versions when preparing a future curated release. No source promises eternal
immutability, and no specific reason was established for missing CDC pairs/tracts.

Geometry validity, geographic-vintage compatibility and FARS spatial assignment
remain unperformed. Source/target meaning, scope selection, optional-field/sentinel
rules, conceptual cardinalities, keys/FDs and normalization require review before
schema implementation. The requirements deadline discrepancy remains unresolved
(Nov 4 Wednesday versus playbook Nov 2 Monday).

**Curated source-data rows remain 0. Database-loaded rows created by this work remain
0.** Extracted manuals are documentation derivatives, not curated data rows. No
external/shared database was queried; independent database contents remain unknown.
No schema, database, backend, frontend, deployments or cloud resources were
implemented; no commits or pushes were made. Phase 1 stops here for review.
