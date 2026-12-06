"""Integration with the original engine, not a replacement scoring algorithm.

Synthetic public-contract tables on in-memory PostgreSQL. The frozen SQL oracle
and hard-coded arithmetic are independent of the new optional SQL composition.
No Mac/Postgres harness guards are faked and no legacy tests are silently skipped.
"""
from decimal import Decimal
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
import unittest
from fastapi.testclient import TestClient
from backend import personalization as P,peer_stats
from backend.analytics.engine import run
from backend.app import create_app
from backend.config import Settings
from support import EmbeddedDatabase,fixture,insert,observation
from test_api import SqlFacade

ORACLE=Path(__file__).parent/'fixtures/legacy_comparison.sql'

class ExistingEngineIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):cls.db=EmbeddedDatabase()
    @classmethod
    def tearDownClass(cls):cls.db.close()
    def setUp(self):fixture(self.db)
    def original(self,area,measure='HOUSINSECU',issue=None):
        return self.db.execute(ORACLE.read_text(),(measure,area,issue,issue)).fetchone()
    def parity(self,area,issue=None):
        expected=self.original(area,issue=issue)
        actual=P.comparison(self.db,area,'HOUSINSECU',issue)['result']
        if actual is not None:actual={k:v for k,v in actual.items() if k!='source'}
        self.assertEqual(actual,expected)
        return actual
    def seed_issue(self,name,topic,county,evidence):
        insert(self.db,'api_issue',issue_id=name,title=name,description='Synthetic integration fixture only')
        insert(self.db,'api_issue_category',issue_id=name,category_id=topic)
        insert(self.db,'api_issue_scope',issue_id=name,geography_id='geo:2020:county:'+county)
        if evidence:insert(self.db,'api_citation',issue_id=name,evidence_id=evidence,rationale='Synthetic citation')
    def test_legacy_default_result_matches_original_sql(self):
        row=self.parity('18005')
        self.assertEqual(row['midrank_percentile'],40);self.assertIsInstance(row['peer_median'],float)
        self.assertNotIn('descriptive_gap',row)
    def test_legacy_missing_suppressed_and_duplicate_selected_parity(self):
        for area in ('18999','18011','18013'):
            with self.subTest(area=area):self.parity(area)
    def test_legacy_issue_citation_scope_parity(self):
        self.seed_issue('housing','housing','18001','HOUSINSECU:18001')
        self.assertIsNotNone(self.parity('18001',issue='housing'))
        self.assertIsNone(self.parity('18001',issue='unknown'))
    def test_legacy_mixed_units_population_period_vintage_parity(self):
        changes=[("UPDATE agora.api_observation SET unit='USD_per_month' WHERE geoid='18003'",()),
                 ("UPDATE agora.api_observation SET universe='children' WHERE geoid='18005'",()),
                 ("UPDATE agora.api_observation SET period_id='different' WHERE geoid='18007'",()),
                 ("UPDATE agora.api_geography SET definition_vintage='2010' WHERE geoid='18009'",())]
        for sql,params in changes:
            self.db.execute(sql,params);self.parity('18001')
    def test_new_question_calls_existing_comparison_service(self):
        with patch.object(P,'comparison',wraps=P.comparison) as shared:
            answer=P.answer_question(self.db,'Compare housing in Adams County')
        shared.assert_called_once_with(self.db,'18001','HOUSINSECU',None,series_id='HOUSINSECU')
        self.assertEqual(answer['status'],'ok');self.assertEqual(answer['result']['midrank_percentile'],10)
        self.assertIsInstance(answer['result']['peer_median'],Decimal)
    def test_question_and_original_comparison_agree_on_compatible_data(self):
        old=P.comparison(self.db,'18005','HOUSINSECU',None)['result']
        new=run(self.db,'Compare housing','18005')['result']
        self.assertEqual(new['selected']['value'],old['value'])
        self.assertEqual(new['midrank_percentile'],float(old['midrank_percentile']))
        self.assertEqual(float(new['peer_median']),old['peer_median'])
        self.assertEqual(new['gap_from_area_median'],float(old['value'])-old['peer_median'])
    def test_requested_year_is_pinned_not_replaced_by_latest(self):
        for n in range(1,6):
            observation(self.db,'HOUSINSECU',f'18{2*n-1:03}',n,
                evidence_id='older:'+str(n),series_id='older-series',period_id='2022',
                start_date='2022-01-01',end_date='2022-12-31',version_id='older-fixture')
        old=P.comparison(self.db,'18001','HOUSINSECU',None)['result']
        new=P.answer_question(self.db,'Compare housing in Adams County in 2022')
        self.assertEqual(old['value'],10);self.assertEqual(new['result']['selected']['value'],1)
        self.assertEqual(new['sources'][0]['series_id'],'older-series')
        # Pinning one question must not mutate session state or later legacy reads.
        self.assertEqual(P.comparison(self.db,'18001','HOUSINSECU',None)['result']['value'],10)
    def test_explicit_series_remains_a_bound_value(self):
        self.db.calls.clear()
        row=peer_stats.comparison_row(self.db,'18001','HOUSINSECU',series_id="x' OR true --")
        self.assertIsNone(row)
        sql,params=self.db.calls[-1]
        self.assertNotIn("x' OR true --",sql);self.assertIn("x' OR true --",params)
    def test_same_query_is_used_and_duplicate_runtime_sql_removed(self):
        self.db.calls.clear();P.comparison(self.db,'18001','HOUSINSECU',None)
        legacy_sql=self.db.calls[0][0]
        self.db.calls.clear();peer_stats.comparison_row(self.db,'18001','HOUSINSECU',series_id='HOUSINSECU')
        strict_sql=self.db.calls[0][0]
        self.assertIn('optional_analytics_series',legacy_sql)
        self.assertIn('WITH observations AS MATERIALIZED',strict_sql)
        self.assertFalse((P.SQL/'analytics_comparison.sql').exists())
        self.assertEqual(legacy_sql.count('%s'),4);self.assertEqual(strict_sql.count('%s'),5)
    def test_legacy_priority_weights_and_order_are_unchanged(self):
        observation(self.db,'HOUSINSECU','18015',60)
        observation(self.db,'MHLTH','18015',90)
        cards=P.insights(self.db,'18009',['housing','health','road_safety'])['items']
        self.assertEqual([r['topic'] for r in cards],['health','housing','road_safety'])
        health,housing,roads=cards
        self.assertEqual(housing['score'],76.5) # .7*75 + .3*(4/5*100)
        self.assertEqual(health['score'],94.2) # round(.7*(5.5/6*100) + .3*100,1)
        self.assertEqual(housing['median_gap'],20.0)
        self.assertNotIn('score',roads)
    def test_original_recommendation_weights_and_uncited_exclusion(self):
        self.seed_issue('housing','housing','18001','HOUSINSECU:18001')
        self.seed_issue('other','housing','18003','HOUSINSECU:18003')
        self.seed_issue('uncited','housing','18001',None)
        rows=P.ranking(self.db,'housing','18001')
        self.assertEqual(rows['weights'],{'topic':6,'area':3,'evidence':2})
        self.assertEqual([(r['issue_id'],r['score']) for r in rows['items']],[('housing',11),('other',6)])
        self.assertEqual(rows['items'][0]['support'][0]['evidence_id'],'HOUSINSECU:18001')
    def test_county_crash_recommendation_still_reaches_tract_focus(self):
        insert(self.db,'api_crash_record',evidence_id='crash:one',county_geography_id='geo:2020:county:18001',
               occurred_on='2023-01-01',fatalities=2)
        self.seed_issue('roads','road_safety','18001','crash:one')
        row=P.ranking(self.db,'road_safety','18001000100')['items'][0]
        self.assertEqual(row['score'],11);self.assertTrue(row['area_match']);self.assertTrue(row['evidence_match'])
        self.assertEqual(row['support'][0]['evidence_id'],'crash:one')
    def test_legacy_four_parameter_sql_remains_directly_executable(self):
        expected=self.original('18001')
        actual=self.db.execute((P.SQL/'comparison.sql').read_text(),('HOUSINSECU','18001',None,None)).fetchone()
        self.assertEqual(actual,expected)
    def test_api_analytics_routes_use_existing_service_boundary(self):
        verifier=SimpleNamespace(client=SimpleNamespace(close=lambda:None))
        with TestClient(create_app(Settings(),SqlFacade(self.db),verifier)) as client:
            with patch.object(P,'answer_question',wraps=P.answer_question) as service:
                r=client.post('/api/v1/analytics/query',json={'question':'Compare housing in Adams County'})
            self.assertEqual(r.status_code,200,r.text);service.assert_called_once()
            legacy=client.get('/api/v1/relates?area=18001&measure=HOUSINSECU')
            self.assertEqual(legacy.status_code,200)
            self.assertEqual(float(legacy.json()['result']['midrank_percentile']),r.json()['result']['midrank_percentile'])
            self.assertEqual(client.get('/api/v1/relates?area=18001&measure=DIABETES').status_code,422)
            self.assertEqual(P.MEASURES,{'HOUSINSECU','MHLTH'})
            self.assertEqual(P.question_capabilities()['version'],'curated-descriptive-v2')

if __name__=='__main__':unittest.main()
