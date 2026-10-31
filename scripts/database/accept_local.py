"""Actual isolated PostgreSQL acceptance, rollback-only fixtures, measurements and CLI checks."""
from contextlib import contextmanager
from datetime import datetime,timezone
from decimal import Decimal
import hashlib,json,subprocess,sys,time,unittest,uuid
from pathlib import Path
import psycopg
from psycopg import sql
from common import ROOT,DB,DATA,SOCKET,PORT,PHYSICAL,connect,typed,normalized
from load import load,load_transaction,read_projection,verify_content,CIVIC
BUNDLE=ROOT/'data/curated/stage3-v1';OUT=ROOT/'docs/implementation'
@contextmanager
def tx(role='agora_owner'):
 c=connect()
 try:
  c.execute(sql.SQL('SET LOCAL ROLE {}').format(sql.Identifier(role)));yield c
 finally:c.rollback();c.close()
def insert(c,table,row):
 keys=sorted(row)
 c.execute(sql.SQL('INSERT INTO agora.{} ({}) VALUES ({})').format(sql.Identifier(PHYSICAL.get(table,table)),sql.SQL(',').join(sql.Identifier('geometry_wkb' if k=='geometry_wkb_hex' else k) for k in keys),sql.SQL(',').join(sql.Placeholder() for _ in keys)),tuple(typed(k,row[k]) for k in keys))
def fixture_id():return 'fixture:'+uuid.uuid4().hex

def setup_and_load():
 attempts=[];log=OUT/'load_attempts.json'
 if log.exists():attempts=json.loads(log.read_text())
 with tx() as c:empty=c.execute('SELECT count(*) FROM agora_meta.import_release').fetchone()[0]==0
 if empty:
  try:load(BUNDLE,inject_failure=True)
  except RuntimeError as e:
   if 'Deliberate test-only' not in str(e):raise
   with tx() as c:
    assert c.execute('SELECT count(*) FROM agora.source_record').fetchone()[0]==0
    assert c.execute('SELECT count(*) FROM agora.dataset').fetchone()[0]==0
    assert c.execute('SELECT count(*) FROM agora_meta.import_release').fetchone()[0]==0
   attempts.append({'phase':'injected_failure_after_source_record_COPY','result':'transaction_rolled_back_no_publication'})
   log.write_text(json.dumps(attempts,indent=2)+'\n');print('Full-load failure probe: rolled back all COPY rows and release metadata',flush=True)
  else:raise AssertionError('Failure injection did not fire')
 start=time.monotonic()
 try:result=load(BUNDLE)
 except Exception as e:
  message=getattr(getattr(e,'diag',None),'message_primary',None) or str(e).splitlines()[0]
  attempts.append({'phase':'real_load','result':'failed','error_type':type(e).__name__,'message':message})
  log.write_text(json.dumps(attempts,indent=2)+'\n');raise
 result['elapsed_seconds']=round(time.monotonic()-start,3)
 attempts.append({'phase':'real_load','result':result['result'],'elapsed_seconds':result['elapsed_seconds']});log.write_text(json.dumps(attempts,indent=2)+'\n')
 (OUT/'load_results.json').write_text(json.dumps(result,indent=2,sort_keys=True)+'\n')
 print('Real load: '+result['result'],flush=True)
 return result

class PostgreSQLTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.manifest,cls.data=read_projection(BUNDLE);cls.digest=hashlib.sha256((BUNDLE/'manifest.json').read_bytes()).hexdigest()
  cls.cdc=next(r for r in cls.data['observation_series'] if r['indicator_id']=='cdc:2025:DIABETES')
 def test_all_projection_fields_and_24_relation_counts_match_database(self):
  with tx() as c:self.assertEqual(verify_content(c,self.data,require_clean_civic=True),self.manifest['relation_counts'])
 def test_candidate_keys_and_foreign_keys_have_no_duplicates_or_orphans(self):
  schema=json.loads((ROOT/'docs/review/model/relational_schema.json').read_text())
  with tx() as c:
   for r in schema['relation_specs']:
    n=r['relation']
    if n not in self.data:continue
    table=PHYSICAL.get(n,n)
    for key in r['candidate_keys']:
     query=sql.SQL('SELECT EXISTS(SELECT FROM agora.{} GROUP BY {} HAVING count(*)>1)').format(sql.Identifier(table),sql.SQL(',').join(map(sql.Identifier,key)))
     self.assertFalse(c.execute(query).fetchone()[0],(n,key))
    for f in r['foreign_keys']:
     a=f['attributes'][0];target=PHYSICAL.get(f['target_relation'],f['target_relation']);b=f['target_attributes'][0]
     query=sql.SQL('SELECT count(*) FROM agora.{} s WHERE s.{} IS NOT NULL AND NOT EXISTS(SELECT FROM agora.{} t WHERE t.{}=s.{})').format(sql.Identifier(table),sql.Identifier(a),sql.Identifier(target),sql.Identifier(b),sql.Identifier(a))
     self.assertEqual(c.execute(query).fetchone()[0],0,(n,a))
 def test_subtype_total_disjoint_coverage(self):
  with tx() as c:
   count=c.execute("SELECT count(*) FROM agora.evidence e LEFT JOIN agora.observation o USING(evidence_id) LEFT JOIN agora.crash_record r USING(evidence_id) WHERE (o.evidence_id IS NOT NULL)::int+(r.evidence_id IS NOT NULL)::int<>1 OR (e.evidence_kind='observation') IS DISTINCT FROM (o.evidence_id IS NOT NULL)").fetchone()[0]
   self.assertEqual(count,0)
 def test_orphan_evidence_rejected_at_transaction_constraint_boundary(self):
  with tx() as c:
   with self.assertRaises(psycopg.errors.CheckViolation):
    c.execute('INSERT INTO agora.evidence VALUES(%s,%s)',(fixture_id(),'observation'));c.execute('SET CONSTRAINTS ALL IMMEDIATE')
 def test_wrong_source_capture_rejected(self):
  row=dict(self.data['observation'][0]);row.update(evidence_id=fixture_id(),series_id=self.cdc['series_id'],geography_id='geo:2020:tract:18089990000',quality_status='exact',value='1',censor_threshold=None,moe=None,moe_status='not_provided',ci_low='0',ci_high='2')
  # The first ACS record is a real accepted row from the wrong capture.
  row['source_record_id']=next(r['source_record_id'] for r in self.data['observation'] if any(s['series_id']==r['series_id'] and s['estimate_type']=='acs5_estimate' for s in self.data['observation_series']))
  with tx() as c:
   with self.assertRaisesRegex(psycopg.errors.CheckViolation,'capture mismatch'):
    c.execute('INSERT INTO agora.evidence VALUES(%s,%s)',(row['evidence_id'],'observation'));insert(c,'observation',row);c.execute('SET CONSTRAINTS ALL IMMEDIATE')
 def test_empty_anchor_identity_rejected(self):
  with tx() as c:
   with self.assertRaises(psycopg.errors.CheckViolation):c.execute("INSERT INTO agora.dataset VALUES('', 'fixture', 'fixture', 'fixture')")
 def test_unknown_time_token_99_is_not_accepted_as_ordinary_hour(self):
  row=dict(self.data['crash_record'][0],evidence_id=fixture_id(),hour=99)
  with tx() as c:
   with self.assertRaises(psycopg.errors.CheckViolation):
    c.execute('INSERT INTO agora.evidence VALUES(%s,%s)',(row['evidence_id'],'crash_record'));insert(c,'crash_record',row)
 def test_wrong_series_type_and_period_rejected(self):
  row=dict(self.cdc,series_id=fixture_id(),estimate_type='acs5_estimate')
  with tx() as c:
   with self.assertRaises(psycopg.errors.CheckViolation):insert(c,'observation_series',row);c.execute('SET CONSTRAINTS ALL IMMEDIATE')
 def test_duplicate_candidate_key_rejected(self):
  row=dict(self.data['observation'][0],evidence_id=fixture_id())
  with tx() as c:
   with self.assertRaises(psycopg.errors.UniqueViolation):
    c.execute('INSERT INTO agora.evidence VALUES(%s,%s)',(row['evidence_id'],'observation'));insert(c,'observation',row)
 def test_missing_fk_rejected(self):
  with tx() as c:
   with self.assertRaises(psycopg.errors.ForeignKeyViolation):
    c.execute('INSERT INTO agora.source_asset SELECT %s,%s,asset_name,byte_count,format,%s,role,sha256,url FROM agora.source_asset LIMIT 1',(fixture_id(),'missing:capture',fixture_id()))
 def test_semantic_source_key_duplicate_with_different_whitespace_rejected(self):
  row=dict(self.data['source_record'][0]);row.update(record_id=fixture_id(),row_ordinal=2000011,source_key=json.dumps(json.loads(row['source_key']),indent=2))
  with tx() as c:
   with self.assertRaises(psycopg.errors.UniqueViolation):insert(c,'source_record',row)
 def test_numeric_identifier_token_in_source_key_rejected(self):
  row=dict(self.data['source_record'][0]);row.update(record_id=fixture_id(),row_ordinal=2000012,source_key='{"fixture_number":123}')
  with tx() as c:
   with self.assertRaises(psycopg.errors.CheckViolation):insert(c,'source_record',row)
 def test_missing_censored_zero_and_uncertainty_preserved(self):
  with tx() as c:
   statuses=dict(c.execute('SELECT quality_status,count(*) FROM agora.observation GROUP BY quality_status'))
   self.assertEqual(statuses,{'exact':33738,'unavailable':113,'top_coded':2,'bottom_coded':1})
   self.assertEqual(c.execute("SELECT count(*) FROM agora.observation WHERE quality_status<>'exact' AND value IS NOT NULL").fetchone()[0],0)
   self.assertGreater(c.execute('SELECT count(*) FROM agora.observation WHERE value=0').fetchone()[0],0)
   self.assertEqual(c.execute("SELECT count(*) FROM agora.observation o JOIN agora.observation_series s USING(series_id) WHERE s.method_id='cdc_simulation_95' AND o.ci_low IS NOT NULL AND o.ci_high IS NOT NULL").fetchone()[0],10110)
 def test_censored_numeric_value_and_overprecision_rejected(self):
  with tx() as c:
   with self.assertRaises(psycopg.errors.CheckViolation):c.execute('SELECT %s::agora.exact_number',(Decimal('0.1234567891'),))
  row=dict(self.data['observation'][0],evidence_id=fixture_id(),value='100')
  with tx() as c:
   with self.assertRaises(psycopg.errors.CheckViolation):
    c.execute('INSERT INTO agora.evidence VALUES(%s,%s)',(row['evidence_id'],'observation'));insert(c,'observation',row)
 def test_nonfinite_numbers_rejected(self):
  for value in ('NaN','Infinity','-Infinity'):
   with self.subTest(value=value),tx() as c:
    with self.assertRaises(psycopg.errors.CheckViolation):c.execute('SELECT %s::agora.exact_number',(value,))
 def test_crash_counts_unknown_time_and_date_types(self):
  with tx() as c:
   self.assertEqual(c.execute('SELECT count(*),sum(fatalities),count(*) FILTER(WHERE hour IS NULL AND minute IS NULL) FROM agora.crash_record').fetchone(),(848,904,1))
   self.assertEqual(c.execute("SELECT count(*) FROM agora.crash_record WHERE county_geography_id='geo:2020:county:18141'").fetchone()[0],28)
   self.assertEqual(c.execute("SELECT data_type FROM information_schema.columns WHERE table_schema='agora' AND table_name='crash_record' AND column_name='occurred_on'").fetchone()[0],'date')
 def test_invalid_crash_year_identity_rejected(self):
  row=dict(self.data['crash_record'][0],evidence_id=fixture_id(),st_case='189999',source_record_id=fixture_id())
  asset=next(r['asset_id'] for r in self.data['source_record'] if r['record_id']==self.data['crash_record'][0]['source_record_id'])
  with tx() as c:
   with self.assertRaisesRegex(psycopg.errors.CheckViolation,'identity/year'):
    c.execute('INSERT INTO agora.source_record VALUES(%s,%s,%s,NULL,%s,%s)',(row['source_record_id'],asset,'accepted',1000001,json.dumps({'YEAR':'2022','ST_CASE':'189999','member':'fixture:accident.csv'})))
    c.execute('INSERT INTO agora.evidence VALUES(%s,%s)',(row['evidence_id'],'crash_record'));insert(c,'crash_record',row);c.execute('SET CONSTRAINTS ALL IMMEDIATE')
 def test_matching_but_wrong_fars_year_cannot_enter_2023_slice(self):
  row=dict(self.data['crash_record'][0],evidence_id=fixture_id(),st_case='189999',source_record_id=fixture_id(),occurred_on='2022-10-06')
  asset=next(r['asset_id'] for r in self.data['source_record'] if r['record_id']==self.data['crash_record'][0]['source_record_id'])
  with tx() as c:
   with self.assertRaises(psycopg.errors.CheckViolation):
    c.execute('INSERT INTO agora.source_record VALUES(%s,%s,%s,NULL,%s,%s)',(row['source_record_id'],asset,'accepted',1000002,json.dumps({'YEAR':'2022','ST_CASE':'189999','member':'fixture:accident.csv'})))
    c.execute('INSERT INTO agora.evidence VALUES(%s,%s)',(row['evidence_id'],'crash_record'));insert(c,'crash_record',row);c.execute('SET CONSTRAINTS ALL IMMEDIATE')
 def test_boundary_bytes_crs_and_gis_validity(self):
  from shapely import from_wkb
  with tx() as c:
   values=c.execute('SELECT b.geometry_wkb,v.declared_crs FROM agora.geography_boundary b JOIN agora.dataset_version v USING(version_id)').fetchall()
   self.assertEqual(len(values),1696)
   self.assertTrue(all(crs=='EPSG:4269' and from_wkb(bytes(blob)).is_valid and not from_wkb(bytes(blob)).is_empty for blob,crs in values))
 def test_reader_cannot_select_base_or_write_imports_and_civic_tables(self):
  statements=['SELECT * FROM agora.observation LIMIT 1','UPDATE agora.observation SET value=value','DELETE FROM agora.evidence','INSERT INTO agora.dataset VALUES(\'fixture\',\'fixture\',\'fixture\',\'fixture\')','TRUNCATE agora.crash_record','SELECT * FROM agora.app_user']
  for statement in statements:
   with self.subTest(statement=statement),tx('agora_reader') as c:
    with self.assertRaises(psycopg.errors.InsufficientPrivilege):c.execute(statement)
 def test_loader_cannot_modify_published_imports_or_insert_profiles(self):
  for statement in ['UPDATE agora.dataset SET publisher=publisher','DELETE FROM agora.source_record',"INSERT INTO agora.app_user(user_id) VALUES('00000000-0000-0000-0000-000000000001')"]:
   with self.subTest(statement=statement),tx('agora_loader') as c:
    with self.assertRaises(psycopg.errors.InsufficientPrivilege):c.execute(statement)
 def test_import_immutable_even_for_owner_normal_dml(self):
  with tx() as c:
   with self.assertRaises(psycopg.errors.CheckViolation):c.execute('UPDATE agora.dataset SET publisher=publisher')
 def test_map_comparison_and_aggregation_stay_disabled(self):
  for operation in ('display','compare','aggregate'):
   with self.subTest(operation=operation),tx('agora_reader') as c:
    with self.assertRaises(psycopg.errors.FeatureNotSupported):c.execute('SELECT agora.geographic_operation(%s,%s)',(operation,'0'*64))
 def test_identical_rerun_verifies_all_existing_content(self):
  self.assertEqual(load(BUNDLE)['result'],'identical_rerun_verified')
 def test_conflicting_manifest_fails_without_overwrite(self):
  with tx() as c:
   c.execute('UPDATE agora_meta.import_release SET manifest_sha256=%s WHERE projection_id=%s',('0'*64,self.manifest['projection_id']))
   with self.assertRaisesRegex(ValueError,'Conflicting projection'):load_transaction(c,self.manifest,self.data,self.digest)
  self.assertEqual(load(BUNDLE)['result'],'identical_rerun_verified')
 def test_conflicting_database_content_detected_without_repair(self):
  # Privileged corruption simulation is transaction-local; DDL/data are rolled back.
  with tx() as c:
   c.execute('ALTER TABLE agora.dataset DISABLE TRIGGER immutable_import')
   c.execute("UPDATE agora.dataset SET publisher='fixture:corrupted' WHERE dataset_id='acs'")
   with self.assertRaisesRegex(ValueError,'content differs'):load_transaction(c,self.manifest,self.data,self.digest)
  self.assertEqual(load(BUNDLE)['result'],'identical_rerun_verified')
 def test_partial_copy_failure_rolls_back_fixture_rows(self):
  marker=fixture_id();asset=self.data['source_asset'][0]['asset_id']
  with tx() as c:
   with self.assertRaises(psycopg.errors.UniqueViolation):
    with c.cursor().copy('COPY agora.source_record(record_id,asset_id,disposition,reason,row_ordinal,source_key) FROM STDIN') as copy:
     copy.write_row((marker,asset,'accepted',None,2000001,'{"fixture":"one"}'))
     copy.write_row((marker,asset,'accepted',None,2000002,'{"fixture":"two"}'))
  with tx() as c:self.assertEqual(c.execute('SELECT count(*) FROM agora.source_record WHERE record_id=%s',(marker,)).fetchone()[0],0)
 def test_portable_profile_partial_keys_and_no_fake_managed_auth(self):
  with tx() as c:
   self.assertIsNone(c.execute("SELECT to_regclass('auth.users')").fetchone()[0])
   subject=uuid.uuid4();user=uuid.uuid4();username='fixture_'+uuid.uuid4().hex[:12]
   statement="INSERT INTO agora.app_user(user_id,auth_subject,username,display_name,account_state,map_visibility,joined_on) VALUES(%s,%s,%s,'TEST ONLY','active','hidden',now())"
   c.execute(statement,(user,subject,username))
   with self.assertRaises(psycopg.errors.UniqueViolation):c.execute(statement,(uuid.uuid4(),subject,username+'x'))
 def test_invalid_publication_and_missing_local_scope_rejected(self):
  with tx() as c:
   with self.assertRaises(psycopg.errors.CheckViolation):c.execute("INSERT INTO agora.issue(issue_id,title,description,created_at,poster_id,content_origin,publication_state) VALUES('fixture:issue','test','test',now(),%s,'user_authored','published')",(uuid.uuid4(),))
  with tx() as c:
   uid=uuid.uuid4()
   c.execute("INSERT INTO agora.app_user(user_id,auth_subject,username,display_name,account_state,map_visibility,joined_on) VALUES(%s,%s,%s,'TEST ONLY','active','hidden',now())",(uid,uuid.uuid4(),'fixture_'+uuid.uuid4().hex[:12]))
   c.execute("INSERT INTO agora.issue VALUES('fixture:issue','test','test',now(),%s,'user_authored','draft',NULL,NULL)",(uid,))
   c.execute("INSERT INTO agora.local_issue VALUES('fixture:issue','open',NULL,NULL)")
   with self.assertRaisesRegex(psycopg.errors.CheckViolation,'explicit reporting'):c.execute('SET CONSTRAINTS ALL IMMEDIATE')
 def test_cli_functions_parameterized_bounded_and_no_fanout(self):
  with tx('agora_reader') as c:
   self.assertEqual(len(c.execute('SELECT * FROM agora.read_evidence(%s,%s,%s)',('18141','DIABETES',10000)).fetchall()),82)
   self.assertEqual(c.execute('SELECT * FROM agora.read_evidence(%s,%s,%s)',("18141'; DROP TABLE agora.dataset; --",'DIABETES',5)).fetchall(),[])
   result=c.execute('SELECT * FROM agora.county_fars(%s)',('18141',)).fetchone();self.assertEqual(result[3],28)
   fact=c.execute('SELECT evidence_id FROM agora.read_evidence(%s,%s,%s)',('18141000100','DIABETES',1)).fetchone()[0]
   self.assertEqual(len(c.execute('SELECT * FROM agora.trace_fact(%s)',(fact,)).fetchall()),1)
 def test_roles_are_not_superuser_and_have_no_owner_membership(self):
  with tx() as c:
   roles=c.execute("SELECT rolname,rolsuper,rolcreaterole,rolcreatedb,rolcanlogin,rolbypassrls FROM pg_roles WHERE rolname IN('agora_owner','agora_loader','agora_reader')").fetchall()
   self.assertEqual(len(roles),3);self.assertTrue(all(not any(row[1:]) for row in roles))
   self.assertFalse(c.execute("SELECT pg_has_role('agora_reader','agora_owner','MEMBER')").fetchone()[0])

