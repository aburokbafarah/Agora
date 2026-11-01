-- Preserve original canonical key text while enforcing semantic object identity too.
CREATE FUNCTION agora.source_key_is_text_object(value text) RETURNS boolean
 LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE SET search_path=pg_catalog AS $$
 SELECT jsonb_typeof(value::jsonb)='object' AND value::jsonb<>'{}'::jsonb
 AND NOT EXISTS(SELECT FROM jsonb_each(value::jsonb) item WHERE jsonb_typeof(item.value)<>'string')
$$;
REVOKE ALL ON FUNCTION agora.source_key_is_text_object(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION agora.source_key_is_text_object(text) TO agora_loader;
ALTER TABLE agora.source_record ADD CONSTRAINT source_key_scalar_text_fields
 CHECK(agora.source_key_is_text_object(source_key));
CREATE UNIQUE INDEX source_record_semantic_key ON agora.source_record(asset_id,(source_key::jsonb));
