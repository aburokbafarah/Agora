# Proposed relational schema and per-relation FD worksheet

PROPOSED REVIEW SPECIFICATION; no SQL, database, backend or auth implementation

Derived from the conceptual entity/relationship model and actual source grains. No SQL DDL is generated.
PKs are selected design keys; every stated alternate semantic key is listed. Zero-row application relations preserve the baseline proposal and contain no synthetic records.
See NORMALIZATION.md for lossless-join/dependency-preservation arguments and constraints requiring deferred cross-row enforcement.

## dataset

A publisher product, independent of releases, files or uploaders.

**Grain/keys:** PK `dataset_id`; candidate keys: `(dataset_id)`; `(namespace)`.
**Curated rows:** 5 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| dataset_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| name | text; controlled vocabulary where an integrity rule supplies one | no |
| namespace | text; controlled vocabulary where an integrity rule supplies one | no |
| publisher | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`dataset_id → name, namespace, publisher`; `namespace → dataset_id, name, publisher`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## dataset_version

One immutable acquisition snapshot of a product; release labels alone are not unique.

**Grain/keys:** PK `version_id`; candidate keys: `(version_id)`.
**Curated rows:** 6 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| captured_at | timezone-aware datetime / explicit source UTC; future application timestamps require policy | no |
| dataset_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| geographic_basis | text; controlled vocabulary where an integrity rule supplies one | no |
| release_label | text; controlled vocabulary where an integrity rule supplies one | no |
| version_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`version_id → captured_at, dataset_id, geographic_basis, release_label`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| dataset_id | dataset(dataset_id) | RESTRICT |

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## source_asset

One exact received asset within a capture; identical hashes do not collapse distinct receipts.

**Grain/keys:** PK `asset_id`; candidate keys: `(asset_id)`; `(version_id, asset_name)`; `(raw_path)`.
**Curated rows:** 32 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| asset_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| asset_name | text; controlled vocabulary where an integrity rule supplies one | no |
| byte_count | integer (source range and semantic constraints apply) | no |
| format | text; controlled vocabulary where an integrity rule supplies one | no |
| raw_path | text; controlled vocabulary where an integrity rule supplies one | no |
| role | text; controlled vocabulary where an integrity rule supplies one | no |
| sha256 | 64 lowercase hexadecimal characters | no |
| url | text; controlled vocabulary where an integrity rule supplies one | no |
| version_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`asset_id → asset_name, byte_count, format, raw_path, role, sha256, url, version_id`; `version_id, asset_name → asset_id, byte_count, format, raw_path, role, sha256, url`; `raw_path → asset_id, asset_name, byte_count, format, role, sha256, url, version_id`.

**Assumptions:** A raw_path names one immutable received asset; URL and SHA256 are deliberately not assumed candidate keys.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| version_id | dataset_version(version_id) | RESTRICT |

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## source_record

One physical source row within an asset, including excluded rows and their disposition.

**Grain/keys:** PK `record_id`; candidate keys: `(record_id)`; `(asset_id, source_key)`; `(asset_id, row_ordinal)`.
**Curated rows:** 159993 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| asset_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| disposition | text; controlled vocabulary where an integrity rule supplies one | no |
| reason | text; controlled vocabulary where an integrity rule supplies one | yes |
| record_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| row_ordinal | integer (source range and semantic constraints apply) | no |
| source_key | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`record_id → asset_id, disposition, reason, row_ordinal, source_key`; `asset_id, source_key → disposition, reason, record_id, row_ordinal`; `asset_id, row_ordinal → disposition, reason, record_id, source_key`.

**Assumptions:** Source_key and row_ordinal each uniquely locate a record within its particular physical asset; neither is global.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| asset_id | source_asset(asset_id) | RESTRICT |

**Additional integrity rules:**

- Disposition is accepted, accepted_reference_geometry, excluded_measure, excluded_scope or rejected; reason is null only where no explanation is needed.
- Data-row source count = accepted + excluded + rejected; do not count unpivoting as new source rows.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## source_value

One restricted raw reader-value scalar for a retained source field; JSON is a typed scalar encoding.

**Grain/keys:** PK `record_id, field_name`; candidate keys: `(record_id, field_name)`.
**Curated rows:** 798934 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| field_name | text; controlled vocabulary where an integrity rule supplies one | no |
| raw_json | text containing one typed JSON scalar; distinguish null from empty string | no |
| record_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`record_id, field_name → raw_json`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| record_id | source_record(record_id) | RESTRICT |

**Additional integrity rules:**

- raw_json decodes one original reader scalar including null versus empty string; no street/contact fields from IRS are copied here.
- Physical bytes remain in immutable SourceAsset, so DBF reader numeric conversion is not a claim of byte-preserved cell padding.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## quality_warning

One distinct source-row / field / warning-code diagnostic; not an extra substantive observation.

**Grain/keys:** PK `record_id, field_name, code`; candidate keys: `(record_id, field_name, code)`.
**Curated rows:** 62017 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| code | text; controlled vocabulary where an integrity rule supplies one | no |
| field_name | text; controlled vocabulary where an integrity rule supplies one | no |
| record_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

No nontrivial FDs are asserted; the whole tuple is the relationship key.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| record_id | source_record(record_id) | RESTRICT |

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## transformation

One exact processing specification identified by pinned code/rules/review/environment hash mapping.

**Grain/keys:** PK `transformation_id`; candidate keys: `(transformation_id)`.
**Curated rows:** 1 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| implementation_sha256 | 64 lowercase hexadecimal characters | no |
| policy_version | text; controlled vocabulary where an integrity rule supplies one | no |
| rules_sha256 | 64 lowercase hexadecimal characters | no |
| transformation_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`transformation_id → implementation_sha256, policy_version, rules_sha256`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## curation_release

One reproducible bundle definition. Actor_kind documents automation; no human uploader is fabricated.

