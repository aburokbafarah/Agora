"""Read-only, bounded descriptive statistics. Existing ranking is unchanged.

Uses only public views/functions already granted to agora_backend. No migrations,
uploaded SQL, raw credentials, external AI calls, source writes or inferred zeros.
"""
import math
from pathlib import Path
from statistics import StatisticsError, correlation
from backend import personalization as P
from backend import queries as Q

from .interpret import COUNTIES, MEASURES, describe, interpret

SQL = Path(__file__).resolve().parents[1] / 'sql'
MAX_AREAS = 2000
MIN_PEERS = 5
VINTAGE = '2020'


def query(c, name, params):
    return c.execute((SQL / ('analytics_' + name + '.sql')).read_text(), params)


def number(value):
    if value is None:
        return None
    result = float(value)
    if not math.isfinite(result):
        raise ValueError('Non-finite statistical input')
    return result


def label(geoid):
    return COUNTIES.get(geoid, 'Census tract ' + geoid)


def unavailable(plan, code, message, **details):
    return {'status': 'unavailable', 'plan': plan, 'code': code, 'message': message,
            'interpretation': describe(plan), 'result': None, **details}


def scope(c, plan):
    area = plan['area']
    if area:
        rows = c.execute('SELECT * FROM agora.api_geography WHERE geoid=%s', (area,)).fetchall()
        if len(rows) != 1 or rows[0]['definition_vintage'] != VINTAGE:
            return None
        anchor = rows[0]
        if plan['operation'] in ('comparison', 'trend'):
            parent = anchor['parent_geography_id']
        elif plan['geography'] == 'tract':
            parent = anchor['geography_id'] if len(area) == 5 else anchor['parent_geography_id']
        else:
            return None
    else:
        anchor = None
        parent = 'geo:2020:state:18'
    return {'kind': plan['geography'], 'vintage': VINTAGE, 'parent': parent, 'anchor': anchor}


def context(c, code, plan, group):
    rows = query(c, 'contexts', (code, group['kind'], group['vintage'], group['parent'],
                                 plan['year'], plan['year'])).fetchall()
    if not rows:
        return None, 'no_data'
    first = rows[0]
    if any((r['start_date'],r['end_date']) == (first['start_date'],first['end_date']) for r in rows[1:]):
        return None, 'ambiguous_release'
    return first, None


def summary(c, ctx, group):
    return query(c, 'summary', (ctx['series_id'], group['kind'], group['vintage'], group['parent'],
                               group['kind'], group['vintage'], group['parent'], ctx['code'])).fetchone()


def source(c, ctx, evidence_ids):
    # Exact row references remain available even when the display is aggregated.
    return {**ctx, 'witness': Q.provenance(c,evidence_ids[0])
            if evidence_ids else None,
            'input_evidence_ids': evidence_ids,
            'provenance_route_template': '/api/v1/evidence/{URL-encoded evidence_id}/provenance'}


def coverage(stats):
    return {**{key: stats[key] for key in ('input_rows','reported_areas','expected_areas','duplicate_areas','usable_areas')},
            'missing_areas':stats['expected_areas']-stats['reported_areas'],
            'excluded_reported_areas':stats['reported_areas']-stats['usable_areas']}


def measure(ctx):
    return {key:ctx[key] for key in ('code','label','unit','universe')}


def caveats(ctx, group):
    return [
        'Descriptive area-level estimates, not individual outcomes or causal effects.',
        'Area medians/percentiles describe the distribution of area estimates; they are not pooled population estimates.',
        'Suppressed, missing, censored and duplicate-area observations are excluded, never replaced with zero.',
        'Point-estimate ordering does not establish statistically significant differences; retain source uncertainty.',
        'Latest means the latest loaded reference window, not current conditions.',
        ctx['interpretation_limit'],
        f"Geography: {group['kind']} reporting units, {group['vintage']} vintage.",
    ]


def result_rows(c, ctx, group, direction='highest', limit=MAX_AREAS+1):
    return query(c, 'values', (ctx['series_id'], group['kind'], group['vintage'], group['parent'],
                              direction, direction, limit)).fetchall()


