# Preliminary grain, key, and source-to-target inventory

Status: proposals based on source documentation and the team's playbook, not final
schema, approved conceptual ER model, cleaned exports, or implemented relations.
All five source datasets are now acquired and profiled; semantic acceptance remains conditional. The existing 26-relation
design and frontend are preserved. No migrations are introduced.

## Evidence and provenance

| Proposed relation / grain | Candidate identity to verify | Source-to-target mapping | Existing baseline comparison |
|---|---|---|---|
| Dataset: publisher product | publisher namespace + source code | source catalogue → name/publisher/landing URL | Extend Dataset semantics; preserve its application-facing name/source fields |
| DatasetVersion: immutable release/snapshot | dataset + release + snapshot | manifest release/time → version; IRS needs retrieval snapshot | New distinction; Dataset currently has one file_path and row_count |
| SourceAsset: exact received file/page | version + asset identity; SHA256 is integrity, not alone a universal semantic key | manifest URL/hash/bytes/content type/time → asset metadata | File metadata is currently on Dataset; multiple pages/assets require lineage |
| Geography: tract boundary at a vintage | geography type + GEOID + boundary vintage | TIGER GEOID/STATEFP/COUNTYFP/TRACTCE → identifiers; NAME/NAMELSAD → labels; ALAND/AWATER → m²; geometry/.prj → future GIS work | Location city/state/country key cannot represent tracts safely; preserve Location for existing city requirements |
| Indicator: versioned measure definition | namespace + source code + definition version + estimate type where relevant | CDC measureid/measure/unit/type/universe; ACS variable metadata → definition | Category is a civic classification, not a statistical measure; Statistic.label is insufficient as identity |
| Observation: estimate for geography, measure, period, method and release | version + geography + indicator definition + reference period + estimate type | CDC locationid/year/measureid/datavaluetypeid/data_value/CI/footnotes → evidence; ACS GEOID/variable/E/M/annotations → evidence | Statistic lacks geography and explicit measure/method identity; reconcile through extension or reviewed replacement, never force a fake issue FK |
| Crash: fatal crash within source version | version + YEAR + ST_CASE | FARS location codes/date/time/coordinates/FATALS/VE_TOTAL/context → event | No corresponding baseline event-evidence relation; Event is an opportunity subclass and should not represent a crash |
| Organization: institution identity | EIN when present; other publishers need their own namespace | IRS EIN/NAME/SORT_NAME → identity | Opportunity.organization is free text; no organization entity exists |
| OrganizationSnapshot: IRS facts at snapshot | organization + source version | IRS mailing fields/NTEE/status/tax period → source facts, not verified service coverage | New historical source-fact grain; avoid duplicating a changing IRS row as a new organization |

All imported source fields remain in raw assets. Proposed normalized storage selects
fields with application meaning; the profiler accounts for every observed column.
Exact target columns, types, mandatory status, FK actions, and field-level transforms
are deferred until actual profiles and schema review. Identifier text is never
converted to a floating-point key. CI limits, MOEs, and annotation fields stay
attached to their estimates; they do not inflate observation counts.

## Relationships requiring explicit semantics

- Issue cites observations/crashes through reviewed associations; bulk facts do not
  manufacture issues, user posts, or posters.
- Organization serves geography requires verified service evidence. Mailing addresses
  are not service-area associations. No such rows are produced in this phase.
- Organization/action, issue/action, and action/geography semantics must be reconciled
  with existing Opportunity and its subclasses before adopting playbook Action names.
- Participation requires real user activity. IRS/FARS/CDC/ACS do not supply it.
- CDC-to-TIGER exact-ID comparison produces matched and both unmatched sets statewide
  and locally when both sources are acquired. A match is not a spatial-vintage proof.
- FARS-to-tract assignment requires validated GIS geometry/coordinates; preserve
  county fallback and unknown/ambiguous assignment rather than guessing.
- A tract × indicator analytical comparison must aggregate crash events first.
  Never multiply each crash by all health observations, nor infer county medians
  or prevalence from invalid arithmetic.

