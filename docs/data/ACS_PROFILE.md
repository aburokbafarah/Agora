# ACS acquired-source profile

Run: `20261029T062040457756Z-acs`, 2026-10-29 UTC. Exact raw asset locations,
redacted URLs, retrieval times, bytes, content types and SHA256 are recorded in
`data/manifests/20261029T062040457756Z-acs.json`. Profiling reverified checksums.
Complete column/type/missingness/code statistics are in `profiles.json`.

- Four table responses: B01003, B19013, B25064, B25070.
- Each contains 1,696 Indiana tract rows; 6,784 source table records total.
- Identical geography sets across tables, no duplicate or missing source keys.
- Source key: `(state, county, tract)` within each table/release. Profile combines
  the four tables on that key for inspection only; no production rows are generated.
- Period: 2020–2024, ACS 2024 five-year release. Census API returns estimates/MOEs
  as strings, annotations separately; raw values remain unchanged.
- Population estimates range from 0 to 14,763; no negative population estimates.
- Median household income has 20 `-666666666` estimate codes; median rent has 93.
  These are special values, not negative dollars. No values were replaced with zero.
- Income MOE has 20 `-222222222` and one `-333333333` codes. Rent MOE has 93
  `-222222222` and two `-333333333` codes. Preserve annotation fields and consult
  publisher guidance before curation. Raw maxima 250001 income / 3501 rent also
  require annotation/top-code interpretation, not literal exact-value assumptions.
- Selected numeric E/M fields have no blank/null values, but this does not mean all
  estimates are usable: sentinel/annotation interpretation is essential.
- B25070 contains all 11 selected estimate bins/totals and their MOEs/annotations.
  No rent-burden percentage or derived MOE was calculated.
- All four group dictionaries and the full variable dictionary were downloaded.
  The configured terms-document URL returned HTTP 404; reuse-documentation review
  remains incomplete despite successful data acquisition.
- CDC/TIGER inputs are now acquired; their identifier comparison is reported in
  PHASE1_REPORT.md and profiles.json. Boundary compatibility remains unverified.
  No geometry, cleaning, integration, or load
  is claimed. No users, issues, opportunities or participation were invented.

Stage 3 interpretation: 6,784 is the count of downloaded table rows, not a count
of unique tracts or database-loaded observations. There are 14 selected estimate
variables per tract, but a final usable-observation count requires sentinel and
annotation review. MOEs and annotations are attributes, not extra independent facts.
The >10,000 / five meaningful relations criterion is not yet demonstrated.

## Documentation follow-up — 2026-10-30 UTC

Supplemental documentation run `20261030T000250427571Z-acs` acquired corrected
[API terms](https://www.census.gov/data/developers/about/terms-of-service.html) and
[annotation guidance](https://www.census.gov/data/developers/data-sets/acs-1year/notes-on-acs-estimate-and-annotation-values.html).
The original run's terms failure is historical. The guide explicitly covers
five-year medians: `-666666666` represents an unavailable estimate (including
specified sampling/median cases), `-222222222` an unavailable MOE, and
`-333333333` an MOE unavailable for an open-ended median interval. A `median+`
annotation describes the highest open-ended interval, not an exact dollar value.
Do not interpret 250001/3501 as exact income/rent measurements. Raw bytes remain
unchanged; reviewed curation rules have not yet been implemented.
