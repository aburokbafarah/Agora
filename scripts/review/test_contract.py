"""Focused review-only semantics and actual file contract tests; no civic fixtures published."""
import hashlib,json,sys,unittest
from pathlib import Path
from decimal import Decimal
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'scripts/data'))
from curate import unique,burden
from relational_design import closure
B=ROOT/'data/curated/review-v3-candidate';R=ROOT/'data/curated/review-v3-repeat';OLD=ROOT/'data/curated/phase2-v1-final'
def rows(n,base=B):return [json.loads(l) for l in open(base/(n+'.jsonl'))]
def supports(issue_geos,coverage,parents):
 def ancestors(g):
  result={g}
  while parents.get(g):g=parents[g];result.add(g)
  return result
 return any(a in ancestors(b) or b in ancestors(a) for a in issue_geos for b in coverage)
def validate_contribution(r,actor):
 if actor!=r['user_id']:raise ValueError('Not owner')
 if (r['direct_issue_id'] is None)==(r['opportunity_id'] is None):raise ValueError('Exactly one target')
 if r['type']=='volunteered' and (r['hours'] is None or Decimal(r['hours'])<=0):raise ValueError('hours')
 if r['type']!='volunteered' and r['hours'] is not None:raise ValueError('hours not applicable')
 return r['direct_issue_id'] if r['direct_issue_id'] else 'resolved through actual opportunity'

class ContractTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.man=json.load(open(B/'manifest.json'));cls.tables={n:rows(n) for n in cls.man['relation_counts']};cls.spec={r['relation']:r for r in json.load(open(ROOT/'docs/review/history/preclosure40/relational_schema.json'))['relation_specs']}
 def test_repeat_and_accepted_bundle_unchanged(self):
  for n,m in self.man['files'].items():
   self.assertEqual((B/n).read_bytes(),(R/n).read_bytes());self.assertEqual(hashlib.sha256((B/n).read_bytes()).hexdigest(),m['sha256'])
  self.assertEqual((B/'manifest.json').read_bytes(),(R/'manifest.json').read_bytes())
  self.assertEqual((OLD/'manifest.json').read_bytes(),(ROOT/'data/manifests/curated/phase2-v1.json').read_bytes())
  old=json.load(open(OLD/'manifest.json'))
  for n,m in old['files'].items():self.assertEqual(hashlib.sha256((OLD/n).read_bytes()).hexdigest(),m['sha256'])
 def test_actual_candidate_keys_and_referential_integrity(self):
  for n,rs in self.tables.items():
   s=self.spec[n]
   self.assertTrue(all(set(r)=={a['name'] for a in s['attributes']} for r in rs),n)
   for key in s['candidate_keys']:unique(rs,key)
   for f in s['foreign_keys']:
    targets={tuple(r[a] for a in f['target_attributes']) for r in self.tables.get(f['target_relation'],[])}
    for r in rs:
     vals=tuple(r[a] for a in f['attributes'])
     if all(x is not None for x in vals):self.assertIn(vals,targets,(n,f))
 def test_all_original_relations_have_reasoned_placement(self):
  audit=json.load(open(ROOT/'docs/review/relation_audit.json'))['relations']
  original={r['relation'] for r in json.load(open(ROOT/'docs/review/model/baseline_relational.json'))['relation_specs']}
  self.assertEqual({r['relation'] for r in audit},original)
  self.assertTrue(all(r['workflow_or_integrity'] and r['cost_and_tradeoff'] and r['candidate_keys'] for r in audit))
 def test_observation_projection_preserves_values_uncertainty_and_lineage(self):
  old={r['evidence_id']:r for r in rows('observation',OLD)};u={r['evidence_id']:r for r in rows('observation_uncertainty',OLD)};src={r['evidence_id']:r for r in rows('source_observation',OLD)}
  series={r['series_id']:r for r in self.tables['observation_series']}
  for r in self.tables['observation']:
   self.assertTrue(all(r[k]==v for k,v in old[r['evidence_id']].items()))
   self.assertTrue(all(r[k]==v for k,v in u[r['evidence_id']].items() if k not in {'evidence_id','method_id'}))
   self.assertEqual(series[r['series_id']]['method_id'],u[r['evidence_id']]['method_id'])
   self.assertEqual(r['source_record_id'],src.get(r['evidence_id'],{}).get('source_record_id'))
 def test_units_periods_universes_and_censoring_survive_exactly(self):
  old={r['indicator_id']:r for r in rows('indicator',OLD)}
  for r in self.tables['indicator']:
   self.assertTrue(all(r[k]==v for k,v in old[r['indicator_id']].items()))
   self.assertIn(r['unit'],{'persons','USD_2024','USD_per_month','renter_occupied_housing_units','percent'})
  self.assertEqual(self.tables['period'],sorted(rows('period',OLD),key=lambda r:json.dumps(r,sort_keys=True,separators=(',',':'))))
  censored=[r for r in self.tables['observation'] if r['quality_status'] in {'top_coded','bottom_coded'}]
  self.assertEqual(len(censored),3);self.assertTrue(all(r['value'] is None and r['censor_threshold'] is not None for r in censored))
  self.assertTrue(any(r['value']=='0' for r in self.tables['observation']));self.assertTrue(any(r['value'] is None for r in self.tables['observation']))
 def test_derived_roles_denom_and_same_grain(self):
  obs={r['evidence_id']:r for r in self.tables['observation']};series={r['series_id']:r for r in self.tables['observation_series']};inputs={}
  for r in self.tables['derivation_input']:
   d,c=obs[r['derived_evidence_id']],obs[r['component_evidence_id']];ds,cs=series[d['series_id']],series[c['series_id']]
   self.assertEqual(d['geography_id'],c['geography_id']);self.assertEqual(ds['period_id'],cs['period_id']);self.assertEqual(ds['version_id'],cs['version_id']);self.assertIsNotNone(c['source_record_id'])
   inputs.setdefault(r['derived_evidence_id'],{})[int(r['input_role'][-3:])]={'value':c['value'],'status':c['quality_status']}
  for eid,parts in inputs.items():
   d=obs[eid];severe=series[d['series_id']]['indicator_id'].endswith('GE50');calculated=burden(parts,severe)
   self.assertEqual(d['value'],calculated['value']);self.assertEqual(d['quality_status'],calculated['status']);self.assertIsNone(d['source_record_id'])
 def test_role_key_allows_same_component_in_two_roles(self):
  unique([{'derived':'d','role':'numerator','component':'s'},{'derived':'d','role':'denominator','component':'s'}],['derived','role'])
  model=json.load(open(ROOT/'docs/review/history/preclosure40/conceptual_model.json'))
  self.assertTrue(model['entities']['DerivationInput']['weak']);self.assertIn('derived observation + input_role',model['entities']['DerivationInput']['semantic_keys'])
  self.assertEqual(self.spec['derivation_input']['candidate_keys'],[['derived_evidence_id','input_role']])
 def test_scope_is_explicit_and_city_or_citations_are_not_scope(self):
  parents={r['geography_id']:r['parent_geography_id'] for r in self.tables['geography']}
  self.assertTrue(supports({'geo:2020:county:18141'},{'geo:2020:tract:18141000100'},parents))
  self.assertFalse(supports(set(),{'geo:2020:tract:18141000100'},parents))
  self.assertFalse(supports({'geo:2020:county:18141'},{'geo:2020:county:18097'},parents))
  for n in ('local_issue_geography','opportunity_geography'):self.assertIn('geography_id',self.spec[n]['primary_key'])
 def test_geographic_vintage_gate_and_unmatched_sets_preserved(self):
  for n in ('geography_alignment','geography_scope','geography_scheme'):
   ref=self.man['external_artifacts'][n];self.assertEqual(hashlib.sha256((ROOT/ref['path']).read_bytes()).hexdigest(),ref['sha256'])
  ids=json.load(open(OLD/'geographic_identifier_sets.json'))
  self.assertEqual(len(ids['cdc_vs_tiger']['right_only']),11)
  self.assertEqual(len(self.tables['geography_boundary']),3392)
  self.assertEqual({r['definition_vintage'] for r in self.tables['geography']},{'2020'})
 def test_crash_projection_retains_identity_county_unknown_time(self):
  old={r['evidence_id']:r for r in rows('crash_record',OLD)};cr={r['crash_id']:r for r in rows('crash',OLD)}
  for r in self.tables['crash_record']:
   o=old[r['evidence_id']];self.assertEqual(r['st_case'],cr[o['crash_id']]['st_case']);self.assertTrue(all(r[k]==v for k,v in o.items() if k!='crash_id'))
  self.assertEqual(sum(r['fatalities'] for r in self.tables['crash_record']),904)
  self.assertEqual(sum(r['hour'] is None for r in self.tables['crash_record']),1)
 def test_proposed_contribution_ownership_xor_and_edit_delete_boundary(self):
  fixture={'user_id':'fixture:user','type':'volunteered','hours':'2','direct_issue_id':None,'opportunity_id':'fixture:opportunity'}
  self.assertEqual(validate_contribution(fixture,'fixture:user'),'resolved through actual opportunity')
  fixture['hours']='3';validate_contribution(fixture,'fixture:user')
  with self.assertRaises(ValueError):validate_contribution(fixture,'fixture:other')
  fixture['direct_issue_id']='fixture:issue'
  with self.assertRaises(ValueError):validate_contribution(fixture,'fixture:user')
  # Only a pure synthetic dictionary; no fixture identifiers enter production records.
  self.assertFalse(any('fixture:' in json.dumps(r) for rs in self.tables.values() for r in rs))
 def test_directed_connections_and_no_fake_provider_or_activity(self):
  rules=' '.join(self.spec['connects']['integrity_rules']);self.assertIn('Reverse pair is distinct',rules)
  unique([{'requester':'a','addressee':'b'},{'requester':'b','addressee':'a'}],['requester','addressee'])
  self.assertNotIn('issue',self.tables);self.assertNotIn('contribution',self.tables)
  candidates=json.load(open(ROOT/'docs/review/official_candidates.json'))['candidates']
  self.assertTrue(all(r['production_opportunity_id'] is None and r['event_date'] is None for r in candidates))
 def test_comment_conditional_dependency_is_not_mislabeled_bcnf(self):
  comment=self.spec['comment'];conditional=comment['conditional_dependencies'][0]
  attributes={a['name'] for a in comment['attributes']}
  inferred=closure(conditional['determinant'],comment['functional_dependencies']+[conditional])
  self.assertIn('issue_id',inferred);self.assertNotEqual(inferred,attributes)
  self.assertIn('not 3NF',comment['normal_form'])
 def test_schema_keys_and_no_generic_domain_placeholders(self):
  for n,s in self.spec.items():
   attrs={a['name'] for a in s['attributes']}
   for k in s['candidate_keys']:self.assertEqual(closure(k,s['functional_dependencies']),attrs)
   for a in s['attributes']:self.assertNotIn('controlled vocabulary where',a['domain']);self.assertNotIn('opaque stable text identity; profile',a['domain'])
   for f in s['foreign_keys']:self.assertIn(f['target_attributes'],self.spec[f['target_relation']]['candidate_keys'])

if __name__=='__main__':unittest.main()
