-- READ ONLY: authorized operator checks against the intended preview database.
-- Do not assume draft evidence IDs exist there merely because their values were
-- checked at CDC. Exact IDs follow the shared capture/curator identity formula.
SELECT i.issue_id,i.title,c.category_id,s.geography_id
FROM agora.api_issue i LEFT JOIN agora.api_issue_category c USING(issue_id)
LEFT JOIN agora.api_issue_scope s USING(issue_id) ORDER BY i.issue_id;
SELECT o.evidence_id,o.code,o.geoid,o.value,o.period_id,o.version_id,o.quality_status,
 o.ci_low,o.ci_high,o.unit,o.universe,g.definition_vintage,p.source_url
FROM agora.api_observation o JOIN agora.api_geography g USING(geography_id)
CROSS JOIN LATERAL agora.trace_fact(o.evidence_id) p
WHERE (o.geoid='18141000100' AND o.code IN('HOUSINSECU','MHLTH'))
 OR (o.geoid='18141000200' AND o.code='HOUSINSECU')
ORDER BY o.geoid,o.code,o.version_id;
-- Full-model privacy boundary; expected false/false. No private rows selected.
SELECT has_table_privilege('agora_backend','agora.app_user','SELECT') AS can_read_profiles,
 has_table_privilege('agora_backend','agora.app_user','UPDATE') AS can_modify_profiles;

-- Exact draft/baseline fact checks. A missing row is false, never inferred present.
WITH expected(evidence_id,geoid,code,value,ci_low,ci_high) AS (VALUES
 ('obs:72550d1d4585a553d10eb6e19b12e158d0293348397502ab954f0d0d39810cd6','18141000100','HOUSINSECU',24.7,21.6,28.2),
 ('obs:2240cb1fe94c1cad81c726f0f7728c6ff0c8455c7e3d404de40b57f0858dbe41','18141000100','MHLTH',22.7,20.4,25.3),
 ('obs:4b410a7ac117d15cc1630424163d785ad84ef0f814decf950ab30238bc332299','18141000200','HOUSINSECU',20.7,17.6,24.0)
)
SELECT e.evidence_id,e.geoid,e.code,coalesce(
 o.geoid=e.geoid AND o.code=e.code AND o.value=e.value AND o.ci_low=e.ci_low
 AND o.ci_high=e.ci_high AND o.quality_status='exact' AND o.unit='percent'
 AND o.version_id='20261030T000046831896Z-cdc' AND o.period_id='survey:2023'
 AND g.geo_type='tract' AND g.definition_vintage='2020',false) AS fact_matches_expected,
 o.universe,o.start_date,o.end_date,o.estimate_type,o.confidence_level
FROM expected e LEFT JOIN agora.api_observation o USING(evidence_id)
LEFT JOIN agora.api_geography g USING(geography_id) ORDER BY e.geoid,e.code;

-- Independent hand-check over real eligible records for the exact release.
-- These are counts of available tract observations, not all county residents.
WITH selected AS (
 SELECT o.*,g.geo_type,g.definition_vintage FROM agora.api_observation o
 JOIN agora.api_geography g USING(geography_id)
 WHERE o.evidence_id IN (
 'obs:72550d1d4585a553d10eb6e19b12e158d0293348397502ab954f0d0d39810cd6',
 'obs:2240cb1fe94c1cad81c726f0f7728c6ff0c8455c7e3d404de40b57f0858dbe41',
 'obs:4b410a7ac117d15cc1630424163d785ad84ef0f814decf950ab30238bc332299')
)
SELECT a.geoid,a.code,a.value,count(*) AS usable_observations,
 count(*) FILTER(WHERE p.value<a.value) AS below,
 count(*) FILTER(WHERE p.value=a.value) AS tied,
 CASE WHEN count(*)>=5 THEN
 100.0*(count(*) FILTER(WHERE p.value<a.value)+0.5*count(*) FILTER(WHERE p.value=a.value))/count(*)
 END AS midpoint_percentile
FROM selected a JOIN agora.api_observation p ON p.series_id=a.series_id
 AND p.period_id=a.period_id AND p.unit=a.unit AND p.universe=a.universe
JOIN agora.api_geography g ON g.geography_id=p.geography_id
 AND g.geo_type=a.geo_type AND g.definition_vintage=a.definition_vintage
 AND g.parent_geography_id IS NOT DISTINCT FROM a.parent_geography_id
WHERE p.quality_status='exact' AND p.value IS NOT NULL
 AND a.quality_status='exact' AND a.value IS NOT NULL
GROUP BY a.evidence_id,a.geoid,a.code,a.value ORDER BY a.geoid,a.code;
