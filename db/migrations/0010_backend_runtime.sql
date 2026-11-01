-- Portable backend boundary. No managed auth.users, credentials, or real users.
-- migrate.py provisions agora_backend NOLOGIN before switching to owner.
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE TEMPORARY ON DATABASE agora_stage3_dev FROM PUBLIC;
GRANT CONNECT ON DATABASE agora_stage3_dev TO agora_backend;
GRANT USAGE ON SCHEMA agora TO agora_backend;
-- Root-comment optimistic concurrency. Client timestamps/moderation are never accepted.
ALTER TABLE agora.comment ADD COLUMN revision bigint NOT NULL DEFAULT 1 CHECK(revision>0);
CREATE INDEX comment_issue_page ON agora.comment(issue_id,comment_id) WHERE visibility_state='visible';
CREATE INDEX issue_published_page ON agora.issue(issue_id) WHERE publication_state='published';
-- Operational deduplication, not civic evidence or an extra domain relation.
-- Retain request reservation after physical comment deletion to prevent resurrection.
CREATE TABLE agora_meta.comment_submission (
 author_id uuid NOT NULL REFERENCES agora.app_user ON DELETE RESTRICT,
 request_id uuid NOT NULL,comment_id text NOT NULL UNIQUE,
 payload_sha256 text NOT NULL CHECK(payload_sha256 ~ '^[0-9a-f]{64}$'),
 PRIMARY KEY(author_id,request_id));
-- Deny provisioning with an old, still-unexpired token after managed removal.
-- Genuine operator removal must reserve the subject before unlinking it.
CREATE TABLE agora_meta.retired_auth_subject (
 subject uuid PRIMARY KEY,retired_at timestamptz NOT NULL DEFAULT clock_timestamp());
CREATE TRIGGER serialize_comment_writes BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE
 ON agora.comment FOR EACH STATEMENT EXECUTE FUNCTION agora.serialize_civic_review();

CREATE VIEW agora.api_indicator WITH (security_barrier=true) AS
 SELECT indicator_id,namespace,code,label,definition,universe,unit,case_definition_period,
 definition_url,interpretation_limit FROM agora.indicator;
CREATE VIEW agora.api_geography WITH (security_barrier=true) AS
 SELECT geography_id,geo_type,definition_vintage,geoid,parent_geography_id FROM agora.geography;
CREATE VIEW agora.api_observation WITH (security_barrier=true) AS
 SELECT o.evidence_id,o.geography_id,g.geoid,g.parent_geography_id,s.series_id,i.indicator_id,i.code,i.label,
 o.value::numeric,o.quality_status,o.censor_threshold::numeric,i.unit,i.universe,
 p.period_id,p.start_date,p.end_date,s.estimate_type,s.version_id,
 o.moe::numeric,o.moe_status,o.ci_low::numeric,o.ci_high::numeric,u.confidence_level::numeric
 FROM agora.observation o JOIN agora.geography g USING(geography_id)
 JOIN agora.observation_series s USING(series_id) JOIN agora.indicator i USING(indicator_id)
 JOIN agora.period p USING(period_id) JOIN agora.uncertainty_method u USING(method_id);
CREATE VIEW agora.api_issue WITH (security_barrier=true) AS
 SELECT issue_id,title,description,created_at,published_at FROM agora.issue WHERE publication_state='published';
CREATE VIEW agora.api_issue_scope WITH (security_barrier=true) AS
 SELECT s.issue_id,s.geography_id FROM agora.local_issue_geography s JOIN agora.api_issue i USING(issue_id);
CREATE VIEW agora.api_issue_category WITH (security_barrier=true) AS
 SELECT b.issue_id,b.category_id,c.name FROM agora.belongs_to b JOIN agora.category c USING(category_id) JOIN agora.api_issue i USING(issue_id);
CREATE VIEW agora.api_citation WITH (security_barrier=true) AS
 SELECT c.issue_id,c.evidence_id,c.rationale,c.linked_at FROM agora.issue_evidence c JOIN agora.api_issue i USING(issue_id);
CREATE VIEW agora.api_comment WITH (security_barrier=true) AS
 SELECT c.comment_id,c.issue_id,c.body,c.created_at,c.revision,
 CASE WHEN u.account_state='deleted' THEN 'Deleted user' ELSE u.display_name END AS author_display_name
 FROM agora.comment c JOIN agora.api_issue i USING(issue_id) JOIN agora.app_user u ON u.user_id=c.author_id
 WHERE c.visibility_state='visible';
GRANT SELECT ON agora.api_indicator,agora.api_geography,agora.api_observation,agora.api_issue,
 agora.api_issue_scope,agora.api_issue_category,agora.api_citation,agora.api_comment TO agora_backend;
GRANT EXECUTE ON FUNCTION agora.trace_fact(text),agora.county_fars(text) TO agora_backend;

-- The trusted backend sets transaction-local subject AFTER JWT verification.
-- A holder of the backend credential can impersonate subjects. This is NOT
-- independent database JWT verification; clients never receive that credential.
CREATE FUNCTION agora.backend_profile() RETURNS agora.app_user LANGUAGE plpgsql
SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
DECLARE profile agora.app_user%ROWTYPE;
BEGIN
 SELECT * INTO profile FROM agora.app_user
 WHERE auth_subject=NULLIF(current_setting('agora.auth_subject',true),'')::uuid
 AND account_state='active' AND NOT EXISTS(SELECT FROM agora_meta.retired_auth_subject r WHERE r.subject=auth_subject) FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Active owned profile required'; END IF;
 RETURN profile;
END $$;
CREATE FUNCTION agora.backend_me() RETURNS jsonb LANGUAGE plpgsql
SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
DECLARE p agora.app_user%ROWTYPE; BEGIN
 p:=agora.backend_profile();
 RETURN jsonb_build_object('user_id',p.user_id,'username',p.username,'display_name',p.display_name,'account_state',p.account_state,'joined_on',p.joined_on);
