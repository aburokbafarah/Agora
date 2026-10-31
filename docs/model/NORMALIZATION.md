# FD, normalization and decomposition review

This is a proposed design for review, not an implemented schema. The editable
conceptual model was established before the relational worksheet was generated.
The team's supplied ER legend and relational-PDF translation rules are the local
instructor-convention evidence; no additional lecture notation was supplied.
Reasoning follows Garcia-Molina, Ullman and Widom: meanings/keys first, then
relationship translation and explicit FD analysis. No surrogate-key-only argument
is used as a proof of BCNF.

[RELATIONAL_SCHEMA.md](RELATIONAL_SCHEMA.md) lists attributes, domains, nullability,
all asserted candidate keys, selected PK, nontrivial FDs, FK actions and extra
constraints separately for all 64 proposed relations. The same information is
machine-readable in [relational_schema.json](relational_schema.json).

## Scope of the normal-form claim

1. Every relation uses scalar logical domains. Raw SourceValue.raw_json and
   SourceRecord.source_key are opaque scalar encodings for audit lookup, not
   multivalued relational columns; no arrays of users, issues or inputs are stored
   in a base relation. Geometry is one atomic typed polygon value, serialized WKB.
2. Key FD sets come from stated source/application contracts, not just observed
   uniqueness. Alternate keys such as EIN, source-record locators, namespace/code/
   definition-version, series/geography and year/ST_CASE are included.
3. The worksheet's closure check verifies that every **listed** nontrivial FD has
   a superkey determinant. Thus the proposed tables are BCNF **relative to those
   explicitly stated FDs**. It does not discover or prove a complete semantic FD
   catalogue. Reviewer agreement on assumptions is required before implementation.
4. Conditional NULL rules, type/ISA cover, same-issue replies, cycles, exclusive
   moderation targets, ownership and version compatibility are separate semantic
   constraints. Passing FD closure cannot establish them. Standard FD proofs below
   concern non-null relation instances or the indicated support-path partitions;
   reconstructing optional roles uses absence/outer joins, not fabricated tuples.
5. A bijection between stable deterministic IDs and declared natural keys supplies
   an implementation mapping, not an excuse to ignore other determinants.

## Decompositions and dependency preservation

### D1 — product, capture, physical asset, optional human upload

The baseline Dataset combined product identity, one file path, row count and a
mandatory uploader. Real products have multiple captures and assets. Adopt:

- Dataset: dataset_id and namespace identify product metadata.
- DatasetVersion: version_id identifies capture metadata and owning product.
- SourceAsset: asset_id, (version_id,asset_name), and immutable raw_path identify
  a received file/page and its hash/length. Neither URL nor hash is a semantic key.
- AssetUpload: an optional asset→real User relationship only for human uploads.
- CurationRelease/Transformation: exact reproducible processing and truthful actor
  kind; the produced release has NULL actor_user_id for automated work.

For an asset-grain universal tuple, decomposition through Version and Dataset is
lossless: shared version_id determines Version, shared dataset_id determines
Dataset, and both are retained FKs. Each projected product/version/asset FD remains
local. raw_path→asset→version→product preserves the meaningful old path identity.
The old dataset_id→single file_path assumption is intentionally **rejected**, not
claimed preserved, because it contradicts the actual multifile products. A
mandatory human uploader is likewise an invalid requirement for public acquisition.
Products with no assets remain legitimate independent parent facts; an inner join
is not a method of deleting those parents. Column remains weak, now owned by the
physical SourceAsset with partial position and alternate (asset,name).

### D2 — reporting identity, definition scheme, geometry representation

GeographyScheme owns namespace/type/definition-vintage. Geography has stable
identity, scheme, GEOID and optional parent. GeometryLayer owns version→CRS/storage;
CRS owns its registered definition. GeographyBoundary is the ternary conceptual
Geography–Layer–SourceRecord association with polygon/label/area/internal-point
attributes. Its keys are (geography,layer) and the unique source_record_id.

This removes scheme→type/vintage and layer→CRS from a repeated geography/boundary
row. Each split has an intersection that determines the separated metadata side
(scheme_id, layer version_id or crs_id); joins are lossless at boundary grain and
those FDs are preserved locally. SourceRecord→boundary attributes is preserved as
an alternate key. Hierarchy is an actual parent relationship, not duplicate state/
county strings alongside a tract code. Legal-boundary representation can change
while the reporting-code cohort is retained: separate layers are mandatory here.
A GeographyAlignment row records source/version/geography/layer use policy; it
does **not** assert that geometries are identical.

