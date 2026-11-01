# Local housing demo proposal — approval required

Status: **draft file only; not inserted, not published, no privileges granted**. This is proposed administrator-authored civic content built from existing public evidence, not a downloaded issue or a resident statement.

## Exact proposed issue

Title: **Understanding housing insecurity in Census Tract 1.00, St. Joseph County**

This issue asks how to interpret housing insecurity in Census Tract 1.00 (18141000100), St. Joseph County, Indiana. CDC PLACES 2025 reports a modeled 2023 adult housing-insecurity point estimate of 24.7% (95% confidence interval: 21.6%–28.2%), describing inability to pay mortgage, rent or utility bills during the prior 12 months. Separately, ACS 2020–2024 estimates median monthly gross rent for renter-occupied housing units paying cash rent at $1,268 (90% margin of error: ±$611).

These indicators have different periods and population universes and do not identify the same households. They do not establish current 2026 conditions, individual need, causes, provider eligibility or available housing/services. No county-wide estimate, trend or derived rent-to-income ratio is claimed.

## Category, scope and administrator

- Category ID/name: `housing` / **Housing**. Description: “Housing costs, insecurity and related public evidence.” This is proposed team configuration, not external-source data.
- Explicit reporting scope: **geo:2020:tract:18141000100** only. County 18141 is geographic context, not a claim that these tract estimates represent the county.
- Local civic status: `open`; content_origin: `administrator_curated`; eventual flow draft/pending_review → publication only after actual review.
- Intended administrator: **unassigned**. No genuine consenting identity/profile has been supplied or verified. Neither login nor this draft grants authority. The exact verified profile and an explicit local designation/publication approval are required before any role/content write.

## Exact citations and caveats

### HOUSINSECU

- Evidence ID: `obs:72550d1d4585a553d10eb6e19b12e158d0293348397502ab954f0d0d39810cd6`.
- Capture: `20261030T000046831896Z-cdc`.
- Population: Adults aged ≥18. Value: 24.7 percent.
- 95% CI: 21.6–28.2.
- Source URL: [captured publisher request](https://data.cdc.gov/resource/cwsq-ngmh.json?%24where=stateabbr%3D%27IN%27&%24order=locationid%2Cmeasureid%2Cyear%2Cdatavaluetypeid&%24limit=10000&%24offset=50000).
- Natural source key: `{"datavaluetypeid":"CrdPrv","locationid":"18141000100","measureid":"HOUSINSECU","year":"2023"}`; row ordinal 3545.
- Asset SHA-256: `2c875013d586095d8efbcabeaeae7c1618d4b19f149efdb75ec78e62a024426b`.
- Exact proposed citation rationale: Provides a modeled adult housing-insecurity estimate for this explicitly scoped tract, with its 2023 reference and 95% confidence interval; it is not patient or household-level evidence.

### B25064_001

- Evidence ID: `obs:f78de0abc06f625bd983fdbababbb53ad4f6d5e379c44a19e1c28a5ef1959bb8`.
- Capture: `20261029T062040457756Z-acs`.
- Population: Renter-occupied housing units paying cash rent. Value: 1268 USD_per_month.
- 90% MOE: ±611.
- Source URL: [captured publisher request](https://api.census.gov/data/2024/acs/acs5?get=NAME%2CB25064_001E%2CB25064_001M%2CB25064_001EA%2CB25064_001MA&for=tract%3A%2A&in=state%3A18+county%3A%2A&key=REDACTED). Census key is REDACTED; no credential is included.
- Natural source key: `{"county":"141","state":"18","tract":"000100"}`; row ordinal 1345.
- Asset SHA-256: `5612948bde8c417aa9b9b4e340ba234fe4f68093120dbcdb6382dff6a19ffd36`.
- Exact proposed citation rationale: Provides separate 2020–2024 cash-rent median context for the same reporting tract with its attached 90% MOE; it is not a current asking-rent quote or a denominator for the adult prevalence estimate.

## Proposed genuine comment exercise — user must confirm their intent

If the consenting user chooses this as an honest demonstration question, proposed create text:

> [Local demo] I am checking how to read these sources. Do the ACS median-rent and CDC adult housing-insecurity estimates describe different populations and periods?

Proposed explicit edit:

> [Local demo] Clarifying my question: should I read these as separate contextual estimates, without dividing medians or treating them as current 2026 conditions?

These are suggestions for a genuine user's intentional demo, **not existing comments or simulated resident testimony**. The user must approve/enter their own text. Verify persistence after refresh, edit using current revision, then confirm deletion and absence; logout must remove private controls/state. No completed volunteering or fictional opportunity is needed. A second genuine account is optional and needs separate authorization; otherwise real two-owner browser verification remains pending alongside the existing isolated automated checks.

## Controlled publication, once approved

Follow [OPERATOR_WORKFLOW](../../backend/OPERATOR_WORKFLOW.md) and migration 0009. Verify real subject/profile mapping; confirm exact administrator designation separately; prepare category/issue/explicit scope/citations under the authorized real reviewer; enter pending_review and publish only after actual review. Preserve historical attribution and source evidence. No operator SQL, account creation or publication was executed to prepare this proposal.