**Grain/keys:** PK `curation_id`; candidate keys: `(curation_id)`; `(transformation_id, input_fingerprint)`.
**Curated rows:** 1 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| actor_kind | text; controlled vocabulary where an integrity rule supplies one | no |
| actor_user_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | yes |
| curation_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| input_fingerprint | 64 lowercase hexadecimal characters | no |
| transformation_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`curation_id → actor_kind, actor_user_id, input_fingerprint, transformation_id`; `transformation_id, input_fingerprint → actor_kind, actor_user_id, curation_id`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| transformation_id | transformation(transformation_id) | RESTRICT |
| actor_user_id | user(user_id) | RESTRICT |

**Additional integrity rules:**

- Automated actor implies actor_user_id IS NULL; a future human actor requires a real User. No uploader default.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## scope

One declared comparison or pilot scope.

**Grain/keys:** PK `scope_code`; candidate keys: `(scope_code)`.
**Curated rows:** 2 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| label | text; controlled vocabulary where an integrity rule supplies one | no |
| scope_code | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`scope_code → label`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## geography_scheme

A geographic identifier namespace/type/definition-vintage, separating type metadata from each geography.

**Grain/keys:** PK `scheme_id`; candidate keys: `(scheme_id)`; `(namespace, geo_type, definition_vintage)`.
**Curated rows:** 3 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| definition_vintage | text; controlled vocabulary where an integrity rule supplies one | no |
| geo_type | text; controlled vocabulary where an integrity rule supplies one | no |
| namespace | text; controlled vocabulary where an integrity rule supplies one | no |
| scheme_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`scheme_id → definition_vintage, geo_type, namespace`; `namespace, geo_type, definition_vintage → scheme_id`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- For accepted US_CENSUS schemes: state width 2, county width 5, tract width 11; definition_vintage denotes code identity cohort, not a claim that legal boundaries are frozen.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## geography

One reporting-unit identity within a scheme, not its polygon representation.

**Grain/keys:** PK `geography_id`; candidate keys: `(geography_id)`; `(scheme_id, geoid)`.
**Curated rows:** 1789 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| geography_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| geoid | text; width specified by GeographyScheme | no |
| parent_geography_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | yes |
| scheme_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`geography_id → geoid, parent_geography_id, scheme_id`; `scheme_id, geoid → geography_id, parent_geography_id`.

**Assumptions:** Scheme metadata is factored out; scheme/type/vintage are not repeatedly stored or inferred as extra candidate keys from this snapshot.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| parent_geography_id | geography(geography_id) | RESTRICT |
| scheme_id | geography_scheme(scheme_id) | RESTRICT |

**Additional integrity rules:**

- Parent must be an existing less-granular unit in the compatible definition scheme; no self-parent/cycles.
- geoid remains width-validated text; never float-convert or pad a malformed source identifier.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## geography_scope

Membership of an existing reporting geography in a scope; not evidence of service coverage.

**Grain/keys:** PK `geography_id, scope_code`; candidate keys: `(geography_id, scope_code)`.
**Curated rows:** 1872 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| geography_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| scope_code | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

No nontrivial FDs are asserted; the whole tuple is the relationship key.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| geography_id | geography(geography_id) | RESTRICT |
| scope_code | scope(scope_code) | RESTRICT |

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## crs

One registered CRS definition, here the fixed EPSG:4269 definition.

**Grain/keys:** PK `crs_id`; candidate keys: `(crs_id)`.
**Curated rows:** 1 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| crs_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| definition_wkt | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`crs_id → definition_wkt`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## geometry_layer

Geometry-bearing DatasetVersion ISA subset; one polygon layer per selected capture, with declared CRS/storage.

**Grain/keys:** PK `version_id`; candidate keys: `(version_id)`.
**Curated rows:** 2 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| crs_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| geometry_storage | text; controlled vocabulary where an integrity rule supplies one | no |
| version_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`version_id → crs_id, geometry_storage`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| version_id | dataset_version(version_id) | RESTRICT |
| crs_id | crs(crs_id) | RESTRICT |

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## geography_boundary

One reporting geography in one polygon layer, sourced by exactly one raw shapefile record.

**Grain/keys:** PK `geography_id, version_id`; candidate keys: `(geography_id, version_id)`; `(source_record_id)`.
**Curated rows:** 3392 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| geography_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| geometry_status | text; controlled vocabulary where an integrity rule supplies one | no |
| geometry_wkb_hex | hex-encoded valid Polygon/MultiPolygon WKB in GeometryLayer CRS | no |
| internal_latitude | finite decimal; JSONL encodes decimal strings to preserve precision | no |
| internal_longitude | finite decimal; JSONL encodes decimal strings to preserve precision | no |
| label | text; controlled vocabulary where an integrity rule supplies one | no |
| land_area_m2 | integer (source range and semantic constraints apply) | no |
| source_record_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| version_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| water_area_m2 | integer (source range and semantic constraints apply) | no |

**Nontrivial FDs:**

`geography_id, version_id → geometry_status, geometry_wkb_hex, internal_latitude, internal_longitude, label, land_area_m2, source_record_id, water_area_m2`; `source_record_id → geography_id, geometry_status, geometry_wkb_hex, internal_latitude, internal_longitude, label, land_area_m2, version_id, water_area_m2`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| geography_id | geography(geography_id) | RESTRICT |
| version_id | geometry_layer(version_id) | RESTRICT |
| source_record_id | source_record(record_id) | RESTRICT |

**Additional integrity rules:**

- Polygon/MultiPolygon must be valid and nonempty; repairs explicit, raw untouched.
- SourceRecord identifies the same GEOID and source version; WKB uses layer CRS.
- Internal point is not necessarily a centroid; area units m²; zero not missing.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## geography_alignment

One source version/reporting geography/candidate boundary layer correspondence with an explicit status.

**Grain/keys:** PK `source_version_id, geography_id, boundary_version_id`; candidate keys: `(source_version_id, geography_id, boundary_version_id)`.
**Curated rows:** 5066 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| alignment_status | text; controlled vocabulary where an integrity rule supplies one | no |
| boundary_version_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| geography_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| source_version_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`source_version_id, geography_id, boundary_version_id → alignment_status`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| source_version_id | dataset_version(version_id) | RESTRICT |
| geography_id | geography(geography_id) | RESTRICT |
| boundary_version_id | geometry_layer(version_id) | RESTRICT |

