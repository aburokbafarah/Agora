"""Run regressions plus review-contract tests without changing accepted test ledgers."""
import json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'scripts/data'))
from run_phase2_tests import Results
suite=unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromName(n) for n in ('test_pipeline','test_phase2','test_contract'))
r=unittest.TextTestRunner(verbosity=2,resultclass=Results).run(suite)
report={'run':r.testsRun,'passed':r.testsRun-len(r.errors)-len(r.failures)-len(r.skipped),'failures':len(r.failures),'errors':len(r.errors),'skips':len(r.skipped),'tests':r.records,'boundary':'file/synthetic contract checks only; no database/application/network connection tests'}
(ROOT/'docs/review/test_results.json').write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
raise SystemExit(0 if r.wasSuccessful() and not r.skipped else 1)
