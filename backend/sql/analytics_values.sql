-- Bounded rows for ranking or a selected-area comparison; direction is a value,
-- never an interpolated SQL fragment. Parameters include only parsed values.
WITH raw AS (
 SELECT o.*,count(*) OVER(PARTITION BY o.geography_id) AS duplicates
 FROM agora.api_observation o JOIN agora.api_geography g USING(geography_id)
 WHERE o.series_id=%s AND g.geo_type=%s AND g.definition_vintage=%s
   AND g.parent_geography_id=%s
)
SELECT evidence_id,geoid,value,ci_low,ci_high,moe,moe_status,confidence_level
FROM raw WHERE duplicates=1 AND quality_status='exact' AND value IS NOT NULL
  AND value::text NOT IN ('NaN','Infinity','-Infinity')
ORDER BY CASE WHEN %s='lowest' THEN value END ASC,
         CASE WHEN %s='highest' THEN value END DESC,geoid
LIMIT %s
