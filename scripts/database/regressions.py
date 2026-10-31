"""Run prior file/model regressions without rewriting historical review result files."""
import json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
for folder in ('scripts/data','scripts/review','scripts/review/closure'):sys.path.insert(0,str(ROOT/folder))
from run_phase2_tests import Results
suite=unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromName(n) for n in ('test_pipeline','test_phase2','test_contract','test_closure'))
r=unittest.TextTestRunner(verbosity=2,resultclass=Results).run(suite)
report={'tests_run':r.testsRun,'passed':r.testsRun-len(r.errors)-len(r.failures)-len(r.skipped),'failures':len(r.failures),'errors':len(r.errors),'skips':len(r.skipped),'tests':r.records,'scope':'Existing acquisition/curation and historical/current design file contracts; DB integration recorded separately.'}
(ROOT/'docs/implementation/regression_results.json').write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
raise SystemExit(0 if r.wasSuccessful() and not r.skipped else 1)
