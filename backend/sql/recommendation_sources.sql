-- One batch for at most 50 recommended issue IDs; at most five witnesses each.
-- Put a fact that can earn the evidence feature first, using the same
-- related-area rule as ranking.sql (area, areas inside it, area containing it;
-- exact observations or FARS crash records).
WITH inputs AS (SELECT %s::text area,%s::text[] issue_ids), related AS (
 SELECT g.geography_id FROM agora.api_geography g, inputs p WHERE g.geoid=p.area
 UNION SELECT c.geography_id FROM agora.api_geography c JOIN agora.api_geography a ON c.parent_geography_id=a.geography_id, inputs p WHERE a.geoid=p.area
 UNION SELECT a.parent_geography_id FROM agora.api_geography a, inputs p WHERE a.geoid=p.area AND a.parent_geography_id IS NOT NULL
)
SELECT * FROM (
 SELECT c.issue_id,c.evidence_id,c.rationale,t.source_url,o.value,o.unit,o.code,o.label,
 o.geoid,o.period_id,o.start_date,o.end_date,o.ci_low,o.ci_high,o.moe,
 row_number() OVER(PARTITION BY c.issue_id ORDER BY
 CASE WHEN (o.quality_status='exact' AND o.geography_id IN (SELECT geography_id FROM related))
   OR k.county_geography_id IN (SELECT geography_id FROM related) THEN 0 ELSE 1 END,
 c.evidence_id) AS source_order
 FROM agora.api_citation c CROSS JOIN LATERAL agora.trace_fact(c.evidence_id) t
 LEFT JOIN agora.api_observation o ON o.evidence_id=c.evidence_id
 LEFT JOIN agora.api_crash_record k ON k.evidence_id=c.evidence_id
 CROSS JOIN inputs p WHERE c.issue_id=ANY(p.issue_ids)
) witnesses WHERE source_order<=5 ORDER BY issue_id,source_order
