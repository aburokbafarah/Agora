CREATE FUNCTION agora.reject_import_mutation() RETURNS trigger LANGUAGE plpgsql
 SET search_path=pg_catalog,agora AS $$
BEGIN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Imported evidence is immutable; publish a separately reviewed release'; END $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['dataset','dataset_version','source_asset','source_record','geography','geography_boundary','indicator','period','evidence','observation_series','observation','uncertainty_method','crash_record'] LOOP
 EXECUTE format('CREATE TRIGGER immutable_import BEFORE UPDATE OR DELETE OR TRUNCATE ON agora.%I FOR EACH STATEMENT EXECUTE FUNCTION agora.reject_import_mutation()',t);
 END LOOP;
END $$;
CREATE FUNCTION agora.verify_geography() RETURNS trigger LANGUAGE plpgsql
 SET search_path=pg_catalog,agora AS $$ DECLARE p agora.geography; BEGIN
 IF NEW.parent_geography_id IS NULL THEN RETURN NULL; END IF;
 SELECT * INTO p FROM agora.geography WHERE geography_id=NEW.parent_geography_id;
 IF NOT FOUND OR p.namespace<>NEW.namespace OR p.definition_vintage<>NEW.definition_vintage
 OR left(NEW.geoid,length(p.geoid))<>p.geoid
 OR NOT ((NEW.geo_type='county' AND p.geo_type='state') OR (NEW.geo_type='tract' AND p.geo_type='county')) THEN
 RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Invalid geography parent scheme/type/prefix'; END IF;
 RETURN NULL; END $$;
CREATE CONSTRAINT TRIGGER geography_parent_integrity AFTER INSERT OR UPDATE ON agora.geography
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_geography();
CREATE FUNCTION agora.verify_series() RETURNS trigger LANGUAGE plpgsql
 SET search_path=pg_catalog,agora AS $$
DECLARE i agora.indicator; p agora.period; product text; asset_version text; confidence numeric;
BEGIN
 SELECT * INTO STRICT i FROM agora.indicator WHERE indicator_id=NEW.indicator_id;
 SELECT * INTO STRICT p FROM agora.period WHERE period_id=NEW.period_id;
 SELECT d.namespace INTO STRICT product FROM agora.dataset_version v JOIN agora.dataset d USING(dataset_id) WHERE v.version_id=NEW.version_id;
 SELECT version_id INTO STRICT asset_version FROM agora.source_asset WHERE asset_id=i.definition_asset_id;
 SELECT confidence_level INTO STRICT confidence FROM agora.uncertainty_method WHERE method_id=NEW.method_id;
 IF asset_version IS DISTINCT FROM NEW.version_id THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Indicator definition capture mismatch'; END IF;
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
CREATE CONSTRAINT TRIGGER series_context AFTER INSERT OR UPDATE ON agora.observation_series
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_series();
CREATE FUNCTION agora.verify_observation() RETURNS trigger LANGUAGE plpgsql
 SET search_path=pg_catalog,agora AS $$
DECLARE s agora.observation_series; i agora.indicator; g agora.geography; key jsonb; actual_version text; asset_name text; disposition text; asset_role text;
BEGIN
 SELECT * INTO STRICT s FROM agora.observation_series WHERE series_id=NEW.series_id;
 SELECT * INTO STRICT i FROM agora.indicator WHERE indicator_id=s.indicator_id;
 SELECT * INTO STRICT g FROM agora.geography WHERE geography_id=NEW.geography_id;
 SELECT r.source_key::jsonb,a.version_id,a.asset_name,r.disposition,a.role INTO STRICT key,actual_version,asset_name,disposition,asset_role
 FROM agora.source_record r JOIN agora.source_asset a USING(asset_id) WHERE r.record_id=NEW.source_record_id;
 IF actual_version IS DISTINCT FROM s.version_id THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Observation source capture mismatch'; END IF;
 IF disposition<>'accepted' OR asset_role<>'data' OR g.geo_type<>'tract' OR left(g.geoid,2)<>'18' OR g.definition_vintage<>'2020' THEN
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
CREATE CONSTRAINT TRIGGER observation_source_context AFTER INSERT OR UPDATE ON agora.observation
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_observation();
CREATE FUNCTION agora.verify_crash() RETURNS trigger LANGUAGE plpgsql
 SET search_path=pg_catalog,agora AS $$
