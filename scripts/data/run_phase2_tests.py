"""Run the Phase 1 regression and Phase 2 contracts; publish individual results."""
import json
from pathlib import Path
import unittest

ROOT=Path(__file__).resolve().parents[2]
class Results(unittest.TextTestResult):
    def startTest(self,test):
        super().startTest(test)
        self.records.append({'name':test.id(),'what_it_verifies':test._testMethodName.removeprefix('test_').replace('_',' ')})
    def addSuccess(self,test):
        super().addSuccess(test);self.records[-1]['result']='passed'
    def addFailure(self,test,err):
        super().addFailure(test,err);self.records[-1]['result']='failed'
    def addError(self,test,err):
        super().addError(test,err);self.records[-1]['result']='error'
    def addSkip(self,test,reason):
        super().addSkip(test,reason);self.records[-1].update(result='skipped',reason=reason)
    def __init__(self,*args,**kwargs):super().__init__(*args,**kwargs);self.records=[]

if __name__=='__main__':
    suite=unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromName(n) for n in ('test_pipeline','test_phase2'))
    result=unittest.TextTestRunner(verbosity=2,resultclass=Results).run(suite)
    report={'tests_run':result.testsRun,'failures':len(result.failures),'errors':len(result.errors),
            'skipped':len(result.skipped),'passed':result.testsRun-len(result.failures)-len(result.errors)-len(result.skipped),
            'tests':result.records,'limitations':['Python contracts and file-level data checks only; no database, authorization, UI, concurrency or deployed-service tests.']}
    (ROOT/'docs/data/phase2_test_results.json').write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
    raise SystemExit(0 if result.wasSuccessful() and not result.skipped else 1)
