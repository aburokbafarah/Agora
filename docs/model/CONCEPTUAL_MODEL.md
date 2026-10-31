# Proposed conceptual E/R model

Open [the rendered diagram gallery](conceptual_ER.html). The ten SVG panels are editable vector diagrams; corresponding PNGs provide portable readable renders. [conceptual_model.json](conceptual_model.json) is the editable semantic source. Run `scripts/data/design_phase2.py --png` to regenerate panels without replacing that source. Repeated boxes across panels denote the same entity set, not duplicated entities.

The model adapts the supplied **ERDiagramAgora (1).png** and **Relational Schema.pdf**, using their textbook-compatible conventions: entity boxes with attributes inside, underlined keys, relationship diamonds, oval relationship attributes, double boxes/diamonds for weak entities and identifying relationships, and ISA triangles pointing toward the superclass. This is a conceptual model, with no relational foreign-key attributes. It follows the entity/key/relationship translation approach of Garcia-Molina, Ullman and Widom. Only the supplied team legend and translation rules were available as instructor-specific notation evidence.

Endpoint `(minimum,maximum)` gives how many relationship instances one entity instance participates in. Arrows designate an at-most-one target; a filled dot adds mandatory participation toward that target. Role labels distinguish participants. For ternary relationships, a listed joint key determines the remaining participant/relationship attributes; pairwise arrows alone would not express the constraint correctly. JSON carries the full keys, participation assumptions and cross-relationship constraints alongside the rendered source.

## Identity and participation decisions

- A Dataset is a publisher product. DatasetVersion identifies a pinned release/capture; SourceAsset identifies an immutable captured file within it. Optional human upload and optional curation actor describe actual actors only. Automated imports have no invented User.
- Geography has scheme-qualified state/county/tract identity and a parent hierarchy. Scope membership marks Indiana comparison context and St. Joseph pilot. GeometryLayer is a partial subtype of DatasetVersion. Boundary relates geography, layer and source record; GeographyAlignment records reviewed reporting-to-map compatibility. City-only Location remains available for application venue/display use.
- Indicator holds definitions, universe, units and interpretation limits. ObservationSeries identifies release/indicator/estimate type and its reference Period. Observation belongs to exactly one series and geography; the pair is its semantic key. Uncertainty is an optional relationship with its method and interval/MOE attributes. Evidence has disjoint Observation, CrashRecord and manual Statistic subtypes; Observation has total disjoint SourceObservation/DerivedObservation subtypes. Derived inputs carry component roles. No rows of the manual subtype are invented.
- Crash identity is year plus ST_CASE; its captured CrashRecord carries county/date/fatalities and nullable time components. Organization identity is EIN; its jointly identified OrganizationSnapshot carries captured registration attributes. Opportunity display text remains independent of a verified organization-provider relationship.
- Cites is ternary Issue–Evidence–User, keyed by Issue+Evidence, with the actual author and citation attributes. It supports evidence reused by several issues without copying observations. Imported evidence alone creates no citation or issue.
- SourceRecord is weak under SourceAsset (source key, alternate ordinal); SourceValue is weak under SourceRecord+field. Quality warnings are identified by source record+field+code. Column is weak under SourceAsset; AnalysisResult is weak under AnalysisQuery. OrganizationSnapshot has joint Organization+DatasetVersion ownership. Weakness expresses identification, not merely a convenient FK.
- User/Admin, messaging, connections, issue/category interests/follows, comments, reports, opportunities and subtypes, contributions, recommendations and analysis remain. Admin is a partial User subtype. The baseline did not establish LocalIssue/WorldIssue covering/disjointness or exclusive opportunity subtypes, so those restrictions are not silently added.
- Contributions support exactly one issue either directly or through their opportunity. A reply's parent must belong to the same issue, with no cycles. A report targets exactly one issue or comment; pending reports may have no reviewer, whereas completed review needs a real Admin. These are cross-relationship assertions, not consequences of a cardinality label alone.
- User and issue recommendations retain scored components under a versioned RecommendationPolicy; the total score is derived. Authentication ownership is deferred: profile User identity does not authorize a competing local password system.

