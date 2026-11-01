-- Exact logical key contract: text identities may not be empty/whitespace-only.
ALTER TABLE agora.dataset ADD CONSTRAINT dataset_identity_nonempty CHECK(btrim(dataset_id)<>'');
ALTER TABLE agora.dataset_version ADD CONSTRAINT version_identity_nonempty CHECK(btrim(version_id)<>'');
ALTER TABLE agora.source_asset ADD CONSTRAINT asset_identity_nonempty CHECK(btrim(asset_id)<>'');
ALTER TABLE agora.source_record ADD CONSTRAINT record_identity_nonempty CHECK(btrim(record_id)<>'');
ALTER TABLE agora.indicator ADD CONSTRAINT indicator_identity_nonempty CHECK(btrim(indicator_id)<>'');
ALTER TABLE agora.period ADD CONSTRAINT period_identity_nonempty CHECK(btrim(period_id)<>'');
ALTER TABLE agora.observation_series ADD CONSTRAINT series_identity_nonempty CHECK(btrim(series_id)<>'');
ALTER TABLE agora.evidence ADD CONSTRAINT evidence_identity_nonempty CHECK(btrim(evidence_id)<>'');
ALTER TABLE agora.location ADD CONSTRAINT location_identity_nonempty CHECK(btrim(location_id)<>'');
ALTER TABLE agora.issue ADD CONSTRAINT issue_identity_nonempty CHECK(btrim(issue_id)<>'');
ALTER TABLE agora.category ADD CONSTRAINT category_identity_nonempty CHECK(btrim(category_id)<>'' AND btrim(name)<>'');
ALTER TABLE agora.comment ADD CONSTRAINT comment_identity_nonempty CHECK(btrim(comment_id)<>'');
ALTER TABLE agora.geography_compatibility ADD CONSTRAINT compatibility_identity_nonempty CHECK(btrim(compatibility_id)<>'');
