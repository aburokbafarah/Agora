# Design: full proposal versus implemented slice

The [closure-v1 conceptual explanation](../../docs/review/model/CONCEPTUAL_MODEL.md), [editable JSON](../../docs/review/model/conceptual_model.json), [overview](../../docs/review/model/overview.svg) and [offline conceptual gallery](../../docs/review/model/conceptual_ER.html) describe the **42-relation recommended full product**, including features absent from SQL. They are not an exact 42-table deployed schema. Detailed panels live beside the gallery. Team approval is not inferred.

Read [compact schema](../../docs/review/model/COMPACT_SCHEMA.md), [relational JSON](../../docs/review/model/relational_schema.json), [FD worksheet](../../docs/review/model/FD_WORKSHEET.md), [FD analysis](../../docs/review/model/FD_ANALYSIS.md), [rationalization](../../docs/review/RELATION_RATIONALIZATION.md) and [closure decisions](../../docs/review/DESIGN_CLOSURE.md). Inherited keys, weak joint identification, Cites attributes, role-keyed DerivationInput and directed requester/addressee Connects are deliberate. Lossless/dependency reasoning is conditional on stated FDs; intentional architectural separation and cross-row assertions are distinguished from mathematical decomposition. No surrogate-key-only BCNF claim.

## Precise implemented subset

The exact subset is [stage3_scope.json](../../docs/review/stage3_scope.json), restricted to its `stage3_relations` list, translated by cumulative [SQL migrations](../../db/migrations/0001_foundation.sql) through 0012. Scope JSON's design-time `actual_loaded_rows: 0` is historical metadata; current actual counts are in reconciliation, not silently rewritten. The following is a subset reference, not a new conceptual ER model.

**24 domain relations:** `dataset`, `dataset_version`, `source_asset`, `source_record`, `geography`, `geography_boundary`, `indicator`, `period`, `evidence`, `observation_series`, `observation`, `uncertainty_method`, `crash_record`, `geography_compatibility`, `user`, `admin`, `location`, `issue`, `local_issue`, `category`, `belongs_to`, `local_issue_geography`, `issue_evidence`, `comment`.

**18 final additions, unimplemented in this slice:** `analysis_input`, `analysis_query`, `analysis_result`, `comment_reply`, `connects`, `contribution`, `derivation_input`, `event`, `follows`, `interested_in`, `opportunity`, `opportunity_geography`, `organization`, `organization_snapshot`, `petition`, `report`, `volunteer_shift`, `world_issue`.

Core paths: Dataset → DatasetVersion → SourceAsset → SourceRecord → Observation/CrashRecord/Boundary witnesses; Evidence identifies Observation or CrashRecord; Observation → Series → Indicator/Period/UncertaintyMethod/capture, and → Geography. Geography → parent Geography and versioned Boundary. Civic path (currently empty): AppUser/Admin → Issue → LocalIssue → explicit Geography, BelongsTo → Category, IssueEvidence → Evidence, Comment → Issue/author. No LocalIssue/WorldIssue totality or exclusivity is imposed.

Physical `agora.app_user` maps logical `user`; other logical relation names map to `agora.<snake_case>`. Projection `geometry_wkb_hex` becomes BYTEA `geometry_wkb`; no PostGIS installation was used. Four operational tables `agora_meta.schema_migration` and `agora_meta.import_release` plus `agora_meta.comment_submission` and `agora_meta.retired_auth_subject` record applied hashes, publication identity, submission reservations and identity-removal denial; they do not raise the domain table count or substantive rows.

Read [implemented constraints/protocol](../06_IMPLEMENTATION_AND_TESTING/README.md). Full conceptual keys/FDs are a contract for review; the actual SQL defines current enforced constraints. Same-issue CommentReply, contribution target/ownership, provider coverage and full analytical lineage are not implemented merely because they appear in a diagram.

Backend addendum: [BACKEND_SCHEMA_NOTES](../../docs/implementation/BACKEND_SCHEMA_NOTES.md) specifies Comment.revision and operational keys/FDs. Baseline full conceptual model remains a preserved recommendation; actual SQL includes these documented backend details.

Focused backend v2 adds only 0012 backend_comments: public visible fields plus per-viewer is_owner, computed from verified active profile and actual author key, never persisted or inferred from names. No relation/FD/count change; schema addendum explains the boundary.
