"""Synthetic fixtures stay in memory/temp; bundle tests read only pinned production outputs."""
from collections import Counter
from decimal import Decimal
import hashlib
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import zipfile

import pyproj
import shapefile
from shapely.geometry import Polygon

import curate
from curate import (parse_acs, parse_yyyymm, parse_money, burden, identifier,
                    stable_id, canonical, unique, many_to_one_join, join_sets, valid_polygon, read_layer)
from design_constraints import check_comments, check_report, contribution_issue
import profile as profiler


class CleaningTests(unittest.TestCase):
    def test_acs_unavailable_suppressed_not_applicable_are_distinct(self):
        values = [parse_acs(t, a) for t, a in [('-666666666','-'),('-999999999','N'),('-888888888','(X)')]]
        self.assertEqual([v['status'] for v in values], ['unavailable','suppressed','not_applicable'])
        self.assertTrue(all(v['value'] is None for v in values))

    def test_censoring_preserves_bounds_without_exact_values(self):
        rows = [parse_acs('250001','250,000+'), parse_acs('99','100-'), parse_acs('3501','3,500+')]
        self.assertEqual([r['status'] for r in rows], ['top_coded','bottom_coded','top_coded'])
        self.assertEqual([r['censor_threshold'] for r in rows], ['250000','100','3500'])
        self.assertTrue(all(r['value'] is None for r in rows))

    def test_moe_specials_are_not_negative_uncertainty(self):
        self.assertIsNone(parse_acs('-222222222','**','moe')['value'])
        self.assertEqual(parse_acs('-333333333','***','moe')['status'],'moe_unavailable_censored_median')
        self.assertEqual(parse_acs('-555555555','*****','moe')['value'],'0')
        self.assertEqual(parse_acs('-555555555','*****')['status'],'invalid_sentinel_for_estimate')

    def test_missing_is_distinct_from_numeric_zero(self):
        self.assertEqual(parse_acs(None,None)['status'],'missing')
        self.assertEqual(parse_acs('',None)['status'],'missing')
        self.assertEqual(parse_acs('0',None),{'value':'0','status':'exact','censor_threshold':None})
        self.assertIsNone(parse_money(''))
        self.assertEqual(parse_money('0'),'0')

    def test_conflicting_or_unknown_annotations_are_not_used(self):
        self.assertEqual(parse_acs('200','N')['status'],'annotation_token_conflict')
        self.assertIsNone(parse_acs('200','unreviewed')['value'])
        self.assertEqual(parse_acs('-777777777',None)['status'],'invalid_numeric')

    def components(self):
        return {i:{'value':str(v),'status':'exact'} for i,v in {1:100,11:20,7:10,8:5,9:5,10:20}.items()}

    def test_burden_formula_and_retained_inputs(self):
        inputs=self.components(); before=canonical(inputs)
        self.assertEqual(burden(inputs)['value'],'50.000000')
        self.assertEqual(burden(inputs,True)['value'],'25.000000')
        self.assertEqual(burden(inputs)['denominator'],'80')
        self.assertEqual(canonical(inputs),before)

    def test_zero_and_negative_denominators_produce_no_rate(self):
        for total in ('20','0'):
            inputs=self.components();inputs[1]['value']=total
            self.assertEqual(burden(inputs)['status'],'nonpositive_denominator')
            self.assertIsNone(burden(inputs)['value'])

    def test_invalid_component_and_overlarge_numerator(self):
        inputs=self.components();inputs[7]={'value':None,'status':'suppressed'}
        self.assertEqual(burden(inputs)['status'],'invalid_component')
        inputs=self.components();inputs[7]['value']='1000'
        self.assertEqual(burden(inputs)['status'],'inconsistent_components')

    def test_identifier_leading_zeros_and_malformed_values(self):
        self.assertEqual(identifier('001234567',9),'001234567')
        for value in (1234567, '1234567', '00123456x', ' 001234567'):
            with self.assertRaises(ValueError):identifier(value,9)

    def test_irs_missing_zero_and_invalid_dates(self):
        self.assertEqual(parse_yyyymm(''),(None,'missing'))
        self.assertEqual(parse_yyyymm('000000'),(None,'zero_token'))
        self.assertEqual(parse_yyyymm('202612'),('2026-12','valid'))
        self.assertEqual(parse_yyyymm('202613'),(None,'invalid'))

    def test_signed_financial_values_and_invalid_numbers(self):
        self.assertEqual(parse_money('-440929'),'-440929')
        with self.assertRaises(ValueError):parse_money('NaN')
        with self.assertRaises(ValueError):parse_money('1.2')

    def test_stable_identifiers_and_canonical_order(self):
        self.assertEqual(stable_id('x',{'a':1,'b':2}),stable_id('x',{'b':2,'a':1}))
        self.assertNotEqual(stable_id('x','001'),stable_id('x','1'))