def run(c, question, area=None):
    parsed = interpret(question, area)
    if parsed['status'] != 'ready':
        return {**parsed, 'result': None}
    plan = parsed['plan']
    group = scope(c, plan)
    if group is None:
        return unavailable(plan, 'unknown_or_ambiguous_area', 'No unique supported 2020 reporting geography matches the selected area.')
    if plan['operation'] == 'trend':
        return trend(c, plan, group)
    contexts = []
    stats = []
    for code in plan['measures']:
        ctx, error = context(c, code, plan, group)
        if error:
            return unavailable(plan, error, 'No unique loaded release supports that measure, reference year and geographic group.')
        s = summary(c, ctx, group)
        if s['input_rows'] > MAX_AREAS or s['expected_areas'] > MAX_AREAS:
            return unavailable(plan, 'cohort_limit', 'This cohort exceeds the bounded 2,000-area analysis limit.')
        contexts.append(ctx)
        stats.append(s)
    if plan['operation'] == 'correlation':
        return paired(c, plan, group, contexts, stats)
    ctx, s = contexts[0], stats[0]
    if not s['usable_areas']:
        return unavailable(plan, 'no_usable_values', 'No unique unsuppressed numeric estimates are available.', coverage=coverage(s))
    output = {'status': 'ok', 'plan': plan, 'interpretation':describe(plan),
              'measure':measure(ctx), 'coverage': coverage(s), 'result': {},
              'sources': [source(c, ctx, s['evidence_ids'])], 'caveats': caveats(ctx, group)}
    name = MEASURES[ctx['code']][0]
    if plan['operation'] == 'summary':
        output['result'] = {key: s[key] for key in ('minimum','median','maximum')}
        output['message'] = f"Distribution of {name} across {s['usable_areas']} eligible {group['kind']} areas. The median describes areas, not pooled residents."
    elif plan['operation'] == 'total':
        complete = s['usable_areas'] == s['expected_areas'] and not s['duplicate_areas']
        output['result'] = {'sum_of_available_population_estimates': s['population_sum'], 'complete_reporting_coverage': complete}
        output['message'] = 'Sum of available population estimates for non-overlapping reporting units; not a separately published county or state estimate.'
        output['caveats'].append('No combined margin of error is calculated; incomplete coverage makes this only a partial sum.')
    elif plan['operation'] == 'ranking':
        rows = result_rows(c, ctx, group, plan['direction'], plan['limit'])
        output['result'] = {'items': [{**r, 'area_name': label(r['geoid'])} for r in rows],
                            'tie_policy': 'Equal point estimates ordered by GEOID; ties at the limit may be omitted.'}
        output['message'] = f"The {plan['limit']} {plan['direction']} available {name} point estimates in the selected cohort."
    else:
        if s['usable_areas'] < MIN_PEERS:
            return unavailable(plan, 'insufficient_peers', 'At least five usable reporting areas are required for a peer comparison.', coverage=coverage(s))
        # Use the team's existing service and canonical comparison SQL, pinned
        # to this validated reference-year/release context. No parallel formula.
        selected = P.comparison(c,plan['area'],ctx['code'],None,series_id=ctx['series_id'])['result']
        if selected is None or selected['midrank_percentile'] is None:
            return unavailable(plan, 'selected_value_unavailable', 'The selected area has no unique unsuppressed estimate in this cohort.', coverage=coverage(s))
        output['result'] = {'selected': {k:selected[k] for k in ('evidence_id','geoid','value',
                                'ci_low','ci_high','moe','moe_status','confidence_level')},
                            'peer_median': selected['descriptive_peer_median'],
                            'gap_from_area_median': round(number(selected['descriptive_gap']), 6),
                            'gap_unit': 'percentage points' if ctx['unit'] == 'percent' else ctx['unit'],
                            'midrank_percentile': round(number(selected['midrank_percentile']), 6),
                            'below': int(selected['below']), 'tied_including_selected': int(selected['tied']),
                            'cohort_includes_selected': True}
        output['message'] = f"{label(plan['area'])} compared with the same-measure reporting cohort."
    output['result']['kind']=plan['operation']
    return output


