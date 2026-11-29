BEGIN;

CREATE TABLE agora.personalization_preference (
 user_id uuid PRIMARY KEY REFERENCES agora.app_user ON DELETE CASCADE,
 area text CHECK (area ~ '^18[0-9]{3}([0-9]{6})?$'),
 topics text[] NOT NULL CHECK (
   cardinality(topics) <= 3 AND
   topics <@ ARRAY['housing', 'health', 'road_safety']::text[]
 ),
 CHECK (area IS NOT NULL OR cardinality(topics) > 0)
);
ALTER TABLE agora.personalization_preference ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON agora.personalization_preference FROM PUBLIC, agora_backend;

CREATE FUNCTION agora.backend_preferences() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
DECLARE owner_id uuid := (agora.backend_profile()).user_id;
BEGIN
 RETURN COALESCE(
   (SELECT jsonb_build_object('area', area, 'topics', topics)
    FROM agora.personalization_preference WHERE user_id=owner_id),
   '{"area":null,"topics":[]}'::jsonb
 );
END $$;

CREATE FUNCTION agora.backend_save_preferences(p_area text, p_topics text[]) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
DECLARE owner_id uuid := (agora.backend_profile()).user_id;
BEGIN
 IF p_area IS NOT NULL AND NOT EXISTS (
   SELECT FROM agora.api_geography WHERE geoid=p_area AND geo_type IN ('county','tract')
 ) THEN
   RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='Choose a published Indiana county or tract';
 END IF;
 IF p_topics IS NULL OR cardinality(p_topics) <>
    (SELECT count(DISTINCT topic) FROM unnest(p_topics) AS selections(topic)) THEN
   RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='Select distinct supported topics';
 END IF;
 IF p_area IS NULL AND cardinality(p_topics)=0 THEN
   DELETE FROM agora.personalization_preference WHERE user_id=owner_id;
 ELSE
   INSERT INTO agora.personalization_preference (user_id, area, topics)
   VALUES (owner_id, p_area, p_topics)
   ON CONFLICT (user_id) DO UPDATE SET area=excluded.area, topics=excluded.topics;
 END IF;
 RETURN jsonb_build_object('area', p_area, 'topics', p_topics);
END $$;

CREATE FUNCTION agora.erase_retired_personalization_preferences() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,agora AS $$
BEGIN
 DELETE FROM agora.personalization_preference WHERE user_id=NEW.user_id;
 RETURN NULL;
END $$;

CREATE TRIGGER erase_retired_personalization_preferences
AFTER UPDATE OF account_state ON agora.app_user FOR EACH ROW
WHEN (OLD.account_state IS DISTINCT FROM NEW.account_state AND NEW.account_state IN ('closing','deleted'))
EXECUTE FUNCTION agora.erase_retired_personalization_preferences();

REVOKE ALL ON FUNCTION agora.backend_preferences(), agora.backend_save_preferences(text,text[]),
 agora.erase_retired_personalization_preferences() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION agora.backend_preferences(), agora.backend_save_preferences(text,text[]) TO agora_backend;

COMMIT;
