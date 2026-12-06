-- One accepted observation series is one release/measure/reference-period context.
-- Parameters: code, peer geography type, vintage, parent geography id, year, year.
SELECT o.series_id,o.version_id,o.indicator_id,o.code,o.label,o.unit,o.universe,
       o.period_id,o.start_date,o.end_date,o.estimate_type,o.confidence_level,
       i.namespace,i.definition_url,i.interpretation_limit
FROM agora.api_observation o
JOIN agora.api_geography g USING(geography_id)
JOIN agora.api_indicator i USING(indicator_id)
WHERE o.code=%s AND g.geo_type=%s AND g.definition_vintage=%s
  AND g.parent_geography_id=%s
  AND (%s::integer IS NULL OR EXTRACT(YEAR FROM o.end_date)=%s)
GROUP BY o.series_id,o.version_id,o.indicator_id,o.code,o.label,o.unit,o.universe,
         o.period_id,o.start_date,o.end_date,o.estimate_type,o.confidence_level,
         i.namespace,i.definition_url,i.interpretation_limit
ORDER BY o.end_date DESC,o.start_date DESC,o.series_id LIMIT 3