class Results(unittest.TextTestResult):
 def __init__(self,*args,**kwargs):super().__init__(*args,**kwargs);self.records=[]
 def startTest(self,test):super().startTest(test);self.records.append({'name':test.id(),'result':'started'})
 def addSuccess(self,test):super().addSuccess(test);self.records[-1]['result']='passed'
 def addFailure(self,test,err):super().addFailure(test,err);self.records[-1]['result']='failed'
 def addError(self,test,err):super().addError(test,err);self.records[-1]['result']='error'

def measure():
 with connect(autocommit=True) as c:
  c.execute('VACUUM (ANALYZE)')
  environment=c.execute("SELECT version(),current_database(),current_setting('data_directory'),current_setting('port'),current_setting('listen_addresses'),current_setting('timezone')").fetchone()
 with tx() as c:
  sizes=c.execute("SELECT c.relname,pg_relation_size(c.oid),pg_indexes_size(c.oid),CASE WHEN c.reltoastrelid<>0 THEN pg_total_relation_size(c.reltoastrelid) ELSE 0 END,pg_total_relation_size(c.oid) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='agora' AND c.relkind='r' ORDER BY c.relname").fetchall()
  queries={
  'bounded_evidence':("SELECT o.evidence_id,o.value,o.quality_status,i.unit,p.start_date,p.end_date,o.moe,o.ci_low,o.ci_high FROM agora.observation o JOIN agora.observation_series s USING(series_id) JOIN agora.indicator i USING(indicator_id) JOIN agora.period p USING(period_id) WHERE o.geography_id=%s AND i.indicator_id=%s LIMIT 20",('geo:2020:tract:18141000100','cdc:2025:DIABETES')),
  'county_fars':('SELECT version_id,count(*),sum(fatalities) FROM agora.crash_record WHERE county_geography_id=%s GROUP BY version_id',('geo:2020:county:18141',))}
  plans={name:{'query':q,'parameters':params,'explain':c.execute('EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) '+q,params).fetchone()[0]} for name,(q,params) in queries.items()}
  counts=verify_content(c,read_projection(BUNDLE)[1],require_clean_civic=True)
  conservative=c.execute("SELECT (SELECT count(*) FROM agora.observation WHERE quality_status='exact')+(SELECT count(*) FROM agora.geography)+(SELECT count(*) FROM agora.geography_boundary)+(SELECT count(*) FROM agora.indicator)+(SELECT count(*) FROM agora.crash_record)").fetchone()[0]
 payload={'environment':dict(zip(('version','database','data_directory','port','listen_addresses','timezone'),environment)),
 'table_sizes':[dict(zip(('table','heap_bytes','index_bytes','toast_total_bytes','total_bytes'),r)) for r in sizes],
 'conservative_substantive_total_from_SQL':conservative,'agora_total_bytes':sum(r[-1] for r in sizes),'plans':plans,'final_counts':counts,
 'no_fixture_rows_published':all(counts[n]==0 for n in CIVIC)}
 (OUT/'measurements.json').write_text(json.dumps(payload,indent=2,sort_keys=True)+'\n')
 return payload