The following catalogue is generated from the editable source. Relational implementation choices appear separately in [RELATIONAL_SCHEMA.md](RELATIONAL_SCHEMA.md) and [NORMALIZATION.md](NORMALIZATION.md).

## Entity keys

| Entity set | Semantic keys / identification | Weak |
|---|---|---|
| User | user_id; username; email | False |
| Admin | inherited User identity | False |
| Message | message_id | False |
| Category | category_id; name | False |
| Issue | issue_id | False |
| LocalIssue | inherited Issue identity | False |
| WorldIssue | inherited Issue identity | False |
| Comment | comment_id | False |
| Report | report_id | False |
| Opportunity | opportunity_id | False |
| VolunteerShift | inherited Opportunity identity | False |
| Petition | inherited Opportunity identity | False |
| Event | inherited Opportunity identity | False |
| Contribution | contribution_id | False |
| Location | location_id; (city, state, country) | False |
| Dataset | dataset_id; namespace | False |
| DatasetVersion | capture/version identity | False |
| SourceAsset | asset_id; (capture, asset_name); raw_path | False |
| SourceRecord | asset + source_key; asset + row_ordinal | True |
| SourceValue | source record + field_name | True |
| QualityWarning | source record + field_name + code | True |
| Column | asset + position; asset + name | True |
| Transformation | transformation_id | False |
| CurationRelease | curation_id | False |
| GeographyScheme | scheme_id; (namespace, type, definition_vintage) | False |
| Geography | geography_id; (scheme, geoid) | False |
| Scope | scope_code | False |
| CRS | crs_id | False |
| GeometryLayer | inherited DatasetVersion identity | False |
| Indicator | indicator_id; (namespace, code, definition_version) | False |
| Period | period_id; (period_kind, start_date) | False |
| ObservationSeries | series_id; (source version, indicator, estimate type) | False |
| Evidence | evidence_id | False |
| Observation | inherited Evidence identity; (series, reporting geography) | False |
| SourceObservation | inherited Observation identity | False |
| DerivedObservation | inherited Observation identity | False |
| UncertaintyMethod | method_id | False |
| Crash | crash_id; (year, st_case) | False |
| CrashRecord | inherited Evidence identity; (crash, source version); source record | False |
| Statistic | inherited Evidence/stat_id identity | False |
| Organization | organization_id; EIN | False |
| OrganizationSnapshot | organization + source version; source record | True |
| RecommendationPolicy | policy_id; (algorithm_name, version) | False |
| AnalysisQuery | query_id | False |
| AnalysisResult | query + result_no | True |

## Relationship participation

