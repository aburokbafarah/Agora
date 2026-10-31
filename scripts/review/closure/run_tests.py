"""Run historical regressions and focused closure contracts; save actual per-test results."""
import json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(ROOT/'scripts/data'));sys.path.insert(0,str(ROOT/'scripts/review'))
from run_phase2_tests import Results
suite=unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromName(n) for n in ('test_pipeline','test_phase2','test_contract','test_closure'))
r=unittest.TextTestRunner(verbosity=2,resultclass=Results).run(suite)
report={'model_version':'closure-v1','tests_run':r.testsRun,'passed':r.testsRun-len(r.errors)-len(r.failures)-len(r.skipped),'failures':len(r.failures),'errors':len(r.errors),'skips':len(r.skipped),'tests':r.records,'boundary':'File and synthetic policy/model contracts only; no SQL/Auth/application/network/concurrency enforcement tests. Historical 40-contract tests use preserved preclosure40 model, not a substitute for current-model tests.'}
(ROOT/'docs/review/closure_test_results.json').write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
raise SystemExit(0 if r.wasSuccessful() and not r.skipped else 1)