**Additional integrity rules:**

- A correspondence must not be interpreted as geometric equality; nonidentical 2020/2024 shapes remain distinct.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## indicator

One namespace/code/definition-version measure; definitions/universes/units are not repeated in observations.

**Grain/keys:** PK `indicator_id`; candidate keys: `(indicator_id)`; `(namespace, code, definition_version)`.
**Curated rows:** 22 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| case_definition_period | text; controlled vocabulary where an integrity rule supplies one | no |
| code | text; controlled vocabulary where an integrity rule supplies one | no |
| definition | text; controlled vocabulary where an integrity rule supplies one | no |
| definition_url | text; controlled vocabulary where an integrity rule supplies one | no |
| definition_version | text; controlled vocabulary where an integrity rule supplies one | no |
| indicator_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| interpretation_limit | text; controlled vocabulary where an integrity rule supplies one | no |
| label | text; controlled vocabulary where an integrity rule supplies one | no |
| namespace | text; controlled vocabulary where an integrity rule supplies one | no |
| unit | text; controlled vocabulary where an integrity rule supplies one | no |
| universe | text; controlled vocabulary where an integrity rule supplies one | no |
| value_kind | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`indicator_id → case_definition_period, code, definition, definition_url, definition_version, interpretation_limit, label, namespace, unit, universe, value_kind`; `namespace, code, definition_version → case_definition_period, definition, definition_url, indicator_id, interpretation_limit, label, unit, universe, value_kind`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- Only the six accepted CDC codes are initial; other 34 remain excluded. ACS has 14 source variables plus two declared Agora rate definitions.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## indicator_source

A measure-definition reference to an acquired dictionary asset; local reviewed rules are also bundle inputs.

**Grain/keys:** PK `indicator_id, asset_id`; candidate keys: `(indicator_id, asset_id)`.
**Curated rows:** 22 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| asset_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| indicator_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

No nontrivial FDs are asserted; the whole tuple is the relationship key.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| indicator_id | indicator(indicator_id) | RESTRICT |
| asset_id | source_asset(asset_id) | RESTRICT |

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## period

One kind/start-defined reference window; kind fixes duration in this bounded design.

**Grain/keys:** PK `period_id`; candidate keys: `(period_id)`; `(period_kind, start_date)`.
**Curated rows:** 2 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| end_date | calendar date ISO YYYY-MM-DD; no implicit timezone | no |
| label | text; controlled vocabulary where an integrity rule supplies one | no |
| period_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| period_kind | text; controlled vocabulary where an integrity rule supplies one | no |
| start_date | calendar date ISO YYYY-MM-DD; no implicit timezone | no |

**Nontrivial FDs:**

`period_id → end_date, label, period_kind, start_date`; `period_kind, start_date → end_date, label, period_id`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- survey_reference_year is Jan 1–Dec 31; acs_five_year is a calendar five-year interval. Under these definitions (kind,start) determines end.
- A future irregular period kind needs its own key/window rules, never silently reuse an existing kind.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## evidence

A citable source/derived fact identity; total disjoint Observation, CrashRecord or manual Statistic subtype.

**Grain/keys:** PK `evidence_id`; candidate keys: `(evidence_id)`.
**Curated rows:** 38094 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| evidence_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| evidence_kind | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`evidence_id → evidence_kind`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- Exactly one Observation, CrashRecord or Statistic subtype; no generated Issue/actor is required.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## observation_series

One released indicator and estimate type, with one declared reference period for the accepted sources.

**Grain/keys:** PK `series_id`; candidate keys: `(series_id)`; `(version_id, indicator_id, estimate_type)`.
**Curated rows:** 22 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| estimate_type | text; controlled vocabulary where an integrity rule supplies one | no |
| indicator_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| period_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| series_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| version_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`series_id → estimate_type, indicator_id, period_id, version_id`; `version_id, indicator_id, estimate_type → period_id, series_id`.

**Assumptions:** One reference period per released indicator/type is an explicit accepted-source constraint, not an accidental inferred FD.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| version_id | dataset_version(version_id) | RESTRICT |
| indicator_id | indicator(indicator_id) | RESTRICT |
| period_id | period(period_id) | RESTRICT |

**Additional integrity rules:**

- Accepted publisher contract: (version,indicator,estimate_type) identifies one reference period; pipeline rejects a conflicting period.
- No functional dependency from release year to all source reference years is assumed.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## observation

One series/reporting-geography fact. Numeric point estimate optional; censoring and missingness explicit.

**Grain/keys:** PK `evidence_id`; candidate keys: `(evidence_id)`; `(series_id, geography_id)`.
**Curated rows:** 37246 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| censor_threshold | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| evidence_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| geography_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| quality_status | text; controlled vocabulary where an integrity rule supplies one | no |
| series_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| value | finite decimal; JSONL encodes decimal strings to preserve precision | yes |

**Nontrivial FDs:**

`evidence_id → censor_threshold, geography_id, quality_status, series_id, value`; `series_id, geography_id → censor_threshold, evidence_id, quality_status, value`.

**Assumptions:** Only (series,geography) identifies the estimate; geography alone, indicator alone and an observed unique numeric value are not keys.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| evidence_id | evidence(evidence_id) | RESTRICT |
| series_id | observation_series(series_id) | RESTRICT |
| geography_id | geography(geography_id) | RESTRICT |

**Additional integrity rules:**

- Quality exact means a usable numeric token, not absence of sampling/model uncertainty.
- Top/bottom-coded or unavailable/suppressed values have value NULL; censor thresholds are annotation display bounds, not ordinary measurements.
- Exactly one SourceObservation or DerivedObservation subtype; no duplicate series/geography facts.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## source_observation

Source Observation subtype: each observation links to exactly one original source row; one ACS row supports many variables.

**Grain/keys:** PK `evidence_id`; candidate keys: `(evidence_id)`.
**Curated rows:** 33854 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| evidence_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| source_record_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`evidence_id → source_record_id`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| evidence_id | observation(evidence_id) | RESTRICT |
| source_record_id | source_record(record_id) | RESTRICT |

**Additional integrity rules:**

