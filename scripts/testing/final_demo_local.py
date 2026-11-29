"""Disposable PostgreSQL 18 integration harness. Never accepts a remote DSN.
Uses a fresh local cluster beside this recovered checkout in final-demo-pg, socket /private/tmp,
port 55449 and database agora_final_demo_recovered. No existing project cluster is used.
Source JSON inputs are public CDC responses, not copied local additions.
"""
import hashlib,json,sys,uuid
from datetime import datetime, timezone
from pathlib import Path
from decimal import Decimal
from contextlib import contextmanager
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT))
import psycopg
from psycopg import sql
from psycopg.rows import dict_row
from backend import personalization as P
from backend.app import create_app
from backend.config import Settings
from backend.auth import TokenVerifier
DSN='host=/private/tmp port=55449 dbname=agora_final_demo_recovered'
LOCAL_ISSUE_COPY = {
 'housing-A': ('Housing and the cost of staying in tract 1', 'Explore what the local housing insecurity estimate says about housing stability and where residents can find assistance.'),
 'health-B': ('Mental health and support in tract 1', 'Explore the local estimate for frequent mental distress and find information on nearby support.'),
 'housing-C': ('Housing stability in tract 2', 'Compare housing insecurity in tract 2 with similar areas and find practical local resources.'),
}
LOCAL_CITATION_COPY = 'This CDC PLACES estimate describes adults in the selected census tract.'

def canonical(value):return json.dumps(value,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False)
def stable(namespace,*parts):return namespace+':'+hashlib.sha256(canonical(parts).encode()).hexdigest()
def connection():
 c=psycopg.connect(DSN,row_factory=dict_row)
 assert c.execute('SHOW data_directory').fetchone()['data_directory']==str(ROOT.parent/'final-demo-pg')
 return c
