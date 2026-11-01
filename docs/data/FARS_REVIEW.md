# FARS 2023 documentation and release acceptance

Reviewed 2026-10-30 UTC. Data snapshot remains
`20261030T000109067950Z-fars`; no source data was replaced or curated.

## Exact documentation verified

The publisher's [2023 FARS/CRSS Coding and Validation Manual, DOT HS 813 695](https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/813695)
was downloaded in `20261030T001320654750Z-fars`. Its cover and technical report
page explicitly say **2023**, **April 2025 (Revised)**, NHTSA, **1,391 PDF pages**.
This is the actual year-specific coding manual, not a presumed adjacent-year match.
Its displayed revision label is not a claim of an exact revision publication day.

The received HTTP 200 body was labeled application/pdf but contained a multipart/form-data
body around one PDF attachment, filename `813695.pdf`. The origin of the wrapper (publisher versus intermediary) is not established.
The original validator
correctly rejected that body as a standalone PDF. The raw 18,407,940 bytes and
failed validation entry remain unchanged. The standard-library MIME parser extracted
the sole PDF payload (18,407,745 bytes) into ignored staging for inspection.
[Extraction provenance](FARS_DOCUMENTATION.json) records both SHA256 values and
the extraction script hash. `pdfinfo` and text extraction verified its identity;
the crash-time code table was also inspected visually.

Reproduce extraction without network or mutation of raw data:

```bash
.venv-data/bin/python scripts/data/extract_fars_manual.py data/manifests/20261030T001320654750Z-fars.json
```

