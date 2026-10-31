# CDC PLACES: initial measure acceptance

Reviewed 2026-10-30 UTC against official CDC pages and immutable acquired data run
`20261030T000046831896Z-cdc`. Scope comes from section 3 of the team's playbook:
ACCESS2, DIABETES, OBESITY, MHLTH, LACKTRPT and HOUSINSECU.

**Acquired:** 40 measures / 67,398 Indiana records. **Documentation-approved by
this technical review for initial descriptive use:** the six measures below,
10,110 Indiana records / 492 St. Joseph County records. **Not approved for initial
exposure:** the remaining 34 measures (57,288 Indiana / 2,788 local records), even
though acquired. This decision is confined to definition/interpretation acceptance;
it does not claim team product approval, reviewed spatial compatibility, curation,
loading or implemented UI. No display, ranking or derived measure is implemented.

## Measure definitions and permitted interpretation

All six have observed reference year **2023**, release **2025**, source unit **%**,
and estimate type **CrdPrv (crude prevalence)**. Each has 1,685 statewide and 82
county-18141 observations, with unique complete source keys and no missing value
or CI fields. Each percentage uses its own eligible population below, not all
residents and not a shared cross-measure denominator.

| Code / accepted label | Definition of estimated outcome | Population universe | Case-definition period | Measure-specific limit / source |
|---|---|---|---|---|
| ACCESS2 — current lack of health insurance | No current health-insurance coverage | Adults aged 18–64 | Current at survey | May miss intermittent uninsured periods. Not all adults, children or an annual insurance-loss rate. [CDC Prevention, lack-of-insurance section](https://www.cdc.gov/places/measure-definitions/prevention.html) |
| DIABETES — diagnosed diabetes | Self-reported professional diagnosis, excluding diabetes occurring only during pregnancy | Adults aged ≥18 | Lifetime diagnosis reported at survey | Undiagnosed diabetes is not captured; not incidence, a clinical test, or a type-specific rate. [CDC Health Outcomes, diagnosed-diabetes section](https://www.cdc.gov/places/measure-definitions/health-outcomes.html) |
| OBESITY — obesity | BMI ≥30 kg/m² calculated from self-reported height/weight | Adults aged ≥18 with eligible height/weight/BMI responses | Current at survey | Self-report tends to understate BMI. CDC excludes height <3 or ≥8 ft, weight <50 or ≥650 lb, BMI <12 or ≥100. Not directly measured adiposity. [CDC Health Outcomes, obesity section](https://www.cdc.gov/places/measure-definitions/health-outcomes.html) |
| MHLTH — frequent mental distress | Mental health not good on ≥14 of the preceding 30 days | Adults aged ≥18 | Past 30 days | Self-assessment including stress/emotional difficulties; not diagnosed mental illness or mean unhealthy days. [CDC Health Status, frequent-mental-distress section](https://www.cdc.gov/places/measure-definitions/health-status.html) |
| LACKTRPT — lack of reliable transportation | Unreliable transportation prevented appointments, meetings, work or obtaining daily necessities | Adults aged ≥18 | Past 12 months | Optional BRFSS module; availability depends on state participation. Not transit supply, car ownership or all transportation difficulty. [CDC Social Needs, transportation section](https://www.cdc.gov/places/measure-definitions/health-related-social-needs.html) |
| HOUSINSECU — housing insecurity | Unable to pay mortgage, rent or utility bill | Adults aged ≥18 | Past 12 months | Optional module. Does not cover all instability, crowding, neighborhood safety, quality or moves; not the ACS renter-household rent-burden denominator. [CDC Social Needs, housing-insecurity section](https://www.cdc.gov/places/measure-definitions/health-related-social-needs.html) |

BRFSS supplies survey responses; PLACES estimates aggregate prevalence using small-area
modeling. The survey's scope is noninstitutionalized adults; do not present these
as clinical observations of every resident. [2023 BRFSS overview, pp.1–2](https://www.cdc.gov/brfss/annual_data/2023/pdf/overview_2023-508.pdf)

## Reference periods, uncertainty and shared limits

The [2025 release notes](https://www.cdc.gov/places/current-release-notes/index.html)
identify 35 measures using 2023 BRFSS, and five carried from 2022. All six selected
measures are 2023 in the acquired rows; none is among the five carryovers.
Case-definition recall windows above are distinct from survey reference year and
publication year. They are not current October 2026 observations. PLACES uses
2019–2023 ACS contextual inputs, not our separately acquired 2020–2024 ACS estimates.

[CDC methodology](https://www.cdc.gov/places/methodology/index.html) describes
multilevel regression/poststratification and simulation-based 95% confidence
intervals. Retain those intervals with every displayed estimate. No age-adjusted
tract estimates were acquired or approved. Population composition can affect
crude comparisons; do not interpret a higher value as a causal effect.

[CDC FAQs](https://www.cdc.gov/places/faqs/index.html) restrict interpretation to
aggregate populations and caution against point-estimate-only comparisons. Do not
use PLACES to measure local intervention effects, infer individual health, or
combine measures into a prevalence total. No unweighted tract averaging, invented
uncertainty, causal housing-health inference, overall-health ranking, local time-trend
claim or inferred exact affected-person count is approved. ACCESS2's eligible population is narrower than TotalPop18plus.

CDC's general availability rule uses an adult population threshold. That rule
alone does not diagnose the two absent MAMMOUSE/TEETHLOST pairs or the eleven
TIGER-only tracts; do not fill them or label specific reasons without evidence.
The six accepted measures have complete observed tract coverage within the 1,685
CDC tracts; they do not extend to the eleven absent CDC geographies.

## Evidence and reuse decision

The official definition pages, release notes, methodology and FAQs were read through
web retrieval. Direct downloader requests returned 403 in documentation run
`20261030T001319740766Z-cdc`; there are no invented raw HTML assets or hashes for
those failed requests. This review records URLs and paraphrased decisions rather
than claiming an offline-frozen copy of those pages. The dataset's acquired
[metadata](https://data.cdc.gov/api/views/cwsq-ngmh.json) declares Public Domain and
CDC/NCCDPHP/Division of Population Health attribution. Credit that source and retain
release/reference-year/estimate-type labels. Acquisition alone approves no measure.

Reopen acceptance before adding any of the 34 other measures, changing release,
using different universes, aggregating, ranking, calculating rates, or claiming
cross-release trends. Machine-readable definitions, counts and approval status are
in [cdc_measure_acceptance.json](cdc_measure_acceptance.json).
