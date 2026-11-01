"""Focused executable FILE contracts. Synthetic approvals are not production authority."""
import copy,hashlib,json,re,sys,unittest
from datetime import datetime,timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3];sys.path.insert(0,str(ROOT/'scripts/data'))
def closure(attrs,fds):
 result=set(attrs)
 while True:
  before=set(result)
  for fd in fds:
   if set(fd['determinant'])<=result:result.update(fd['dependent'])
  if before==result:return result
from compatibility_contract import authorize,seal,revision,Denied,plan_comparison,select_map
MODEL=ROOT/'docs/review/model'
CDC='20261030T000046831896Z-cdc';T2020='20261030T003714587632Z-tiger';T2024='20261030T000103862201Z-tiger'
A='geo:2020:tract:18141000100';B='geo:2020:tract:18141000200'
NOW=datetime(2026,10,30,12,tzinfo=timezone.utc)
def entry(op='compare',geo=A,target=CDC):
 return {'compatibility_id':'fixture:'+op+geo+target,'source_version_id':CDC,'geography_id':geo,'target_version_id':target,'operation':op,'decision':'approved','valid_from':'2026-10-30T00:00:00+00:00','valid_until':'2026-10-31T00:00:00+00:00','reviewer_id':'fixture:actual-reviewer-required-in-production','rationale':'SYNTHETIC policy fixture, not an approved geographic record'}
def request(op='compare',geo=A,target=CDC):return {'source_version_id':CDC,'geography_id':geo,'target_version_id':target,'operation':op}
def context(geo):return {'geography_id':geo,'version_id':CDC,'series_id':'fixture:one-series','indicator_id':'cdc:2025:HOUSINSECU','period_id':'survey:2023','unit':'percent','universe':'Adults aged ≥18','estimate_type':'CrdPrv'}

