# Source inventory — current acquisition evidence

Updated 2026-10-30 UTC. Pilot: South Bend / St. Joseph County 18141, with relevant
Indiana comparisons. [PHASE1_REPORT.md](PHASE1_REPORT.md) contains the current
acceptance assessment; [profiles.json](profiles.json) contains actual field-level
statistics. Historical blocked attempts remain in data/manifests, superseded for
availability by the successful data snapshots below.

| Source | Successful data snapshot | Profiled scope |
|---|---|---|
| CDC PLACES 2025 | `20261030T000046831896Z-cdc` | 67,398 Indiana observations, 22 columns |
| TIGER/Line 2024 | `20261030T000103862201Z-tiger` | 1,696 Indiana tract attributes, 13 columns |
| IRS EO BMF | `20261030T000106642583Z-irs` | 44,650 Indiana registrations, 28 columns |
| FARS 2023 | `20261030T000109067950Z-fars` | 848 Indiana crashes from 37,769 national rows, 80 columns |
| ACS 2024 five-year | `20261029T062040457756Z-acs` | 6,784 source table rows; 1,696 distinct tracts |

Exact URLs and keys: [source catalogue](../../data/sources.json). Exact acquired
bytes/checksums/response headers and document failures: [manifests](../../data/manifests).
Bulk raw/staging assets are ignored by Git; no curated or database rows were created.

## CDC PLACES

[Dataset metadata](https://data.cdc.gov/api/views/cwsq-ngmh.json) identifies PLACES
Census Tract Data, 2025 release and declares Public Domain. Credit CDC, National
Center for Chronic Disease Prevention and Health Promotion, Division of Population
Health. The acquired metadata is the field dictionary; it is not a substitute for
reviewing each measure's population universe.

Actual key `(locationid, measureid, year, datavaluetypeid)` is complete and unique.
Forty measures cover 1,685 tracts; two missing combinations occur at `18157010400`
(MAMMOUSE, TEETHLOST). All acquired estimates are CrdPrv; reference years are
2022/2023, distinct from the 2025 release. Percentages are model-based estimates,
not patient records. Preserve confidence limits and universes; do not average
tract prevalence into county prevalence without an appropriate method.

Pagination counts and metadata version fields match before/after; this is not a
server-side transaction guarantee. Original terms endpoint returned 404;
[methodology](https://www.cdc.gov/places/methodology/index.html) and
[definitions](https://www.cdc.gov/places/measure-definitions/index.html) returned
403 to the downloader. The six playbook-selected initial measures are now documentation-approved for
descriptive use after official web retrieval; the other 34 remain unapproved for
initial exposure. See [CDC_MEASURES.md](CDC_MEASURES.md). Failed direct requests
remain historical transport results, not an unresolved definition review.

## TIGER/Line

[Indiana archive](https://www2.census.gov/geo/tiger/TIGER2024/TRACT/tl_2024_18_tract.zip)
and [2024 technical documentation](https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2024/TGRSHP2024_TechDoc.pdf)
were acquired. Observed DBF schema matches Appendix G-4: STATEFP, COUNTYFP,
TRACTCE, GEOID, GEOIDFQ, NAME, NAMELSAD, MTFCC, FUNCSTAT, ALAND, AWATER,
INTPTLAT, INTPTLON. GEOID is unique; identifiers remain text. Area units are m².
The .prj declares NAD83, but no geometry validity or reprojection was checked.

Technical-document sections 1.1–1.2 permit reproduction with Census citation and
specify trademark and positional-use limits. Corrected
[public-access policy](https://www2.census.gov/foia/ds_policies/ds027.pdf) was acquired
in documentation run `20261030T000259498192Z-tiger`; the original terms URL was 404.
There are 82 county 18141 tracts. Full CDC matched/unmatched sets are in profiles.json;
identifier equality does not establish geometry/vintage compatibility.

## IRS Indiana EO BMF

[Mutable Indiana file](https://www.irs.gov/pub/irs-soi/eo_in.csv),
[November 2023 dictionary](https://www.irs.gov/pub/irs-soi/eo-info.pdf),
[publisher page](https://www.irs.gov/charities-non-profits/exempt-organizations-business-master-file-extract-eo-bmf)
and [reuse policy](https://www.irs.gov/about-irs/use-of-content-from-irsgov) were acquired.
All 28 observed headers match the dictionary inventory. EIN is a unique nine-digit
text key within this snapshot; across time use snapshot + EIN. RULING/TAX_PERIOD
are YYYYMM tokens, not retrieval dates. Preserve signed financial values and blanks.

NTEE has 16,044 blanks, TAX_PERIOD 10,419 blanks, and RULING 224 zero tokens.
No other nonblank invalid YYYYMM format/month tokens were observed. Four local
mailing-city filters identify 1,514 candidates; mailing addresses do not establish
service coverage, opportunities or county residence. STREET remains private raw
context and is not printed in reports. Reuse policy permits federal-employee
content copying, requests credit, and distinguishes third-party rights/endorsement.
The live file is pinned by retrieval/hash, not assumed to share the page-posting date.

## NHTSA FARS

[2023 national CSV archive](https://static.nhtsa.gov/nhtsa/downloads/FARS/2023/National/FARS2023NationalCSV.zip)
was acquired, retaining every archive member. Only accident.csv is profiled; the
ignored Indiana working extract retains source strings. National rows: 37,769;
Indiana rows: 848; scope exclusions: 36,921. Key `(YEAR, ST_CASE)` is complete and
unique in the Indiana extract. County 141 contains 28 fatal crashes; statewide
fatalities sum to 904. Other archive members are not extra accepted relations.

Acceptance follow-up verified the actual 2023 coding manual 813695, cover April
2025 (Revised), and the 2023 Final release dated 2026-04-01. A fresh ZIP checksum
equals the retained snapshot. NHTSA ownership terms permit copying/distribution;
liability and no-endorsement caveats apply. The release notes explicitly cite the
1975–2024 analytical manual, whose historical tables were checked for 2023 coverage.
The single `99/99` time row is verified as unknown and remains raw. MIME-wrapped
manual responses were preserved and extracted as documentation derivatives. See
[FARS_REVIEW.md](FARS_REVIEW.md) for exact sources, pages, checksums and limits.
A broad coordinate bounding-box screen passed;
no point-to-county/tract assignment or exposure calculation was performed. These
are fatal crashes, not all crashes or near misses.

## ACS

[2024 ACS five-year API](https://api.census.gov/data/2024/acs/acs5.html), four group
dictionaries and full variable dictionary were acquired. Groups B01003/B19013/
B25064/B25070 provide 14 selected estimates with MOEs/annotations per tract.
Reference period is 2020–2024. Estimates describe population, median household
income, median monthly gross rent, and rent-to-income categories. Preserve the
source units/universes and release metadata; do not average medians.

Corrected [API terms](https://www.census.gov/data/developers/about/terms-of-service.html)
and [estimate/annotation guidance](https://www.census.gov/data/developers/data-sets/acs-1year/notes-on-acs-estimate-and-annotation-values.html)
were acquired in documentation run `20261030T000250427571Z-acs`. Original terms
URL returned 404. API attribution requires a notice that Census does not endorse
or certify the product; source identification must not imply endorsement.
The guidance explicitly covers five-year median special values. See
[ACS_PROFILE.md](ACS_PROFILE.md) for sentinel/top-code treatment and limitations.
No private key is printed, logged or requested again.