| Relationship | Participants: role, min/max participation | Relationship attributes / joint key |
|---|---|---|
| Sends | Message (message): 1,1; User (sender): 0,N | ; joint key:  |
| Receives | Message (message): 1,1; User (recipient): 0,N | ; joint key:  |
| Connects | User (requester): 0,N; User (addressee): 0,N | status, since; joint key:  |
| RecommendsUser | User (viewer): 0,N; User (suggested): 0,N; RecommendationPolicy (scoring policy): 0,N | score (derived), interest_score, distance_score, activity_score; joint key: viewer, suggested |
| InterestedIn | User (User): 0,N; Category (Category): 0,N | weight; joint key:  |
| LivesIn | User (User): 0,1; Location (Location): 0,N | ; joint key:  |
| Posts | Issue (Issue): 1,1; User (User): 0,N | ; joint key:  |
| BelongsTo | Issue (Issue): 0,N; Category (Category): 0,N | ; joint key:  |
| Follows | User (User): 0,N; Issue (Issue): 0,N | followed_at; joint key:  |
| RecommendsIssue | User (User): 0,N; Issue (Issue): 0,N; RecommendationPolicy (scoring policy): 0,N | score (derived), interest_score, distance_score, activity_score; joint key: User, Issue |
| Writes | Comment (Comment): 1,1; User (User): 0,N | ; joint key:  |
| Discusses | Comment (Comment): 1,1; Issue (Issue): 0,N | ; joint key:  |
| RepliesTo | Comment (child): 0,1; Comment (parent): 0,N | ; joint key:  |
| Files | Report (Report): 1,1; User (User): 0,N | ; joint key:  |
| Reviews | Report (Report): 0,1; Admin (Admin): 0,N | ; joint key:  |
| FlagsComment | Report (Report): 0,1; Comment (Comment): 0,N | ; joint key:  |
| FlagsIssue | Report (Report): 0,1; Issue (Issue): 0,N | ; joint key:  |
| LocatedIn | LocalIssue (LocalIssue): 1,1; Location (Location): 0,N | ; joint key:  |
| Offers | Opportunity (Opportunity): 1,1; Issue (Issue): 0,N | ; joint key:  |
| HeldAt | Opportunity (Opportunity): 0,1; Location (Location): 0,N | ; joint key:  |
| VerifiedProvider | Opportunity (Opportunity): 0,1; Organization (Organization): 0,N | verification_url, verified_at, verification_note; joint key:  |
| Logs | Contribution (Contribution): 1,1; User (User): 0,N | ; joint key:  |
| DirectSupport | Contribution (Contribution): 0,1; Issue (Issue): 0,N | ; joint key:  |
| Through | Contribution (Contribution): 0,1; Opportunity (Opportunity): 0,N | ; joint key:  |
| HasVersion | DatasetVersion (DatasetVersion): 1,1; Dataset (Dataset): 0,N | ; joint key:  |
| HasAsset | SourceAsset (SourceAsset): 1,1; DatasetVersion (DatasetVersion): 0,N | ; joint key:  |
| ContainsRecord | SourceRecord (SourceRecord): 1,1; SourceAsset (SourceAsset): 0,N | ; joint key:  |
| RetainsValue | SourceValue (SourceValue): 1,1; SourceRecord (SourceRecord): 0,N | ; joint key:  |
| Warns | QualityWarning (QualityWarning): 1,1; SourceRecord (SourceRecord): 0,N | ; joint key:  |
| HasColumn | Column (Column): 1,1; SourceAsset (SourceAsset): 0,N | ; joint key:  |
| CurationActor | CurationRelease (CurationRelease): 0,1; User (User): 0,N | ; joint key:  |
| ProducedBy | CurationRelease (CurationRelease): 1,1; Transformation (Transformation): 0,N | ; joint key:  |
| Uploads | SourceAsset (SourceAsset): 0,1; User (User): 0,N | uploaded_at; joint key:  |
| UsesDefinition | Geography (Geography): 1,1; GeographyScheme (GeographyScheme): 0,N | ; joint key:  |
| PartOf | Geography (child): 0,1; Geography (parent): 0,N | ; joint key:  |
| InScope | Geography (Geography): 0,N; Scope (Scope): 0,N | ; joint key:  |
| DeclaredCRS | GeometryLayer (GeometryLayer): 1,1; CRS (CRS): 0,N | ; joint key:  |
| Boundary | Geography (Geography): 0,N; GeometryLayer (GeometryLayer): 0,N; SourceRecord (boundary source record): 0,1 | label, land_area_m2, water_area_m2, internal_point, polygon WKB, geometry_status; joint key: Geography, GeometryLayer |
| SeriesRelease | ObservationSeries (ObservationSeries): 1,1; DatasetVersion (DatasetVersion): 0,N | ; joint key:  |
| Measures | ObservationSeries (ObservationSeries): 1,1; Indicator (Indicator): 0,N | ; joint key:  |
| ReferencesPeriod | ObservationSeries (ObservationSeries): 1,1; Period (Period): 0,N | ; joint key:  |
| InSeries | Observation (Observation): 1,1; ObservationSeries (ObservationSeries): 0,N | ; joint key:  |
| ForGeography | Observation (Observation): 1,1; Geography (Geography): 0,N | ; joint key:  |
| QuantifiedBy | Observation (Observation): 0,1; UncertaintyMethod (UncertaintyMethod): 0,N | MOE, MOE status, CI low, CI high; joint key:  |
| ObservedFrom | SourceObservation (SourceObservation): 1,1; SourceRecord (SourceRecord): 0,N | ; joint key:  |
| DerivedUsing | DerivedObservation (DerivedObservation): 1,1; Transformation (Transformation): 0,N | ; joint key:  |
| UsesComponent | DerivedObservation (DerivedObservation): 1,N; SourceObservation (SourceObservation): 0,N | input_role; joint key:  |
| DefinitionSource | Indicator (Indicator): 1,N; SourceAsset (SourceAsset): 0,N | ; joint key:  |
| HasCrashRecord | CrashRecord (CrashRecord): 1,1; Crash (Crash): 0,N | ; joint key:  |
| CrashVersion | CrashRecord (CrashRecord): 1,1; DatasetVersion (DatasetVersion): 0,N | ; joint key:  |
| CrashSource | CrashRecord (CrashRecord): 1,1; SourceRecord (SourceRecord): 0,1 | ; joint key:  |
| OccurredInCounty | CrashRecord (CrashRecord): 0,1; Geography (Geography): 0,N | ; joint key:  |
| Cites | Issue (Issue): 0,N; Evidence (Evidence): 0,N; User (citation author): 0,N | rationale, linked_at; joint key: Issue, Evidence |
| SnapshotOf | OrganizationSnapshot (OrganizationSnapshot): 1,1; Organization (Organization): 0,N | ; joint key:  |
| SnapshotVersion | OrganizationSnapshot (OrganizationSnapshot): 1,1; DatasetVersion (DatasetVersion): 0,N | ; joint key:  |
| SnapshotSource | OrganizationSnapshot (OrganizationSnapshot): 1,1; SourceRecord (SourceRecord): 0,1 | ; joint key:  |
| StatisticSource | Statistic (Statistic): 1,1; DatasetVersion (DatasetVersion): 0,N | ; joint key:  |
| Asks | AnalysisQuery (AnalysisQuery): 1,1; User (User): 0,N | ; joint key:  |
| Analyzes | AnalysisQuery (AnalysisQuery): 1,1; Dataset (Dataset): 0,N | ; joint key:  |
| Answers | AnalysisResult (AnalysisResult): 1,1; AnalysisQuery (AnalysisQuery): 0,N | ; joint key:  |
| UsesVersion | AnalysisQuery (query): 0,N; DatasetVersion (captured input): 0,N | input_role; joint key: AnalysisQuery, input_role |
| GeographyAlignment | DatasetVersion (statistical source version): 0,N; Geography (reporting unit): 0,N; GeometryLayer (candidate map layer): 0,N | alignment_status; joint key: DatasetVersion, Geography, GeometryLayer |

