-- Bounded developer-only protocol: no runtime write grants or Auth adapter.
-- Reject overlapping civic mutations rather than pretending concurrent write
-- workflows are implemented. Transaction-scoped lock covers issue children,
-- category definitions, and reviewer/admin/profile changes, including TRUNCATE.
CREATE FUNCTION agora.serialize_civic_review() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,agora AS $$
BEGIN
 IF NOT pg_try_advisory_xact_lock(hashtextextended('agora-civic-review-v1',0)) THEN
  RAISE EXCEPTION USING ERRCODE='55P03',MESSAGE='Concurrent civic mutation unsupported; retry entire transaction after review lock is released';
 END IF;
 IF TG_OP='TRUNCATE' THEN
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Civic TRUNCATE is unsupported';
 END IF;
 RETURN NULL;
END $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['issue','local_issue','local_issue_geography','belongs_to','issue_evidence','category','admin','app_user'] LOOP
  EXECUTE format('CREATE TRIGGER serialize_civic_review BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE ON agora.%I FOR EACH STATEMENT EXECUTE FUNCTION agora.serialize_civic_review()',t);
 END LOOP;
END $$;

CREATE FUNCTION agora.guard_issue_transition() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,agora AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  IF OLD.publication_state='published' THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Withhold published issue before deleting'; END IF;
  RETURN OLD;
 END IF;
 IF TG_OP='UPDATE' THEN
  IF NEW.issue_id IS DISTINCT FROM OLD.issue_id THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Issue identity is immutable'; END IF;
  IF OLD.publication_state='published' AND NEW.publication_state='published' AND NEW IS DISTINCT FROM OLD THEN
   RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Place published issue into pending_review before any edit; publisher/timestamp substitution is not review';
  END IF;
  IF OLD.publication_state='published' AND NEW.publication_state NOT IN ('published','pending_review','archived') THEN
   RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Published issue must enter pending_review or archived';
  END IF;
  -- Historical publication attribution survives withholding and admin retirement.
  IF NEW.publication_state<>'published' AND (NEW.publisher_id IS DISTINCT FROM OLD.publisher_id OR NEW.published_at IS DISTINCT FROM OLD.published_at) THEN
   RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Publication attribution changes only on a new publication transition';
  END IF;
 END IF;
 IF NEW.publication_state='published' AND (TG_OP='INSERT' OR OLD.publication_state<>'published') THEN
  IF TG_OP='INSERT' OR OLD.publication_state<>'pending_review' THEN
   RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Publish only from pending_review after preparing reviewed children';
  END IF;
  IF NOT agora.active_admin(NEW.publisher_id) THEN RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Publishing requires an active administrator'; END IF;
  IF NOT EXISTS(SELECT FROM agora.belongs_to WHERE issue_id=NEW.issue_id) OR NOT EXISTS(SELECT FROM agora.issue_evidence WHERE issue_id=NEW.issue_id) THEN
   RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Publishing requires a category and traceable evidence citation';
  END IF;
  IF EXISTS(SELECT FROM agora.local_issue WHERE issue_id=NEW.issue_id) AND NOT EXISTS(SELECT FROM agora.local_issue_geography WHERE issue_id=NEW.issue_id) THEN
   RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Publishing local issue requires explicit reporting geography';
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER issue_transition BEFORE INSERT OR UPDATE OR DELETE ON agora.issue FOR EACH ROW EXECUTE FUNCTION agora.guard_issue_transition();

CREATE FUNCTION agora.guard_reviewed_child() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,agora AS $$
DECLARE old_id text; new_id text;
BEGIN
 IF TG_OP<>'INSERT' THEN old_id:=OLD.issue_id; END IF;
 IF TG_OP<>'DELETE' THEN new_id:=NEW.issue_id; END IF;
 IF EXISTS(SELECT FROM agora.issue WHERE issue_id IN(old_id,new_id) AND publication_state IN('published','archived')) THEN
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Place issue into pending_review before editing scope/category/citations';
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['local_issue','local_issue_geography','belongs_to','issue_evidence'] LOOP
  EXECUTE format('CREATE TRIGGER reviewed_child BEFORE INSERT OR UPDATE OR DELETE ON agora.%I FOR EACH ROW EXECUTE FUNCTION agora.guard_reviewed_child()',t);
 END LOOP;
END $$;
CREATE FUNCTION agora.guard_reviewed_category() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,agora AS $$
BEGIN
 IF EXISTS(SELECT FROM agora.belongs_to b JOIN agora.issue i USING(issue_id) WHERE b.category_id=OLD.category_id AND i.publication_state IN('published','archived')) THEN
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Category used by reviewed issue cannot change until issue enters pending_review';
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END $$;
CREATE TRIGGER reviewed_category BEFORE UPDATE OR DELETE ON agora.category FOR EACH ROW EXECUTE FUNCTION agora.guard_reviewed_category();

-- Deferred validation reads CURRENT row, never stale queued NEW content.
-- Active-admin validation is for actual publication transitions only, so later
-- admin retirement does not invalidate unchanged historical publication.
CREATE OR REPLACE FUNCTION agora.verify_issue_publication() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,agora AS $$
DECLARE current_issue agora.issue%ROWTYPE;
BEGIN
 SELECT * INTO current_issue FROM agora.issue WHERE issue_id=NEW.issue_id;
 IF NOT FOUND OR current_issue.publication_state<>'published' THEN RETURN NULL; END IF;
 IF NOT EXISTS(SELECT FROM agora.belongs_to WHERE issue_id=NEW.issue_id) OR NOT EXISTS(SELECT FROM agora.issue_evidence WHERE issue_id=NEW.issue_id) THEN
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Published issue requires category and evidence citation';
 END IF;
 IF EXISTS(SELECT FROM agora.local_issue WHERE issue_id=NEW.issue_id) AND NOT EXISTS(SELECT FROM agora.local_issue_geography WHERE issue_id=NEW.issue_id) THEN
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Local issue requires explicit reporting geography';
 END IF;
 IF NEW.publication_state='published' AND (TG_OP='INSERT' OR OLD.publication_state<>'published') AND NOT agora.active_admin(current_issue.publisher_id) THEN
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Publishing requires active administrator through transaction completion';
 END IF;
 RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION agora.serialize_civic_review(),agora.guard_issue_transition(),agora.guard_reviewed_child(),agora.guard_reviewed_category() FROM PUBLIC;
