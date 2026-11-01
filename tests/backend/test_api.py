"""ASGI HTTP + actual restricted PostgreSQL login; signed Auth fixtures only.

Temporarily committed synthetic civic rows are needed for independent API-login
transactions. Every fixture is tracked and removed in tearDownClass. No genuine
identity, managed user or source fact is created/altered. No network key server.
"""
import sys,json,uuid,time,tempfile,os,unittest,hashlib,copy
from pathlib import Path
from datetime import datetime,timezone
from contextlib import contextmanager
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT));sys.path.insert(0,str(ROOT/'scripts/database'))
import jwt,httpx,psycopg
from cryptography.hazmat.primitives.asymmetric import ec,rsa
from fastapi.testclient import TestClient
from backend.config import Settings
from backend.db import Database
from backend.auth import TokenVerifier,AuthError
from backend.app import create_app
from backend import queries as Q
from common import connect as operator_connect
from load import read_projection,verify_content,CIVIC
from accept_local import Results
from support import FakeClock
OUT=ROOT/'docs/implementation'

@contextmanager
def owner():
 with operator_connect() as c:
  c.execute('SET LOCAL ROLE agora_owner');yield c

class BackendTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.prefix='test-backend:'+uuid.uuid4().hex+':'
  cls.subjects=set();cls.ids=[];cls.key=ec.generate_private_key(ec.SECP256R1());cls.kid='fixture-key-1'
  cls.origin='https://fixture-agora.supabase.co';cls.fetches=[];cls.jwks_failure=False
  cls.public=json.loads(jwt.algorithms.ECAlgorithm.to_jwk(cls.key.public_key()));cls.public.update(kid=cls.kid,alg='ES256',use='sig')
  def transport(request):
   cls.fetches.append(str(request.url));return httpx.Response(503 if cls.jwks_failure else 200,json={'keys':[cls.public]})
  cls.clock=FakeClock()
  cls.settings=Settings(ROOT/'.local/backend-runtime.json',cls.origin,pool_size=1)
  cls.db=Database(cls.settings);cls.verifier=TokenVerifier(cls.settings,httpx.Client(transport=httpx.MockTransport(transport),follow_redirects=False),clock=cls.clock)
  cls.client=TestClient(create_app(cls.settings,cls.db,cls.verifier))
  with owner() as c:
   cls.baseline=verify_content(c,read_projection(ROOT/'data/curated/stage3-v1')[1],require_clean_civic=True)
   cls.s1=cls.new_subject();cls.s2=cls.new_subject();cls.suspended=cls.new_subject();cls.unmapped=cls.new_subject()
   cls.u1=uuid.uuid4();cls.u2=uuid.uuid4();cls.us=uuid.uuid4()
   for uid,subject,state in [(cls.u1,cls.s1,'active'),(cls.u2,cls.s2,'active'),(cls.us,cls.suspended,'suspended')]:
    cls.ids.append(uid)
    c.execute("INSERT INTO agora.app_user(user_id,auth_subject,username,display_name,account_state,map_visibility,joined_on) VALUES(%s,%s,%s,'SYNTHETIC BACKEND TEST ONLY',%s,'hidden',now())",(uid,subject,'test_b_'+uuid.uuid4().hex[:14],state))
   c.execute('INSERT INTO agora.admin VALUES(%s,true)',(cls.u1,));cls.issue=cls.prefix+'issue';cls.category=cls.prefix+'category'
   c.execute("INSERT INTO agora.category VALUES(%s,%s,'SYNTHETIC TEST ONLY')",(cls.category,cls.category))
   for suffix,state in [('issue','pending_review'),('draft','draft'),('archived','archived')]:
    c.execute("INSERT INTO agora.issue VALUES(%s,'SYNTHETIC BACKEND TEST ONLY','Not genuine civic content',now(),%s,'user_authored',%s,NULL,NULL)",(cls.prefix+suffix,cls.u1,state))
   c.execute('INSERT INTO agora.belongs_to VALUES(%s,%s)',(cls.issue,cls.category))
   c.execute("INSERT INTO agora.local_issue VALUES(%s,'open',NULL,NULL)",(cls.issue,))
   c.execute("INSERT INTO agora.local_issue_geography VALUES(%s,'geo:2020:county:18141',%s,NULL,'SYNTHETIC TEST ONLY',now())",(cls.issue,cls.u1))
   fact=c.execute('SELECT evidence_id FROM agora.observation ORDER BY evidence_id LIMIT 1').fetchone()[0]
   c.execute("INSERT INTO agora.issue_evidence VALUES(%s,%s,%s,'SYNTHETIC TEST ONLY',now())",(cls.issue,fact,cls.u1))
   c.execute("UPDATE agora.issue SET publication_state='published',publisher_id=%s,published_at=now() WHERE issue_id=%s",(cls.u1,cls.issue))
   cls.hidden=cls.prefix+'hidden'
   c.execute("INSERT INTO agora.comment(comment_id,issue_id,author_id,body,created_at,visibility_state) VALUES(%s,%s,%s,'SYNTHETIC hidden',now(),'hidden')",(cls.hidden,cls.issue,cls.u1))
 @classmethod
 def new_subject(cls):
  s=uuid.uuid4();cls.subjects.add(s);return s
 @classmethod
 def token(cls,subject=None,**overrides):
  claims={'iss':cls.origin+'/auth/v1','aud':'authenticated','exp':int(time.time())+300,'iat':int(time.time())-1,'sub':str(subject or cls.s1),'role':'authenticated'};claims.update(overrides)
  return jwt.encode(claims,cls.key,algorithm='ES256',headers={'kid':cls.kid})
 def auth(self,subject=None,**claims):return {'Authorization':'Bearer '+self.token(subject,**claims)}
 def create(self,body='SYNTHETIC TEST ONLY',subject=None,key=None,issue=None):
  return self.client.post('/api/v1/issues/'+(issue or self.issue)+'/comments',json={'body':body},headers={**self.auth(subject),'Idempotency-Key':str(key or uuid.uuid4())})
 def test_repeated_pool_checkouts_survive_discard_without_stale_prepared_statements(self):
  # Real connections, no fixture writes. Exceeds psycopg's default auto-prepare
  # threshold repeatedly so DISCARD ALL cannot leave a stale client cache.
  for n in range(30):
   with self.db.transaction() as c:
    self.assertIsNone(c.prepare_threshold)
    if n%2:Q.issues(c,'','',None,None,20)
    else:Q.evidence(c,'','18141','HOUSINSECU',20)
 def test_actual_tcp_login_and_role_flags(self):
  with self.db.transaction() as c:
   r=c.execute('SELECT session_user,current_user,inet_server_addr()::text AS host').fetchone();self.assertEqual(r['session_user'],'agora_backend');self.assertEqual(r['current_user'],'agora_backend');self.assertTrue(r['host'].startswith('127.0.0.1'))
   r=c.execute("SELECT rolsuper,rolcreatedb,rolcreaterole,rolbypassrls,rolinherit,rolconnlimit FROM pg_roles WHERE rolname=current_user").fetchone();self.assertFalse(any(list(r.values())[:-1]));self.assertEqual(r['rolconnlimit'],6)
 def test_health_readiness_do_not_disclose_target(self):
  self.assertEqual(self.client.get('/api/v1/health').json(),{'status':'ok'})
  r=self.client.get('/api/v1/ready');self.assertEqual(r.status_code,200);self.assertNotIn('postgres',r.text.lower());self.assertNotIn('55437',r.text)
 def test_indicators_and_geography_pagination(self):
  r=self.client.get('/api/v1/indicators?limit=3').json();self.assertEqual(len(r['items']),3)
  next_page=self.client.get('/api/v1/indicators',params={'limit':3,'after':r['next']}).json();self.assertGreater(next_page['items'][0]['indicator_id'],r['next'])
  g=self.client.get('/api/v1/geographies',params={'kind':'tract','parent':'geo:2020:county:18141','limit':100}).json();self.assertEqual(len(g['items']),82)
 def test_evidence_values_uncertainty_provenance_and_no_float_rounding(self):
  r=self.client.get('/api/v1/evidence',params={'geography':'18141000100','indicator':'DIABETES'});self.assertEqual(r.status_code,200)
  row=r.json()['items'][0];self.assertEqual(row['unit'],'percent');self.assertEqual(row['confidence_level'],'0.95');self.assertIsInstance(row['value'],str);self.assertIsNotNone(row['ci_low'])
  p=self.client.get('/api/v1/evidence/'+row['evidence_id']+'/provenance');self.assertEqual(p.status_code,200);self.assertTrue(p.json()['source_url'].startswith('https://'));self.assertIn('source_key',p.json());self.assertNotIn('raw_path',p.text)
 def test_fars_count_without_fanout(self):
  r=self.client.get('/api/v1/fars?county=18141').json()['items'];self.assertEqual(len(r),1);self.assertEqual(r[0]['crashes'],28)
 def test_public_issue_visibility_and_citation_search(self):
  r=self.client.get('/api/v1/issues',params={'category':self.category,'geography':'18141'});self.assertEqual(r.status_code,200);self.assertEqual([v['issue_id'] for v in r.json()['items']],[self.issue])
  d=self.client.get('/api/v1/issues/'+self.issue).json();self.assertEqual(len(d['citations']),1)
  for suffix in ['draft','archived']:self.assertEqual(self.client.get('/api/v1/issues/'+self.prefix+suffix).status_code,404)
 def test_hidden_comments_and_private_profile_fields_not_public(self):
  r=self.client.get('/api/v1/issues/'+self.issue+'/comments');self.assertEqual(r.status_code,200)
  self.assertNotIn(self.hidden,r.text)
  for forbidden in ['auth_subject','bio','username','latitude','account_state']:self.assertNotIn(forbidden,r.text)
 def test_root_comment_create_edit_delete_ownership_and_preconditions(self):
  r=self.create();self.assertEqual(r.status_code,201,r.text);v=r.json();id=v['comment_id'];self.assertEqual(v['revision'],1)
  r=self.client.patch('/api/v1/comments/'+id,json={'body':'SYNTHETIC corrected'},headers={**self.auth(),'If-Match':'"1"'});self.assertEqual(r.status_code,200,r.text);self.assertEqual(r.json()['revision'],2)
  r=self.client.delete('/api/v1/comments/'+id,headers={**self.auth(),'If-Match':'"2"'});self.assertEqual(r.status_code,200,r.text)
  self.assertNotIn(id,self.client.get('/api/v1/issues/'+self.issue+'/comments?limit=100').text)
 def test_other_owner_cannot_edit_or_delete(self):
  r=self.create();self.assertEqual(r.status_code,201,r.text);id=r.json()['comment_id']
  for method in ('patch','delete'):
   args={'headers':{**self.auth(self.s2),'If-Match':'"1"'}}
   if method=='patch':args['json']={'body':'SYNTHETIC forged edit'}
   self.assertEqual(getattr(self.client,method)('/api/v1/comments/'+id,**args).status_code,403)
 def test_forged_owner_admin_publication_and_moderation_fields_rejected(self):
  for field in ['user_id','author_id','publisher_id','published_at','visibility_state','created_at','role_active','revision']:
   r=self.client.post('/api/v1/issues/'+self.issue+'/comments',json={'body':'SYNTHETIC',field:str(self.u2)},headers={**self.auth(),'Idempotency-Key':str(uuid.uuid4())});self.assertEqual(r.status_code,422,(field,r.text))
 def test_idempotency_replay_mismatch_and_deleted_reservation(self):
  key=uuid.uuid4();a=self.create(key=key);b=self.create(key=key);self.assertEqual(a.status_code,201,a.text);self.assertEqual(b.status_code,200,b.text);self.assertEqual(a.json()['comment_id'],b.json()['comment_id'])
  self.assertEqual(self.create(body='SYNTHETIC different',key=key).status_code,409)
  self.client.delete('/api/v1/comments/'+a.json()['comment_id'],headers={**self.auth(),'If-Match':'"1"'})
  self.assertEqual(self.create(key=key).status_code,409)
 def test_stale_write_and_missing_precondition_rejected(self):
  r=self.create();self.assertEqual(r.status_code,201,r.text);id=r.json()['comment_id']
  self.assertEqual(self.client.patch('/api/v1/comments/'+id,json={'body':'changed'},headers=self.auth()).status_code,428)
  self.assertEqual(self.client.patch('/api/v1/comments/'+id,json={'body':'changed'},headers={**self.auth(),'If-Match':'"1"'}).status_code,200)
  self.assertEqual(self.client.patch('/api/v1/comments/'+id,json={'body':'lost update'},headers={**self.auth(),'If-Match':'"1"'}).status_code,412)
 def test_real_overlapping_comment_write_conflict_is_bounded(self):
  r=self.create();self.assertEqual(r.status_code,201,r.text);id=r.json()['comment_id']
  # Separate actual restricted login transaction, not the one-slot HTTP pool.
  other=Database(self.settings)
  try:
   with other.transaction(self.s1) as c:
    Q.change_comment(c,id,1,'SYNTHETIC held edit')
    r=self.client.patch('/api/v1/comments/'+id,json={'body':'SYNTHETIC concurrent'},headers={**self.auth(),'If-Match':'"1"'})
    self.assertEqual(r.status_code,409,r.text);self.assertTrue(r.json()['error']['retryable'])
  finally:other.close()
  self.assertEqual(self.client.patch('/api/v1/comments/'+id,json={'body':'stale after commit'},headers={**self.auth(),'If-Match':'"1"'}).status_code,412)
 def test_failed_transaction_rolls_back_comment_and_request_reservation(self):
  key=uuid.uuid4();id=None
  with self.assertRaises(psycopg.errors.DivisionByZero):
   with self.db.transaction(self.s1) as c:
    id=Q.create_comment(c,self.issue,'SYNTHETIC rollback',key)['comment_id'];c.execute('SELECT 1/0')
  self.assertNotIn(id,self.client.get('/api/v1/issues/'+self.issue+'/comments?limit=100').text)
  self.assertEqual(self.create(body='SYNTHETIC rollback',key=key).status_code,201)
 def test_inactive_missing_and_retired_subjects_fail_writes(self):
  for subject in [self.suspended,self.unmapped]:self.assertEqual(self.create(subject=subject).status_code,403)
  s=self.new_subject()
  with owner() as c:c.execute('INSERT INTO agora_meta.retired_auth_subject(subject) VALUES(%s)',(s,))
  self.assertEqual(self.client.put('/api/v1/me',json={'username':'test_new_'+uuid.uuid4().hex[:8],'display_name':'TEST ONLY'},headers=self.auth(s)).status_code,403)
 def test_profile_provisioning_idempotent_canonical_and_no_admin_signup(self):
  s=self.new_subject();username='test_new_'+uuid.uuid4().hex[:8]
  for name in [username.upper(),username]:
   r=self.client.put('/api/v1/me',json={'username':name,'display_name':'SYNTHETIC TEST ONLY'},headers=self.auth(s));self.assertEqual(r.status_code,200,r.text);self.assertEqual(r.json()['username'],username)
  r=self.client.put('/api/v1/me',json={'username':username,'display_name':'TEST','role_active':True},headers=self.auth(s));self.assertEqual(r.status_code,422)
  with owner() as c:self.assertFalse(c.execute('SELECT EXISTS(SELECT FROM agora.admin a JOIN agora.app_user u USING(user_id) WHERE u.auth_subject=%s)',(s,)).fetchone()[0])
 def test_username_ascii_canonicalization_and_query_bounds(self):
  subject=self.new_subject()
  r=self.client.put('/api/v1/me',json={'username':'Kelvin','display_name':'TEST'},headers=self.auth(subject));self.assertEqual(r.status_code,422)
  name='test_new_'+uuid.uuid4().hex[:8]
  r=self.client.put('/api/v1/me',json={'username':'  '+name.upper()+'  ','display_name':'TEST'},headers=self.auth(subject));self.assertEqual(r.status_code,200,r.text);self.assertEqual(r.json()['username'],name)
  self.assertEqual(self.client.get('/api/v1/issues',params={'q':'\x00'}).status_code,422)
  self.assertEqual(self.client.get('/api/v1/issues',params={'q':'x'*5000}).status_code,414)
 def test_duplicate_username_different_subject_is_conflict(self):
  with owner() as c:name=c.execute('SELECT username FROM agora.app_user WHERE user_id=%s',(self.u1,)).fetchone()[0]
  s=self.new_subject();r=self.client.put('/api/v1/me',json={'username':name,'display_name':'TEST ONLY'},headers=self.auth(s));self.assertEqual(r.status_code,409,r.text)
 def test_missing_invalid_expired_wrong_issuer_audience_and_role_tokens(self):
  self.assertEqual(self.client.get('/api/v1/me').status_code,401)
  for claims in [{'exp':int(time.time())-10},{'iss':'https://evil.invalid/auth/v1'},{'aud':'other'},{'role':'service_role'},{'is_anonymous':True},{'sub':'not-a-uuid'},{'iat':int(time.time())+100}]:
   self.assertEqual(self.client.get('/api/v1/me',headers=self.auth(**claims)).status_code,401,claims)
  self.assertEqual(self.client.get('/api/v1/me',headers={'Authorization':'Bearer invalid'}).status_code,401)
 def test_signature_algorithm_and_token_controlled_key_urls_rejected(self):
  claims={'iss':self.origin+'/auth/v1','aud':'authenticated','exp':int(time.time())+100,'iat':int(time.time())-1,'sub':str(self.s1),'role':'authenticated'}
  foreign=ec.generate_private_key(ec.SECP256R1());bad=jwt.encode(claims,foreign,algorithm='ES256',headers={'kid':self.kid})
  hmac=jwt.encode(claims,b'fixture-only-key'*4,algorithm='HS256',headers={'kid':self.kid})
  jku=jwt.encode(claims,self.key,algorithm='ES256',headers={'kid':self.kid,'jku':'https://evil.invalid/keys'})
  for t in [bad,hmac,jku]:self.assertEqual(self.client.get('/api/v1/me',headers={'Authorization':'Bearer '+t}).status_code,401)
  self.assertTrue(all(u==self.origin+'/auth/v1/.well-known/jwks.json' for u in self.fetches))
 def test_jwks_rotation_refresh_expiry_failure_and_unknown_kid(self):
  old_key=self.key;old_public=self.public;old_kid=self.kid
  try:
   cls=type(self);cls.key=ec.generate_private_key(ec.SECP256R1());cls.kid='fixture-rotated';cls.public=json.loads(jwt.algorithms.ECAlgorithm.to_jwk(cls.key.public_key()));cls.public.update(kid=cls.kid,alg='ES256',use='sig')
   self.clock.advance(6)
   self.assertEqual(self.client.get('/api/v1/me',headers=self.auth()).status_code,200)
   cls.jwks_failure=True;self.verifier.expires=0
   self.assertEqual(self.client.get('/api/v1/me',headers=self.auth()).status_code,503)
  finally:
   cls=type(self);cls.key=old_key;cls.public=old_public;cls.kid=old_kid;cls.jwks_failure=False;self.clock.advance(61);self.verifier.expires=0
 def test_auth_unconfigured_fails_closed_but_health_is_public(self):
  settings=Settings(self.settings.db_config);client=TestClient(create_app(settings,self.db))
  self.assertEqual(client.get('/api/v1/me',headers=self.auth()).status_code,503);self.assertEqual(client.get('/api/v1/health').status_code,200)
 def test_cors_and_input_limits(self):
  for origin,allowed in [('http://localhost:5173',True),('https://evil.invalid',False)]:
   r=self.client.options('/api/v1/me',headers={'Origin':origin,'Access-Control-Request-Method':'PUT','Access-Control-Request-Headers':'Authorization,Content-Type'});self.assertEqual('access-control-allow-origin' in r.headers,allowed)
  for uri in ['/api/v1/indicators?limit=101','/api/v1/geographies?limit=0']:
   self.assertEqual(self.client.get(uri).status_code,422)
  self.assertEqual(self.create(body='x'*2001).status_code,422)
  r=self.client.post('/api/v1/issues/'+self.issue+'/comments',content='x'*16385,headers={**self.auth(),'Content-Type':'application/json'});self.assertEqual(r.status_code,413)
 def test_parameterization_blocks_injection_and_public_drafts(self):
  for endpoint,params in [('/api/v1/issues',{'q':"'; DROP TABLE agora.issue; --"}),('/api/v1/evidence',{'geography':"18141' OR 1=1--",'indicator':'DIABETES'})]:
   r=self.client.get(endpoint,params=params);self.assertEqual(r.status_code,200);self.assertEqual(r.json()['items'],[])
 def test_runtime_cannot_mutate_evidence_admin_issue_or_read_private_tables(self):
  statements=['UPDATE agora.observation SET value=value','DELETE FROM agora.evidence',"INSERT INTO agora.admin VALUES(gen_random_uuid(),true)","UPDATE agora.issue SET publication_state='published'",'SELECT * FROM agora.app_user','SELECT * FROM agora.source_record','SELECT * FROM agora_meta.comment_submission','SELECT agora.backend_profile()','CREATE TABLE public.test_backend_forbidden(x int)','CREATE SCHEMA test_backend_forbidden']
  for query in statements:
   with self.subTest(query=query),self.assertRaises(psycopg.errors.InsufficientPrivilege):
    with self.db.transaction(self.s1) as c:c.execute(query)
 def test_role_reset_and_escalation_cannot_gain_owner(self):
  for query in ['SET ROLE agora_owner','SET ROLE agora_loader','SET SESSION AUTHORIZATION agora_owner',"SELECT set_config('role','agora_owner',true)",'GRANT agora_owner TO agora_backend']:
   with self.subTest(query=query),self.assertRaises(psycopg.errors.InsufficientPrivilege):
    with self.db.transaction() as c:c.execute(query)
  with self.db.transaction() as c:
   c.execute('RESET ROLE');self.assertEqual(c.execute('SELECT current_user').fetchone()['current_user'],'agora_backend')
 def test_pooled_identity_cleared_after_success_and_failure(self):
  for s,u in [(self.s1,self.u1),(self.s2,self.u2),(self.s1,self.u1)]:
   r=self.client.get('/api/v1/me',headers=self.auth(s));self.assertEqual(r.status_code,200,r.text);self.assertEqual(r.json()['user_id'],str(u))
  with self.assertRaises(psycopg.errors.DivisionByZero):
   with self.db.transaction(self.s1) as c:c.execute('SELECT 1/0')
  with self.db.transaction() as c:
   self.assertEqual(c.execute("SELECT current_setting('agora.auth_subject',true) AS subject").fetchone()['subject'],'')
   with self.assertRaises(psycopg.errors.InsufficientPrivilege):Q.me(c)
 def test_runtime_credential_is_trusted_to_set_subject_not_independent_identity(self):
  with self.db.transaction(self.s2) as c:self.assertEqual(Q.me(c)['user_id'],str(self.u2))
 def test_wrong_runtime_password_has_no_bootstrap_fallback(self):
  cfg=json.loads(self.settings.db_config.read_text());cfg['password']='intentionally-wrong-test-password'
  with tempfile.TemporaryDirectory() as folder:
   p=Path(folder)/'runtime.json';p.write_text(json.dumps(cfg));p.chmod(0o600);bad=Database(Settings(p))
   try:
    with self.assertRaises(psycopg.OperationalError):
     with bad.transaction() as c:c.execute('SELECT 1')
   finally:bad.close()
 def test_county_evidence_pagination_and_citation_cursor(self):
  a=self.client.get('/api/v1/evidence',params={'geography':'18141','indicator':'DIABETES','limit':50}).json()
  self.assertEqual(len(a['items']),50);self.assertIsNotNone(a['next'])
  b=self.client.get('/api/v1/evidence',params={'geography':'18141','indicator':'DIABETES','limit':50,'after':a['next']}).json()
  self.assertEqual(len(b['items']),32);self.assertIsNone(b['next']);self.assertTrue(set(r['evidence_id'] for r in a['items']).isdisjoint(r['evidence_id'] for r in b['items']))
  r=self.client.get('/api/v1/issues/'+self.issue+'/citations?limit=1');self.assertEqual(r.status_code,200);self.assertEqual(len(r.json()['items']),1)
  self.assertEqual(self.client.get('/api/v1/issues/'+self.prefix+'draft/citations').status_code,404)
 def test_identity_unlink_requires_retirement_reservation_and_stable_subject(self):
  with self.assertRaises(psycopg.errors.CheckViolation):
   with owner() as c:c.execute('UPDATE agora.app_user SET auth_subject=%s WHERE user_id=%s',(uuid.uuid4(),self.u2))
  with self.assertRaises(psycopg.errors.CheckViolation):
   with owner() as c:c.execute("UPDATE agora.app_user SET account_state='deleted',auth_subject=NULL,username=NULL,display_name='Deleted user',bio=NULL,latitude=NULL,longitude=NULL,location_id=NULL,map_visibility='hidden' WHERE user_id=%s",(self.u2,))
 def test_live_suspension_and_deleted_identity_block_writes_and_reprovision(self):
  subject=self.new_subject();name='test_new_'+uuid.uuid4().hex[:8]
  r=self.client.put('/api/v1/me',json={'username':name,'display_name':'TEST ONLY'},headers=self.auth(subject));self.assertEqual(r.status_code,200,r.text)
  uid=uuid.UUID(r.json()['user_id']);self.ids.append(uid)
  with owner() as c:c.execute("UPDATE agora.app_user SET account_state='suspended' WHERE user_id=%s",(uid,))
  self.assertEqual(self.create(subject=subject).status_code,403)
  with owner() as c:
   c.execute('INSERT INTO agora_meta.retired_auth_subject(subject) VALUES(%s)',(subject,))
   c.execute("UPDATE agora.app_user SET account_state='deleted',auth_subject=NULL,username=NULL,display_name='Deleted user',bio=NULL,latitude=NULL,longitude=NULL,location_id=NULL,map_visibility='hidden' WHERE user_id=%s",(uid,))
  self.assertEqual(self.client.get('/api/v1/me',headers=self.auth(subject)).status_code,403)
  self.assertEqual(self.client.put('/api/v1/me',json={'username':name,'display_name':'TEST ONLY'},headers=self.auth(subject)).status_code,403)
 def test_unknown_kid_and_duplicate_key_set_fail_closed(self):
  t=jwt.encode({'iss':self.origin+'/auth/v1','aud':'authenticated','iat':int(time.time())-1,'exp':int(time.time())+100,'role':'authenticated','sub':str(self.s1)},self.key,algorithm='ES256',headers={'kid':'fixture-unknown'})
  self.clock.advance(6)
  self.assertEqual(self.client.get('/api/v1/me',headers={'Authorization':'Bearer '+t}).status_code,401)
  v=TokenVerifier(self.settings,httpx.Client(transport=httpx.MockTransport(lambda r:httpx.Response(200,json={'keys':[self.public,self.public]}))))
  try:
   with self.assertRaises(AuthError) as error:v.verify(self.token())
   self.assertTrue(error.exception.unavailable)
  finally:v.client.close()
 def test_rs256_permitted_algorithm_with_real_signature(self):
  key=rsa.generate_private_key(public_exponent=65537,key_size=2048)
  public=json.loads(jwt.algorithms.RSAAlgorithm.to_jwk(key.public_key()));public.update(kid='fixture-rsa',alg='RS256',use='sig')
  settings=Settings(self.settings.db_config,self.origin,jwt_algorithm='RS256')
  v=TokenVerifier(settings,httpx.Client(transport=httpx.MockTransport(lambda r:httpx.Response(200,json={'keys':[public]}))))
  claims={'iss':self.origin+'/auth/v1','aud':'authenticated','iat':int(time.time())-1,'exp':int(time.time())+100,'sub':str(self.s1),'role':'authenticated'}
  try:self.assertEqual(v.verify(jwt.encode(claims,key,algorithm='RS256',headers={'kid':'fixture-rsa'})),self.s1)
  finally:v.client.close()
 def test_personalized_comments_use_subject_not_same_display_name(self):
  a=self.create(subject=self.s1);b=self.create(subject=self.s2)
  self.assertEqual(a.status_code,201,a.text);self.assertEqual(b.status_code,201,b.text)
  ids=[a.json()['comment_id'],b.json()['comment_id']]
  uri='/api/v1/issues/'+self.issue+'/comments?limit=100'
  anon=self.client.get(uri);self.assertEqual(anon.status_code,200)
  by_id={r['comment_id']:r for r in anon.json()['items']}
  self.assertEqual(by_id[ids[0]]['author_display_name'],by_id[ids[1]]['author_display_name'])
  self.assertTrue(all('is_owner' not in r for r in by_id.values()))
  for subject,expected in [(self.s1,[True,False]),(self.s2,[False,True]),(self.s1,[True,False])]:
   r=self.client.get(uri,headers=self.auth(subject));self.assertEqual(r.status_code,200,r.text)
   data={v['comment_id']:v for v in r.json()['items']}
   self.assertEqual([data[i]['is_owner'] for i in ids],expected)
   for forbidden in ['auth_subject','author_id','username','account_state','bio']:self.assertNotIn(forbidden,r.text)
  self.assertTrue(all('is_owner' not in r for r in self.client.get(uri).json()['items']))
 def test_personalized_comment_listing_rejects_inactive_and_bad_auth_without_downgrade(self):
  uri='/api/v1/issues/'+self.issue+'/comments'
  self.assertEqual(self.client.get(uri,headers=self.auth(self.suspended)).status_code,403)
  self.assertEqual(self.client.get(uri,headers=self.auth(self.unmapped)).status_code,403)
  self.assertEqual(self.client.get(uri,headers={'Authorization':'Bearer invalid'}).status_code,401)
  self.assertEqual(self.client.get(uri).status_code,200)
 def test_identity_responses_and_sensitive_errors_are_no_store(self):
  uri='/api/v1/issues/'+self.issue+'/comments'
  replies=[self.client.get('/api/v1/me',headers=self.auth()),self.client.get('/api/v1/me'),self.client.get(uri,headers=self.auth()),self.client.get(uri,headers=self.auth(self.suspended)),self.client.get(uri),self.client.get('/api/v1/indicators?limit=101'),self.client.get('/api/v1/no-such-route')]
  created=self.create();self.assertEqual(created.status_code,201,created.text);replies.append(created)
  for r in replies:
   self.assertEqual(r.headers.get('cache-control'),'no-store',(r.status_code,r.text))
   self.assertEqual(r.headers.get('pragma'),'no-cache')
   self.assertIn('authorization',r.headers.get('vary','').lower())
  self.assertEqual(self.client.get(uri,headers=self.auth(self.s2)).headers['cache-control'],'no-store')
 @classmethod
 def tearDownClass(cls):
  # Never broad truncate/delete: only this run's explicit test identities/issue IDs.
  cls.db.close();cls.verifier.client.close()
  with owner() as c:
   c.execute("UPDATE agora.issue SET publication_state='pending_review' WHERE issue_id=ANY(%s)",([cls.prefix+s for s in ['issue','draft','archived']],))
   profiles=list(set(cls.ids)|{r[0] for r in c.execute('SELECT user_id FROM agora.app_user WHERE auth_subject=ANY(%s)',(list(cls.subjects),)).fetchall()})
   c.execute('DELETE FROM agora.comment WHERE author_id=ANY(%s)',(profiles,))
   c.execute('DELETE FROM agora_meta.comment_submission WHERE author_id=ANY(%s)',(profiles,))
   for table in ['issue_evidence','local_issue_geography','belongs_to','local_issue']:
    c.execute('DELETE FROM agora.'+table+' WHERE issue_id=ANY(%s)',([cls.prefix+s for s in ['issue','draft','archived']],))
   c.execute('DELETE FROM agora.issue WHERE issue_id=ANY(%s)',([cls.prefix+s for s in ['issue','draft','archived']],))
   c.execute('DELETE FROM agora.category WHERE category_id=%s',(cls.category,))
   c.execute('DELETE FROM agora.admin WHERE user_id=ANY(%s)',(profiles,))
   c.execute('DELETE FROM agora.app_user WHERE user_id=ANY(%s)',(profiles,))
   c.execute('DELETE FROM agora_meta.retired_auth_subject WHERE subject=ANY(%s)',(list(cls.subjects),))
   c.execute('SET CONSTRAINTS ALL IMMEDIATE')
  with owner() as c:
   after=verify_content(c,read_projection(ROOT/'data/curated/stage3-v1')[1],require_clean_civic=True)
   assert after==cls.baseline
   assert c.execute('SELECT count(*) FROM agora_meta.comment_submission').fetchone()[0]==0
   assert c.execute('SELECT count(*) FROM agora_meta.retired_auth_subject').fetchone()[0]==0
  (OUT/'backend_reconciliation.json').write_text(json.dumps({'actual_counts':after,'source_fields_match_pinned_projection':True,'source_counts_unchanged':True,'synthetic_civic_rows_remaining':0,'synthetic_operational_rows_remaining':0,'runtime_connection':'actual separate TCP login agora_backend; no SET ROLE/bootstrap runtime'},indent=2,sort_keys=True)+'\n')

if __name__=='__main__':
 from run_tests import main
 main()
