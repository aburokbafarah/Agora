-- Developer inspection routines. This role is not an anon/authenticated app role.
GRANT USAGE ON SCHEMA agora TO agora_reader,agora_loader;
GRANT USAGE ON SCHEMA agora_meta TO agora_loader;
GRANT SELECT,INSERT ON agora.dataset,agora.dataset_version,agora.source_asset,agora.source_record,
 agora.geography,agora.geography_boundary,agora.indicator,agora.period,agora.evidence,
 agora.observation_series,agora.observation,agora.uncertainty_method,agora.crash_record TO agora_loader;
GRANT SELECT,INSERT ON agora_meta.import_release TO agora_loader;
CREATE FUNCTION agora.read_evidence(p_geography text,p_indicator text,p_limit integer DEFAULT 20)
RETURNS TABLE(evidence_id text,geoid text,indicator_id text,code text,label text,value numeric,
 quality_status text,censor_threshold numeric,unit text,universe text,period_id text,
 start_date date,end_date date,estimate_type text,version_id text,moe numeric,moe_status text,
 ci_low numeric,ci_high numeric,confidence_level numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
 SELECT o.evidence_id,g.geoid,i.indicator_id,i.code,i.label,o.value::numeric,o.quality_status,
 o.censor_threshold::numeric,i.unit,i.universe,p.period_id,p.start_date,p.end_date,s.estimate_type,
 s.version_id,o.moe::numeric,o.moe_status,o.ci_low::numeric,o.ci_high::numeric,u.confidence_level::numeric
 FROM agora.observation o JOIN agora.geography g USING(geography_id)
 LEFT JOIN agora.geography parent ON parent.geography_id=g.parent_geography_id
 JOIN agora.observation_series s USING(series_id) JOIN agora.indicator i USING(indicator_id)
 JOIN agora.period p USING(period_id) JOIN agora.uncertainty_method u USING(method_id)
 WHERE (g.geoid=p_geography OR g.geography_id=p_geography OR parent.geoid=p_geography)
 AND (i.indicator_id=p_indicator OR i.code=p_indicator)
 ORDER BY g.geoid,i.indicator_id LIMIT least(greatest(p_limit,1),100)
$$;
CREATE FUNCTION agora.trace_fact(p_evidence text)
RETURNS TABLE(evidence_id text,fact_kind text,version_id text,release_label text,source_url text,
 asset_sha256 text,source_key text,row_ordinal integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
 SELECT e.evidence_id,e.evidence_kind,v.version_id,v.release_label,a.url,a.sha256,r.source_key,r.row_ordinal
 FROM agora.evidence e JOIN (
 SELECT o.evidence_id,o.source_record_id FROM agora.observation o WHERE o.evidence_id=p_evidence
 UNION ALL SELECT c.evidence_id,c.source_record_id FROM agora.crash_record c WHERE c.evidence_id=p_evidence
 ) witness USING(evidence_id) JOIN agora.source_record r ON r.record_id=witness.source_record_id
 JOIN agora.source_asset a USING(asset_id) JOIN agora.dataset_version v USING(version_id)
 WHERE e.evidence_id=p_evidence
$$;
CREATE FUNCTION agora.county_fars(p_county text)
RETURNS TABLE(county_geoid text,version_id text,crash_year integer,crashes bigint,fatalities bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
 SELECT g.geoid,c.version_id,extract(year FROM c.occurred_on)::integer,count(*),sum(c.fatalities)::bigint
 FROM agora.crash_record c JOIN agora.geography g ON g.geography_id=c.county_geography_id
 WHERE g.geoid=p_county AND g.geo_type='county'
 GROUP BY g.geoid,c.version_id,extract(year FROM c.occurred_on)
 ORDER BY c.version_id
$$;
CREATE FUNCTION agora.geographic_operation(p_operation text,p_revision text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
BEGIN RAISE EXCEPTION USING ERRCODE='0A000',MESSAGE='Map/comparison/aggregation unavailable: genuine approvals and reviewed guarded implementation are required'; END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA agora FROM PUBLIC;
GRANT EXECUTE ON FUNCTION agora.read_evidence(text,text,integer),agora.trace_fact(text),agora.county_fars(text),agora.geographic_operation(text,text) TO agora_reader;
ALTER DEFAULT PRIVILEGES FOR ROLE agora_owner IN SCHEMA agora REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

CREATE FUNCTION agora.stage3_civic_counts() RETURNS TABLE(relation_name text,rows bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
 SELECT 'location',count(*) FROM agora.location UNION ALL
 SELECT 'user',count(*) FROM agora.app_user UNION ALL SELECT 'admin',count(*) FROM agora.admin UNION ALL
 SELECT 'issue',count(*) FROM agora.issue UNION ALL SELECT 'local_issue',count(*) FROM agora.local_issue UNION ALL
 SELECT 'category',count(*) FROM agora.category UNION ALL SELECT 'belongs_to',count(*) FROM agora.belongs_to UNION ALL
 SELECT 'local_issue_geography',count(*) FROM agora.local_issue_geography UNION ALL
 SELECT 'issue_evidence',count(*) FROM agora.issue_evidence UNION ALL SELECT 'comment',count(*) FROM agora.comment UNION ALL
 SELECT 'geography_compatibility',count(*) FROM agora.geography_compatibility
$$;
REVOKE ALL ON FUNCTION agora.stage3_civic_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION agora.stage3_civic_counts() TO agora_loader;