class IntegrationTests(unittest.TestCase):
    def test_join_preserves_grain_instead_of_fanout(self):
        children=[{'g':'a','measure':m} for m in ('A','B')]
        result=many_to_one_join(children,[{'id':'a'}],'g','id')
        self.assertEqual(len(result),2)

    def test_duplicate_join_parent_and_orphans_fail(self):
        with self.assertRaises(ValueError):many_to_one_join([{'g':'a'}],[{'id':'a'},{'id':'a'}],'g','id')
        with self.assertRaises(ValueError):many_to_one_join([{'g':'b'}],[{'id':'a'}],'g','id')

    def test_duplicate_and_missing_candidate_keys_fail(self):
        with self.assertRaises(ValueError):unique([{'a':'x'},{'a':'x'}],['a'])
        with self.assertRaises(ValueError):unique([{'a':None}],['a'])

    def test_both_unmatched_sets_are_retained(self):
        self.assertEqual(join_sets({'a','b'},{'b','c'}),{'matched':['b'],'left_only':['a'],'right_only':['c']})

    def test_invalid_polygon_repair_is_explicit_and_raw_is_unchanged(self):
        raw=Polygon([(0,0),(1,1),(0,1),(1,0),(0,0)]); before=raw.wkb
        result,repaired,reason=valid_polygon(raw)
        self.assertTrue(repaired);self.assertTrue(result.is_valid)
        self.assertNotEqual(reason,'Valid Geometry');self.assertEqual(raw.wkb,before)

    def test_declared_crs_is_checked_not_guessed_from_coordinates(self):
        shp,shx,dbf=io.BytesIO(),io.BytesIO(),io.BytesIO()
        writer=shapefile.Writer(shp=shp,shx=shx,dbf=dbf,shapeType=shapefile.POLYGON)
        writer.field('GEOID','C',11);writer.poly([[(0,0),(0,1),(1,1),(1,0),(0,0)]]);writer.record('18001000100');writer.close()
        archive=io.BytesIO()
        with zipfile.ZipFile(archive,'w') as z:
            for ext,value in [('shp',shp.getvalue()),('shx',shx.getvalue()),('dbf',dbf.getvalue()),
                              ('prj',pyproj.CRS.from_epsg(4326).to_wkt().encode())]:z.writestr('fixture.'+ext,value)
        with self.assertRaises(ValueError):read_layer(archive.getvalue())

    def test_lineage_checksum_detects_changed_raw_bytes(self):
        with tempfile.TemporaryDirectory() as directory,patch.object(profiler,'ROOT',Path(directory)):
            target=Path(directory)/'data/raw/run/value.json';target.parent.mkdir(parents=True);target.write_bytes(b'[]')
            asset={'path':'data/raw/run/value.json','bytes':2,'sha256':hashlib.sha256(b'[]').hexdigest()}
            self.assertEqual(profiler.asset_bytes(asset),b'[]')
            target.write_bytes(b'{}')
            with self.assertRaises(ValueError):profiler.asset_bytes(asset)


class ApplicationDesignTests(unittest.TestCase):
    def test_same_issue_replies_and_cross_issue_rejection(self):
        comments=[{'comment_id':'a','issue_id':'i'},{'comment_id':'b','issue_id':'i'},{'comment_id':'c','issue_id':'j'}]
        check_comments(comments,[{'child_comment_id':'b','parent_comment_id':'a'}])
        with self.assertRaises(ValueError):check_comments(comments,[{'child_comment_id':'c','parent_comment_id':'a'}])

    def test_reply_cycles_are_rejected(self):
        comments=[{'comment_id':'a','issue_id':'i'},{'comment_id':'b','issue_id':'i'}]
        with self.assertRaises(ValueError):check_comments(comments,[{'child_comment_id':'a','parent_comment_id':'b'},
                                                                 {'child_comment_id':'b','parent_comment_id':'a'}])

    def test_optional_reviewer_and_exactly_one_report_target(self):
        check_report({'issue_id':'i','comment_id':None,'reviewer_id':None,'status':'pending'}, {'admin'}, {'i'}, {'c'})
        for report in ({'issue_id':'i','comment_id':'c','status':'pending'},
                       {'issue_id':None,'comment_id':None,'status':'pending'},
                       {'issue_id':'i','reviewer_id':'other','status':'pending'},
                       {'issue_id':'i','reviewer_id':None,'status':'dismissed'}):
            with self.assertRaises(ValueError):check_report(report,{'admin'},{'i'},{'c'})

    def test_contribution_issue_is_derived_from_opportunity(self):
        self.assertEqual(contribution_issue('c',[],[{'contribution_id':'c','opportunity_id':'o'}],
                                            [{'opportunity_id':'o','issue_id':'i'}]),'i')
        with self.assertRaises(ValueError):contribution_issue('c',[{'contribution_id':'c','issue_id':'j'}],
                     [{'contribution_id':'c','opportunity_id':'o'}],[{'opportunity_id':'o','issue_id':'i'}])


