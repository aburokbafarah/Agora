"""Non-overwriting technical package only. Never connects to a database."""
from pathlib import Path
import hashlib,json,re,subprocess,zipfile
ROOT=Path(__file__).resolve().parents[2]
def sha(b):return hashlib.sha256(b).hexdigest()
def package():
 files={}
 def add(p):
  p=Path(p)
  if p.is_file() and not p.is_symlink():files[p.relative_to(ROOT).as_posix()]=p.read_bytes()
 for folder in ['backend','api','tests/backend','scripts/database','scripts/data','scripts/review','db']:
  for p in (ROOT/folder).rglob('*'):
   if '__pycache__' in p.parts or p.name=='configure_census.py':continue
   if p.suffix in ('.py','.sql','.md','.json','.txt'):add(p)
 for p in (ROOT/'docs/review/model').glob('*'):
  if not p.name.startswith('baseline_') and p.suffix in ('.md','.json','.svg','.png','.html'):add(p)
 for name in ['DESIGN_CLOSURE.md','STAGE3_SLICE.md','stage3_scope.json','LIFECYCLE_CONTRACT.md','COMPATIBILITY_CONTRACT.md','REPLY_PROVIDER_DECISIONS.md']:
  add(ROOT/'docs/review'/name)
 for name in ['BACKEND_ACCEPTANCE.md','BACKEND_SCHEMA_NOTES.md','LOCAL_DATABASE_ACCEPTANCE.md','PUBLICATION_PROTOCOL.md','backend_test_results.json','backend_reconciliation.json','backend_security_inspection.json','backend_v1_test_inventory.json','database_test_results.json','correction_test_results.json','regression_results.json','measurements.json','load_results.json','load_attempts.json']:
  add(ROOT/'docs/implementation'/name)
 for name in ['DEMO_CODE_MAP.md','DEMO_PRACTICE.md']:add(ROOT/'team-handoff/06_IMPLEMENTATION_AND_TESTING'/name)
 for name in ['requirements.txt','data/phase2_rules.json','data/sources.json','data/manifests/curated/stage3-v1.json']:add(ROOT/name)
 branch=subprocess.check_output(['git','branch','--show-current'],cwd=ROOT,text=True).strip();head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
 tests={n:json.loads((ROOT/'docs/implementation'/f'{n}.json').read_text())['passed'] for n in ['backend_test_results','database_test_results','correction_test_results','regression_results']}
 readme=f'''# Agora backend technical review

Start: docs/implementation/BACKEND_ACCEPTANCE.md, backend/queries.py and app.py, migrations 0010/0011/0012, then saved backend test/security/reconciliation JSON. Demo map/practice are included at their repository-relative paths. All code is current uncommitted working-tree material on `{branch}`, HEAD `{head}`; no commit/deployment is represented by this archive.

Runtime code never imports developer common.py. The actual login is restricted; signed Auth tests use ephemeral generated keys and a mocked fixed-origin JWKS transport, not a live provider or a deployed bypass. No tokens/private signing keys/runtime credential file are bundled. v2 corrects bounded single-flight JWKS failure backoff (virtual-clock tests), safe authenticated comment ownership, and explicit no-store headers. The actual existing API test source was found in the repository but accidentally omitted from v1; it is included here together with all new test sources/helpers. No historical test execution was reconstructed. Normal runtime Auth fails closed without actual Supabase configuration.

## Included and excluded context

All 0001–0012 migrations, runner/local operator setup, schema/security constraints and read tools are included. The full closure-v1 model/diagrams show 42 proposed relations; only 24 domain relations are implemented, with four operational metadata tables and Comment.revision detailed in BACKEND_SCHEMA_NOTES. Historical scope JSON still says zero loaded as of design; current counts are in backend_reconciliation. Some older report/model links refer to intentionally excluded historical/source artifacts. Essential backend code/security/contract/demo documents are present; follow this README/acceptance rather than assuming the full-model diagram is the physical schema.

Saved pass counts: {tests}. These are actual local ASGI HTTP/restricted TCP PostgreSQL results, not hosted verification. Tests temporarily committed clearly marked civic fixtures for independent connections and removed all of them; no source data changed. Prior publication/loader corrections pass. Starlette emitted its HTTPX test-client deprecation warning. No full terminal log, live provider attestation, network-server acceptance or deployed performance proof is claimed.

## Reproduction / safety

Install pinned requirements only when authorized. For a fresh machine, recognized isolated PostgreSQL and checksum-matching accepted projection/raw prerequisites are required; excluded datasets are named in the Stage 3 manifest. No data or team export is included. Runtime config template has placeholders only; operator provision_backend.py generates a private ignored mode-0600 credential. Do not copy credentials/cluster/markers from another computer or point scripts at shared Supabase.

Order: existing pinned source foundation → migrate.py (0001–0011 checksum-locked) → provision_backend.py → tests/backend/run_tests.py → test_corrections.py → accept_local.py → regressions.py → inspect_backend.py. Source loading, if needed on a fresh target, follows its existing manifest/load protocol and requires external accepted inputs. Existing production files/SQL migration history must not be overwritten. API run command is in acceptance; no web service is started by packaging. Legacy regression helpers are present, but the full 87 tests also require original repository documents/history/accepted files intentionally excluded. verify_corrections.py/inspect_backend.py need the prior local-db-v1/backend-v1 review ZIP for historical migration comparison, also excluded to avoid recursive packages.

The package alone supports static review and checksum verification; database/API tests need the dedicated database, private login and accepted inputs. No managed Auth account, fake auth.users, provider/project access, frontend caller or hosted connection is bundled. Root requirements/ASGI adapter are prepared; existing SPA routing was not changed/deployed. Official Auth/platform references and all remaining blockers are in acceptance.

## Scan and manifest

MANIFEST.json lists every other member's path, size and SHA-256; separate index records archive/manifest hashes. Every member is read back and checked. Text is scanned for exact existing private Census/runtime credential values in memory, common token/private-key/authenticated-URL/query-secret patterns. Known dummy rejection strings in tests are not credentials. Raster diagrams are not OCR-scanned; this bounded scan is not a guarantee against unknown/encoded secrets. Any packaging-only redactions are recorded in the index; originals remain unchanged. Datasets, .env/private configuration, actual JWT/signing keys, environments, database storage/dumps, existing archives, node_modules and unrelated frontend are excluded. This is the explicitly requested technical review ZIP, not a whole-handoff/team-sharing snapshot.
'''
 required_tests=['tests/backend/run_tests.py','tests/backend/test_api.py','tests/backend/test_auth.py','tests/backend/support.py',
 'scripts/database/accept_local.py','scripts/database/test_corrections.py','scripts/database/regressions.py',
 'scripts/data/test_pipeline.py','scripts/data/test_phase2.py','scripts/data/run_phase2_tests.py',
 'scripts/review/test_contract.py','scripts/review/closure/test_closure.py']
 for path in required_tests:
  if path not in files:raise ValueError('Required test source/helper missing: '+path)
 executed=json.loads((ROOT/'docs/implementation/backend_test_results.json').read_text())
 for entry in executed.get('test_sources',[]):
  if entry['path'] not in files or sha(files[entry['path']])!=entry['sha256']:
   raise ValueError('Test source differs from recorded executed content: '+entry['path'])
 readme+='\n## Included test sources and required local helpers\n\n'+''.join('- `'+path+'`\n' for path in required_tests)
 readme+='\nThe package builder checks these members and the recorded test-source hashes before writing, and checks README-referenced Python test paths again after archive creation. External prerequisites remain accepted datasets/private local config/original historical documents, not missing backend test code.\n'
 files['REVIEW_README.md']=readme.encode()
 secrets=[]
 def collect(v):
  if isinstance(v,dict):
   for k,x in v.items():
    if isinstance(x,str) and re.search(r'key|token|secret|password',k,re.I) and len(x)>=8:secrets.append(x)
    elif isinstance(x,(dict,list)):collect(x)
  elif isinstance(v,list):
   for x in v:collect(x)
 for name in ['census.json','backend-runtime.json']:
  p=ROOT/'.local'/name
  if p.exists():collect(json.loads(p.read_text()))
 patterns=[('authenticated_url',r'(?i)\b(?:postgres(?:ql)?|https?)://[^\s/\"\x27<>:@]+:[^\s/\"\x27<>@]+@'),('query_secret',r'(?i)[?&](?:api_?key|token|password|secret)=(?!REDACTED|%3C|<)[A-Za-z0-9_\-]{12,}'),('private_key',r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),('known_token',r'\b(?:gh[pousr]_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16}|sk-[A-Za-z0-9]{32,})\b')]
 redactions=[];scanned=0
 for name,body in list(files.items()):
  if body.startswith(b'\x89PNG'):continue
  text=body.decode('utf8');scanned+=1
  for secret in secrets:
   if secret in text:text=text.replace(secret,'REDACTED_PACKAGING_SECRET');redactions.append({'path':name,'kind':'exact credential match'})
  for kind,pattern in patterns:
   if re.search(pattern,text):
    text=re.sub(pattern,'REDACTED_PACKAGING_SECRET',text);redactions.append({'path':name,'kind':kind})
  files[name]=text.encode()
 manifest={'format':'agora-backend-review-manifest-v1','branch':branch,'head':head,'working_tree':True,'files':[{'path':n,'bytes':len(b),'sha256':sha(b)} for n,b in sorted(files.items())]}
 mb=(json.dumps(manifest,indent=2,sort_keys=True)+'\n').encode();files['MANIFEST.json']=mb
 out=ROOT/'docs/implementation/packages';out.mkdir(exist_ok=True);version=1
 while (out/f'agora-backend-review-v{version}.zip').exists() or (out/f'agora-backend-review-v{version}.index.json').exists():version+=1
 stem=f'agora-backend-review-v{version}';zpath=out/(stem+'.zip')
 with zipfile.ZipFile(zpath,'x',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for n,b in sorted(files.items()):z.writestr(n,b)
 with zipfile.ZipFile(zpath) as z:
  assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))==len(files)
  for m in manifest['files']:
   b=z.read(m['path']);assert len(b)==m['bytes'] and sha(b)==m['sha256']
  assert z.read('MANIFEST.json')==mb
  referenced=set(re.findall(r'(?<![\w.])(?:tests|scripts|backend|api)/[\w/.-]+\.py\b',z.read('REVIEW_README.md').decode()))
  for path in referenced:
   if path not in z.namelist():raise ValueError('README source absent from ZIP: '+path)
  for path in required_tests:assert z.read(path)==files[path]
 index={'zip':zpath.name,'bytes':zpath.stat().st_size,'sha256':sha(zpath.read_bytes()),'member_count':len(files),'internal_manifest_sha256':sha(mb),'members_verified':True,'readme_python_sources_verified':sorted(referenced),'required_test_sources_verified':required_tests,'executed_test_source_hashes_verified':True,'text_files_scanned':scanned,'scan_limitations':'Exact known private credential and common token/URL/key patterns only; no raster OCR/unknown-secret guarantee.','redactions':redactions,'saved_pass_counts':tests,'branch':branch,'head':head}
 ipath=out/(stem+'.index.json');ipath.write_text(json.dumps(index,indent=2,sort_keys=True)+'\n')
 print(json.dumps({'zip_path':str(zpath),'index_path':str(ipath),'members':len(files),'redactions':len(redactions),'text_files_scanned':scanned},indent=2))
if __name__=='__main__':package()