def paired(c, plan, group, contexts, stats):
    a, b = contexts
    # No cross-release, mixed-window or mixed-population pairing by accident.
    fields = ('version_id','period_id','start_date','end_date','estimate_type','universe','confidence_level')
    if any(a[k] != b[k] for k in fields):
        return unavailable(plan, 'incompatible_contexts', 'Correlation requires the same source release, reference window, estimate type, population universe and confidence level. Cross-source/window correlations are not inferred.')
    rows = query(c, 'pairs', ([a['series_id'],b['series_id']], group['kind'], group['vintage'],
                              group['parent'], a['series_id'], b['series_id'], MAX_AREAS+1)).fetchall()
    if len(rows) > MAX_AREAS:
        return unavailable(plan, 'cohort_limit', 'The complete paired sample exceeds the analysis limit; no truncated coefficient is reported.')
    if len(rows) < MIN_PEERS:
        return unavailable(plan, 'insufficient_pairs', 'At least five unique complete same-area pairs are required.', paired_areas=len(rows))
    xs, ys = [number(r['x']) for r in rows], [number(r['y']) for r in rows]
    try:
        coefficient = correlation(xs, ys)
    except StatisticsError:
        return unavailable(plan, 'constant_measure', 'Pearson correlation is undefined because one measure has zero variation.')
    if not math.isfinite(coefficient):
        return unavailable(plan, 'nonfinite_result', 'No finite correlation can be computed.')
    ids = [[r[key] for r in rows] for key in ('x_evidence_id','y_evidence_id')]
    return {'status': 'ok', 'plan': plan, 'interpretation':describe(plan),
            'result': {'kind':'correlation','axes':{'x':measure(a),'y':measure(b)},
                       'method': 'Pearson r of area point estimates', 'r': round(coefficient,6),
                       'paired_areas': len(rows), 'points': rows[:100], 'points_returned': min(len(rows),100),
                       'display_limit_only': len(rows)>100},
            'coverage': {'x': coverage(stats[0]), 'y': coverage(stats[1]), 'paired_areas': len(rows),
                         'x_without_y':stats[0]['usable_areas']-len(rows),
                         'y_without_x':stats[1]['usable_areas']-len(rows)},
            'sources': [source(c, ctx, evidence) for ctx,evidence in zip(contexts,ids)],
            'message': f"Area-level Pearson correlation across {len(rows)} complete pairs; all pairs, not only displayed points, enter the calculation.",
            'caveats': caveats(a,group) + [
                'Association between geographic estimates is not causation or an individual-level relationship (ecological fallacy).',
                'This exploratory r treats point estimates equally. It does not propagate source uncertainty, adjust confounders, or correct spatial dependence; no p-value or significance claim is reported.',
            ]}


def trend(c, plan, group):
    rows = query(c, 'trend', (plan['measures'][0], group['anchor']['geography_id'], MAX_AREAS+1)).fetchall()
    if len(rows) > MAX_AREAS:
        return unavailable(plan, 'cohort_limit', 'Too many source rows; no truncated trend is reported.')
    if len(rows) < 2:
        return unavailable(plan, 'insufficient_periods', 'The loaded data does not contain at least two reference windows for this measure and area. No time trend can be calculated.', available_periods=len(rows))
    signatures = {(r['indicator_id'],r['unit'],r['universe'],r['estimate_type'],r['definition_vintage'],r['confidence_level']) for r in rows}
    if len(signatures) != 1 or any(r['namespace'] != 'ACS' for r in rows):
        return unavailable(plan, 'incompatible_periods', 'A trend needs unchanged measure definitions, population, units, geography and estimation method.')
    if any(rows[i]['start_date'] <= rows[i-1]['end_date'] for i in range(1,len(rows))):
        return unavailable(plan, 'overlapping_or_duplicate_windows', 'Repeated releases and overlapping ACS windows cannot be treated as independent time points.')
    if any(r['quality_status'] != 'exact' or r['value'] is None
           or not math.isfinite(float(r['value'])) for r in rows):
        return unavailable(plan, 'incomplete_periods', 'Some reference windows lack a usable estimate. Missing values are not interpolated or treated as zero.')
    points = [{'start_date':r['start_date'],'end_date':r['end_date'],'value':r['value'],
               'moe':r['moe'],'moe_status':r['moe_status'],'evidence_id':r['evidence_id']} for r in rows]
    sources = [source(c, r, [r['evidence_id']]) for r in rows]
    return {'status':'ok','plan':plan,'interpretation':describe(plan),'measure':measure(rows[0]),
            'result':{'kind':'trend','points':points,
             'absolute_change':rows[-1]['value']-rows[0]['value'],'unit':rows[0]['unit']},
            'sources':sources,'message':'Descriptive change between compatible non-overlapping reference windows; not an annual growth rate.',
            'caveats':['No interpolation, forecast, causal attribution or statistical-significance claim is made.',
                       'ACS five-year estimates describe five-year windows, not annual measurements.',
                       'Nominal dollar measures are not inflation-adjusted across windows; this engine requires identical stored units.']}
