# Baseline-to-proposed design changes

Baseline: the supplied team conceptual image and Relational Schema.pdf. Revised design: conceptual_model.json → relational_schema.json, proposed only. Existing source documents are preserved. No SQL implementation or database has been created.

| Original relation / capability | Revised outcome and reason |
|---|---|
| User | Retain profiles, private contact/location and map visibility. Authentication ownership deferred; no password store is implemented or proposed here. |
| Admin | Retain partial User subtype and real reviewer role. |
| Message | Retain sender/recipient and message attributes. |
| Connects | Retain directed requester/addressee pair identity; reject self-links. Reverse requests are distinct. The earlier undirected wording was corrected during design consolidation; see docs/review/CHANGELOG.md. |
| RecommendsUser | Retain recommendation feature/components; add RecommendationPolicy identity and compute score rather than store a redundant total. |
| Issue | Retain core issue ownership/content; imported evidence does not create issues. |
| LocalIssue | Retain subtype; geography bridge supports place identity beyond city labels. |
| WorldIssue | Retain subtype; no new cover/disjointness assertion. |
| Category | Retain identity/description. |
| BelongsTo | Retain issue–category membership. |
| InterestedIn | Retain user–category interests. |
| Follows | Retain user–issue follows. |
| RecommendsIssue | Retain original issue recommendation components; explicit policy identity and derived total. |
| Comment | Retain content, author and issue; parenthood moved to CommentReply with same-issue/cycle constraints. |
| Report | Retain optional issue/comment targets as exactly-one target; reviewer optional while pending, real Admin needed on completion. |
| Opportunity | Retain creator/issue and independent organization display text; optional verified provider Organization link is separate from a label. |
| VolunteerShift | Retain opportunity subtype and feature attributes. |
| Petition | Retain opportunity subtype and feature attributes. |
| Event | Retain opportunity subtype/venue relationships. |
| Contribution | Retain contribution semantics; direct ContributionIssue XOR ContributionOpportunity prevents conflicting copied issue identifiers. An opportunity determines its supported issue. |
| Location | Retain city/venue role; add Geography/Scheme/Scope/Boundary rather than treating a city label as a tract key. |
| Dataset | Retain publisher product; split DatasetVersion, SourceAsset, optional AssetUpload and actual curation/lineage records. No fabricated uploader. |
| Column | Retain weak field metadata under its physical SourceAsset; unpopulated until actual metadata is produced. |
| Statistic | Retain manual statistic capability as Evidence subtype with no fabricated rows; typed Observation/Series/Indicator/Period/Uncertainty supports imported data. |
| AnalysisQuery | Retain query and primary dataset; add exact AnalysisInput versions for truthful reproducibility. |
| AnalysisResult | Retain weak query-owned results, not imported as synthetic analysis. |

## Necessary data-layer changes

Versioned source identity, stable source-row keys, restricted raw values, actual actor provenance, typed observations and uncertainty, derived-input lineage, geography scheme/vintage review, reusable issue evidence, crash identity versus captured fact, and organization identity versus snapshot are necessary to represent the acquired data truthfully. Separating repeated dictionaries and semantic keys removes update anomalies; the FD worksheet explains each decomposition.

Contribution consistency, same-issue replies and optional moderation targets/reviewers repair logical gaps in the supplied design. Their Python contract tests demonstrate intended rules; they are not database enforcement. Recommendation policy identity makes the original scored recommendations reproducible and avoids claiming a stored redundant score satisfies BCNF.

## Optional product decisions deferred

No new Action/participation product, feed ranking, eligibility engine, IRS relevance classifier, inferred service area, automated issue creation, spatial crash enrichment or causal health interpretation is introduced. Original User and Issue recommendation features and analysis are retained; the playbook's alternative advanced-feature suggestions do not replace them. Local/World cover rules, opportunity subtype exclusivity and authentication-provider ownership require product/team review. No UI, API, authentication or recommendation algorithm has been built.

The supplied course sheet names MySQL, while the current task requests a proposed PostgreSQL loading order. That platform choice and the inconsistent course/playbook dates require instructor/team confirmation before Stage 3 implementation; neither blocks these platform-neutral curated files and proposed relations.
