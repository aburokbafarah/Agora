-- Fixed cohort; duplicates and unavailable values never become zeros.
WITH raw AS MATERIALIZED (
 SELECT o.*,count(*) OVER(PARTITION BY o.geography_id) AS duplicates
 FROM agora.api_observation o JOIN agora.api_geography g USING(geography_id)
 WHERE o.series_id=%s AND g.geo_type=%s AND g.definition_vintage=%s
   AND g.parent_geography_id=%s
), usable AS (
 SELECT * FROM raw WHERE duplicates=1 AND quality_status='exact' AND value IS NOT NULL
   AND value::text NOT IN ('NaN','Infinity','-Infinity')
)
SELECT (SELECT count(*) FROM raw) AS input_rows,
       (SELECT count(DISTINCT geography_id) FROM raw) AS reported_areas,
       (SELECT count(*) FROM agora.api_geography
         WHERE geo_type=%s AND definition_vintage=%s AND parent_geography_id=%s) AS expected_areas,
       (SELECT count(DISTINCT geography_id) FROM raw WHERE duplicates>1) AS duplicate_areas,
       count(*) AS usable_areas,min(value) AS minimum,max(value) AS maximum,
       (percentile_cont(0.5) WITHIN GROUP(ORDER BY value))::numeric AS median,
       CASE WHEN %s='B01003_001' THEN sum(value) END AS population_sum,
       COALESCE(array_agg(evidence_id ORDER BY evidence_id),ARRAY[]::text[]) AS evidence_ids
FROM usable