- SourceRecord must have accepted disposition; indicator/source fields follow PHASE2_MAPPING.md.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## observation_uncertainty

At most one attached uncertainty tuple per observation; never counted as another estimate.

**Grain/keys:** PK `evidence_id`; candidate keys: `(evidence_id)`.
**Curated rows:** 37246 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| ci_high | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| ci_low | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| evidence_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| method_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| moe | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| moe_status | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`evidence_id → ci_high, ci_low, method_id, moe, moe_status`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| evidence_id | observation(evidence_id) | RESTRICT |
| method_id | uncertainty_method(method_id) | RESTRICT |

**Additional integrity rules:**

- Nonnegative valid MOE; CI low ≤ point ≤ high where supplied; method gives confidence level.
- No derived MOE is manufactured; unavailable MOE remains NULL with status.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## uncertainty_method

An uncertainty method with its confidence level; no invented derived confidence.

**Grain/keys:** PK `method_id`; candidate keys: `(method_id)`.
**Curated rows:** 3 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| confidence_level | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| description | text; controlled vocabulary where an integrity rule supplies one | no |
| method_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`method_id → confidence_level, description`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## derived_observation

Derived Observation subtype, with retained numerator/denominator and exact transformation.

**Grain/keys:** PK `evidence_id`; candidate keys: `(evidence_id)`.
**Curated rows:** 3392 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| denominator | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| evidence_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| numerator | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| transformation_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`evidence_id → denominator, numerator, transformation_id`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| evidence_id | observation(evidence_id) | RESTRICT |
| transformation_id | transformation(transformation_id) | RESTRICT |

**Additional integrity rules:**

- Numerator/denominator reflect retained components; percent rounded half-even to six decimals only for valid inputs.
- Rate is stored on Observation; it is not redundantly copied alongside numerator/denominator here.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## derivation_input

One named original component role within a derived observation.

**Grain/keys:** PK `derived_evidence_id, input_role`; candidate keys: `(derived_evidence_id, input_role)`.
**Curated rows:** 15264 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| component_evidence_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| derived_evidence_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| input_role | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`derived_evidence_id, input_role → component_evidence_id`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| derived_evidence_id | derived_observation(evidence_id) | RESTRICT |
| component_evidence_id | source_observation(evidence_id) | RESTRICT |

**Additional integrity rules:**

- Input must be a source observation in the same geography, period and source version as the derived observation.
- Roles are unique per derivation; formula requires all components exact and denominator > 0; no missing pair filling.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## crash

A FARS crash identity across captures, year plus source case number.

**Grain/keys:** PK `crash_id`; candidate keys: `(crash_id)`; `(year, st_case)`.
**Curated rows:** 848 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| crash_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| st_case | text, exactly six digits | no |
| year | integer (source range and semantic constraints apply) | no |

**Nontrivial FDs:**

`crash_id → st_case, year`; `year, st_case → crash_id`.

**Assumptions:** FARS year + six-character ST_CASE identifies the event; release is captured on CrashRecord, not a second crash event.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- year is actual crash year; ST_CASE is six-character text combining state and case; (year,st_case) is stable across releases.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## crash_record

One versioned description of a crash, including known date, optional time components and fatalities.

**Grain/keys:** PK `evidence_id`; candidate keys: `(evidence_id)`; `(crash_id, version_id)`; `(source_record_id)`.
**Curated rows:** 848 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| county_geography_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | yes |
| crash_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| evidence_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| fatalities | integer (source range and semantic constraints apply) | no |
| hour | integer (source range and semantic constraints apply) | yes |
| minute | integer (source range and semantic constraints apply) | yes |
| occurred_on | calendar date ISO YYYY-MM-DD; no implicit timezone | no |
| source_record_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| version_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`evidence_id → county_geography_id, crash_id, fatalities, hour, minute, occurred_on, source_record_id, version_id`; `crash_id, version_id → county_geography_id, evidence_id, fatalities, hour, minute, occurred_on, source_record_id`; `source_record_id → county_geography_id, crash_id, evidence_id, fatalities, hour, minute, occurred_on, version_id`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| evidence_id | evidence(evidence_id) | RESTRICT |
| crash_id | crash(crash_id) | RESTRICT |
| version_id | dataset_version(version_id) | RESTRICT |
| county_geography_id | geography(geography_id) | RESTRICT |
| source_record_id | source_record(record_id) | RESTRICT |

**Additional integrity rules:**

- year(occurred_on) must equal referenced Crash.year; raw year/month/day retained in SourceValue.
- hour 0–23 or NULL; minute 0–59 or NULL; raw 99 is unknown, never a timestamp.
- Fatalities > 0; county relationship only, no point-to-tract enrichment attempted.
- Do not persist redundant county/time status or a second copy of crash year; derive status views from NULLs and raw warning codes.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## organization

An institution identifier; EIN is text. Names and mailing attributes belong to captures, not immutable identity.

**Grain/keys:** PK `organization_id`; candidate keys: `(organization_id)`; `(ein)`.
**Curated rows:** 44650 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| ein | text, exactly nine digits; leading zeros retained | no |
| organization_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`organization_id → ein`; `ein → organization_id`.

**Assumptions:** EIN is a valid identity in this IRS namespace; other publishers need a separate namespace policy.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## organization_snapshot

One organization/source-version snapshot of IRS facts, not verified civic relevance or service eligibility.

**Grain/keys:** PK `organization_id, version_id`; candidate keys: `(organization_id, version_id)`; `(source_record_id)`.
**Curated rows:** 44650 (actual generated relation).

