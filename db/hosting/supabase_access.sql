-- Supabase hosting overlay, applied after restoring the stage3 dump with
-- pg_restore --no-owner --no-privileges. That restore drops every GRANT/REVOKE,
-- so this file re-applies the PUBLIC revokes and the agora_backend grants from
-- migrations 0001, 0002, 0006, 0009, 0010, 0011, 0012, 0013, 0014 and 0016 for the hosted
-- database ("postgres"). It is not a schema migration: migrate.py must not
-- pick it up, and it changes no table, view or function. Safe to rerun.
-- Developer roles agora_reader/agora_loader are local-only and not created.
-- scripts/database/provision_supabase_backend.py sets LOGIN and the password.
DO $$ BEGIN
 IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='agora_backend') THEN
  CREATE ROLE agora_backend NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
 END IF;
END $$;

-- Close the restored schemas to everyone, including Supabase's API roles.
REVOKE ALL ON SCHEMA agora,agora_meta FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL TABLES IN SCHEMA agora,agora_meta FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA agora,agora_meta FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA agora,agora_meta FROM PUBLIC,anon,authenticated,service_role;

-- Backend runtime boundary (0010, 0012). CONNECT on "postgres" is already
-- granted to PUBLIC by Supabase, and its owner is not the postgres role.
GRANT USAGE ON SCHEMA agora TO agora_backend;
GRANT SELECT ON agora.api_indicator,agora.api_geography,agora.api_observation,agora.api_issue,
 agora.api_issue_scope,agora.api_issue_category,agora.api_citation,agora.api_comment TO agora_backend;
GRANT EXECUTE ON FUNCTION agora.trace_fact(text),agora.county_fars(text) TO agora_backend;
-- Later runtime grants: 0013 (admin publishing), 0014 (preferences), 0016 (crash view).
GRANT EXECUTE ON FUNCTION agora.backend_publish_issue(text,text,text,text,text,jsonb),
 agora.backend_preferences(),agora.backend_save_preferences(text,text[]) TO agora_backend;
GRANT SELECT ON agora.api_crash_record TO agora_backend;
GRANT EXECUTE ON FUNCTION agora.backend_me(),agora.backend_provision(text,text),agora.backend_create_comment(text,text,uuid),
 agora.backend_change_comment(text,bigint,text,boolean),agora.backend_comments(text,text,integer) TO agora_backend;
