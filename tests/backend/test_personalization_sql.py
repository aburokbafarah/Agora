"""Known-answer PostgreSQL tests; run only with FINAL_DEMO_TEST_DSN to a disposable DB.
Fixtures model public view contracts, not imported source data or production counts.
"""
import os,unittest
from datetime import datetime,timezone
from decimal import Decimal
from pathlib import Path
import psycopg
from psycopg.rows import dict_row
from backend import personalization as P
@unittest.skipUnless(os.environ.get('FINAL_DEMO_TEST_DSN'),'Requires disposable PostgreSQL test database')
class PersonalizationSQL(unittest.TestCase):
 def setUp(self):
  self.c=psycopg.connect(os.environ['FINAL_DEMO_TEST_DSN'],row_factory=dict_row)
  self.assertEqual(self.c.info.dbname,'agora_final_demo_unit')
  self.assertEqual(self.c.execute('SHOW data_directory').fetchone()['data_directory'],'/private/tmp/agora-final-demo-pg')
  self.c.execute('CREATE SCHEMA agora')
  self.c.execute('''CREATE TABLE agora.api_geography(geography_id text PRIMARY KEY,geoid text,geo_type text,definition_vintage text,parent_geography_id text);
  CREATE TABLE agora.api_observation(evidence_id text PRIMARY KEY,geography_id text,geoid text,parent_geography_id text,series_id text,indicator_id text,code text,label text,value numeric,quality_status text,unit text,universe text,period_id text,start_date date,end_date date,estimate_type text,version_id text,moe numeric,moe_status text,ci_low numeric,ci_high numeric,confidence_level numeric);
  CREATE TABLE agora.api_issue(issue_id text PRIMARY KEY,title text,description text,created_at timestamptz,published_at timestamptz);
  CREATE TABLE agora.api_issue_category(issue_id text,category_id text);
  CREATE TABLE agora.api_issue_scope(issue_id text,geography_id text);
  CREATE TABLE agora.api_citation(issue_id text,evidence_id text,rationale text);
  CREATE TABLE agora.api_crash_record(evidence_id text PRIMARY KEY,county_geography_id text,occurred_on date,fatalities smallint);
  CREATE FUNCTION agora.trace_fact(text) RETURNS TABLE(evidence_id text,source_url text) LANGUAGE sql AS 'SELECT $1,''https://example.org/test-only''::text';''')
  for n,value in enumerate([10,20,20,40,50,None],1):
   geo=f'18141000{n}00'
   self.c.execute("INSERT INTO agora.api_geography VALUES(%s,%s,'tract','2020','county141')",(geo,geo))
   self.c.execute("INSERT INTO agora.api_observation(evidence_id,geography_id,geoid,parent_geography_id,series_id,code,value,quality_status,unit,universe,period_id,start_date,end_date,version_id) VALUES(%s,%s,%s,'county141','s','HOUSINSECU',%s,%s,'percent','adults','2023','2023-01-01','2023-12-31','v')",(str(n),geo,geo,value,'exact' if value else 'suppressed'))
  for id,topic,geo,evidence in [('housing','housing','18141000100','1'),('roads','road_safety','18141000100','2'),('other','housing','18141000200','2'),('uncited','housing','18141000100',None)]:
   self.c.execute('INSERT INTO agora.api_issue VALUES(%s,%s,\'test\',now(),now())',(id,id))
   self.c.execute('INSERT INTO agora.api_issue_category VALUES(%s,%s)',(id,topic))
   self.c.execute('INSERT INTO agora.api_issue_scope VALUES(%s,%s)',(id,geo))
   if evidence:self.c.execute('INSERT INTO agora.api_citation VALUES(%s,%s,\'test-only rationale\')',(id,evidence))
 def tearDown(self):self.c.rollback();self.c.close()
 def test_controlled_profile_pairs_and_filter(self):
  a=P.ranking(self.c,'housing','18141000100')['items'];b=P.ranking(self.c,'road_safety','18141000100')['items'];c=P.ranking(self.c,'housing','18141000200')['items']
  self.assertEqual([(r['issue_id'],r['score']) for r in a],[('housing',11),('other',6),('roads',3)])
  self.assertEqual(b[0]['issue_id'],'roads');self.assertEqual(b[0]['score'],9)
  self.assertEqual(c[0]['issue_id'],'other');self.assertEqual(c[0]['score'],11)
  self.assertEqual([r['issue_id'] for r in a if r['topic_match'] and r['area_match']],['housing'])
  self.assertEqual([r['issue_id'] for r in P.ranking(self.c,'','')['items']],['housing','other','roads'])
  self.assertEqual([(r['issue_id'],r['score']) for r in P.ranking(self.c,'housing','')['items']],[('housing',6),('other',6),('roads',0)])
  self.assertEqual([(r['issue_id'],r['score']) for r in P.ranking(self.c,'','18141000100')['items']],[('housing',5),('roads',3),('other',0)])
 def test_multiple_interests_add_the_topic_bonus_only_once(self):
  self.c.execute("INSERT INTO agora.api_issue_category VALUES('housing','road_safety')")
  rows=P.rank_topics(self.c,['housing','road_safety'],'18141000100')['items']
  self.assertEqual([(row['issue_id'],row['score']) for row in rows],[('housing',11),('roads',9),('other',6)])
 def test_county_explanation_retains_scoring_witness(self):
  self.c.execute("INSERT INTO agora.api_geography VALUES('county141','18141','county','2020','state18')")
  self.c.execute("UPDATE agora.api_geography SET parent_geography_id='county999' WHERE geoid='18141000200'")
  self.c.execute("UPDATE agora.api_observation SET parent_geography_id='county999' WHERE geoid='18141000200'")
  self.c.execute("UPDATE agora.api_observation SET parent_geography_id='county141' WHERE geoid='18141000100'")
  self.c.execute("INSERT INTO agora.api_citation SELECT 'housing',evidence_id,'unrelated citation' FROM agora.api_observation WHERE evidence_id<>'1'")
  # Add a sixth unrelated witness sorted ahead of the scoring fact by ID.
  self.c.execute("INSERT INTO agora.api_observation SELECT '0',geography_id,geoid,parent_geography_id,series_id,indicator_id,code,label,value,quality_status,unit,universe,period_id,start_date,end_date,estimate_type,version_id,moe,moe_status,ci_low,ci_high,confidence_level FROM agora.api_observation WHERE evidence_id='2'")
  self.c.execute("INSERT INTO agora.api_citation VALUES('housing','0','unrelated first ID')")
  row=next(r for r in P.ranking(self.c,'housing','18141')['items'] if r['issue_id']=='housing')
  self.assertTrue(row['evidence_match']);self.assertEqual(row['support'][0]['evidence_id'],'1')
  self.assertEqual(len(row['support']),5)
 def add_countywide_crash_issue(self,crash_county='county141'):
  self.c.execute("INSERT INTO agora.api_crash_record VALUES('crash1',%s,'2023-02-19',2)",(crash_county,))
  self.c.execute("INSERT INTO agora.api_issue VALUES('countywide','countywide','test',now(),now())")
  self.c.execute("INSERT INTO agora.api_issue_category VALUES('countywide','road_safety')")
  self.c.execute("INSERT INTO agora.api_issue_scope VALUES('countywide','county141')")
  self.c.execute("INSERT INTO agora.api_citation VALUES('countywide','crash1','test-only crash')")
 def test_countywide_issue_reaches_tract_users_with_crash_evidence(self):
  self.add_countywide_crash_issue()
  rows=P.ranking(self.c,'road_safety','18141000100')['items']
  # Scope county141 contains the focus tract (+3); its cited crash is in that county (+2).
  self.assertEqual([(r['issue_id'],r['score']) for r in rows[:2]],[('countywide',11),('roads',9)])
  top=rows[0];self.assertTrue(top['area_match']);self.assertTrue(top['evidence_match'])
  self.assertEqual(top['support'][0]['evidence_id'],'crash1')
  # Unrelated tract in another county: no area or evidence credit.
  self.c.execute("INSERT INTO agora.api_geography VALUES('18999000100','18999000100','tract','2020','county999')")
  far=next(r for r in P.ranking(self.c,'road_safety','18999000100')['items'] if r['issue_id']=='countywide')
  self.assertEqual((far['score'],far['area_match'],far['evidence_match']),(6,False,False))
 def test_crash_outside_the_area_earns_no_evidence_credit(self):
  self.add_countywide_crash_issue(crash_county='county999')
  row=next(r for r in P.ranking(self.c,'road_safety','18141000100')['items'] if r['issue_id']=='countywide')
  self.assertEqual((row['score'],row['area_match'],row['evidence_match']),(9,True,False))
 def test_hand_checked_midrank_and_tie(self):
  r=P.comparison(self.c,'18141000200','HOUSINSECU',None)['result']
  # [10,20,20,40,50]: below=1, tied=2 => (1+1)/5 * 100 = 40.
  self.assertEqual(r['midrank_percentile'],Decimal(40));self.assertEqual(r['usable_records'],5);self.assertEqual(r['total_records'],6)
  self.assertEqual(P.comparison(self.c,'18141000100','HOUSINSECU',None)['result']['midrank_percentile'],Decimal(10))
  self.assertIsNone(P.comparison(self.c,'18141000600','HOUSINSECU',None)['result']['midrank_percentile'])
 def test_incompatible_vintage_period_and_minimum(self):
  self.c.execute("UPDATE agora.api_geography SET definition_vintage='2010' WHERE geoid='18141000500'")
  self.assertIsNone(P.comparison(self.c,'18141000100','HOUSINSECU',None)['result']['midrank_percentile'])
  self.c.execute("UPDATE agora.api_observation SET period_id='2022' WHERE evidence_id='4'")
  self.assertEqual(P.comparison(self.c,'18141000100','HOUSINSECU',None)['result']['usable_records'],3)
  self.assertIsNone(P.comparison(self.c,'18999000100','HOUSINSECU',None)['result'])
  self.assertIsNone(P.comparison(self.c,'18141000100','HOUSINSECU','unknown')['result'])
 def test_incompatible_units_population_and_county(self):
  self.c.execute("UPDATE agora.api_observation SET unit='USD_per_month' WHERE evidence_id='4'")
  self.assertEqual(P.comparison(self.c,'18141000100','HOUSINSECU',None)['result']['usable_records'],4)
  self.c.execute("UPDATE agora.api_geography SET parent_geography_id='county999' WHERE geoid='18141000500'")
  self.c.execute("UPDATE agora.api_observation SET parent_geography_id='county999' WHERE evidence_id='5'")
  self.assertEqual(P.comparison(self.c,'18141000100','HOUSINSECU',None)['result']['usable_records'],3)
  self.c.execute("UPDATE agora.api_observation SET universe='children' WHERE evidence_id='3'")
  self.assertEqual(P.comparison(self.c,'18141000100','HOUSINSECU',None)['result']['usable_records'],2)
 def test_duplicate_places_excluded(self):
  self.c.execute("INSERT INTO agora.api_observation SELECT 'duplicate',geography_id,geoid,parent_geography_id,series_id,indicator_id,code,label,value,quality_status,unit,universe,period_id,start_date,end_date,estimate_type,version_id,moe,moe_status,ci_low,ci_high,confidence_level FROM agora.api_observation WHERE evidence_id='5'")
  r=P.comparison(self.c,'18141000100','HOUSINSECU',None)['result']
  self.assertEqual(r['usable_records'],4);self.assertIsNone(r['midrank_percentile'])
 def test_http_read_only_contract(self):
  from contextlib import contextmanager
  from fastapi.testclient import TestClient
  from backend.app import create_app
  from backend.config import Settings
  from backend.auth import TokenVerifier
  c=self.c
  class DB:
   @contextmanager
   def transaction(self,subject=None):yield c
   def close(self):pass
  with TestClient(create_app(Settings(),DB(),TokenVerifier(Settings()))) as client:
   r=client.get('/api/v1/for-you?topic=housing&area=18141000100')
   self.assertEqual(r.status_code,200);self.assertEqual(r.json()['items'][0]['score'],11)
   self.assertEqual(r.headers['cache-control'],'no-store')
   self.assertNotIn('user_id',r.text);self.assertNotIn('auth_subject',r.text)
   r=client.get('/api/v1/relates?area=18141000200&measure=HOUSINSECU')
   self.assertEqual(r.status_code,200);self.assertEqual(Decimal(r.json()['result']['midrank_percentile']),40)
   for url in ['/api/v1/for-you?area=precise-address','/api/v1/relates?area=18141000100&measure=unsupported','/api/v1/relates?area=18141000100&measure=B25064_001']:
    self.assertEqual(client.get(url).status_code,422)
   self.assertEqual(client.put('/api/v1/for-you',json={'user_id':'another-person'}).status_code,405)
 def test_query_plans(self):
  self.c.execute('ANALYZE agora.api_observation')
  reports=[]
  for name,params in [('ranking',(['housing'],'18141000100',6,3,2)),('comparison',('HOUSINSECU','18141000100',None,None))]:
   plan=self.c.execute('EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) '+(P.SQL/f'{name}.sql').read_text(),params).fetchone()['QUERY PLAN']
   reports.append({'query':name,'environment':'PostgreSQL 18 disposable view-contract fixtures: 6 observations, 4 issues; not production scale','plan':plan})
  import json
  output = os.environ.get('FINAL_DEMO_PLAN_REPORT',f'docs/final-demo/evidence/query-plans-{datetime.now(timezone.utc).date()}.json')
  (Path(__file__).parents[2]/output).write_text(json.dumps(reports,indent=2)+'\n')
if __name__=='__main__':unittest.main(verbosity=2)
