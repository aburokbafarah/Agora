-- Bounded authenticated listing; raw author/profile IDs remain inaccessible.
-- Backend verifies JWT, binds transaction-local subject, then this function
-- validates the live active profile. It is not independent DB JWT verification.
CREATE FUNCTION agora.backend_comments(p_issue text,p_after text,p_limit integer)
RETURNS TABLE(comment_id text,issue_id text,body text,created_at timestamptz,
 revision bigint,author_display_name text,is_owner boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
DECLARE viewer agora.app_user%ROWTYPE;
BEGIN
 viewer:=agora.backend_profile();
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 101 THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='Bounded comment page required';
 END IF;
 RETURN QUERY
 SELECT v.comment_id,v.issue_id,v.body,v.created_at,v.revision,v.author_display_name,
 c.author_id=viewer.user_id
 FROM agora.api_comment v JOIN agora.comment c ON c.comment_id=v.comment_id
 WHERE v.issue_id=p_issue AND v.comment_id>p_after
 ORDER BY v.comment_id LIMIT p_limit;
END $$;
REVOKE ALL ON FUNCTION agora.backend_comments(text,text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION agora.backend_comments(text,text,integer) TO agora_backend;
