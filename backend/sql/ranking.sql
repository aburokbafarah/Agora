-- Public candidates only; at least one traceable citation is required.
-- EXISTS avoids multiplying score by categories/scopes/citations.
-- "related" = the focus area itself, the areas directly inside it (a county's
-- tracts) and the area directly containing it (a tract's county), so a
-- county-wide issue reaches people who chose one of its tracts.
WITH inputs AS (
 SELECT %s::text[] topics, %s::text area
), related AS (
 SELECT g.geography_id FROM agora.api_geography g, inputs p WHERE g.geoid=p.area
 UNION SELECT c.geography_id FROM agora.api_geography c JOIN agora.api_geography a ON c.parent_geography_id=a.geography_id, inputs p WHERE a.geoid=p.area
 UNION SELECT a.parent_geography_id FROM agora.api_geography a, inputs p WHERE a.geoid=p.area AND a.parent_geography_id IS NOT NULL
), features AS (
 SELECT i.*,
 EXISTS(SELECT FROM agora.api_issue_category b, inputs p WHERE b.issue_id=i.issue_id AND b.category_id=ANY(p.topics)) AS topic_match,
 EXISTS(SELECT FROM agora.api_issue_scope s WHERE s.issue_id=i.issue_id AND s.geography_id IN (SELECT geography_id FROM related)) AS area_match,
 EXISTS(SELECT FROM agora.api_citation c JOIN agora.api_observation o USING(evidence_id)
   WHERE c.issue_id=i.issue_id AND o.quality_status='exact' AND o.geography_id IN (SELECT geography_id FROM related))
 OR EXISTS(SELECT FROM agora.api_citation c JOIN agora.api_crash_record k USING(evidence_id)
   WHERE c.issue_id=i.issue_id AND k.county_geography_id IN (SELECT geography_id FROM related)) AS evidence_match
 FROM agora.api_issue i WHERE EXISTS(SELECT FROM agora.api_citation c CROSS JOIN LATERAL agora.trace_fact(c.evidence_id) t WHERE c.issue_id=i.issue_id)
)
SELECT *, topic_match::int * %s + area_match::int * %s + evidence_match::int * %s AS score
FROM features ORDER BY score DESC, issue_id ASC LIMIT 50
