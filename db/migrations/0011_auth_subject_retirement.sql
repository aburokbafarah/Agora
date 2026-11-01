-- Preserve stable subject ownership and block replay-driven re-provisioning.
-- Managed identity deletion must be coordinated: reserve old subject, close/
-- revoke roles, then tombstone/unlink. No managed Auth action is performed here.
CREATE FUNCTION agora.guard_auth_subject_retirement() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,agora AS $$ BEGIN
 IF OLD.auth_subject IS NOT NULL AND NEW.auth_subject IS DISTINCT FROM OLD.auth_subject THEN
  IF NEW.auth_subject IS NOT NULL OR NEW.account_state<>'deleted' OR NOT EXISTS(
   SELECT FROM agora_meta.retired_auth_subject r WHERE r.subject=OLD.auth_subject) THEN
   RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Reserve retired subject and tombstone profile before unlinking managed identity';
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER auth_subject_retirement BEFORE UPDATE OF auth_subject ON agora.app_user
 FOR EACH ROW EXECUTE FUNCTION agora.guard_auth_subject_retirement();
REVOKE ALL ON FUNCTION agora.guard_auth_subject_retirement() FROM PUBLIC;