FINAL=curate.ROOT/'data/curated/phase2-v1-final'
REPEAT=curate.ROOT/'data/curated/phase2-v1-repeat'


@unittest.skipUnless((FINAL/'manifest.json').exists() and (REPEAT/'manifest.json').exists(), 'Run both documented pinned builds first')
class ProductionAcceptanceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest=json.loads((FINAL/'manifest.json').read_text())
    def rows(self,name):
        return [json.loads(line) for line in (FINAL/(name+'.jsonl')).open()]

    def test_all_pinned_outputs_and_manifests_repeat_byte_for_byte(self):
        self.assertEqual((FINAL/'manifest.json').read_bytes(),(REPEAT/'manifest.json').read_bytes())
        for name,entry in self.manifest['files'].items():
            a,b=(FINAL/name).read_bytes(),(REPEAT/name).read_bytes()
            self.assertEqual(a,b,name);self.assertEqual(hashlib.sha256(a).hexdigest(),entry['sha256'])

    def test_exact_scope_counts_and_five_substantive_relations(self):
        counts=self.manifest['relation_counts']
        self.assertEqual(counts['geography'],1789);self.assertEqual(counts['geography_boundary'],3392)
        self.assertEqual(counts['source_observation'],33854);self.assertEqual(counts['crash'],848)
        self.assertEqual(counts['organization'],44650);self.assertEqual(counts['indicator'],22)
        self.assertEqual(len(self.manifest['substantive_count_basis']),5)
        self.assertGreater(self.manifest['substantive_total'],10000)
        self.assertEqual(self.manifest['database_loaded_rows_created'],0)

    def test_all_geographies_kept_and_missing_cdc_not_filled(self):
        ids=json.loads((FINAL/'geographic_identifier_sets.json').read_text())
        self.assertEqual(len(ids['cdc_vs_tiger']['right_only']),11)
        self.assertEqual(ids['cdc_vs_tiger']['left_only'],[])
        self.assertEqual(len(ids['st_joseph_cdc_vs_tiger']['matched']),82)
        self.assertEqual(ids['acs_vs_tiger']['left_only'],[])
        series={r['series_id']:r for r in self.rows('observation_series')}
        cdc=[r for r in self.rows('observation') if series[r['series_id']]['version_id'].endswith('-cdc')]
        self.assertEqual(len(cdc),10110)
        self.assertEqual({series[r['series_id']]['indicator_id'].split(':')[-1] for r in cdc},set(curate.json.loads(curate.RULES_PATH.read_text())['initial_cdc']))

    def test_censored_and_unavailable_estimates_never_become_exact_numbers(self):
        rows=self.rows('observation');counts=Counter(r['quality_status'] for r in rows)
        self.assertEqual(counts['top_coded'],2);self.assertEqual(counts['bottom_coded'],1)
        self.assertEqual(counts['unavailable'],113)
        self.assertTrue(all(r['value'] is None for r in rows if r['quality_status']!='exact'))

    def test_county_crash_counts_do_not_fanout(self):
        rows=json.loads((FINAL/'county_crash_summary.json').read_text())
        self.assertEqual(sum(r['crashes'] for r in rows),848)
        self.assertEqual(sum(r['fatalities'] for r in rows),904)
        local=next(r for r in rows if r['county_geography_id']=='geo:2020:county:18141')
        self.assertEqual(local['crashes'],28)
        unknown=[r for r in self.rows('crash_record') if r['hour'] is None or r['minute'] is None]
        self.assertEqual(len(unknown),1);self.assertIsNone(unknown[0]['hour']);self.assertIsNone(unknown[0]['minute'])
        self.assertFalse(any('timestamp' in r for r in self.rows('crash_record')))

    def test_no_address_or_fake_civic_activity(self):
        self.assertTrue(all('street' not in r and 'zip' not in r and 'ico' not in r for r in self.rows('organization_snapshot')))
        for name in ('user','issue','opportunity','contribution','participation','issue_evidence'):
            self.assertNotIn(name,self.manifest['relation_counts'])
        self.assertTrue(all(r['actor_user_id'] is None for r in self.rows('curation_release')))

    def test_absent_cdc_footnotes_are_not_invented(self):
        records={r['record_id'] for r in self.rows('source_record') if r['disposition']=='accepted' and 'measureid' in r['source_key']}
        fields=set()
        for line in (FINAL/'source_value.jsonl').open():
            row=json.loads(line)
            if row['record_id'] in records: fields.add(row['field_name'])
        self.assertNotIn('data_value_footnote',fields)
        self.assertNotIn('data_value_footnote_symbol',fields)
        self.assertIn('data_value',fields)

    def test_actual_keys_lineage_integrity_and_source_reconciliation(self):
        validation=json.loads((FINAL/'validation.json').read_text())
        self.assertEqual(validation['duplicate_candidate_keys'],0);self.assertEqual(validation['unintended_orphans'],0)
        self.assertTrue(validation['join_preserved_observation_count'])
        for name,row in json.loads((FINAL/'reconciliation.json').read_text()).items():
            self.assertEqual(row['source_rows'],row['accepted']+row['excluded']+row['rejected'],name)
        self.assertEqual(len(self.rows('source_observation')),33854)

    def test_both_polygon_layers_valid_and_vintage_difference_visible(self):
        gis=json.loads((FINAL/'geography_validation.json').read_text())
        self.assertEqual(gis['valid_retained_polygons'],1696);self.assertEqual(gis['reference_polygons'],1696)
        self.assertEqual(gis['repairs'],[]);self.assertEqual(gis['reference_repairs'],0)
        self.assertEqual(gis['overlaps'],[]);self.assertEqual(gis['reference_overlaps'],[])
        self.assertTrue(any(float(r['intersection_over_union'])<.9 for r in gis['vintage_comparison']))
        self.assertEqual(len(self.rows('geometry_layer')),2)