Both 2020 and 2024 layers are retained. Census/CDC documentation and measured shape
comparison establish the reason for retaining this distinction; identifier equality
alone is not the justification. Cross-source spatial reaggregation is not approved.

### D3 — indicator, released series, observation, uncertainty, raw trace

The universal long observation tuple would repeat indicator definition/unit/universe
and release-specific period/type for every tract. Relevant semantic FDs are:

- (namespace,code,definition_version) → Indicator identity/definition attributes.
- (source_version,indicator,estimate_type) → series_id,reference period, under the
  accepted products' explicit one-period-per-released-measure/type contract.
- (series_id,geography_id) → evidence_id,value,quality,censor threshold.
- evidence_id → attached uncertainty tuple and source-row witness where sourced.

Indicator, ObservationSeries and Observation keep these determinants local.
The sequence of splits is lossless because each shared indicator_id/series_id/
evidence_id determines its projected metadata side. These FDs are dependency
preserved in the resulting relations; composite natural keys are tested as well as
IDs. ObservationSeries refuses conflicting reference periods rather than silently
merging years; extending to a multi-period-per-code product would require a reviewed
key change, not an assumption that all releases are annual.

ObservationUncertainty is an optional one-to-one vertical decomposition keyed by
evidence_id; UncertaintyMethod removes method→confidence from each estimate.
SourceObservation and DerivedObservation are a total disjoint partition of
Observation. DerivedObservation stores numerator/denominator/transform; it does
not redundantly store the resulting percentage. DerivationInput stores separately
named source-observation roles. Raw tokens/annotations live in SourceValue keyed
by SourceRecord and field, not repeated with their parsed interpretation in a table
that would acquire raw-token→parsed-value non-key dependencies. Exact source fields
are determined by Indicator.code and the source-to-target mapping.

All listed local FDs survive. Cross-row rules (same geography/version/period,
required formula roles and nonpositive denominator handling) still require separate
validation; they are not claimed to follow from FDs. MOEs/CIs/lineage/derived rows
are excluded from the five-relation substantive threshold count.

### D4 — crash identity versus versioned crash record

Crash(year,ST_CASE) identifies the event across captures. A particular release's
facts belong to CrashRecord(crash_id,version_id), also uniquely witnessed by a
source_record_id. An Evidence identity belongs to the **CrashRecord**, so citations
pin a version rather than silently changing with a revised file.

Crash_id→year,ST_CASE and (crash_id,version_id)→snapshot attributes are retained in
separate relations. Their intersection crash_id determines Crash, so the join is
lossless at capture grain and those identity/snapshot FDs are preserved. Year is
not stored a second time beside occurred_on, nor is time_status redundantly stored
beside nullable hour/minute; these are derived presentation values. The date's year
must equal the event identity year. That is an intrinsic date/cross-relation integrity
condition checked explicitly, not a claim that ordinary FK enforcement alone proves
it. Hour/minute NULL plus retained raw 99 and warning distinguish unknown time; no
synthetic timestamp or timezone is created.

### D5 — organization identity versus changing source facts

EIN↔organization_id is an identity mapping. Name, NTEE, mailing location, tax period
and financial attributes are source-version facts. The split into Organization
and OrganizationSnapshot is lossless through organization_id, which determines
Organization. EIN identity dependencies and (organization,version)→snapshot
attributes remain local; source_record_id is also a semantic alternate key on the
snapshot. EIN→name/current financial state across time is intentionally **not** an
FD. Removing private address/contact fields is an explicit projection, not a claim
of lossless recovery of every raw field from application tables; raw files retain
that information privately. VerifiedProvider is optional human-verified evidence,
not an FD derived from a mailing address or a string match.

### D6 — reusable issue evidence while retaining generic Statistic

Evidence has total disjoint Observation, CrashRecord and manual Statistic subtypes.
IssueEvidence represents the ternary Cites relationship: (issue,evidence) determines
the real author and citation attributes. There is no issue_id in imported source
facts, so many issues can cite one fact without copying estimates or inventing
posters. Splitting citation associations from facts preserves each fact key FD;
fact identity determines the fact side of a fact/citation join. A fact with no
citation must remain present; reconstruct optional citations with a left join.
The old stat_id→single issue assumption is a changed relationship meaning, not a
preserved dependency. The generic Statistic capability and its source context are
retained for real future inputs. Crash never inherits from Opportunity.Event.