DECLARE key jsonb; actual_version text; product text; disposition text; county agora.geography;
BEGIN
 SELECT r.source_key::jsonb,a.version_id,d.namespace,r.disposition INTO STRICT key,actual_version,product,disposition
 FROM agora.source_record r JOIN agora.source_asset a USING(asset_id) JOIN agora.dataset_version v USING(version_id) JOIN agora.dataset d USING(dataset_id)
 WHERE r.record_id=NEW.source_record_id;
 IF actual_version IS DISTINCT FROM NEW.version_id OR product<>'fars' OR disposition<>'accepted' THEN
 RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Crash source capture/disposition mismatch'; END IF;
 IF key->>'ST_CASE' IS DISTINCT FROM NEW.st_case OR key->>'YEAR' IS DISTINCT FROM extract(year FROM NEW.occurred_on)::integer::text THEN
 RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Crash source identity/year mismatch'; END IF;
 IF NEW.county_geography_id IS NOT NULL THEN
 SELECT * INTO STRICT county FROM agora.geography WHERE geography_id=NEW.county_geography_id;
 IF county.geo_type<>'county' OR left(county.geoid,2)<>'18' THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Crash county is not an Indiana county'; END IF;
 END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER crash_source_context AFTER INSERT OR UPDATE ON agora.crash_record
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_crash();
CREATE FUNCTION agora.verify_boundary() RETURNS trigger LANGUAGE plpgsql
 SET search_path=pg_catalog,agora AS $$ DECLARE key jsonb; actual_version text; crs text; product text; geoid text; disposition text;
BEGIN
 SELECT r.source_key::jsonb,a.version_id,v.declared_crs,d.namespace,r.disposition INTO STRICT key,actual_version,crs,product,disposition
 FROM agora.source_record r JOIN agora.source_asset a USING(asset_id) JOIN agora.dataset_version v USING(version_id) JOIN agora.dataset d USING(dataset_id) WHERE r.record_id=NEW.source_record_id;
 SELECT g.geoid INTO STRICT geoid FROM agora.geography g WHERE geography_id=NEW.geography_id AND g.geo_type='tract';
 IF actual_version IS DISTINCT FROM NEW.version_id OR crs IS DISTINCT FROM 'EPSG:4269' OR product<>'tiger' OR key->>'GEOID' IS DISTINCT FROM geoid OR disposition NOT IN('accepted','accepted_reference_geometry') THEN
 RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Boundary source/capture/CRS mismatch'; END IF;
 RETURN NULL; END $$;
CREATE CONSTRAINT TRIGGER boundary_source_context AFTER INSERT OR UPDATE ON agora.geography_boundary
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_boundary();
CREATE FUNCTION agora.verify_evidence() RETURNS trigger LANGUAGE plpgsql
 SET search_path=pg_catalog,agora AS $$ DECLARE id text; kind text; obs boolean; crash boolean;
BEGIN
 id:=CASE WHEN TG_OP='DELETE' THEN OLD.evidence_id ELSE NEW.evidence_id END;
 SELECT evidence_kind INTO kind FROM agora.evidence WHERE evidence_id=id;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT EXISTS(SELECT FROM agora.observation WHERE evidence_id=id),EXISTS(SELECT FROM agora.crash_record WHERE evidence_id=id) INTO obs,crash;
 IF obs::integer+crash::integer<>1 OR (kind='observation') IS DISTINCT FROM obs THEN
 RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Evidence requires exactly its matching source subtype'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER evidence_cover AFTER INSERT OR UPDATE OR DELETE ON agora.evidence DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_evidence();
