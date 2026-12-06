"""Ranking and area analytics over public data, plus private preference access."""
from pathlib import Path
from backend import peer_stats
from backend import queries as Q
SQL=Path(__file__).parent/'sql'
# Configurable reviewed defaults; no engagement input without real activity.
WEIGHTS={'topic':6,'area':3,'evidence':2}
MEASURES={'HOUSINSECU','MHLTH'}
def preferences(c):
    return c.execute('SELECT agora.backend_preferences() AS value').fetchone()['value']

def save_preferences(c, area, topics):
    return c.execute('SELECT agora.backend_save_preferences(%s,%s) AS value', (area, topics)).fetchone()['value']

def ranking(c,topic,area):
    return rank_topics(c, [topic] if topic else [], area)

def rank_topics(c,topics,area):
    rows=c.execute((SQL/'ranking.sql').read_text(),(topics,area,*WEIGHTS.values())).fetchall()
    supports={r['issue_id']:[] for r in rows}
    if rows:
        witnesses=c.execute((SQL/'recommendation_sources.sql').read_text(),(area,list(supports))).fetchall()
        for witness in witnesses:
            issue_id=witness.pop('issue_id');witness.pop('source_order')
            supports[issue_id].append(witness)
    for r in rows:r['support']=supports[r['issue_id']]
    return {'items':rows,'weights':WEIGHTS,'limit':50,'fallback':not topics and not area}
def comparison(c,area,measure,issue,*,series_id=None):
    row=peer_stats.comparison_row(c,area,measure,issue,series_id=series_id)
    if row is None:return {'result':None,'reason':'No compatible observation linked to this issue and area. Try another area or measure.'}
    row['source']=Q.provenance(c,row['evidence_id'])
    return {'result':row,'reason':None if row['midrank_percentile'] is not None else 'Comparison unavailable: need five usable, unique observations and an unsuppressed selected value.'}


INSIGHT_TOPICS = {'housing': 'HOUSINSECU', 'health': 'MHLTH'}

def insights(c, area, topics):
    """Rank selected topics by relative local burden and directional separation."""
    cards = []
    for topic in sorted(set(topics)):
        measure = INSIGHT_TOPICS.get(topic)
        if not measure:
            cards.append({'topic': topic, 'reason': 'County crash counts are available separately. This score requires comparable prevalence estimates with uncertainty intervals.'})
            continue
        result = comparison(c, area, measure, None)
        row = result['result']
        if row is None or row['midrank_percentile'] is None:
            cards.append({'topic': topic, 'reason': result['reason']})
            continue
        card = {
            'topic': topic, 'label': row['label'], 'value': float(row['value']),
            'unit': row['unit'], 'period': row['start_date'].year,
            'percentile': float(row['midrank_percentile']), 'median': row['peer_median'],
            'area_rank_first': row['usable_records'] - row['below'] - row['tied'] + 1,
            'area_rank_last': row['usable_records'] - row['below'],
            'median_gap': round(float(row['value']) - row['peer_median'], 1),
            'low': row['ci_low'], 'high': row['ci_high'], 'comparison_count': row['usable_records'],
            'interval_peers': row['interval_peers'], 'clearly_lower_peers': row['clearly_lower_peers'],
            'source_url': row['source']['source_url'],
        }
        if row['ci_low'] is not None and row['ci_high'] is not None and row['interval_peers'] >= 5:
            separation = 100 * row['clearly_lower_peers'] / row['interval_peers']
            card['score'] = round(0.7 * card['percentile'] + 0.3 * separation, 1)
        cards.append(card)
    return {'items': sorted(cards, key=lambda card: (-card.get('score', -1), card['topic']))}


# Add question analytics to the existing service boundary. Lazy imports avoid a
# cycle when the question engine reuses comparison() above. Existing topic and
# issue score policies remain separate from descriptive question operations.
def question_capabilities():
    from backend.analytics.engine import MAX_AREAS, MIN_PEERS
    from backend.analytics.interpret import EXAMPLES, MEASURES as QUESTION_MEASURES
    return {'version':'curated-descriptive-v2',
        'measures':[{'code':code,'label':names[0],
                     'geographies':['tract'] if code.startswith('B') else ['county','tract']}
                    for code,names in QUESTION_MEASURES.items()],
        'operations':['summary','ranking','comparison','total','correlation','trend'],
        'examples':EXAMPLES,'max_question_characters':500,'max_areas':MAX_AREAS,
        'minimum_peers_or_pairs':MIN_PEERS,'ranking_limit':[1,20],
        'scope':'Indiana counties or tracts within one selected Indiana county; 2020 geography.',
        'limitations':['Supported question patterns only; not arbitrary natural language or text-to-SQL.',
            'Population is the only summable measure. No causal claims or forecasts.',
            'Trends require compatible non-overlapping ACS windows; a single loaded window returns unavailable.',
            'No arbitrary dataset uploads, profiling, sub-question generation or chart UI in this module.']}


def interpret_question(question, area=None):
    from backend.analytics.interpret import interpret
    return interpret(question,area)


def answer_question(c, question, area=None):
    from backend.analytics.engine import run
    return run(c,question,area)