## Conceptual and normalization review still required

Dataset versions/assets, geography versions, indicators, observations, crashes and
organizations have distinct meanings and lifecycles. Model these meanings and
cardinalities first, reconcile with the team's conceptual diagram, then translate.
Do not copy foreign-key columns into a purported final conceptual model.

For each accepted relation record all semantic FDs and candidate keys, including
alternate natural keys. Test observed key violations without treating snapshot
uniqueness as a proof. For each decomposition, document a lossless-join argument
using unique join keys/FDs and evaluate dependency preservation; use a justified
dependency-preserving 3NF alternative if BCNF loses an important dependency.
No final normal form is claimed here.

## Stage 3 volume assessment

Actual profiles now support 1,696 TIGER Geography candidates, 40 CDC Indicator
candidates, 67,398 uniquely keyed CDC Observation candidates, 848 Indiana Crash
candidates and 44,650 EIN-keyed Organization candidates. These are source-supported
proposal counts, not approved target populations or a final schema. IRS snapshot
facts should not create duplicate organization identities across retrievals.
ACS adds 6,784 table rows / 1,696 tracts with 14 selected estimate variables, whose
usable observation count remains subject to annotation and sentinel review.
Curated rows: **0**. Database-loaded rows created by this phase: **0**.
No external/shared database was inspected; its independent state is unknown.

Actual raw volume exceeds 10,000, but the loaded-record / five meaningful relations
requirement is not demonstrated. Geographic relevance, statistical universes and
selection/exclusion rules must be accepted before final target counts are claimed.

A defensible future five-relation foundation is Geography, Indicator, Observation,
Crash, and Organization, subject to profile and product-scope review. Statewide
health evidence and organization comparison data may provide substantial volume;
the local pilot remains the product focus. Whether every statewide organization
belongs in the published app must be reviewed rather than importing unrelated
registrations purely for the threshold. If filters reduce useful volume, report
that honestly and reassess relevant sources.

Record counts must separately report raw national FARS rows, scope exclusions,
Indiana rows, rejects, genuine observations, and curated outputs. A single ACS
wide row can yield distinct variable observations with different meanings, but its
MOEs/annotations are not extra production facts. Do not add repeated snapshots,
duplicated asset links, category cross-products, or synthetic users to reach the
threshold. Provenance rows may be counted transparently but are not a substitute
for five meaningfully populated application relations.

## Revision log

2026-10-29: Phase 1 proposes the distinctions above because the baseline city
location, issue-bound Statistic, and free-text organization cannot capture the
documented tract/source/period/organization semantics without ambiguity. No design
artifact, frontend, relational schema, or database was changed. Revisions remain
pending actual source profiles and team review.

2026-10-30 UTC: Actual profiles now validate the proposed within-snapshot keys
without duplicates/missing values. Geography has 1,685 statewide CDC/TIGER matches,
11 TIGER-only IDs and no CDC-only IDs; county 18141 matches all 82 tracts.
CDC is crude prevalence at tract × measure × reference year (2022/2023), not a
2025 annual measurement. Two absent measure combinations must stay absent.
IRS NTEE/date/financial blanks require optional source-fact fields, not invented
classifications or zero amounts. FARS YEAR/ST_CASE remains version-scoped and fatal
crash-specific. ACS open-ended medians and unavailable E/M values require retained
annotation semantics. These findings strengthen the proposed version/geography/
indicator/source-fact distinctions; they do not authorize a schema replacement.
The six initial CDC measure definitions/universes and FARS 2023 manual, final
release and reuse are now verified; see CDC_MEASURES.md and FARS_REVIEW.md. Other
measures/fields, curation rules and geometry remain outside initial acceptance.

## Phase 2 implementation

The accepted Phase 1 mappings above are preserved. Actual curation uses [PHASE2_MAPPING.md](PHASE2_MAPPING.md) and its JSON companion, including 227 field dispositions, source keys, censoring, formulas and geography-vintage rules. See [PHASE2_REPORT.md](PHASE2_REPORT.md) for actual output counts.