class CompatibilityTests(unittest.TestCase):
 def test_positive_same_series_comparison_needs_both_area_reviews(self):
  registry,pin=seal([entry(geo=A),entry(geo=B)])
  self.assertEqual(plan_comparison(registry,pin,context(A),context(B),NOW)['kind'],'descriptive_same_series_comparison')
 def test_positive_exact_reviewed_map_capture(self):
  registry,pin=seal([entry('display',target=T2020)])
  self.assertEqual(select_map(registry,pin,CDC,A,T2020,NOW)['boundary_version_id'],T2020)
 def test_identifier_link_does_not_imply_display_comparison_or_aggregate(self):
  registry,pin=seal([entry('identifier_link',target=T2024)])
  authorize(registry,pin,request('identifier_link',target=T2024),NOW)
  for operation in ('display','compare','aggregate'):
   with self.subTest(operation=operation),self.assertRaises(Denied):authorize(registry,pin,request(operation,target=T2024),NOW)
 def test_absent_pin_or_entry_is_denied(self):
  registry,pin=seal([])
  with self.assertRaises(Denied):authorize(registry,None,request(),NOW)
  with self.assertRaises(Denied):authorize(registry,pin,request(),NOW)
 def test_stale_future_revoked_proposed_and_missing_reviewer_are_denied(self):
  variants=[{'valid_until':'2026-10-29T00:00:00+00:00'},{'valid_from':'2026-10-31T00:00:00+00:00'}, {'decision':'revoked'},{'decision':'proposed'},{'reviewer_id':None},{'valid_until':'2027-10-31T00:00:00+00:00'}]
  for change in variants:
   e=entry();e.update(change);registry,pin=seal([e])
   with self.subTest(change=change),self.assertRaises(Denied):authorize(registry,pin,request(),NOW)
 def test_corruption_and_wrong_deployment_revision_are_denied(self):
  registry,pin=seal([entry()]);changed=copy.deepcopy(registry);changed['entries'][0]['valid_until']='2026-11-01T00:00:00+00:00'
  with self.assertRaises(Denied):authorize(changed,pin,request(),NOW)
  with self.assertRaises(Denied):authorize(registry,'0'*64,request(),NOW)
 def test_duplicate_semantic_entries_mixed_revision_and_malformed_entries_denied(self):
  e=entry();duplicate=dict(e,compatibility_id='fixture:other');registry,pin=seal([e,duplicate])
  with self.assertRaises(Denied):authorize(registry,pin,request(),NOW)
  registry,pin=seal([e]);registry['entries'][0]['policy_revision']='f'*64
  with self.assertRaises(Denied):authorize(registry,pin,request(),NOW)
  registry['entries'][0].pop('reviewer_id')
  with self.assertRaises(Denied):authorize(registry,pin,request(),NOW)
 def test_wrong_capture_geography_and_missing_second_area_are_denied(self):
  registry,pin=seal([entry()])
  for r in (dict(request(),source_version_id='unreviewed-capture'),request(geo=B)):
   with self.assertRaises(Denied):authorize(registry,pin,r,NOW)
  with self.assertRaises(Denied):plan_comparison(registry,pin,context(A),context(B),NOW)
 def test_cross_period_universe_unit_and_series_are_denied(self):
  registry,pin=seal([entry(geo=A),entry(geo=B)])
  for k,bad in [('period_id','2024'),('universe','children'),('unit','USD_per_month'),('series_id','other-series')]:
   rhs=context(B);rhs[k]=bad
   with self.subTest(field=k),self.assertRaises(Denied):plan_comparison(registry,pin,context(A),rhs,NOW)
 def test_no_permission_to_aggregate_without_a_reviewed_recipe(self):
  registry,pin=seal([entry('aggregate')])
  with self.assertRaises(Denied):authorize(registry,pin,request('aggregate'),NOW)
 def test_expiry_checked_on_each_operation_and_canonical_order_reproducible(self):
  a,b=entry(geo=A),entry(geo=B);registry,pin=seal([a,b]);other,otherpin=seal([b,a])
  self.assertEqual(pin,otherpin)
  authorize(registry,pin,request(),NOW)
  with self.assertRaises(Denied):authorize(registry,pin,request(),datetime(2026,10,31,tzinfo=timezone.utc))

class ReplyContractTests(unittest.TestCase):
 def comments(self):return {n:{'issue_id':'fixture:issue'} for n in ('root','child','other')}
 def edge(self,c='child',p='root'):return {'child_comment_id':c,'parent_comment_id':p}
 def test_roots_have_no_edge_and_valid_reply_resolves_parent(self):
  from reply_contract import validate_edges
  comments=self.comments();self.assertEqual(validate_edges(comments,[]),{})
  self.assertEqual(validate_edges(comments,[self.edge()]),{'child':'root'})
 def test_cross_issue_or_missing_endpoint_rejected(self):
  from reply_contract import validate_edges
  comments=self.comments();comments['child']['issue_id']='fixture:other-issue'
  for edge in (self.edge(),self.edge('unknown','root')):
   with self.assertRaises(ValueError):validate_edges(comments,[edge])
 def test_duplicate_parent_self_and_cycle_rejected(self):
  from reply_contract import validate_edges
  for edges in ([self.edge(),self.edge('child','other')],[self.edge('root','root')],[self.edge(),self.edge('root','child')]):
   with self.assertRaises(ValueError):validate_edges(self.comments(),edges)
 def test_referenced_parent_or_report_target_tombstoned_not_cascaded(self):
  from reply_contract import deletion_action
  self.assertEqual(deletion_action('root',self.comments(),[self.edge()]),'tombstone_keep_edges')
  self.assertEqual(deletion_action('root',self.comments(),[],reported={'root'}),'tombstone_keep_edges')
  self.assertIn('delete_leaf',deletion_action('child',self.comments(),[self.edge()]))

class ModelClosureTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.model=json.loads((MODEL/'conceptual_model.json').read_text());cls.schema=json.loads((MODEL/'relational_schema.json').read_text());cls.spec={r['relation']:r for r in cls.schema['relation_specs']}
 def test_current_models_share_version_and_required_meanings(self):
  self.assertEqual(self.model['model_version'],self.schema['model_version'])
  self.assertIn('GeographyCompatibility',self.model['entities']);self.assertIn('geography_compatibility',self.spec)
  self.assertTrue(any(r['name']=='RepliesTo' for r in self.model['relationships']))
  self.assertTrue(any('EIN when non-NULL' in x for x in self.model['entities']['Organization']['conditional_unique']))
 def test_reply_partition_keys_do_not_claim_to_enforce_same_issue(self):
  c=self.spec['comment'];reply=self.spec['comment_reply']
  self.assertNotIn('parent_comment_id',{a['name'] for a in c['attributes']})
  self.assertEqual(reply['candidate_keys'],[['child_comment_id']]);self.assertNotIn('issue_id',{a['name'] for a in reply['attributes']})
  self.assertIn('cross-row',reply['normal_form']);self.assertEqual({f['on_delete'] for f in reply['foreign_keys']},{'RESTRICT'})
 def test_non_irs_provider_identity_has_no_universal_ein_key(self):
  org=self.spec['organization'];attrs={a['name']:a for a in org['attributes']}
  self.assertTrue(attrs['ein']['nullable']);self.assertNotIn(['ein'],org['candidate_keys'])
  self.assertEqual(org['conditional_unique_keys'],[{'attributes':['ein'],'where':'ein IS NOT NULL'}])
  self.assertIn('official_url',attrs);self.assertIn('verification_state',attrs)
  self.assertIn('source_record_id',{a['name'] for a in self.spec['organization_snapshot']['attributes']})
 def test_auth_lifecycle_and_publication_are_explicit_without_password_email_store(self):
  attrs={a['name'] for a in self.spec['user']['attributes']}
  self.assertNotIn('password_hash',attrs);self.assertNotIn('email',attrs);self.assertIn('auth_subject',attrs);self.assertIn('account_state',attrs)
  self.assertEqual(self.spec['user']['external_foreign_keys'][0]['on_delete'],'SET NULL')
  for n in ('issue','opportunity'):self.assertIn('publication_state',{a['name'] for a in self.spec[n]['attributes']})
 def test_all_declared_keys_and_fk_targets_and_slice_dependencies(self):
  for n,r in self.spec.items():
   names={a['name'] for a in r['attributes']}
   for k in r['candidate_keys']:self.assertEqual(closure(k,r['functional_dependencies']),names,n)
   for f in r['foreign_keys']:self.assertIn(f['target_attributes'],self.spec[f['target_relation']]['candidate_keys'])
  scope=json.loads((ROOT/'docs/review/stage3_scope.json').read_text());selected=set(scope['stage3_relations'])
  self.assertEqual(selected|set(scope['final_additional_relations']),set(self.spec));self.assertFalse(selected&set(scope['final_additional_relations']))
  for n in selected:
   for f in self.spec[n]['foreign_keys']:self.assertIn(f['target_relation'],selected,(n,f))
 def test_diagrams_pin_current_conceptual_and_relational_sources(self):
  conceptual=hashlib.sha256((MODEL/'conceptual_model.json').read_bytes()).hexdigest();relational=hashlib.sha256((MODEL/'relational_schema.json').read_bytes()).hexdigest()
  modules={r['module'] for r in self.model['relationships']}|{'overview'}
  for module in modules:
   svg=(MODEL/(module+'.svg')).read_text();self.assertIn('model_version=closure-v1',svg);self.assertIn(conceptual,svg);self.assertIn(relational,svg)
   self.assertTrue((MODEL/(module+'.png')).read_bytes().startswith(b'\x89PNG\r\n\x1a\n'))

if __name__=='__main__':unittest.main()
