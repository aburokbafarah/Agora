-- Public candidates only; at least one traceable citation is required.
-- EXISTS avoids multiplying score by categories/scopes/citations.
WITH inputs AS (
 SELECT %s::text[] topics, %s::text area
), features AS (
 SELECT i.*,
 EXISTS(SELECT FROM agora.api_issue_category b, inputs p WHERE b.issue_id=i.issue_id AND b.category_id=ANY(p.topics)) AS topic_match,
 EXISTS(SELECT FROM agora.api_issue_scope s JOIN agora.api_geography g USING(geography_id), inputs p
 WHERE s.issue_id=i.issue_id AND (g.geoid=p.area OR g.parent_geography_id IN
 (SELECT geography_id FROM agora.api_geography WHERE geoid=p.area))) AS area_match,
 EXISTS(SELECT FROM agora.api_citation c JOIN agora.api_observation o USING(evidence_id)
 JOIN agora.api_geography g USING(geography_id), inputs p WHERE c.issue_id=i.issue_id AND o.quality_status='exact'
 AND (g.geoid=p.area OR g.parent_geography_id IN (SELECT geography_id FROM agora.api_geography WHERE geoid=p.area))) AS evidence_match
 FROM agora.api_issue i WHERE EXISTS(SELECT FROM agora.api_citation c CROSS JOIN LATERAL agora.trace_fact(c.evidence_id) t WHERE c.issue_id=i.issue_id)
)
SELECT *, topic_match::int * %s + area_match::int * %s + evidence_match::int * %s AS score
FROM features ORDER BY score DESC, issue_id ASC LIMIT 50