The [2023 release notes](https://static.nhtsa.gov/nhtsa/downloads/FARS/2023/FARS2023%20Release%20Notes.txt)
explicitly direct analysts to the [1975–2024 analytical manual, DOT HS 813 794](https://rosap.ntl.bts.gov/view/dot/89797/dot_89797_DS1.pdf).
That manual was inspected as historical documentation: the code tables below
explicitly cover 2023 through date ranges such as 2010–Later or 2018–Later.
We did not assume a code from the 2024 data year applies backward. The analytical response was also MIME-wrapped and was extracted with recorded
[raw/derived provenance](FARS_ANALYTICAL_DOCUMENTATION.json). Its archived response
is in `20261030T002125391848Z-fars`; curl response headers were not captured, so
no HTTP header values are invented. The year-specific
manual remains the authority for detailed 2023 collection/coding instructions.
Candidate analytical manual 813706 returned 404; it is no longer a blocker for the
bounded review because the final release notes identify the applicable replacement.

## Release/revision identity

Official release notes list:

| Date | Publisher-described change | Relevance here |
|---|---|---|
| 2025-04-08 | First 2023 annual file | Historical; not the retained final snapshot |
| 2025-07-03 | ACC_TYPE detail restored in vehicle file; notes explicitly refer to 2022 PC23 documentation | Vehicle table is not profiled/exposed in this phase; no unverified crash-type interpretation adopted |
| 2026-04-01 | First 2023 final file | Applicable release for retained national CSV ZIP |

The [official National directory](https://www.nhtsa.gov/file-downloads?p=nhtsa/downloads/FARS/2023/National/)
links the exact FARS2023NationalCSV.zip and reports its April 1, 2026 update.
A fresh independent ZIP verification in documentation run
`20261030T001729671553Z-fars` matched the original byte length (34,174,899) and
SHA256 exactly: `edde841eb493e55751961b36bac2d1ce8750f601cb8e6e183a525723bb62bab0`.
Both HTTP Last-Modified headers are `Wed, 01 Apr 2026 19:46:54 GMT`. Thus the
retained bytes match the publisher's currently served 2023 final file, not merely
a filename-based guess. No later change is listed in the acquired release notes.
“Final” does not guarantee that NHTSA will never revise historical files.

## Verified code semantics and observed findings

Page references below are **printed pages**, not PDF viewer indices. C denotes the
2023 coding manual; A denotes the release-notes-cited analytical manual.

| Field / concept | Verified reference and 2023 applicability | Decision and measured finding |
|---|---|---|
| ST_CASE / YEAR | C p.64, consecutive number; A p.31 explicitly 1975–Later | Six-character published ST_CASE combines state and case number; unique within year. Use source version + YEAR + ST_CASE across releases. Indiana working key is complete/unique. |
| STATE / COUNTY / CITY | C state-number table and p.73, county/city | STATE=18 selects Indiana; COUNTY=141 identifies local crashes. County special values: 000 not applicable, 997 other, 998 not reported, 999 unknown; none occurs locally or statewide in the Indiana extract. CITY 0000 not applicable, 9898 not reported, 9997 other: 470, 2, 1 Indiana rows respectively. Keep code strings/labels. |
| HOUR / MINUTE | C p.78; A pp.50–51, 2010–Later columns | 24-hour time; 99 is unknown for either component, not a valid time. Exactly one Indiana row has both 99. Do not create a timestamp or timezone for it. |
| LATITUDE / LONGITUD | C pp.107–108; A pp.62–63, 2018–Later columns | Published decimal-degree fields have special missing codes distinct from coordinates. All 848 Indiana rows pass the broad bbox screen; zero latitude/longitude missing sentinels observed. No geometry/county/tract assignment is established. |
| FUNC_SYS | C p.91 | Codes 1–7 cover interstate through local road classes. 96/98/99 indicate out-of-inventory/not-reported/unknown; none occurs in the Indiana extract. No road-class risk rate without exposure. |
| LGT_COND | C p.181 | 8 not reported; 9 reported as unknown. Seven Indiana rows have 9; none has 8. Do not infer light from hour. |
| WEATHER | C p.184 is select-all Weather.WEATHER; A pp.79–80 supplies the Accident-file derivation | Accident.WEATHER must not be treated as the complete multi-condition WEATHER table. No crash-summary 98/99 observed, but multi-condition interpretation is deferred; no extra table exposed. |
| FATALS | A p.89, 1975–Later; derived from person injury-severity data | Number of fatally injured people per crash. 848 crash rows sum to 904 fatalities; these counts are distinct. No persons/vehicles loaded. |

The analytical references are used only after checking their historical applicability.
For initially exposed fatal-crash counts/year/county/fatalities, the documentation
gap is closed. Additional fields/tables need their own exact mapping and code review
before curation or exposure; reading this manual does not accept all 80 columns.

## Reuse decision

[NHTSA Terms of Use, Ownership](https://www.nhtsa.gov/about-nhtsa/terms-use)
states that website information is public information which may be distributed or
copied. Its liability provisions disclaim accuracy/completeness warranties and
endorsement of products/services. Decision: public FARS data may be retained and
reused for the described civic/statistical use; credit NHTSA/FARS, identify 2023
Final, retrieval and checksum, preserve caveats, and do not imply endorsement.
The manual also provides public distribution and government-liability notices.
This decision does not cover NHTSA logos/trademarks, third-party linked content,
or confidential source records not contained in this public release.

Terms were read on the official website through web retrieval; the direct downloader
returned 403. No successful local terms HTML or checksum is claimed. Release notes
and the matching ZIP are pinned locally; policy and some online pages remain live
linked evidence. The exact old terms URL `/website-information` was invalid for
this review; `terms-use` is the verified ownership/reuse page.

## Remaining interpretation limits

FARS includes qualifying fatal motor-vehicle traffic crashes, with death within
30 days; it is not all crashes, all injuries or near misses. Indiana/local counts
are descriptive counts, not exposure-adjusted risk or causal attribution. Case
records and coordinates do not measure the safety of individual residents.
No GIS validity, overlaps, CRS transformation or tract assignment was performed.
Vehicle/crash-type, weather multi-response, person and vPIC extensions remain out
of the initial acceptance scope. Exact publication day of the revised coding manual
is not established beyond its cover's month/year label and pinned bytes.