### D7 — contribution support and opportunity consistency

Baseline Contribution stored both issue and opportunity. For the through-opportunity
partition, opportunity_id→issue_id is a non-key FD of the combined contribution
row. Store Contribution common attributes, ContributionOpportunity(contribution,
opportunity), and the already-existing Opportunity(opportunity,issue). The
intersection opportunity_id determines Opportunity's issue, making that
through-partition decomposition lossless. contribution→opportunity and opportunity
→issue remain local and imply the supported issue transitively. A direct-support
partition uses ContributionIssue(contribution,issue). Every contribution must have
exactly one direct or through row; disjoint union reconstructs the original support
meaning without contradictory issue copies. This cover/XOR is not an FD and needs
deferred cross-table validation. It is exercised with synthetic review tests.

### D8 — same-issue parent comments

Comment keeps comment_id→body,author,issue. CommentReply(child,parent) keeps child
→parent. Parent's issue is resolved through the **existing parent Comment key**,
not a redundant parent/issue copy. At reply grain, joining on unique child_comment_id
is lossless; root comments remain roots by optional-role absence. The unconditional
key FDs are preserved. The conditional requirement that parent.issue equals child.issue
and absence of cycles are **not locally enforced by those decomposed FDs/FKs**.
They require a deferred assertion/trigger or reviewed transactional validation.

A redundant parent_issue in every child plus a composite FK is an implementation
alternative, but without other changes it reintroduces a non-key conditional
dependency. We do not label that alternative BCNF or promise that plain 3NF synthesis
solves NULLs, cycles and foreign-row equality. The selected BCNF relations plus
explicit cross-row checks preserve the semantics at a documented enforcement cost.
No complete local dependency-preservation claim is made for those non-FD constraints.

### D9 — recommendation totals and baseline ISA/weak sets

A deterministic total score depends on policy + component scores, not only a
recommendation pair. Keep components/policy in RecommendsUser/RecommendsIssue;
compute total in a view/query. Keeping total with its determining components would
introduce a non-key FD. RecommendationPolicy stores declared weights/version; no
arbitrary weights or synthetic recommendation rows are generated.

User/Admin, Issue/LocalIssue/WorldIssue and Opportunity subclasses use the team's
E/R translation (subclass key also superclass FK). Partial versus total cover and
disjointness are stated in the conceptual model. Issue cover/exclusivity remain
unspecified as in the baseline; enforcing a stronger rule is an optional review decision. Source/derived Observation
partition is justified by provenance/derivation lifecycle; Evidence subtypes by
heterogeneous immutable citation targets. GeometryLayer is a partial geometry-bearing DatasetVersion ISA subset with inherited identity, under the bounded one-layer-per-selected-capture contract.
Column and AnalysisResult keep genuine
owner+partial keys. Their owner-key joins are lossless and the complete composite
key FDs are local. Optional system imports do not justify a fake User subtype.

## Other direct translations and constraints

Remaining User, Message, Issue, Category, Location, social relationships, Report,
Opportunity and analysis relations are direct translations with all asserted
nontrivial determinants listed per relation. A pure association's full tuple may
be its only key, with no nontrivial FDs; no normalization benefit is invented by
splitting it. Report has exactly one target role, pending reviewer optional, and
completed reviewer a real Admin. No copied comment-owner issue sits beside a
comment target. Deletion rules appear for each FK: immutable provenance/audit
references normally RESTRICT; explicitly owned/cache associations can CASCADE.
App soft-delete/tombstone/retention behavior and auth ownership require later review,
not ad hoc destructive loading behavior.

## Verification boundary

The machine worksheet checks key closures and FK target keys. Actual curated
files additionally have key, referential, source disposition, derived-input and
repeatability checks. Synthetic application-invariant tests are executable review
examples; they are not PostgreSQL constraint/concurrency tests. No DB engine,
transaction, trigger, permission, RLS, query-plan or migration has been tested or
implemented in Phase 2. The normal-form conclusion is bounded by the stated FD
catalogue; the team/instructor should review meanings before SQL implementation.
