"""Review publication ledger; file checks only, no database/network connection."""
import hashlib,json,sys,tarfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'scripts/data'))
from audit_phase2 import audit
B=ROOT/'data/curated/review-v3-candidate';R=ROOT/'data/curated/review-v3-repeat'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def verify():
 m=json.load(open(B/'manifest.json'));checks={}
 for name,entry in m['files'].items():
  assert sha(B/name)==entry['sha256'];assert (B/name).read_bytes()==(R/name).read_bytes()
 assert (B/'manifest.json').read_bytes()==(R/'manifest.json').read_bytes()
 checks['candidate_files_byte_identical']=len(m['files']);checks['candidate_manifests_identical']=True
 assert sha(ROOT/'scripts/review/consolidate.py')==m['generator_sha256'];assert sha(ROOT/'scripts/review/decisions.py')==m['policy_sha256']
 assert (ROOT/'data/manifests/curated/review-v3.json').read_bytes()==(B/'manifest.json').read_bytes()
 base=ROOT/'data/curated/phase2-v1-final';old=json.load(open(base/'manifest.json'))
 for name,entry in old['files'].items():assert sha(base/name)==entry['sha256'];assert (base/name).read_bytes()==(ROOT/'data/curated/phase2-v1-repeat'/name).read_bytes()
 assert (base/'manifest.json').read_bytes()==(ROOT/'data/manifests/curated/phase2-v1.json').read_bytes()
 for name,digest in old['input_checksums'].items():assert sha(ROOT/name)==digest
 checks['accepted_bundle_and_pinned_inputs_unchanged']=True
 for name,ref in m['external_artifacts'].items():assert sha(ROOT/ref['path'])==ref['sha256']
 checks['external_references_verified']=len(m['external_artifacts'])
 index=json.load(open(ROOT/'docs/review/audit_archive_index.json'));archive=ROOT/index['archive_path'];assert sha(archive)==index['archive_sha256']
 with tarfile.open(archive,'r:gz') as tar:
  for name,entry in index['members'].items():
   handle=tar.extractfile(name);data=handle.read();assert len(data)==entry['bytes'] and hashlib.sha256(data).hexdigest()==entry['sha256']
 assert sha(ROOT/'data/curated/review-v3-audit-repeat.tar.gz')==index['archive_sha256']
 checks['portable_audit_members_verified']=len(index['members']);checks['portable_audit_repeat_identical']=True
 test=json.load(open(ROOT/'docs/review/test_results.json'));assert test['failures']==test['errors']==test['skips']==0
 checks['tests']={k:test[k] for k in ('run','passed','failures','errors','skips')}
 checks['repository_audit']=audit();assert checks['repository_audit']['passed']
 checks['candidate_JSONL_bytes_actual']=sum(x['bytes'] for x in m['files'].values())
 checks['database_footprint']='estimated only; not measured';checks['database_loaded_rows']=0
 checks['substantive_projection']={'with_IRS':82741,'without_IRS':38091,'basis':{'usable_source_observation':33738,'geography':1789,'primary_boundary':1696,'source_indicator_definitions':20,'crash_record':848,'organization':44650},'excludes':'derived/censored/unavailable measurements; uncertainty; subtype duplicates; reference-boundary duplicate; snapshot duplicates; lineage; synthetic activity; team configuration'}
 checks['limitations']=['No SQL/authorization/concurrency/storage/performance/application/network connection testing.','External local archive is not off-device backup or proof of production disaster recovery.','Official listing identity/availability/eligibility and actual civic authorship/activity still require real input.']
 checks['passed']=True
 return checks
if __name__=='__main__':
 result=verify();(ROOT/'docs/review/verification.json').write_text(json.dumps(result,indent=2,sort_keys=True)+'\n');print(json.dumps(result,indent=2))