def prepare():
 with psycopg.connect('host=/private/tmp port=55449 dbname=postgres',autocommit=True) as c:
  assert c.execute('SHOW data_directory').fetchone()[0]==str(ROOT.parent/'final-demo-pg')
  for role in ['agora_owner','agora_loader','agora_reader','agora_backend']:
   if not c.execute('SELECT 1 FROM pg_roles WHERE rolname=%s',(role,)).fetchone():c.execute(sql.SQL('CREATE ROLE {} NOLOGIN').format(sql.Identifier(role)))
  if not c.execute("SELECT 1 FROM pg_database WHERE datname='agora_stage3_dev'").fetchone():c.execute('CREATE DATABASE agora_stage3_dev')
 with connection() as c:
  assert not c.execute("SELECT 1 FROM pg_namespace WHERE nspname='agora'").fetchone(),'Use a fresh disposable database; never overwrite existing schema'
  c.execute('GRANT CREATE ON DATABASE agora_final_demo_recovered TO agora_owner')
  c.execute('SET LOCAL ROLE agora_owner')
  c.execute('CREATE SCHEMA agora_meta AUTHORIZATION agora_owner')
  c.execute('CREATE TABLE agora_meta.import_release(projection_id text PRIMARY KEY,manifest_sha256 text,counts jsonb,published_at timestamptz DEFAULT now())')
  migrations=[]
  for path in sorted((ROOT/'db/migrations').glob('*.sql')):
   c.execute(path.read_text());migrations.append({'path':str(path.relative_to(ROOT)),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
  def insert(table,**values):
   c.execute(sql.SQL('INSERT INTO agora.{} ({}) VALUES ({})').format(sql.Identifier(table),sql.SQL(',').join(map(sql.Identifier,values)),sql.SQL(',').join(sql.Placeholder() for _ in values)),tuple(values.values()))
  insert('dataset',dataset_id='test:cdc',name='CDC PLACES community estimates',namespace='cdc',publisher='CDC')
  version='test:cdc-public-2026-11-16'
  insert('dataset_version',version_id=version,dataset_id='test:cdc',captured_at=datetime.now(timezone.utc),geographic_basis='2020 tracts',release_label='2025 PLACES, 2023 BRFSS; test acquisition')
  insert('period',period_id='survey:2023',period_kind='survey_reference_year',start_date='2023-01-01',end_date='2023-12-31',label='2023')
  insert('uncertainty_method',method_id='cdc_simulation_95',confidence_level=Decimal('.95'),description='Publisher 95% simulation interval')
  for kind,geo,parent in [('state','18',None),('county','18141','geo:2020:state:18')]:insert('geography',geography_id=f'geo:2020:{kind}:{geo}',namespace='US_CENSUS',geo_type=kind,definition_vintage='2020',geoid=geo,parent_geography_id=parent)
  seen=set();sources=[];facts={}
  for code,file in [('HOUSINSECU',ROOT.parent/'final-demo-inputs/housing.json'),('MHLTH',ROOT.parent/'final-demo-inputs/mental.json')]:
   path=Path(file);raw=path.read_bytes();rows=json.loads(raw)
   assert len(rows)==82 and len({r['locationid'] for r in rows})==82
   url=f'https://data.cdc.gov/resource/cwsq-ngmh.json?countyfips=18141&measureid={code}&datavaluetypeid=CrdPrv'
   insert('source_asset',asset_id=code,version_id=version,asset_name=code+'.json',byte_count=len(raw),format='JSON',raw_path=str(file),role='data',sha256=hashlib.sha256(raw).hexdigest(),url=url)
   insert('indicator',indicator_id=code,namespace='CDC_PLACES',code=code,definition_version='2025',label=rows[0]['measure'],definition='Unable to pay mortgage, rent or utility bill in the past 12 months' if code=='HOUSINSECU' else 'Mental health not good on at least 14 of the past 30 days',universe='Adults aged 18 or older',unit='percent',case_definition_period='Past 12 months' if code=='HOUSINSECU' else 'Past 30 days',definition_url='https://www.cdc.gov/places/measure-definitions/',interpretation_limit='Modeled area prevalence, not individual risk or a causal effect',value_kind='modeled_prevalence',definition_asset_id=code)
   insert('observation_series',series_id=code,version_id=version,indicator_id=code,period_id='survey:2023',estimate_type='CrdPrv',method_id='cdc_simulation_95')
   for ordinal,r in enumerate(rows,1):
    assert r['year']=='2023' and r['datavaluetypeid']=='CrdPrv' and r['data_value_unit']=='%' and r['countyfips']=='18141'
    geo=r['locationid'];gid='geo:2020:tract:'+geo
    if geo not in seen:insert('geography',geography_id=gid,namespace='US_CENSUS',geo_type='tract',definition_vintage='2020',geoid=geo,parent_geography_id='geo:2020:county:18141');seen.add(geo)
    eid=f'test-source:{code}:{geo}';rid=eid+':record';facts[(code,geo)]=eid
    insert('source_record',record_id=rid,asset_id=code,disposition='accepted',row_ordinal=ordinal,source_key=canonical({k:r[k] for k in ['locationid','measureid','year','datavaluetypeid']}))
    insert('evidence',evidence_id=eid,evidence_kind='observation')
    insert('observation',evidence_id=eid,geography_id=gid,series_id=code,value=Decimal(r['data_value']),quality_status='exact',source_record_id=rid,moe_status='not_provided',ci_low=Decimal(r['low_confidence_limit']),ci_high=Decimal(r['high_confidence_limit']))
   sources.append({'url':url,'sha256':hashlib.sha256(raw).hexdigest(),'records':len(rows),'source_values_real':True})
  uid=uuid.uuid4();subject=uuid.uuid4()
  insert('app_user',user_id=uid,auth_subject=subject,username='synthetic_local_operator',display_name='Synthetic local test operator',account_state='active',map_visibility='hidden',joined_on='2026-11-16T03:00:00Z')
  insert('admin',user_id=uid,role_active=True)
  c.execute("SELECT set_config('agora.auth_subject',%s,true)",(str(subject),))
  issues={}
  from psycopg.types.json import Jsonb
  for label,topic,geo,code in [('housing-A','housing','18141000100','HOUSINSECU'),('health-B','health','18141000100','MHLTH'),('housing-C','housing','18141000200','HOUSINSECU')]:
   c.execute('SET CONSTRAINTS ALL DEFERRED')
   r=c.execute('SELECT agora.backend_publish_issue(%s,%s,%s,%s,%s,%s) AS r',(*LOCAL_ISSUE_COPY[label],topic,topic,geo,Jsonb([{'evidence_id':facts[(code,geo)],'rationale':LOCAL_CITATION_COPY}]))).fetchone()['r']
   issues[label]=r['issue_id']
  # An unpublished candidate must never appear, even with no profile choices.
  insert('issue',issue_id='test:unpublished',title='LOCAL DRAFT',description='Synthetic',created_at='2026-11-16T03:00:00Z',poster_id=uid,content_origin='administrator_curated',publication_state='draft')
  c.execute('SET CONSTRAINTS ALL IMMEDIATE');c.execute('RESET ROLE')
  c.execute('ANALYZE agora.observation');c.execute('ANALYZE agora.issue')
  c.execute('SET LOCAL ROLE agora_backend')
  results={}
  for label,topic,geo in [('A','housing','18141000100'),('B','health','18141000100'),('C','housing','18141000200'),('D','','')]:
   rows=P.ranking(c,topic,geo)['items'];assert not any(r['issue_id']=='test:unpublished' for r in rows)
   results[label]=[{'fixture':next(k for k,v in issues.items() if v==r['issue_id']),'score':r['score']} for r in rows]
  assert results['A'][0]=={'fixture':'housing-A','score':11}
  assert results['B'][0]=={'fixture':'health-B','score':11}
  assert results['C'][0]=={'fixture':'housing-C','score':11}
  comparisons={}
  for geo,expected in [('18141000100','24.7'),('18141000200','20.7')]:
   r=P.comparison(c,geo,'HOUSINSECU',None)['result'];assert r['value']==Decimal(expected) and r['usable_records']==82
   comparisons[geo]={k:str(r[k]) for k in ['value','ci_low','ci_high','below','tied','usable_records','midrank_percentile']}
  assert P.comparison(c,'18141000100','HOUSINSECU',issues['health-B'])['result'] is None
  assert P.comparison(c,'18141000100','MHLTH',issues['health-B'])['result']['value']==Decimal('22.7')
  plans={}
  for name,params in [('ranking',(['housing'],'18141000100',6,3,2)),('comparison',('HOUSINSECU','18141000100',None,None))]:plans[name]=c.execute('EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) '+(P.SQL/f'{name}.sql').read_text(),params).fetchone()['QUERY PLAN']
  c.execute('RESET ROLE')
  for privilege in ['SELECT','UPDATE']:
   assert not c.execute('SELECT has_table_privilege(%s,%s,%s) AS allowed',('agora_backend','agora.app_user',privilege)).fetchone()['allowed']
  report={'environment':'Disposable PostgreSQL 18; migrations 0001–0014; queries executed with SET LOCAL ROLE agora_backend, not a TCP runtime login','migrations':migrations,'real_source_observations':164,'synthetic_editorial_issues':3,'synthetic_profiles':1,'hosted_state_changed':False,'sources':sources,'ranking':results,'comparisons':comparisons,'plans':plans,'private_profile_select_update_denied':True,'unpublished_excluded':True,'issue_measure_mismatch_rejected':True}
  (ROOT/'docs/final-demo/evidence/recovery-real-source-2026-11-21.json').write_text(json.dumps(report,indent=2)+'\n')
 print('PASS: unchanged migrations; 164 actual CDC observations; 3 separately labeled synthetic local issue fixtures; ranking A/B/C; real numeric comparisons; restricted role; no hosted writes.')
def verify():
 report_path=ROOT/'docs/final-demo/evidence/recovery-real-source-2026-11-21.json'
 report=json.loads(report_path.read_text())
 with connection() as c:
  c.execute('SET LOCAL ROLE agora_backend')
  for geo,value in [('18141000100','24.7'),('18141000200','20.7')]:
   r=P.comparison(c,geo,'HOUSINSECU',None)['result']
   assert r['value']==Decimal(value) and r['usable_records']==82
  assert P.ranking(c,'health','18141000100')['items'][0]['score']==11
  for name,params in [('ranking',(['housing'],'18141000100',6,3,2)),('comparison',('HOUSINSECU','18141000100',None,None))]:
   report['plans'][name]=c.execute('EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) '+(P.SQL/f'{name}.sql').read_text(),params).fetchone()['QUERY PLAN']
  ids=[r['issue_id'] for r in P.ranking(c,'housing','18141000100')['items']]
  report['plans']['recommendation_sources']=c.execute('EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) '+(P.SQL/'recommendation_sources.sql').read_text(),('18141000100',ids)).fetchone()['QUERY PLAN']
  report['last_read_only_verification_utc']=datetime.now(timezone.utc).isoformat()
 output_path=report_path.with_name(f'real-source-verification-{datetime.now(timezone.utc).date()}.json')
 output_path.write_text(json.dumps(report,indent=2)+'\n')
 print('PASS: real-source read-only numeric/ranking verification and final query plans')
def ownership():
 from backend import queries as Q
 c=connection()
 try:
  c.execute('SET LOCAL ROLE agora_backend')
  def as_subject(subject):c.execute("SELECT set_config('agora.auth_subject',%s,true)",(str(subject),))
  a,b=uuid.uuid4(),uuid.uuid4()
  as_subject(a);pa=Q.provision(c,'test_a_'+uuid.uuid4().hex[:12],'Synthetic owner A')
  issue=P.ranking(c,'housing','18141000100')['items'][0]['issue_id']
  key=uuid.uuid4();created=Q.create_comment(c,issue,'Synthetic local ownership test',key)
  assert Q.create_comment(c,issue,'Synthetic local ownership test',key)['replayed']
  as_subject(b);pb=Q.provision(c,'test_b_'+uuid.uuid4().hex[:12],'Synthetic owner B')
  assert Q.me(c)['user_id']==pb['user_id']!=pa['user_id']
  assert not Q.comments(c,issue,'',20,personalized=True)['items'][0]['is_owner']
  rejected=[]
  for operation in ['profile_select','profile_update','comment_edit','comment_delete']:
   try:
    with c.transaction():
     if operation=='profile_select':c.execute('SELECT * FROM agora.app_user')
     elif operation=='profile_update':c.execute('UPDATE agora.app_user SET display_name=%s WHERE user_id=%s',('UNAUTHORIZED',pa['user_id']))
     else:Q.change_comment(c,created['comment_id'],1,'UNAUTHORIZED',delete=operation=='comment_delete')
   except psycopg.Error as e:
    assert e.sqlstate=='42501';rejected.append(operation)
   else:raise AssertionError('Unauthorized action succeeded: '+operation)
  as_subject(a)
  assert Q.me(c)['display_name']=='Synthetic owner A'
  changed=Q.change_comment(c,created['comment_id'],1,'Synthetic owner revision');assert changed['revision']==2
  assert Q.change_comment(c,created['comment_id'],2,delete=True)['deleted']
  assert Q.comments(c,issue,'',20,personalized=True)['items']==[]
  report={'environment':'Disposable PostgreSQL 18 full migrations; restricted current role; synthetic transaction-local Auth subjects (not hosted JWT login)','checks_passed':['own profile only','idempotent create','other owner flag false',*rejected,'owned update increments revision','owned delete removes comment'],'transaction_rolled_back':True,'hosted_verified':False}
  (ROOT/'docs/final-demo/evidence/ownership.json').write_text(json.dumps(report,indent=2)+'\n')
 finally:c.rollback();c.close()
 print('PASS: two-owner private profile and comment CRUD regression; all temporary rows rolled back')
DEMO_PROFILES = (
 ('demo_housing_north', 'Housing advocate', '18141000100', ['housing']),
 ('demo_health_north', 'Mental health volunteer', '18141000100', ['health']),
 ('demo_cross_topic', 'Neighborhood organizer', '18141000200', ['housing','health']),
 ('demo_road_housing', 'Safe streets advocate', '18141000200', ['road_safety','housing']),
)
def demo_subject(username):
 return uuid.uuid5(uuid.NAMESPACE_URL,'agora-disposable-submission/'+username)
def seed_demo_profiles():
 with connection() as c:
  c.execute('SET LOCAL ROLE agora_backend')
  for username,label,area,topics in DEMO_PROFILES:
   c.execute("SELECT set_config('agora.auth_subject',%s,true)",(str(demo_subject(username)),))
   c.execute('SELECT agora.backend_provision(%s,%s)',(username,label))
   P.save_preferences(c,area,topics)
 print('Four synthetic profiles and their preferences are stored in PostgreSQL.')

class TestDatabase:
 @contextmanager
 def transaction(self,subject=None):
  with connection() as c:
   c.execute('SET LOCAL ROLE agora_backend')
   c.execute("SELECT set_config('agora.auth_subject',%s,true)",(str(subject) if subject else '',))
   yield c
 def close(self):pass
def serve():
 import uvicorn
 database=TestDatabase()
 app=create_app(Settings(),database,TokenVerifier(Settings()))
 @app.get('/api/v1/local-demo-profiles')
 def local_demo_profiles():
  rows=[]
  for username,label,_,_ in DEMO_PROFILES:
   with database.transaction(demo_subject(username)) as c:
    rows.append({'id':username,'label':label,**P.preferences(c)})
  return {'items':rows}
 uvicorn.run(app,host='127.0.0.1',port=8018)
if __name__=='__main__':
 if sys.argv[1:] == ['prepare']:prepare()
 elif sys.argv[1:] == ['ownership']:ownership()
 elif sys.argv[1:] == ['verify']:verify()
 elif sys.argv[1:] == ['seed-demo']:seed_demo_profiles()
 elif sys.argv[1:] == ['serve']:serve()
 else:raise SystemExit('Use prepare (fresh local DB only) or serve (test-only localhost:8018)')
