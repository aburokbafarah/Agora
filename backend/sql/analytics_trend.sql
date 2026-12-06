-- Reference windows, not publication/capture years; never fabricate annual rows.
SELECT o.*,g.definition_vintage,i.namespace,i.definition_url,i.interpretation_limit
FROM agora.api_observation o JOIN agora.api_geography g USING(geography_id)
JOIN agora.api_indicator i USING(indicator_id)
WHERE o.code=%s AND o.geography_id=%s
ORDER BY o.start_date,o.end_date,o.evidence_id LIMIT %s