| Attribute | Domain | Nullable |
|---|---|---|
| asset_amount | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| income_amount | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| mailing_city | text; controlled vocabulary where an integrity rule supplies one | yes |
| mailing_state | text; controlled vocabulary where an integrity rule supplies one | yes |
| name | text; controlled vocabulary where an integrity rule supplies one | no |
| ntee_code | text; controlled vocabulary where an integrity rule supplies one | yes |
| organization_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| revenue_amount | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| ruling_period | calendar year-month YYYY-MM | yes |
| ruling_status | text; controlled vocabulary where an integrity rule supplies one | no |
| source_record_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| status_code | text; controlled vocabulary where an integrity rule supplies one | yes |
| subsection_code | text; controlled vocabulary where an integrity rule supplies one | yes |
| tax_period | calendar year-month YYYY-MM | yes |
| tax_period_status | text; controlled vocabulary where an integrity rule supplies one | no |
| version_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`organization_id, version_id → asset_amount, income_amount, mailing_city, mailing_state, name, ntee_code, revenue_amount, ruling_period, ruling_status, source_record_id, status_code, subsection_code, tax_period, tax_period_status`; `source_record_id → asset_amount, income_amount, mailing_city, mailing_state, name, ntee_code, organization_id, revenue_amount, ruling_period, ruling_status, status_code, subsection_code, tax_period, tax_period_status, version_id`.

**Assumptions:** Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| organization_id | organization(organization_id) | RESTRICT |
| version_id | dataset_version(version_id) | RESTRICT |
| source_record_id | source_record(record_id) | RESTRICT |

**Additional integrity rules:**

- EIN/identity is not a service area. Mailing state/city are coarse source facts.
- Missing codes, missing dates, zero tokens and invalid date states are distinct; legitimate signed income/revenue retained.
- No STREET, ICO, SORT_NAME, ZIP, contact details, geocoded residence, eligibility or fabricated civic relevance.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## location

Baseline named city-context label, separate from census reporting geography.

**Grain/keys:** PK `location_id`; candidate keys: `(location_id)`; `(city, state, country)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| location_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| city | text; controlled vocabulary where an integrity rule supplies one | no |
| state | text; controlled vocabulary where an integrity rule supplies one | no |
| country | text; controlled vocabulary where an integrity rule supplies one | no |
| latitude | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| longitude | finite decimal; JSONL encodes decimal strings to preserve precision | yes |

**Nontrivial FDs:**

`location_id → city, state, country, latitude, longitude`; `city, state, country → location_id, latitude, longitude`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- City/state/country key is an application label-deduplication contract, not proof of unique real-world municipality identity.
- Representative coordinates optional; do not infer census membership from city names.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## user

Baseline application profile, with auth ownership deferred.

**Grain/keys:** PK `user_id`; candidate keys: `(user_id)`; `(username)`; `(email)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| user_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| username | text; controlled vocabulary where an integrity rule supplies one | no |
| email | text; controlled vocabulary where an integrity rule supplies one | no |
| display_name | text; controlled vocabulary where an integrity rule supplies one | no |
| bio | text; controlled vocabulary where an integrity rule supplies one | yes |
| latitude | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| longitude | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| map_visibility | text; controlled vocabulary where an integrity rule supplies one | no |
| joined_on | timezone-aware datetime / explicit source UTC; future application timestamps require policy | no |
| location_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | yes |

**Nontrivial FDs:**

