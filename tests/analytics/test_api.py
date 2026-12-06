from contextlib import contextmanager
from types import SimpleNamespace
from decimal import Decimal
import unittest
from fastapi.testclient import TestClient
from backend.app import create_app
from backend.config import Settings
from backend.db import Database
from support import EmbeddedDatabase,fixture

class SqlFacade:
    def __init__(self,c):self.c=c;self.modes=[]
    @contextmanager
    def transaction(self,subject=None,*,read_only=False):
        self.modes.append(read_only)
        self.c.script('BEGIN; SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY;' if read_only else 'BEGIN;')
        try:yield self.c
        except Exception:
            self.c.script('ROLLBACK;');raise
        else:self.c.script('COMMIT;')
    def close(self):pass

class AnalyticsHttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.sql=EmbeddedDatabase();cls.db=SqlFacade(cls.sql)
        verifier=SimpleNamespace(client=SimpleNamespace(close=lambda:None))
        cls.client=TestClient(create_app(Settings(),cls.db,verifier))
    @classmethod
    def tearDownClass(cls):cls.client.close();cls.sql.close()
    def setUp(self):fixture(self.sql);self.db.modes.clear()
    def post(self,path='',**body):return self.client.post('/api/v1/analytics/'+(path or 'query'),json=body)
    def test_capabilities_need_no_database(self):
        r=self.client.get('/api/v1/analytics/capabilities')
        self.assertEqual(r.status_code,200);self.assertEqual(len(r.json()['measures']),9)
        self.assertFalse(self.db.modes)
    def test_interpret_does_not_execute(self):
        r=self.post('interpret',question='Summarize housing across Indiana counties')
        self.assertEqual(r.json()['status'],'ready');self.assertFalse(self.db.modes)
    def test_query_real_sql_and_serialization(self):
        r=self.post(question='Summarize housing across Indiana counties')
        self.assertEqual(r.status_code,200,r.text);data=r.json()
        self.assertIsInstance(data['result']['median'],str)
        self.assertEqual(Decimal(data['result']['median']),Decimal(20))
        self.assertEqual(data['sources'][0]['end_date'],'2023-12-31')
        self.assertEqual(self.db.modes,[True])
        self.assertEqual(r.headers['cache-control'],'no-store')
    def test_commands_rejected_before_database(self):
        r=self.post(question='Summarize housing; DROP TABLE users')
        self.assertEqual(r.status_code,200);self.assertEqual(r.json()['status'],'needs_clarification')
        self.assertFalse(self.db.modes)
    def test_strict_request_validation(self):
        for body in ({'question':'x','sql':'SELECT *'}, {'question':1}, {'question':' '*3},
                     {'question':'x'*501},{'question':'x\x00'}, {'question':'Compare housing','area':'17001'}):
            with self.subTest(body=body):self.assertEqual(self.post(**body).status_code,422)
        self.assertFalse(self.db.modes)
    def test_unknown_area_is_honest_unavailable(self):
        r=self.post(question='Compare housing',area='18999')
        self.assertEqual(r.status_code,200);self.assertEqual(r.json()['status'],'unavailable')
    def test_single_window_http(self):
        r=self.post(question='Show the trend in income in tract 18001000100')
        self.assertEqual(r.json()['code'],'insufficient_periods');self.assertIsNone(r.json()['result'])
    def test_correlation_http(self):
        r=self.post(question='Correlate housing and mental health across Indiana counties')
        self.assertEqual(r.json()['result']['r'],1);self.assertEqual(len(r.json()['sources']),2)
    def test_existing_health_route_unchanged(self):
        r=self.client.get('/api/v1/health')
        self.assertEqual(r.json(),{'status':'ok'});self.assertFalse(self.db.modes)
    def test_interpretation_is_reviewable_and_matches_query(self):
        body={'question':'Summarize housing across Indiana counties'}
        parsed=self.post('interpret',**body).json();answer=self.post(**body).json()
        self.assertIn('distribution',parsed['interpretation'])
        self.assertEqual(answer['interpretation'],parsed['interpretation'])
        self.assertEqual(answer['result']['kind'],'summary')
    def test_county_acs_never_opens_transaction(self):
        r=self.post(question='Compare median income',area='18001')
        self.assertEqual(r.json()['code'],'unsupported_measure_geography')
        self.assertFalse(self.db.modes)
    def test_insurance_direction_is_not_silently_reversed(self):
        r=self.post(question='Top 5 Indiana counties by health insurance')
        self.assertEqual(r.json()['code'],'ambiguous_insurance_measure');self.assertFalse(self.db.modes)
    def test_capabilities_expose_supported_geographic_grains(self):
        d=self.client.get('/api/v1/analytics/capabilities').json()
        measures={r['code']:r for r in d['measures']}
        self.assertEqual(d['version'],'curated-descriptive-v2')
        self.assertEqual(measures['B19013_001']['geographies'],['tract'])
        self.assertEqual(measures['HOUSINSECU']['geographies'],['county','tract'])

class TransactionModeTests(unittest.TestCase):
    def connection(self):
        class Connection:
            closed=False;autocommit=False
            def __init__(self):self.calls=[]
            @contextmanager
            def transaction(self):yield
            def execute(self,*args):self.calls.append(args)
            def rollback(self):pass
        db=Database(Settings(pool_size=1));db.slots.get();c=Connection();db.slots.put(c)
        return db,c
    def test_real_database_wrapper_sets_mode_before_subject(self):
        db,c=self.connection()
        with db.transaction(read_only=True):pass
        self.assertEqual(c.calls[0][0],'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY')
        self.assertIn('set_config',c.calls[1][0])
    def test_existing_callers_keep_default_transaction_mode(self):
        db,c=self.connection()
        with db.transaction():pass
        self.assertIn('set_config',c.calls[0][0]);self.assertEqual(c.calls[-1][0],'DISCARD ALL')

if __name__=='__main__':unittest.main()
