-- 1. Read-only public FARS crash facts for issue ranking. agora_backend could
--    previously reach crash records only as county totals (county_fars), so a
--    cited crash could never count as evidence from the user's area.
CREATE VIEW agora.api_crash_record WITH (security_barrier=true) AS
 SELECT evidence_id,county_geography_id,occurred_on,fatalities FROM agora.crash_record;
REVOKE ALL ON agora.api_crash_record FROM PUBLIC;
DO $$ DECLARE r text; BEGIN
 FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
  IF EXISTS(SELECT FROM pg_roles WHERE rolname=r) THEN EXECUTE format('REVOKE ALL ON agora.api_crash_record FROM %I',r); END IF;
 END LOOP;
END $$;
GRANT SELECT ON agora.api_crash_record TO agora_backend;

-- 2. backend_publish_issue (0013) ends with SET CONSTRAINTS ALL IMMEDIATE,
--    which persists for the rest of the transaction, so a second publish in
--    the same transaction failed its scope check at the local_issue insert.
--    Start each call from the declared defaults: every deferrable constraint
--    in agora/agora_meta is INITIALLY DEFERRED, so ALL DEFERRED restores
--    exactly that. Body otherwise identical to 0013.
CREATE OR REPLACE FUNCTION agora.backend_publish_issue(p_title text,p_description text,p_category_id text,p_category_name text,p_geoid text,p_citations jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
DECLARE p agora.app_user%ROWTYPE; geo text; id text; cite jsonb;
BEGIN
 SET CONSTRAINTS ALL DEFERRED;
 PERFORM agora.serialize_backend_write();p:=agora.backend_profile();
 IF NOT agora.active_admin(p.user_id) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Active administrator required'; END IF;
 IF length(btrim(p_title)) NOT BETWEEN 1 AND 200 OR length(btrim(p_description)) NOT BETWEEN 1 AND 4000
  OR p_category_id !~ '^[a-z0-9_]{2,40}$' OR length(btrim(p_category_name)) NOT BETWEEN 1 AND 80
  OR jsonb_typeof(p_citations)<>'array' OR jsonb_array_length(p_citations) NOT BETWEEN 1 AND 5 THEN
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Invalid issue fields'; END IF;
 SELECT geography_id INTO geo FROM agora.geography WHERE geoid=p_geoid AND geo_type IN('county','tract');
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='County or tract not found'; END IF;
 -- Readable, collision-resistant identifier: title slug plus random suffix.
 id:=left(btrim(regexp_replace(lower(p_title),'[^a-z0-9]+','-','g'),'-'),60)||'-'||left(replace(gen_random_uuid()::text,'-',''),8);
 INSERT INTO agora.category(category_id,name,description)
  VALUES(p_category_id,btrim(p_category_name),'Community issues about '||lower(btrim(p_category_name))||'.')
  ON CONFLICT(category_id) DO NOTHING;
 INSERT INTO agora.issue(issue_id,title,description,created_at,poster_id,content_origin,publication_state)
  VALUES(id,btrim(p_title),btrim(p_description),clock_timestamp(),p.user_id,'administrator_curated','draft');
 INSERT INTO agora.local_issue(issue_id,status) VALUES(id,'open');
 INSERT INTO agora.local_issue_geography(issue_id,geography_id,reviewer_id,note,reviewed_at)
  VALUES(id,geo,p.user_id,'Reporting scope selected by the publishing administrator.',clock_timestamp());
 INSERT INTO agora.belongs_to(issue_id,category_id) VALUES(id,p_category_id);
 FOR cite IN SELECT * FROM jsonb_array_elements(p_citations) LOOP
  IF jsonb_typeof(cite->'evidence_id')<>'string' OR length(btrim(cite->>'rationale')) NOT BETWEEN 1 AND 500 THEN
   RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Invalid citation'; END IF;
  IF NOT EXISTS(SELECT FROM agora.evidence WHERE evidence_id=cite->>'evidence_id') THEN
   RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='Cited evidence not found'; END IF;
  INSERT INTO agora.issue_evidence(issue_id,evidence_id,author_id,rationale,linked_at)
   VALUES(id,cite->>'evidence_id',p.user_id,btrim(cite->>'rationale'),clock_timestamp());
 END LOOP;
 UPDATE agora.issue SET publication_state='pending_review' WHERE issue_id=id;
 UPDATE agora.issue SET publication_state='published',publisher_id=p.user_id,published_at=clock_timestamp() WHERE issue_id=id;
 -- Fire the deferred 0002/0009 publication checks now, as the definer: at
 -- commit they would run as agora_backend, which cannot read civic tables.
 SET CONSTRAINTS ALL IMMEDIATE;
 RETURN jsonb_build_object('issue_id',id);
END $$;