`user_id → username, email, display_name, bio, latitude, longitude, map_visibility, joined_on, location_id`; `username → user_id, email, display_name, bio, latitude, longitude, map_visibility, joined_on, location_id`; `email → user_id, username, display_name, bio, latitude, longitude, map_visibility, joined_on, location_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| location_id | location(location_id) | RESTRICT |

**Additional integrity rules:**

- Username/email uniqueness requires a reviewed canonicalization/collation policy; both are semantic alternate keys under that contract.
- No password_hash, local password table, seeded user or chosen external auth ownership. Auth binding requires later team decision.
- map_visibility ∈ hidden/city_only/approximate; private email/coordinates are not public import fields.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## admin

Baseline optional User ISA moderator role; inactive roles preserve review identity.

**Grain/keys:** PK `user_id`; candidate keys: `(user_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| user_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| role_active | boolean | no |

**Nontrivial FDs:**

`user_id → role_active`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| user_id | user(user_id) | RESTRICT |

**Additional integrity rules:**

- Admin is a User; role_active controls new assignments; historical reviewers are retained.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## message

One private message.

**Grain/keys:** PK `message_id`; candidate keys: `(message_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| message_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| body | text; controlled vocabulary where an integrity rule supplies one | no |
| sent_at | timezone-aware datetime / explicit source UTC; future application timestamps require policy | no |
| read_at | timezone-aware datetime / explicit source UTC; future application timestamps require policy | yes |
| sender_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| recipient_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`message_id → body, sent_at, read_at, sender_id, recipient_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| sender_id | user(user_id) | RESTRICT |
| recipient_id | user(user_id) | RESTRICT |

**Additional integrity rules:**

- read_at optional and not earlier than sent_at.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## connects

One directed social-request pair as in baseline.

**Grain/keys:** PK `requester_id, addressee_id`; candidate keys: `(requester_id, addressee_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| requester_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| addressee_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| status | text; controlled vocabulary where an integrity rule supplies one | no |
| since | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`requester_id, addressee_id → status, since`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| requester_id | user(user_id) | RESTRICT |
| addressee_id | user(user_id) | RESTRICT |

**Additional integrity rules:**

- No self-request; status domain must be reconciled with existing UI. Undirected/history redesign is optional, not silently adopted.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## recommendation_policy

One declared recommendation formula/version; no policy or weights are fabricated.

**Grain/keys:** PK `policy_id`; candidate keys: `(policy_id)`; `(algorithm_name, version)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| policy_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| algorithm_name | text; controlled vocabulary where an integrity rule supplies one | no |
| version | text; controlled vocabulary where an integrity rule supplies one | no |
| interest_weight | finite decimal; JSONL encodes decimal strings to preserve precision | no |
| distance_weight | finite decimal; JSONL encodes decimal strings to preserve precision | no |
| activity_weight | finite decimal; JSONL encodes decimal strings to preserve precision | no |

**Nontrivial FDs:**

`policy_id → algorithm_name, version, interest_weight, distance_weight, activity_weight`; `algorithm_name, version → policy_id, interest_weight, distance_weight, activity_weight`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- Nonnegative weights sum to one for the weighted-component policy; final weights/algorithm remain product-review decisions.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## recommends_user

Current recommendation component cache for a baseline user/issue recommendation feature.

**Grain/keys:** PK `viewer_id, suggested_id`; candidate keys: `(viewer_id, suggested_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| viewer_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| suggested_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| policy_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| interest_score | finite decimal; JSONL encodes decimal strings to preserve precision | no |
| distance_score | finite decimal; JSONL encodes decimal strings to preserve precision | no |
| activity_score | finite decimal; JSONL encodes decimal strings to preserve precision | no |

**Nontrivial FDs:**

`viewer_id, suggested_id → policy_id, interest_score, distance_score, activity_score`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| viewer_id | user(user_id) | CASCADE |
| suggested_id | user(user_id) | CASCADE |
| policy_id | recommendation_policy(policy_id) | CASCADE |

**Additional integrity rules:**

- Total score is a derived query/view value, not stored redundantly with its inputs.
- Pair identifies current cache entry; optional history extension is deferred. No cache rows are generated in Phase 2.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## recommends_issue

Current recommendation component cache for a baseline user/issue recommendation feature.

**Grain/keys:** PK `user_id, issue_id`; candidate keys: `(user_id, issue_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| user_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| issue_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| policy_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| interest_score | finite decimal; JSONL encodes decimal strings to preserve precision | no |
| distance_score | finite decimal; JSONL encodes decimal strings to preserve precision | no |
| activity_score | finite decimal; JSONL encodes decimal strings to preserve precision | no |

**Nontrivial FDs:**

`user_id, issue_id → policy_id, interest_score, distance_score, activity_score`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| user_id | user(user_id) | CASCADE |
| issue_id | issue(issue_id) | CASCADE |
| policy_id | recommendation_policy(policy_id) | CASCADE |

**Additional integrity rules:**

- Total score is a derived query/view value, not stored redundantly with its inputs.
- Pair identifies current cache entry; optional history extension is deferred. No cache rows are generated in Phase 2.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## issue

Baseline civic issue created by a real User.

**Grain/keys:** PK `issue_id`; candidate keys: `(issue_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| issue_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| title | text; controlled vocabulary where an integrity rule supplies one | no |
| description | text; controlled vocabulary where an integrity rule supplies one | no |
| created_at | timezone-aware datetime / explicit source UTC; future application timestamps require policy | no |
| poster_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`issue_id → title, description, created_at, poster_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| poster_id | user(user_id) | RESTRICT |

**Additional integrity rules:**

- Imported public facts never manufacture issues or posters.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## local_issue

Baseline Issue ISA local subclass.

**Grain/keys:** PK `issue_id`; candidate keys: `(issue_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| issue_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| status | text; controlled vocabulary where an integrity rule supplies one | no |
| photo_url | text; controlled vocabulary where an integrity rule supplies one | yes |
| location_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`issue_id → status, photo_url, location_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| issue_id | issue(issue_id) | RESTRICT |
| location_id | location(location_id) | RESTRICT |

**Additional integrity rules:**

- status ∈ open/in_progress/resolved; LocalIssue/WorldIssue cover/exclusivity remain unspecified as in baseline; strengthening is optional and requires review.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## world_issue

Baseline Issue ISA wider-scope subclass.

**Grain/keys:** PK `issue_id`; candidate keys: `(issue_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| issue_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| scope | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`issue_id → scope`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| issue_id | issue(issue_id) | RESTRICT |

**Additional integrity rules:**

- scope ∈ global/national; no fake local geography required.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## category

Baseline civic classification, not a statistical indicator.

**Grain/keys:** PK `category_id`; candidate keys: `(category_id)`; `(name)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| category_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| name | text; controlled vocabulary where an integrity rule supplies one | no |
| description | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`category_id → name, description`; `name → category_id, description`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

None.

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## belongs_to

Issue–Category membership.

**Grain/keys:** PK `issue_id, category_id`; candidate keys: `(issue_id, category_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| issue_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| category_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

No nontrivial FDs are asserted; the whole tuple is the relationship key.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| issue_id | issue(issue_id) | CASCADE |
| category_id | category(category_id) | CASCADE |

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## interested_in

User–Category interest with relationship weight.

**Grain/keys:** PK `user_id, category_id`; candidate keys: `(user_id, category_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| user_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| category_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| weight | finite decimal; JSONL encodes decimal strings to preserve precision | no |

**Nontrivial FDs:**

`user_id, category_id → weight`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| user_id | user(user_id) | CASCADE |
| category_id | category(category_id) | CASCADE |

**Additional integrity rules:**

- weight domain declared by recommendation policy.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## follows

Baseline User–Issue follow relationship.

**Grain/keys:** PK `user_id, issue_id`; candidate keys: `(user_id, issue_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| user_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| issue_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| followed_at | timezone-aware datetime / explicit source UTC; future application timestamps require policy | no |

**Nontrivial FDs:**

`user_id, issue_id → followed_at`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| user_id | user(user_id) | CASCADE |
| issue_id | issue(issue_id) | CASCADE |

**Additional integrity rules:**

- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## comment

One baseline comment on exactly one issue.

**Grain/keys:** PK `comment_id`; candidate keys: `(comment_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| comment_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| body | text; controlled vocabulary where an integrity rule supplies one | no |
| created_at | timezone-aware datetime / explicit source UTC; future application timestamps require policy | no |
| author_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| issue_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`comment_id → body, created_at, author_id, issue_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| author_id | user(user_id) | RESTRICT |
| issue_id | issue(issue_id) | RESTRICT |

**Additional integrity rules:**

- Parent relationship stored separately; body may be tombstoned instead of orphaning replies.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## comment_reply

Optional child→parent relationship, at most one parent per child.

**Grain/keys:** PK `child_comment_id`; candidate keys: `(child_comment_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| child_comment_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| parent_comment_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`child_comment_id → parent_comment_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| child_comment_id | comment(comment_id) | RESTRICT |
| parent_comment_id | comment(comment_id) | RESTRICT |

**Additional integrity rules:**

- Child and parent Comment.issue_id must agree; no self-parent or cycles.
- Same-issue/cycle checks need deferred cross-row validation or a later reviewed trigger; key/FKs alone do not prove them.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## report

Baseline moderation report with exclusive optional target roles.

**Grain/keys:** PK `report_id`; candidate keys: `(report_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| report_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| reason | text; controlled vocabulary where an integrity rule supplies one | no |
| details | text; controlled vocabulary where an integrity rule supplies one | yes |
| status | text; controlled vocabulary where an integrity rule supplies one | no |
| filer_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| reviewer_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | yes |
| comment_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | yes |
| issue_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | yes |

**Nontrivial FDs:**

`report_id → reason, details, status, filer_id, reviewer_id, comment_id, issue_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| filer_id | user(user_id) | RESTRICT |
| reviewer_id | admin(user_id) | RESTRICT |
| comment_id | comment(comment_id) | RESTRICT |
| issue_id | issue(issue_id) | RESTRICT |

**Additional integrity rules:**

- Exactly one of comment_id/issue_id is present; do not also copy a comment target’s owning issue into the other target field.
- reviewer optional for pending; resolved review requires a real Admin reviewer. No fabricated reviewer.
- reason ∈ spam/harassment/misinformation/off_topic/other; status ∈ pending/action_taken/dismissed.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## opportunity

Baseline opportunity belonging to one Issue; organization caption remains distinct from institutional identity.

**Grain/keys:** PK `opportunity_id`; candidate keys: `(opportunity_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| opportunity_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| title | text; controlled vocabulary where an integrity rule supplies one | no |
| description | text; controlled vocabulary where an integrity rule supplies one | no |
| url | text; controlled vocabulary where an integrity rule supplies one | yes |
| organization_display_text | text; controlled vocabulary where an integrity rule supplies one | no |
| approval_status | text; controlled vocabulary where an integrity rule supplies one | no |
| issue_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| location_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | yes |

**Nontrivial FDs:**

`opportunity_id → title, description, url, organization_display_text, approval_status, issue_id, location_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| issue_id | issue(issue_id) | RESTRICT |
| location_id | location(location_id) | RESTRICT |

**Additional integrity rules:**

- approval_status ∈ pending/approved/rejected; organization_display_text is an independent presentation caption, not a key or canonical Organization.name.
- Verified institutional link is optional and separate. Mailing addresses cannot populate it automatically.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## opportunity_organization

Optional verified provider relationship, one organization per opportunity in this bounded proposal.

**Grain/keys:** PK `opportunity_id`; candidate keys: `(opportunity_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| opportunity_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| organization_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| verification_url | text; controlled vocabulary where an integrity rule supplies one | no |
| verified_at | timezone-aware datetime / explicit source UTC; future application timestamps require policy | no |
| verification_note | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`opportunity_id → organization_id, verification_url, verified_at, verification_note`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| opportunity_id | opportunity(opportunity_id) | RESTRICT |
| organization_id | organization(organization_id) | RESTRICT |

**Additional integrity rules:**

- Require real verification evidence; no rows created from IRS city/name matching. Multiple-provider extension remains optional.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## volunteer_shift

Baseline Opportunity ISA volunteer subtype.

**Grain/keys:** PK `opportunity_id`; candidate keys: `(opportunity_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| opportunity_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| shift_date | calendar date ISO YYYY-MM-DD; no implicit timezone | no |
| hours_needed | finite decimal; JSONL encodes decimal strings to preserve precision | no |

**Nontrivial FDs:**

`opportunity_id → shift_date, hours_needed`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| opportunity_id | opportunity(opportunity_id) | RESTRICT |

**Additional integrity rules:**

- hours_needed > 0.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## petition

Baseline Opportunity ISA petition subtype.

**Grain/keys:** PK `opportunity_id`; candidate keys: `(opportunity_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| opportunity_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| signature_goal | integer (source range and semantic constraints apply) | no |
| deadline | calendar date ISO YYYY-MM-DD; no implicit timezone | no |

**Nontrivial FDs:**

`opportunity_id → signature_goal, deadline`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| opportunity_id | opportunity(opportunity_id) | RESTRICT |

**Additional integrity rules:**

- signature_goal > 0.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## event

Baseline Opportunity ISA event subtype, never a fatal crash.

**Grain/keys:** PK `opportunity_id`; candidate keys: `(opportunity_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| opportunity_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| start_time | timezone-aware datetime / explicit source UTC; future application timestamps require policy | no |
| end_time | timezone-aware datetime / explicit source UTC; future application timestamps require policy | no |
| venue | text; controlled vocabulary where an integrity rule supplies one | no |

**Nontrivial FDs:**

`opportunity_id → start_time, end_time, venue`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| opportunity_id | opportunity(opportunity_id) | RESTRICT |

**Additional integrity rules:**

- end_time ≥ start_time; opportunity subclasses may overlap as baseline did not assert exclusivity.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## contribution

Baseline real contribution, with nonredundant support path.

**Grain/keys:** PK `contribution_id`; candidate keys: `(contribution_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| contribution_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| type | text; controlled vocabulary where an integrity rule supplies one | no |
| hours | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| notes | text; controlled vocabulary where an integrity rule supplies one | yes |
| occurred_on | calendar date ISO YYYY-MM-DD; no implicit timezone | no |
| user_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`contribution_id → type, hours, notes, occurred_on, user_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| user_id | user(user_id) | RESTRICT |

**Additional integrity rules:**

- type ∈ volunteered/signed/donated/attended/other; hours > 0 only for volunteered.
- Exactly one ContributionIssue or ContributionOpportunity row; Through derives the supported issue from Opportunity.
- Source files do not generate contribution/participation rows.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## contribution_issue

Direct issue support, exclusive of contribution-through-opportunity.

**Grain/keys:** PK `contribution_id`; candidate keys: `(contribution_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| contribution_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| issue_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`contribution_id → issue_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| contribution_id | contribution(contribution_id) | RESTRICT |
| issue_id | issue(issue_id) | RESTRICT |

**Additional integrity rules:**

- Cross-table XOR with contribution_opportunity, deferred validation required.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## contribution_opportunity

Support through an opportunity; issue is derived rather than duplicated.

**Grain/keys:** PK `contribution_id`; candidate keys: `(contribution_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| contribution_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| opportunity_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`contribution_id → opportunity_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| contribution_id | contribution(contribution_id) | RESTRICT |
| opportunity_id | opportunity(opportunity_id) | RESTRICT |

**Additional integrity rules:**

- Do not store a second issue_id here. Cross-table XOR with contribution_issue.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## issue_evidence

Ternary conceptual citation: Issue + Evidence identifies one User-authored citation and its attributes.

**Grain/keys:** PK `issue_id, evidence_id`; candidate keys: `(issue_id, evidence_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| issue_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| evidence_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| author_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| rationale | text; controlled vocabulary where an integrity rule supplies one | no |
| linked_at | timezone-aware datetime / explicit source UTC; future application timestamps require policy | no |

**Nontrivial FDs:**

`issue_id, evidence_id → author_id, rationale, linked_at`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| issue_id | issue(issue_id) | RESTRICT |
| evidence_id | evidence(evidence_id) | RESTRICT |
| author_id | user(user_id) | RESTRICT |

**Additional integrity rules:**

- Evidence may support many real issues and each issue many facts. No mandatory issue back-link on bulk observations.
- Crash citations target a particular CrashRecord/version; no ambiguity across revised captures.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## asset_upload

Optional human-upload provenance only when an actual human upload occurred.

**Grain/keys:** PK `asset_id`; candidate keys: `(asset_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| asset_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| user_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| uploaded_at | timezone-aware datetime / explicit source UTC; future application timestamps require policy | no |

**Nontrivial FDs:**

`asset_id → user_id, uploaded_at`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| asset_id | source_asset(asset_id) | RESTRICT |
| user_id | user(user_id) | RESTRICT |

**Additional integrity rules:**

- Automated publisher captures have no row, not a dummy uploader.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## column

Baseline Column weak entity, corrected to belong to a physical source asset.

**Grain/keys:** PK `asset_id, position`; candidate keys: `(asset_id, position)`; `(asset_id, name)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| asset_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| position | integer (source range and semantic constraints apply) | no |
| name | text; controlled vocabulary where an integrity rule supplies one | no |
| data_type | text; controlled vocabulary where an integrity rule supplies one | no |
| numeric_min | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| numeric_max | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| distinct_count | integer (source range and semantic constraints apply) | yes |
| null_count | integer (source range and semantic constraints apply) | yes |

**Nontrivial FDs:**

`asset_id, position → name, data_type, numeric_min, numeric_max, distinct_count, null_count`; `asset_id, name → position, data_type, numeric_min, numeric_max, distinct_count, null_count`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| asset_id | source_asset(asset_id) | RESTRICT |

**Additional integrity rules:**

- Position is a partial key; name unique within physical asset.
- Optional numeric/profile statistics must come from actual asset profiling; not synthesized by copying a global profile. No rows generated yet.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## statistic

Baseline generic/manual Statistic retained as Evidence subtype.

**Grain/keys:** PK `evidence_id`; candidate keys: `(evidence_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| evidence_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| label | text; controlled vocabulary where an integrity rule supplies one | no |
| value | finite decimal; JSONL encodes decimal strings to preserve precision | no |
| unit | text; controlled vocabulary where an integrity rule supplies one | no |
| year | integer (source range and semantic constraints apply) | no |
| version_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`evidence_id → label, value, unit, year, version_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| evidence_id | evidence(evidence_id) | RESTRICT |
| version_id | dataset_version(version_id) | RESTRICT |

**Additional integrity rules:**

- Manual/general statistics need actual provenance and issue citation links; no imported fake statistics.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## analysis_query

Baseline analytical request with primary product context.

**Grain/keys:** PK `query_id`; candidate keys: `(query_id)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| query_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| question | text; controlled vocabulary where an integrity rule supplies one | no |
| status | text; controlled vocabulary where an integrity rule supplies one | no |
| asked_at | timezone-aware datetime / explicit source UTC; future application timestamps require policy | no |
| asker_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| dataset_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`query_id → question, status, asked_at, asker_id, dataset_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| asker_id | user(user_id) | RESTRICT |
| dataset_id | dataset(dataset_id) | RESTRICT |

**Additional integrity rules:**

- status ∈ pending/complete/failed; capture-level inputs documented separately.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## analysis_input

Exact dataset-version inputs for reproducible analysis; no existing feature is removed.

**Grain/keys:** PK `query_id, input_role`; candidate keys: `(query_id, input_role)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| query_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| input_role | text; controlled vocabulary where an integrity rule supplies one | no |
| version_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |

**Nontrivial FDs:**

`query_id, input_role → version_id`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| query_id | analysis_query(query_id) | RESTRICT |
| version_id | dataset_version(version_id) | RESTRICT |

**Additional integrity rules:**

- One version per named input role; source periods and modeled-estimate limits constrain analysis.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.

## analysis_result

Baseline AnalysisResult weak entity owned by the query.

**Grain/keys:** PK `query_id, result_no`; candidate keys: `(query_id, result_no)`.
**Curated rows:** 0 (design only; no fabricated population).

| Attribute | Domain | Nullable |
|---|---|---|
| query_id | opaque stable text identity; profile/auth key ownership deferred for User IDs | no |
| result_no | integer (source range and semantic constraints apply) | no |
| sub_question | text; controlled vocabulary where an integrity rule supplies one | no |
| method | text; controlled vocabulary where an integrity rule supplies one | no |
| value | finite decimal; JSONL encodes decimal strings to preserve precision | yes |
| p_value | finite decimal; JSONL encodes decimal strings to preserve precision | yes |

**Nontrivial FDs:**

`query_id, result_no → sub_question, method, value, p_value`.

**Assumptions:** Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.

**Normal-form analysis:** BCNF relative to explicitly stated FDs. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.

**Foreign keys / deletion:**

| Attributes | Referenced key | Intended deletion |
|---|---|---|
| query_id | analysis_query(query_id) | CASCADE |

**Additional integrity rules:**

- result_no is partial key; method ∈ correlation/group_comparison/trend/summary; p_value optional in [0,1].
- Permitted method for a data source must be reviewed; PLACES does not authorize local trend/intervention-effect claims.

**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.
