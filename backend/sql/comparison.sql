-- Materialize the selected public measure once: avoid repeated scans of the
-- security-barrier observation view while joining each comparison geography.
WITH observations AS MATERIALIZED (
 SELECT o.*,g.geo_type,g.definition_vintage
 FROM agora.api_observation o JOIN agora.api_geography g USING(geography_id)
 WHERE o.code=%s /* optional_analytics_series */
), chosen AS (
 SELECT o.*,o.parent_geography_id AS parent FROM observations o
 WHERE o.geoid=%s
 AND (%s::text IS NULL OR EXISTS(SELECT FROM agora.api_citation c WHERE c.issue_id=%s AND c.evidence_id IN
 (SELECT evidence_id FROM observations WHERE series_id=o.series_id AND period_id=o.period_id)))
 ORDER BY o.end_date DESC,o.version_id,o.evidence_id LIMIT 1
), population AS (
 SELECT o.*,o.geoid AS place,count(*) OVER(PARTITION BY o.geography_id) AS duplicates
 FROM observations o JOIN chosen a ON o.series_id=a.series_id AND o.period_id=a.period_id
 AND o.unit=a.unit AND o.universe=a.universe AND o.geo_type=a.geo_type
 AND o.definition_vintage=a.definition_vintage
 AND o.parent_geography_id IS NOT DISTINCT FROM a.parent
), usable AS (
 SELECT * FROM population WHERE quality_status='exact' AND value IS NOT NULL AND duplicates=1
 /* optional_analytics_numeric_guard */
), stats AS (
 SELECT count(*) AS usable_records,count(*) FILTER(WHERE u.value<a.value) AS below,
 count(*) FILTER(WHERE u.value=a.value) AS tied,min(u.value) AS minimum,max(u.value) AS maximum,
 percentile_cont(0.5) WITHIN GROUP (ORDER BY u.value) AS peer_median,
 count(*) FILTER (WHERE u.geoid<>a.geoid AND u.ci_low IS NOT NULL AND u.ci_high IS NOT NULL
   AND u.confidence_level=a.confidence_level) AS interval_peers,
 count(*) FILTER (WHERE u.geoid<>a.geoid AND u.ci_low IS NOT NULL AND u.ci_high<a.ci_low
   AND u.confidence_level=a.confidence_level) AS clearly_lower_peers
 FROM usable u CROSS JOIN chosen a
)
SELECT a.*,s.*,(SELECT count(*) FROM population) AS total_records,
 CASE WHEN s.usable_records>=5 AND a.quality_status='exact' AND EXISTS(SELECT FROM usable WHERE evidence_id=a.evidence_id)
 THEN 100.0*(s.below+0.5*s.tied)/s.usable_records END AS midrank_percentile
FROM chosen a CROSS JOIN stats s
