-- Reviewed CDC PLACES 2025 county release (swc5-untb) beside the tract release
-- (cwsq-ngmh). Same measures, 2023 reference year, CrdPrv and 95% intervals.
-- The county capture is its own dataset_version, so two rules from 0002 are
-- widened for CDC only:
--  * a CDC series may reuse an indicator defined by another CDC capture of the
--    same 2025 release (indicators are unique per namespace/code/version);
--  * a CDC observation may describe an Indiana 2020 county, keyed by its
--    five-digit locationid. ACS observations remain tract-only.
-- Every other 0002 check is unchanged. Imported rows stay insert-only.
CREATE OR REPLACE FUNCTION agora.verify_series() RETURNS trigger LANGUAGE plpgsql
 SET search_path=pg_catalog,agora AS $$
DECLARE i agora.indicator; p agora.period; product text; asset_version text; asset_product text; confidence numeric;
BEGIN
 SELECT * INTO STRICT i FROM agora.indicator WHERE indicator_id=NEW.indicator_id;
 SELECT * INTO STRICT p FROM agora.period WHERE period_id=NEW.period_id;
 SELECT d.namespace INTO STRICT product FROM agora.dataset_version v JOIN agora.dataset d USING(dataset_id) WHERE v.version_id=NEW.version_id;
 SELECT a.version_id,d.namespace INTO STRICT asset_version,asset_product FROM agora.source_asset a
  JOIN agora.dataset_version v USING(version_id) JOIN agora.dataset d USING(dataset_id) WHERE a.asset_id=i.definition_asset_id;
 SELECT confidence_level INTO STRICT confidence FROM agora.uncertainty_method WHERE method_id=NEW.method_id;
 IF asset_version IS DISTINCT FROM NEW.version_id AND NOT (product='cdc' AND asset_product='cdc') THEN
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Indicator definition capture mismatch'; END IF;
 IF product='cdc' THEN
 IF i.namespace<>'CDC_PLACES' OR NEW.estimate_type<>'CrdPrv' OR NEW.method_id<>'cdc_simulation_95' OR confidence<>0.95
 OR i.definition_version<>'2025' OR p.period_kind<>'survey_reference_year' OR p.start_date<>date '2023-01-01' OR p.end_date<>date '2023-12-31' THEN
 RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Unreviewed CDC series period/type/universe context'; END IF;
 ELSIF product='acs' THEN
 IF i.namespace<>'ACS' OR NEW.estimate_type<>'acs5_estimate' OR NEW.method_id<>'acs_moe_90' OR confidence<>0.90
 OR i.definition_version<>'2024_acs5' OR p.period_kind<>'acs_five_year' OR p.start_date<>date '2020-01-01' OR p.end_date<>date '2024-12-31' THEN
 RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Unreviewed ACS series period/type context'; END IF;
 ELSE RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Only reviewed source observation series are implemented'; END IF;
 RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION agora.verify_observation() RETURNS trigger LANGUAGE plpgsql
 SET search_path=pg_catalog,agora AS $$
DECLARE s agora.observation_series; i agora.indicator; g agora.geography; key jsonb; actual_version text; asset_name text; disposition text; asset_role text;
BEGIN
 SELECT * INTO STRICT s FROM agora.observation_series WHERE series_id=NEW.series_id;
 SELECT * INTO STRICT i FROM agora.indicator WHERE indicator_id=s.indicator_id;
 SELECT * INTO STRICT g FROM agora.geography WHERE geography_id=NEW.geography_id;
 SELECT r.source_key::jsonb,a.version_id,a.asset_name,r.disposition,a.role INTO STRICT key,actual_version,asset_name,disposition,asset_role
 FROM agora.source_record r JOIN agora.source_asset a USING(asset_id) WHERE r.record_id=NEW.source_record_id;
 IF actual_version IS DISTINCT FROM s.version_id THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Observation source capture mismatch'; END IF;
 IF disposition<>'accepted' OR asset_role<>'data' OR left(g.geoid,2)<>'18' OR g.definition_vintage<>'2020'
 OR NOT (g.geo_type='tract' OR (g.geo_type='county' AND i.namespace='CDC_PLACES')) THEN
 RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Observation source disposition/geography mismatch'; END IF;
 IF i.namespace='CDC_PLACES' THEN
 IF key->>'locationid' IS DISTINCT FROM g.geoid OR key->>'measureid' IS DISTINCT FROM i.code OR key->>'year' IS DISTINCT FROM '2023' OR key->>'datavaluetypeid' IS DISTINCT FROM s.estimate_type THEN
 RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='CDC source key/measure/geography mismatch'; END IF;
 IF NEW.quality_status<>'exact' OR NEW.value IS NULL OR NEW.value>100 OR NEW.ci_low IS NULL OR NEW.ci_high IS NULL OR NEW.ci_low<0 OR NEW.ci_high>100 OR NEW.moe IS NOT NULL OR NEW.moe_status<>'not_provided' THEN
 RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Invalid CDC prevalence/interval uncertainty'; END IF;
 ELSE
 IF (key->>'state')||(key->>'county')||(key->>'tract') IS DISTINCT FROM g.geoid OR asset_name IS DISTINCT FROM split_part(i.code,'_',1)||'.json' THEN
 RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='ACS source table/geography mismatch'; END IF;
 IF NEW.ci_low IS NOT NULL OR NEW.ci_high IS NOT NULL OR NEW.moe_status='not_provided' OR (i.unit='renter_occupied_housing_units' AND NEW.value<>trunc(NEW.value)) OR (i.unit='persons' AND NEW.value<>trunc(NEW.value)) THEN
 RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Invalid ACS count/MOE context'; END IF;
 END IF;
 RETURN NULL;
END $$;
