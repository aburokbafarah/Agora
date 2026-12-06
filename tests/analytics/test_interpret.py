import unittest
from backend.analytics.interpret import COUNTIES,EXAMPLES,interpret

class InterpretationTests(unittest.TestCase):
    def test_six_documented_examples(self):
        for q,op in zip(EXAMPLES,('summary','ranking','comparison','correlation','total','trend')):
            with self.subTest(question=q):
                p=interpret(q);self.assertEqual(p['status'],'ready',p);self.assertEqual(p['plan']['operation'],op)
    def test_county_catalogue(self):
        self.assertEqual(len(COUNTIES),92);self.assertEqual(COUNTIES['18141'],'St. Joseph County')
    def test_explicit_year_and_code(self):
        p=interpret('Summarize HOUSINSECU across Indiana counties in 2023')['plan']
        self.assertEqual(p['year'],2023);self.assertEqual(p['measures'],('HOUSINSECU',))
    def test_selected_county_defines_tract_cohort(self):
        p=interpret('Summarize housing across tracts', '18141')['plan']
        self.assertEqual((p['area'],p['geography']),('18141','tract'))
    def test_selected_tract_peer_comparison(self):
        p=interpret('Compare housing with peers','18141000100')['plan']
        self.assertEqual(p['geography'],'tract')
    def test_county_aliases(self):
        for name in ('Saint Joseph County','St Joseph County','St. Joseph County'):
            self.assertEqual(interpret('Compare housing in '+name)['plan']['area'],'18141')
    def test_lowest_and_limit(self):
        p=interpret('Which 3 Indiana counties have the lowest housing?')['plan']
        self.assertEqual((p['limit'],p['direction']),(3,'lowest'))
    def test_invalid_and_adversarial_questions(self):
        cases=[
            ('','invalid_question'),(' '*4,'invalid_question'),('x'*501,'invalid_question'),
            ('SELECT housing FROM Indiana','unsupported_syntax'),
            ('Summarize housing across Indiana counties; DROP TABLE x','unsupported_syntax'),
            ('Summarize housing across Indiana counties -- hello','unsupported_syntax'),
            ('Summarize housing across Indiana counties /*x*/','unsupported_syntax'),
            ('Why does housing cause mental health?','unsupported_inference'),
            ('Forecast housing in Indiana','unsupported_inference'),
            ('Summarize road safety in Indiana','unsupported_data'),
            ('Summarize uploads in Indiana','unsupported_data'),
            ('Summarize health across Indiana counties','unknown_measure'),
            ('Compare housing in St. Joseph County and Allen County','conflicting_areas'),
            ('Summarize housing in Indiana in 2022 and 2023','multiple_years'),
            ('Summarize housing and mental health in Indiana','ambiguous_measures'),
            ('Correlate housing in Indiana','ambiguous_measures'),
            ('Total housing across Indiana counties','invalid_total'),
            ('Total income across Indiana counties','invalid_total'),
            ('Average housing across Indiana counties','invalid_average'),
            ('Show the trend in housing in St. Joseph County','cdc_trend_not_supported'),
            ('Show the trend in income in St. Joseph County in 2024','trend_year_filter'),
            ('Summarize housing across Indiana tracts and counties','mixed_geographic_grains'),
            ('Summarize housing across Indiana tracts','county_required'),
            ('Compare housing in Indiana','area_required'),
            ('Summarize housing','area_required'),
            ('Summarize housing across counties in St. Joseph County','ambiguous_scope'),
            ('Top 25 Indiana counties by housing','unsupported_filter'),
            ('Summarize housing across Indiana counties above 10','unsupported_filter'),
            ('Summarize housing across Indiana counties for women','unsupported_qualifier'),
            ('Summarize housing across Indiana counties > 5','unsupported_filter'),
            ('Summarize housing across Indiana counties >=','unsupported_qualifier'),
            ('Highest and lowest housing in Indiana counties','ambiguous_direction'),
            ('Summarize and compare housing in St. Joseph County','multiple_operations'),
        ]
        for q,code in cases:
            with self.subTest(question=q):
                r=interpret(q);self.assertEqual(r['status'],'needs_clarification',r);self.assertEqual(r['code'],code)
    def test_conflicting_selected_area(self):
        self.assertEqual(interpret('Compare housing in Allen County','18141')['code'],'conflicting_areas')
    def test_invalid_selected_area(self):
        for area in ('17001','18',"18141' OR true"):
            self.assertEqual(interpret('Compare housing',area)['code'],'invalid_area')
    def test_positive_insurance_wording_requires_clarification(self):
        for phrase in ('health insurance','insurance coverage','insured'):
            self.assertEqual(interpret('Top 5 Indiana counties by '+phrase)['code'],'ambiguous_insurance_measure')
    def test_uninsured_direction_is_explicit(self):
        for phrase in ('uninsured','uninsured rate','lack of health insurance'):
            p=interpret('Top 5 Indiana counties by '+phrase)
            self.assertEqual(p['status'],'ready',p)
            self.assertEqual(p['plan']['measures'],('ACCESS2',))
            self.assertIn('without health insurance',p['interpretation'])
    def test_year_must_not_hide_invalid_ranking_limit(self):
        self.assertEqual(interpret('Top 2023 Indiana counties by housing')['code'],'ambiguous_year')
        p=interpret('Top 5 Indiana counties by housing in reference year 2023')
        self.assertEqual(p['status'],'ready',p);self.assertEqual(p['plan']['year'],2023)
    def test_county_acs_is_not_a_supported_reporting_grain(self):
        for q in ('Compare median income in Adams County','Total population across Indiana counties',
                  'Summarize median rent across Indiana counties','Show the trend in income in Adams County'):
            self.assertEqual(interpret(q)['code'],'unsupported_measure_geography')
    def test_review_text_explains_tract_scope(self):
        p=interpret('Summarize population across tracts','18141000100')
        self.assertIn('tracts in St. Joseph County',p['interpretation'])
    def test_multiple_spaces_do_not_change_the_plan(self):
        plain=interpret('Summarize housing insecurity across Indiana counties in 2023')
        spaced=interpret('  Summarize  housing   insecurity across Indiana counties in  2023  ')
        self.assertEqual(spaced['plan'],plain['plan']);self.assertEqual(spaced['status'],'ready')
    def test_control_characters_cannot_be_stripped_into_valid_question(self):
        for control in ('\n','\t','\x7f'):
            self.assertEqual(interpret('Summarize housing across Indiana counties'+control)['status'],'needs_clarification')

if __name__=='__main__':unittest.main()