## Additional conceptual assertions

- Every Report has exactly one FlagsComment or FlagsIssue target; reviewer is optional and must be an Admin when assigned.
- A reply and its parent discuss the same Issue; no self-reply and no reply cycles.
- Each Contribution uses exactly one DirectSupport or Through path. Through implies support of the Opportunity owning Issue; do not store that Issue twice.
- Boundary is identified by Geography + GeometryLayer and has exactly one source record; the ternary Boundary diamond includes that source record.
- Cites is a citation association identified by Issue + Evidence; each citation has exactly one real User author. the ternary Cites diamond includes that author; Issue + Evidence determines it.
- OrganizationSnapshot is jointly identified by Organization + DatasetVersion; neither parent alone is sufficient.
- Auth ownership is deferred. User is an application profile; password_hash is removed from the proposal. No local credentials table is introduced.
- Uploads is optional: system acquisitions have no uploader; CurationRelease actor_kind=automation does not imply a human User.
- LocalIssue/WorldIssue cover/exclusivity are left unspecified as in the baseline; a stronger rule is an optional product decision.
- Statistic remains a manual/general Evidence subtype. Event remains an Opportunity subtype; a Crash is not an Event.
- SourceValue is restricted audit context. Raw JSON is a scalar encoding; source files remain the authority.
- GeographyAlignment is a ternary source-version / reporting-geography / boundary-layer association, with alignment_status. It does not assert geometric equality.
- GeometryLayer is a geometry-bearing DatasetVersion ISA subset, not an entity lacking an identity; one layer per selected capture is the bounded source contract.
- Recommendation policy and components determine derived score; no score, policy weights or recommendation rows are fabricated in Phase 2.