END $$;
CREATE FUNCTION agora.backend_provision(p_username text,p_display_name text) RETURNS jsonb LANGUAGE plpgsql
SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
DECLARE verified_subject uuid; existing agora.app_user%ROWTYPE;
BEGIN
 PERFORM agora.serialize_backend_write();
 verified_subject:=NULLIF(current_setting('agora.auth_subject',true),'')::uuid;
 IF verified_subject IS NULL OR EXISTS(SELECT FROM agora_meta.retired_auth_subject r WHERE r.subject=verified_subject) THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Verified nonretired subject required'; END IF;
 SELECT * INTO existing FROM agora.app_user WHERE auth_subject=verified_subject;
 IF FOUND THEN RETURN agora.backend_me(); END IF;
 IF p_username !~ '^[a-z0-9_]{3,32}$' OR length(btrim(p_display_name)) NOT BETWEEN 1 AND 80 THEN
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Invalid profile fields'; END IF;
 INSERT INTO agora.app_user(user_id,auth_subject,username,display_name,account_state,map_visibility,joined_on)
 VALUES(gen_random_uuid(),verified_subject,p_username,p_display_name,'active','hidden',clock_timestamp());
 RETURN agora.backend_me();
END $$;
-- Same nonblocking lock as 0009; functions acquire it before any state reads.
CREATE FUNCTION agora.serialize_backend_write() RETURNS void LANGUAGE plpgsql
SET search_path=pg_catalog,agora AS $$ BEGIN
 IF NOT pg_try_advisory_xact_lock(hashtextextended('agora-civic-review-v1',0)) THEN
  RAISE EXCEPTION USING ERRCODE='55P03',MESSAGE='Concurrent civic mutation unsupported'; END IF;
END $$;
CREATE FUNCTION agora.backend_create_comment(p_issue text,p_body text,p_request uuid) RETURNS jsonb LANGUAGE plpgsql
SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
DECLARE p agora.app_user%ROWTYPE; saved agora_meta.comment_submission%ROWTYPE; id text;
 fingerprint text; result jsonb;
BEGIN
 PERFORM agora.serialize_backend_write();p:=agora.backend_profile();
 IF length(btrim(p_body)) NOT BETWEEN 1 AND 2000 THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Invalid comment body'; END IF;
 IF NOT EXISTS(SELECT FROM agora.issue WHERE issue_id=p_issue AND publication_state='published') THEN
  RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='Published issue not found'; END IF;
 fingerprint:=encode(sha256(convert_to(jsonb_build_array(p_issue,p_body)::text,'UTF8')),'hex');
 SELECT * INTO saved FROM agora_meta.comment_submission WHERE author_id=p.user_id AND request_id=p_request;
 IF FOUND THEN
  IF saved.payload_sha256<>fingerprint THEN RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='Idempotency key payload conflict'; END IF;
  SELECT to_jsonb(c) INTO result FROM agora.api_comment c WHERE comment_id=saved.comment_id;
  IF result IS NULL THEN RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='Submission already removed or withheld'; END IF;
  RETURN result||jsonb_build_object('replayed',true);
 END IF;
 id:=gen_random_uuid()::text;
 INSERT INTO agora.comment(comment_id,issue_id,author_id,body,created_at,visibility_state)
 VALUES(id,p_issue,p.user_id,p_body,clock_timestamp(),'visible');
 INSERT INTO agora_meta.comment_submission VALUES(p.user_id,p_request,id,fingerprint);
 SELECT to_jsonb(c) INTO result FROM agora.api_comment c WHERE comment_id=id;
 RETURN result||jsonb_build_object('replayed',false);
END $$;
CREATE FUNCTION agora.backend_change_comment(p_id text,p_revision bigint,p_body text,p_delete boolean) RETURNS jsonb LANGUAGE plpgsql
SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
DECLARE p agora.app_user%ROWTYPE; c agora.comment%ROWTYPE; result jsonb;
BEGIN
 PERFORM agora.serialize_backend_write();p:=agora.backend_profile();
 SELECT * INTO c FROM agora.comment WHERE comment_id=p_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='Comment not found'; END IF;
 IF c.author_id<>p.user_id THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='Comment is owned by another profile'; END IF;
 IF c.visibility_state<>'visible' OR NOT EXISTS(SELECT FROM agora.issue WHERE issue_id=c.issue_id AND publication_state='published') THEN
  RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='Visible comment not found'; END IF;
 IF c.revision<>p_revision THEN RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='Stale comment revision'; END IF;
 IF p_delete THEN
  -- Only root/leaf comments exist in this slice. Future replies/reports must add
  -- restrictive references and reviewed tombstoning before those features ship.
  DELETE FROM agora.comment WHERE comment_id=p_id;
  RETURN jsonb_build_object('deleted',true,'comment_id',p_id);
 END IF;
 IF length(btrim(p_body)) NOT BETWEEN 1 AND 2000 THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Invalid comment body'; END IF;
 UPDATE agora.comment SET body=p_body,revision=revision+1 WHERE comment_id=p_id;
 SELECT to_jsonb(v) INTO result FROM agora.api_comment v WHERE comment_id=p_id;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION agora.backend_profile(),agora.serialize_backend_write(),agora.backend_me(),agora.backend_provision(text,text),
 agora.backend_create_comment(text,text,uuid),agora.backend_change_comment(text,bigint,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION agora.backend_me(),agora.backend_provision(text,text),agora.backend_create_comment(text,text,uuid),
 agora.backend_change_comment(text,bigint,text,boolean) TO agora_backend;
-- No role memberships or application administrator privileges are granted.