class LineageAndDesignTests(unittest.TestCase):
    def test_wrong_capture_or_excluded_lineage_is_rejected(self):
        from verify_phase2 import source_version_matches
        records={'r':{'asset_id':'a','disposition':'accepted','source_key':'{"id":"001"}'}}
        assets={'a':{'version_id':'v1'}}
        self.assertEqual(source_version_matches('r','v1',records,assets),{'id':'001'})
        with self.assertRaises(ValueError):source_version_matches('r','v2',records,assets)
        records['r']['disposition']='excluded_measure'
        with self.assertRaises(ValueError):source_version_matches('r','v1',records,assets)

    def test_conceptual_keys_isa_and_ternary_citation_are_explicit(self):
        model=json.loads((curate.ROOT/'docs/model/conceptual_model.json').read_text())
        citation=next(r for r in model['relationships'] if r['name']=='Cites')
        self.assertEqual({p['entity'] for p in citation['participants']},{'Issue','Evidence','User'})
        self.assertEqual(citation['joint_key'],['Issue','Evidence'])
        self.assertNotIn('issue_id',model['entities']['Comment']['attributes'])
        self.assertNotIn('geography_id',model['entities']['Observation']['attributes'])
        self.assertTrue(model['entities']['Column']['weak'])
        self.assertTrue(model['entities']['AnalysisResult']['weak'])
        self.assertTrue(any(r['parent']=='DatasetVersion' and 'GeometryLayer' in r['children'] for r in model['isa']))

    def test_fd_worksheet_uses_semantic_alternate_keys(self):
        from relational_design import closure
        schema=json.loads((curate.ROOT/'docs/model/relational_schema.json').read_text())
        specs={r['relation']:r for r in schema['relation_specs']}
        self.assertIn(['ein'],specs['organization']['candidate_keys'])
        self.assertIn(['year','st_case'],specs['crash']['candidate_keys'])
        self.assertIn(['series_id','geography_id'],specs['observation']['candidate_keys'])
        self.assertNotIn('password_hash',{a['name'] for a in specs['user']['attributes']})
        self.assertNotIn('score',{a['name'] for a in specs['recommends_user']['attributes']})
        for relation in specs.values():
            for fd in relation['functional_dependencies']:
                self.assertEqual(closure(fd['determinant'],relation['functional_dependencies']),
                                 {a['name'] for a in relation['attributes']})


if __name__=='__main__':unittest.main()