CREATE CONSTRAINT TRIGGER observation_cover AFTER INSERT OR UPDATE OR DELETE ON agora.observation DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_evidence();
CREATE CONSTRAINT TRIGGER crash_cover AFTER INSERT OR UPDATE OR DELETE ON agora.crash_record DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_evidence();
-- Portable state integrity, not Supabase subject verification or app ownership/RLS.
CREATE FUNCTION agora.active_admin(id uuid) RETURNS boolean LANGUAGE sql STABLE
 SET search_path=pg_catalog,agora AS $$ SELECT EXISTS(SELECT FROM agora.admin a JOIN agora.app_user u USING(user_id) WHERE a.user_id=id AND a.role_active AND u.account_state='active' AND u.auth_subject IS NOT NULL) $$;
CREATE FUNCTION agora.verify_admin() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,agora AS $$
BEGIN
 IF NEW.role_active AND NOT EXISTS(SELECT FROM agora.app_user WHERE user_id=NEW.user_id AND account_state='active') THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Active administrator requires active profile'; END IF;
 RETURN NULL; END $$;
CREATE CONSTRAINT TRIGGER admin_profile_state AFTER INSERT OR UPDATE ON agora.admin DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_admin();
CREATE FUNCTION agora.verify_profile() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,agora AS $$
BEGIN IF NEW.account_state<>'active' AND EXISTS(SELECT FROM agora.admin WHERE user_id=NEW.user_id AND role_active) THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Revoke administrator before closing/suspending profile'; END IF; RETURN NULL; END $$;
CREATE CONSTRAINT TRIGGER profile_admin_state AFTER INSERT OR UPDATE ON agora.app_user DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_profile();
CREATE FUNCTION agora.verify_issue_publication() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,agora AS $$
BEGIN
 IF NEW.publication_state='published' AND (TG_OP='INSERT' OR OLD.publication_state IS DISTINCT FROM 'published' OR NEW.publisher_id IS DISTINCT FROM OLD.publisher_id OR NEW.published_at IS DISTINCT FROM OLD.published_at) AND NOT agora.active_admin(NEW.publisher_id) THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Publishing requires an active administrator'; END IF;
 IF TG_OP='UPDATE' AND OLD.publication_state='published' AND NEW.publication_state='published' AND (NEW.title IS DISTINCT FROM OLD.title OR NEW.description IS DISTINCT FROM OLD.description) AND NEW.published_at IS NOT DISTINCT FROM OLD.published_at THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Changed published content requires renewed review'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER issue_publication AFTER INSERT OR UPDATE ON agora.issue DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_issue_publication();
CREATE FUNCTION agora.verify_scope() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,agora AS $$
BEGIN IF NOT agora.active_admin(NEW.reviewer_id) THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Reporting scope requires active reviewer'; END IF; RETURN NULL; END $$;
CREATE CONSTRAINT TRIGGER scope_reviewer AFTER INSERT OR UPDATE ON agora.local_issue_geography DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_scope();
CREATE FUNCTION agora.verify_local_scope() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,agora AS $$ DECLARE id text;
BEGIN id:=CASE WHEN TG_OP='DELETE' THEN OLD.issue_id ELSE NEW.issue_id END;
 IF EXISTS(SELECT FROM agora.local_issue WHERE issue_id=id) AND NOT EXISTS(SELECT FROM agora.local_issue_geography WHERE issue_id=id) THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Local issue requires explicit reporting geography'; END IF; RETURN NULL; END $$;
CREATE CONSTRAINT TRIGGER local_scope_cover AFTER INSERT OR UPDATE OR DELETE ON agora.local_issue DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_local_scope();
CREATE CONSTRAINT TRIGGER local_scope_cover AFTER INSERT OR UPDATE OR DELETE ON agora.local_issue_geography DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION agora.verify_local_scope();
-- No genuine compatibility approvals or policy publication implementation in this task.
CREATE FUNCTION agora.reject_unreviewed_compatibility() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,agora AS $$
BEGIN IF NEW.decision='approved' THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Compatibility approval publication is disabled pending genuine review and tested guards'; END IF; RETURN NEW; END $$;
CREATE TRIGGER compatibility_disabled BEFORE INSERT OR UPDATE ON agora.geography_compatibility FOR EACH ROW EXECUTE FUNCTION agora.reject_unreviewed_compatibility();
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA agora FROM PUBLIC;
