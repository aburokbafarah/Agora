"""Canonical complete backend suite; records actual test sources and results."""
import hashlib,json,sys,time,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT));sys.path.insert(0,str(ROOT/'scripts/database'))
from accept_local import Results

def main():
 start=time.monotonic()
 suite=unittest.defaultTestLoader.discover(str(ROOT/'tests/backend'),pattern='test_*.py')
 result=unittest.TextTestRunner(verbosity=2,resultclass=Results).run(suite)
 sources=[{'path':str(p.relative_to(ROOT)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size} for p in sorted((ROOT/'tests/backend').glob('*.py'))]
 report={'tests_run':result.testsRun,'passed':result.testsRun-len(result.failures)-len(result.errors)-len(result.skipped),'failures':len(result.failures),'errors':len(result.errors),'skips':len(result.skipped),'tests':result.records,'test_sources':sources,'elapsed_seconds':round(time.monotonic()-start,3),'environment':'Actual restricted local PostgreSQL login + ASGI HTTP integration; signed test-only tokens/mocked fixed-origin JWKS; controllable monotonic clock, no sleep-based retry tests.','hosted_supabase_verified':False}
 (ROOT/'docs/implementation/backend_test_results.json').write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
 raise SystemExit(0 if result.wasSuccessful() and not result.skipped else 1)
if __name__=='__main__':main()