def cli_checks():
 cmds=[['evidence','--geography','18141000100','--indicator','DIABETES','--limit','1'],['fars','--county','18141']]
 outputs=[]
 for args in cmds:
  p=subprocess.run([sys.executable,str(ROOT/'scripts/database/read.py'),*args],cwd=ROOT,capture_output=True,text=True,check=True)
  outputs.append({'arguments':args,'rows':json.loads(p.stdout)})
 fact=outputs[0]['rows'][0]['evidence_id'];args=['trace',fact]
 p=subprocess.run([sys.executable,str(ROOT/'scripts/database/read.py'),*args],cwd=ROOT,capture_output=True,text=True,check=True);outputs.append({'arguments':args,'rows':json.loads(p.stdout)})
 (OUT/'read_tool_examples.json').write_text(json.dumps(outputs,indent=2,sort_keys=True)+'\n')

if __name__=='__main__':
 OUT.mkdir(parents=True,exist_ok=True);setup_and_load()
 result=unittest.TextTestRunner(verbosity=2,resultclass=Results).run(unittest.defaultTestLoader.loadTestsFromTestCase(PostgreSQLTests))
 report={'database':DB,'tests_run':result.testsRun,'passed':result.testsRun-len(result.failures)-len(result.errors),'failures':len(result.failures),'errors':len(result.errors),'tests':result.records,'fixtures':'all transactions rolled back; no real identity/content setup','boundary':'Actual dedicated PostgreSQL tests, not Auth/endpoints/Supabase permission tests'}
 (OUT/'database_test_results.json').write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
 if not result.wasSuccessful():raise SystemExit(1)
 measurement=measure();cli_checks();print(json.dumps({'tests_passed':report['passed'],'source_tables_bytes':measurement['agora_total_bytes'],'final_profile_content_approval_rows':0}))
