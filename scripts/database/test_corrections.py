"""Actual PostgreSQL correction tests; every civic fixture is rollback-isolated."""
import copy,json,uuid,unittest
from psycopg import sql
import psycopg
from accept_local import PostgreSQLTests,tx,Results,OUT,BUNDLE
from common import connect,PHYSICAL
from load import load_transaction,verify_content,CIVIC

class CorrectionTests(PostgreSQLTests):
 # Run only this class's tests through the explicit suite below; base setup reuses
 # the real pinned source projection but inherited test methods are not duplicated.
 def fixture(self,c,published=False):
  uid=uuid.uuid4();other=uuid.uuid4();issue='fixture:'+uuid.uuid4().hex;cat=issue+':category'
  for u in (uid,other):
   c.execute("INSERT INTO agora.app_user(user_id,auth_subject,username,display_name,account_state,map_visibility,joined_on) VALUES(%s,%s,%s,'TEST ONLY','active','hidden',now())",(u,uuid.uuid4(),'fixture_'+uuid.uuid4().hex[:12]))
   c.execute('INSERT INTO agora.admin VALUES(%s,true)',(u,))
  c.execute("INSERT INTO agora.issue VALUES(%s,'TEST ONLY','rollback-only review fixture',now(),%s,'user_authored','pending_review',NULL,NULL)",(issue,uid))
  c.execute("INSERT INTO agora.category VALUES(%s,%s,'TEST ONLY')",(cat,cat))
  c.execute('INSERT INTO agora.belongs_to VALUES(%s,%s)',(issue,cat))
  c.execute("INSERT INTO agora.local_issue VALUES(%s,'open',NULL,NULL)",(issue,))
  c.execute("INSERT INTO agora.local_issue_geography VALUES(%s,'geo:2020:county:18141',%s,NULL,'TEST ONLY',now())",(issue,uid))
  c.execute("INSERT INTO agora.issue_evidence VALUES(%s,%s,%s,'TEST ONLY',now())",(issue,self.data['observation'][0]['evidence_id'],uid))
  c.execute("INSERT INTO agora.comment VALUES(%s,%s,%s,'TEST ONLY',now(),'visible')",(issue+':comment',issue,uid))
  if published:self.publish(c,issue,uid)
  c.execute('SET CONSTRAINTS ALL IMMEDIATE');c.execute('SET CONSTRAINTS ALL DEFERRED')
  return issue,uid,other,cat
 def publish(self,c,issue,uid):
  c.execute("UPDATE agora.issue SET publication_state='published',publisher_id=%s,published_at=clock_timestamp() WHERE issue_id=%s",(uid,issue))
 def snapshot(self,c):
  return {n:c.execute(sql.SQL('SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),\'[]\'::jsonb) FROM agora.{} t').format(sql.Identifier(PHYSICAL.get(n,n)))).fetchone()[0] for n in CIVIC}
 def test_identical_evidence_rerun_preserves_all_civic_fixtures(self):
  with tx() as c:
   self.fixture(c,True);before=self.snapshot(c)
   result=load_transaction(c,self.manifest,self.data,self.digest)
   self.assertEqual(result['result'],'identical_rerun_verified');self.assertTrue(set(result['counts']).isdisjoint(CIVIC))
   c.execute('SET LOCAL ROLE agora_owner');self.assertEqual(self.snapshot(c),before)
   self.assertEqual(verify_content(c,self.data,require_clean_civic=False),result['counts'])
 def test_corrupt_evidence_with_civic_content_fails_without_touching_fixtures(self):
  with tx() as c:
   self.fixture(c,True);before=self.snapshot(c)
   c.execute('ALTER TABLE agora.dataset DISABLE TRIGGER immutable_import');c.execute("UPDATE agora.dataset SET publisher='fixture:corruption' WHERE dataset_id='acs'")
   with self.assertRaisesRegex(ValueError,'content differs'):load_transaction(c,self.manifest,self.data,self.digest)
   c.execute('SET LOCAL ROLE agora_owner');self.assertEqual(self.snapshot(c),before)
 def test_conflicting_manifest_with_civic_content_fails_without_touching_fixtures(self):
  with tx() as c:
   self.fixture(c,True);before=self.snapshot(c)
   with self.assertRaisesRegex(ValueError,'Conflicting'):load_transaction(c,self.manifest,self.data,'0'*64)
   c.execute('SET LOCAL ROLE agora_owner');self.assertEqual(self.snapshot(c),before)
 def test_unsupported_release_identity_rejected_with_civic_content(self):
  with tx() as c:
   self.fixture(c);before=self.snapshot(c);m=copy.deepcopy(self.manifest);m['projection_id']='fixture:another-release'
   with self.assertRaisesRegex(ValueError,'additional source release'):load_transaction(c,m,self.data,self.digest)
   c.execute('SET LOCAL ROLE agora_owner');self.assertEqual(self.snapshot(c),before)
 def test_initial_import_still_rejects_nonempty_civic_target(self):
  with tx() as c:
   self.fixture(c);c.execute('DELETE FROM agora_meta.import_release')
   # Put civic tables first to demonstrate that safety independently of evidence.
   data={**{n:self.data[n] for n in CIVIC},**{n:r for n,r in self.data.items() if n not in CIVIC}}
   with self.assertRaisesRegex(ValueError,'content target is not empty'):load_transaction(c,self.manifest,data,self.digest)
 def test_published_text_timestamp_and_publisher_substitutions_rejected(self):
  cases=["title='changed'", "description='changed',published_at=clock_timestamp()", "title='changed',publisher_id=%s,published_at=clock_timestamp()",'published_at=clock_timestamp()', 'publisher_id=%s']
  for setting in cases:
   with self.subTest(setting=setting),tx() as c:
    issue,uid,other,cat=self.fixture(c,True)
    with self.assertRaisesRegex(psycopg.errors.CheckViolation,'pending_review'):
     c.execute('UPDATE agora.issue SET '+setting+' WHERE issue_id=%s',((other,issue) if '%s' in setting else (issue,)))
 def test_published_child_insert_update_delete_and_category_definition_rejected(self):
  cases=["DELETE FROM agora.belongs_to WHERE issue_id=%s", "UPDATE agora.issue_evidence SET rationale='changed' WHERE issue_id=%s", "DELETE FROM agora.issue_evidence WHERE issue_id=%s", "UPDATE agora.local_issue_geography SET note='changed' WHERE issue_id=%s", "DELETE FROM agora.local_issue_geography WHERE issue_id=%s", "UPDATE agora.local_issue SET status='resolved' WHERE issue_id=%s", "INSERT INTO agora.belongs_to SELECT %s,category_id FROM agora.category", "DELETE FROM agora.local_issue WHERE issue_id=%s"]
  for q in cases:
   with self.subTest(q=q),tx() as c:
    issue,*_=self.fixture(c,True)
    with self.assertRaisesRegex(psycopg.errors.CheckViolation,'pending_review'):c.execute(q,(issue,))
  for q in ["UPDATE agora.category SET description='changed' WHERE category_id=%s",'DELETE FROM agora.category WHERE category_id=%s']:
   with self.subTest(q=q),tx() as c:
    issue,uid,other,cat=self.fixture(c,True)
    with self.assertRaisesRegex(psycopg.errors.CheckViolation,'pending_review'):c.execute(q,(cat,))
 def test_pending_review_allows_atomic_edits_and_republication(self):
  with tx() as c:
   issue,uid,other,cat=self.fixture(c,True)
   c.execute("UPDATE agora.issue SET publication_state='pending_review',title='reviewed correction' WHERE issue_id=%s",(issue,))
   c.execute("UPDATE agora.local_issue_geography SET note='reviewed correction' WHERE issue_id=%s",(issue,))
   c.execute("UPDATE agora.issue_evidence SET rationale='reviewed correction' WHERE issue_id=%s",(issue,))
   c.execute('DELETE FROM agora.belongs_to WHERE issue_id=%s',(issue,));c.execute('INSERT INTO agora.belongs_to VALUES(%s,%s)',(issue,cat))
   self.publish(c,issue,other);c.execute('SET CONSTRAINTS ALL IMMEDIATE')
   self.assertEqual(c.execute('SELECT title,publication_state,publisher_id FROM agora.issue WHERE issue_id=%s',(issue,)).fetchone(),('reviewed correction','published',other))
 def test_publication_requires_category_citation_scope_and_active_admin(self):
  for kind in ('category','citation','scope','admin'):
   with self.subTest(kind=kind),tx() as c:
    issue,uid,other,cat=self.fixture(c)
    if kind=='category':c.execute('DELETE FROM agora.belongs_to WHERE issue_id=%s',(issue,))
    if kind=='citation':c.execute('DELETE FROM agora.issue_evidence WHERE issue_id=%s',(issue,))
    if kind=='scope':c.execute('DELETE FROM agora.local_issue_geography WHERE issue_id=%s',(issue,))
    if kind=='admin':c.execute('UPDATE agora.admin SET role_active=false WHERE user_id=%s',(uid,))
    with self.assertRaises(psycopg.errors.CheckViolation):self.publish(c,issue,uid)
 def test_draft_cannot_skip_review_and_direct_published_insert_rejected(self):
  with tx() as c:
   issue,uid,*_=self.fixture(c);c.execute("UPDATE agora.issue SET publication_state='draft' WHERE issue_id=%s",(issue,))
   with self.assertRaisesRegex(psycopg.errors.CheckViolation,'pending_review'):self.publish(c,issue,uid)
  with tx() as c:
   issue,uid,*_=self.fixture(c)
   with self.assertRaisesRegex(psycopg.errors.CheckViolation,'pending_review'):
    c.execute("INSERT INTO agora.issue VALUES('fixture:direct','TEST','TEST',now(),%s,'user_authored','published',%s,now())",(uid,uid))
 def test_admin_retirement_preserves_unchanged_historical_publisher(self):
  with tx() as c:
   issue,uid,*_=self.fixture(c,True);before=c.execute('SELECT publisher_id,published_at FROM agora.issue WHERE issue_id=%s',(issue,)).fetchone()
   c.execute('UPDATE agora.admin SET role_active=false WHERE user_id=%s',(uid,));c.execute('SET CONSTRAINTS ALL IMMEDIATE')
   c.execute('UPDATE agora.issue SET title=title WHERE issue_id=%s',(issue,));c.execute('SET CONSTRAINTS ALL IMMEDIATE')
   self.assertEqual(c.execute('SELECT publisher_id,published_at FROM agora.issue WHERE issue_id=%s',(issue,)).fetchone(),before)
 def test_retirement_during_new_publication_rejected_at_transaction_end(self):
  with tx() as c:
   issue,uid,*_=self.fixture(c);self.publish(c,issue,uid);c.execute('UPDATE agora.admin SET role_active=false WHERE user_id=%s',(uid,))
   with self.assertRaisesRegex(psycopg.errors.CheckViolation,'active administrator'):c.execute('SET CONSTRAINTS ALL IMMEDIATE')
 def test_failed_edit_transaction_rolls_back_publication_and_children(self):
  with tx() as c:
   issue,uid,*_=self.fixture(c,True);before=self.snapshot(c)
   with self.assertRaises(psycopg.errors.CheckViolation):
    with c.transaction():
     c.execute("UPDATE agora.issue SET publication_state='pending_review',title='changed' WHERE issue_id=%s",(issue,))
     c.execute('DELETE FROM agora.issue_evidence WHERE issue_id=%s',(issue,));self.publish(c,issue,uid)
   self.assertEqual(self.snapshot(c),before)
 def test_concurrent_publication_and_child_edit_are_explicitly_rejected(self):
  # Simultaneously open real PostgreSQL transactions. The competing statement
  # fails at BEFORE STATEMENT, before row visibility/FK handling or any mutation.
  for direction in ('publication_then_child','child_then_publication'):
   with self.subTest(direction=direction),tx() as first:
    issue,uid,*_=self.fixture(first)
    if direction=='publication_then_child':self.publish(first,issue,uid)
    else:first.execute("UPDATE agora.issue_evidence SET rationale='TEST concurrent review' WHERE issue_id=%s",(issue,))
    with tx() as second:
     with self.assertRaisesRegex(psycopg.errors.LockNotAvailable,'Concurrent civic mutation unsupported'):
      if direction=='publication_then_child':second.execute("UPDATE agora.issue_evidence SET rationale='TEST competing edit' WHERE issue_id=%s",(issue,))
      else:self.publish(second,issue,uid)
    first.execute('SET CONSTRAINTS ALL IMMEDIATE')
 def test_civic_truncate_is_blocked_even_for_developer_owner(self):
  with tx() as c:
   with self.assertRaisesRegex(psycopg.errors.CheckViolation,'TRUNCATE'):c.execute('TRUNCATE agora.belongs_to')

if __name__=='__main__':
 suite=unittest.TestSuite(CorrectionTests(n) for n in sorted(CorrectionTests.__dict__) if n.startswith('test_'))
 result=unittest.TextTestRunner(verbosity=2,resultclass=Results).run(suite)
 report={'tests_run':result.testsRun,'passed':result.testsRun-len(result.failures)-len(result.errors),'failures':len(result.failures),'errors':len(result.errors),'tests':result.records,'boundary':'Actual isolated PostgreSQL; fixtures rollback-only. Coarse concurrent civic transactions explicitly rejected, not supported authenticated write concurrency.'}
 (OUT/'correction_test_results.json').write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
 raise SystemExit(0 if result.wasSuccessful() else 1)
