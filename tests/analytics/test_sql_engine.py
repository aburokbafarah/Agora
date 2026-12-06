"""Execute real parameterized project SQL against synthetic in-memory PostgreSQL."""
import unittest
from unittest.mock import patch
from decimal import Decimal
from statistics import correlation
from backend.analytics.engine import run
from support import EmbeddedDatabase,fixture,observation,insert

class SqlEngineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):cls.db=EmbeddedDatabase()
    @classmethod
    def tearDownClass(cls):cls.db.close()
    def setUp(self):fixture(self.db)
    def test_summary_known_answer_and_missingness(self):
        r=run(self.db,'Summarize housing across Indiana counties')
        self.assertEqual(r['status'],'ok',r)
        self.assertEqual(r['result'],dict(kind='summary',minimum=Decimal(10),median=Decimal(20),maximum=Decimal(50)))
        self.assertEqual(r['coverage'],dict(input_rows=8,reported_areas=7,expected_areas=8,duplicate_areas=1,
                                          usable_areas=5,missing_areas=1,excluded_reported_areas=2))
        self.assertEqual(len(r['sources'][0]['input_evidence_ids']),5)
    def test_highest_excludes_duplicate_and_suppressed(self):
        r=run(self.db,'Top 2 Indiana counties by housing')
        self.assertEqual([v['value'] for v in r['result']['items']],[Decimal(50),Decimal(40)])
    def test_lowest_tie_break(self):
        r=run(self.db,'Lowest 3 Indiana counties by housing')
        self.assertEqual([v['geoid'] for v in r['result']['items']],['18001','18003','18005'])
    def test_comparison_midrank_and_gap(self):
        r=run(self.db,'Compare housing in Indiana counties','18005')
        self.assertEqual(r['result']['midrank_percentile'],40)
        self.assertEqual(r['result']['gap_from_area_median'],0)
        self.assertEqual(r['result']['gap_unit'],'percentage points')
    def test_missing_selected_value(self):
        r=run(self.db,'Compare housing with peers','18011')
        self.assertEqual(r['code'],'selected_value_unavailable')
    def test_not_enough_peers(self):
        self.db.execute("DELETE FROM agora.api_observation WHERE code=%s AND geoid=%s",('HOUSINSECU','18009'))
        self.assertEqual(run(self.db,'Compare housing','18001')['code'],'insufficient_peers')
    def test_partial_population_sum(self):
        r=run(self.db,'Total population across tracts in Adams County')
        self.assertEqual(r['result']['sum_of_available_population_estimates'],600)
        self.assertFalse(r['result']['complete_reporting_coverage'])
    def test_complete_population_sum(self):
        for n in range(4,7):observation(self.db,'B01003_001',f'18001{n:04}00',100)
        r=run(self.db,'Total population across tracts in Adams County')
        self.assertEqual(r['result']['sum_of_available_population_estimates'],900)
        self.assertTrue(r['result']['complete_reporting_coverage'])
    def test_correlation_known_answer(self):
        r=run(self.db,'Correlate housing and mental health across Indiana counties')
        self.assertEqual(r['status'],'ok',r);self.assertEqual(r['result']['r'],1)
        self.assertEqual(r['result']['paired_areas'],5)
        self.assertEqual(len(r['sources'][0]['input_evidence_ids']),5)
    def test_pairwise_missingness(self):
        self.db.execute("UPDATE agora.api_observation SET value=NULL WHERE code=%s AND geoid=%s",('MHLTH','18009'))
        r=run(self.db,'Correlate housing and mental health across Indiana counties')
        self.assertEqual(r['code'],'insufficient_pairs');self.assertEqual(r['paired_areas'],4)
    def test_constant_measure(self):
        self.db.execute("UPDATE agora.api_observation SET value=1 WHERE code=%s",('MHLTH',))
        self.assertEqual(run(self.db,'Correlate housing and mental health across Indiana counties')['code'],'constant_measure')
    def test_display_limit_is_not_a_statistical_sample(self):
        for n in range(1,102):
            g=f'18001{n+100:04}00'
            insert(self.db,'api_geography',geography_id=f'geo:2020:tract:{g}',geo_type='tract',
                definition_vintage='2020',geoid=g,parent_geography_id='geo:2020:county:18001')
            observation(self.db,'HOUSINSECU',g,Decimal(n)/10)
            observation(self.db,'MHLTH',g,Decimal(n)/5 if n<101 else 0)
        r=run(self.db,'Correlate housing and mental health across tracts in Adams County')
        self.assertEqual(r['result']['paired_areas'],101);self.assertEqual(len(r['result']['points']),100)
        self.assertTrue(r['result']['display_limit_only'])
        self.assertEqual(r['result']['r'],round(correlation(list(range(1,102)),list(range(2,201,2))+[0]),6))
        self.assertNotEqual(r['result']['r'],1)
        self.assertEqual(len(r['sources'][0]['input_evidence_ids']),101)
    def test_cohort_limit_refuses_instead_of_sampling(self):
        with patch('backend.analytics.engine.MAX_AREAS',3):
            self.assertEqual(run(self.db,'Summarize housing across Indiana counties')['code'],'cohort_limit')
    def test_incompatible_populations(self):
        self.db.execute("UPDATE agora.api_observation SET universe=%s WHERE code=%s",('Different population','MHLTH'))
        self.assertEqual(run(self.db,'Correlate housing and mental health across Indiana counties')['code'],'incompatible_contexts')
    def test_single_period_does_not_become_trend(self):
        r=run(self.db,'Show the trend in income in tract 18001000100')
        self.assertEqual(r['code'],'insufficient_periods');self.assertEqual(r['available_periods'],1)
    def add_period(self,start='2010-01-01',end='2014-12-31',**changes):
        observation(self.db,'B19013_001','18001000100',40000,evidence_id='previous-income',series_id='previous-income',
            period_id='previous',start_date=start,end_date=end,version_id='previous-fixture',**changes)
    def test_compatible_nonoverlapping_windows(self):
        self.add_period();r=run(self.db,'Show the trend in income in tract 18001000100')
        self.assertEqual(r['status'],'ok',r);self.assertEqual(r['result']['absolute_change'],10000)
        self.assertEqual(len(r['sources']),2)
    def test_overlapping_windows_rejected(self):
        self.add_period(start='2019-01-01',end='2023-12-31')
        self.assertEqual(run(self.db,'Show the trend in income in tract 18001000100')['code'],'overlapping_or_duplicate_windows')
    def test_changed_units_rejected(self):
        self.add_period(unit='USD_2014')
        self.assertEqual(run(self.db,'Show the trend in income in tract 18001000100')['code'],'incompatible_periods')
    def test_missing_trend_point_rejected(self):
        self.add_period(quality_status='suppressed')
        self.assertEqual(run(self.db,'Show the trend in income in tract 18001000100')['code'],'incomplete_periods')
    def test_county_acs_is_clarified_before_query(self):
        r=run(self.db,'Compare median income in Adams County')
        self.assertEqual(r['code'],'unsupported_measure_geography');self.assertFalse(self.db.calls)
    def test_baseline_fixture_matches_runtime_units_and_uncertainty(self):
        rows=self.db.execute('SELECT * FROM agora.api_observation').fetchall()
        for r in rows:
            if r['code'].startswith('B'):
                self.assertEqual(len(r['geoid']),11)
                self.assertEqual(r['moe_status'],'exact');self.assertIsNone(r['ci_low'])
                if r['code']=='B01003_001':self.assertEqual(r['unit'],'persons')
            elif r['value'] is not None:
                self.assertTrue(0<=r['ci_low']<=r['value']<=r['ci_high']<=100)
                self.assertEqual(r['moe_status'],'not_provided')
    def test_correlation_axes_are_explicit(self):
        r=run(self.db,'Correlate mental health and housing across Indiana counties')
        self.assertEqual(r['result']['kind'],'correlation')
        self.assertEqual(r['result']['axes']['x']['code'],'HOUSINSECU')
        self.assertEqual(r['result']['axes']['y']['code'],'MHLTH')
        self.assertEqual(r['coverage']['x_without_y'],0)
        self.assertEqual(r['coverage']['y_without_x'],0)
        self.assertIn('Pearson',r['interpretation'])
    def test_single_measure_metadata_comes_from_database(self):
        r=run(self.db,'Top 2 Indiana counties by housing')
        self.assertEqual(r['measure']['unit'],'percent')
        self.assertEqual(r['measure']['universe'],'Adults aged 18 or older')
        self.assertEqual(r['result']['kind'],'ranking')
    def test_unknown_geography(self):
        self.assertEqual(run(self.db,'Compare housing','18999')['code'],'unknown_or_ambiguous_area')
    def test_missing_year(self):
        self.assertEqual(run(self.db,'Summarize housing across Indiana counties in 2022')['code'],'no_data')
    def test_duplicate_release_not_silently_selected(self):
        observation(self.db,'HOUSINSECU','18001',99,series_id='other-release',evidence_id='other-release')
        self.assertEqual(run(self.db,'Summarize housing across Indiana counties')['code'],'ambiguous_release')
    def test_nonfinite_values_excluded(self):
        self.db.execute("UPDATE agora.api_observation SET value='NaN'::numeric WHERE code=%s AND geoid=%s",('HOUSINSECU','18009'))
        r=run(self.db,'Summarize housing across Indiana counties')
        self.assertEqual(r['coverage']['usable_areas'],4);self.assertEqual(r['result']['maximum'],40)
    def test_no_usable_values(self):
        self.db.execute("UPDATE agora.api_observation SET value=NULL WHERE code=%s",('HOUSINSECU',))
        self.assertEqual(run(self.db,'Summarize housing across Indiana counties')['code'],'no_usable_values')
    def test_commands_never_reach_database(self):
        r=run(self.db,'Summarize housing across Indiana counties; DROP TABLE x')
        self.assertEqual(r['status'],'needs_clarification');self.assertFalse(self.db.calls)
    def test_all_generated_engine_queries_are_selects(self):
        run(self.db,'Correlate housing and mental health across Indiana counties')
        for sql,params in self.db.calls:
            tokens=' '.join(line for line in sql.splitlines() if not line.startswith('--')).lstrip()
            self.assertTrue(tokens.startswith(('SELECT','WITH')),tokens)
            self.assertNotIn('housing across Indiana',sql)
    def test_snapshot_is_read_only(self):
        self.db.script('BEGIN; SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY;')
        try:
            r=run(self.db,'Summarize housing across Indiana counties');self.assertEqual(r['status'],'ok')
            with self.assertRaisesRegex(RuntimeError,'25006'):
                self.db.execute('DELETE FROM agora.api_observation')
        finally:self.db.script('ROLLBACK;')

if __name__=='__main__':unittest.main()
