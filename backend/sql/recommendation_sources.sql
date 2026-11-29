-- One batch for at most 50 recommended issue IDs; at most five witnesses each.
-- Put the exact observation that can earn the geographic feature first, using
-- the same exact-area / immediate-child rule as ranking.sql.
WITH inputs AS (SELECT %s::text area,%s::text[] issue_ids)
SELECT * FROM (
 SELECT c.issue_id,c.evidence_id,c.rationale,t.source_url,o.value,o.unit,o.code,o.label,
 o.geoid,o.period_id,o.start_date,o.end_date,o.ci_low,o.ci_high,o.moe,
 row_number() OVER(PARTITION BY c.issue_id ORDER BY
 CASE WHEN o.quality_status='exact' AND (o.geoid=p.area OR o.parent_geography_id IN
 (SELECT geography_id FROM agora.api_geography WHERE geoid=p.area)) THEN 0 ELSE 1 END,
 c.evidence_id) AS source_order
 FROM agora.api_citation c CROSS JOIN LATERAL agora.trace_fact(c.evidence_id) t
 LEFT JOIN agora.api_observation o ON o.evidence_id=c.evidence_id
 CROSS JOIN inputs p WHERE c.issue_id=ANY(p.issue_ids)
) witnesses WHERE source_order<=5 ORDER BY issue_id,source_order
