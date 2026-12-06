-- Same-geography pairing AFTER each measure is unique at that geography.
WITH raw AS MATERIALIZED (
 SELECT o.*,count(*) OVER(PARTITION BY o.series_id,o.geography_id) AS duplicates
 FROM agora.api_observation o JOIN agora.api_geography g USING(geography_id)
 WHERE o.series_id=ANY(%s::text[]) AND g.geo_type=%s AND g.definition_vintage=%s
   AND g.parent_geography_id=%s
), usable AS (
 SELECT * FROM raw WHERE duplicates=1 AND quality_status='exact' AND value IS NOT NULL
   AND value::text NOT IN ('NaN','Infinity','-Infinity')
)
SELECT a.geoid,a.value AS x,b.value AS y,
       a.evidence_id AS x_evidence_id,b.evidence_id AS y_evidence_id,
       a.ci_low AS x_ci_low,a.ci_high AS x_ci_high,
       b.ci_low AS y_ci_low,b.ci_high AS y_ci_high
FROM usable a JOIN usable b USING(geography_id)
WHERE a.series_id=%s AND b.series_id=%s
ORDER BY a.geoid LIMIT %s
