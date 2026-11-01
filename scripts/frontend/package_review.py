"""Create a non-overwriting sanitized frontend technical review ZIP; no DB actions."""
from pathlib import Path
import hashlib,json,re,subprocess,zipfile
ROOT=Path(__file__).resolve().parents[2]
def sha(b):return hashlib.sha256(b).hexdigest()
def main():
 files={}
 def add(p):
  p=Path(p)
  if p.is_file() and not p.is_symlink():files[p.relative_to(ROOT).as_posix()]=p.read_bytes()
 for folder in ['src','public','tests/frontend','tests/browser','tests/backend','backend','api','db','scripts/database','scripts/data','scripts/review','scripts/frontend']:
  for p in (ROOT/folder).rglob('*'):
   if '__pycache__' in p.parts or p.name=='configure_census.py':continue
   if p.suffix in ('.ts','.tsx','.js','.css','.svg','.png','.py','.sql','.md','.json','.txt'):add(p)
 for name in ['package.json','package-lock.json','index.html','navbar.css','vite.config.ts','vitest.config.ts','playwright.config.ts','tsconfig.json','tsconfig.app.json','tsconfig.node.json','.oxlintrc.json','vercel.json','frontend.config.example.json','requirements.txt']:
  add(ROOT/name)
 for name in ['FRONTEND_ACCEPTANCE.md','BACKEND_ACCEPTANCE.md','BACKEND_SCHEMA_NOTES.md','PUBLICATION_PROTOCOL.md','frontend_verification.json','frontend_test_results.json','frontend_browser_results.json','frontend_review_findings.json','frontend_pool_integration.json','frontend_dependency_audit.json','frontend_lint.txt','backend_test_results.json','backend_reconciliation.json','backend_security_inspection.json','database_test_results.json','correction_test_results.json','regression_results.json']:
  add(ROOT/'docs/implementation'/name)
 for p in (ROOT/'docs/implementation/screenshots').glob('*.png'):add(p)
 for name in ['DEMO_CODE_MAP.md','DEMO_PRACTICE.md']:add(ROOT/'team-handoff/06_IMPLEMENTATION_AND_TESTING'/name)
 for name in ['STAGE3_SLICE.md','stage3_scope.json','LIFECYCLE_CONTRACT.md','COMPATIBILITY_CONTRACT.md']:add(ROOT/'docs/review'/name)
 for name in ['data/phase2_rules.json','data/sources.json','data/manifests/curated/stage3-v1.json']:add(ROOT/name)
 verified=json.loads((ROOT/'docs/implementation/frontend_verification.json').read_text())
 for record in verified['source_hashes_observed_after_checks']:
  assert record['path'] in files and sha(files[record['path']])==record['sha256'],record['path']
 backend=json.loads(files['docs/implementation/backend_test_results.json'])
 for record in backend['test_sources']:assert record['path'] in files and sha(files[record['path']])==record['sha256']
 required=[str(p.relative_to(ROOT)) for base in ['tests/frontend','tests/browser','tests/backend'] for p in sorted((ROOT/base).glob('*')) if p.suffix in ('.ts','.tsx','.py')]
 for name in required:assert name in files,name
 branch=subprocess.check_output(['git','branch','--show-current'],cwd=ROOT,text=True).strip();head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
 readme=f'''# Agora frontend technical review — v1

Start at docs/implementation/FRONTEND_ACCEPTANCE.md, then src/api/client.ts, src/auth/AuthContext.tsx and src/features/Comments.tsx. DEMO_CODE_MAP/DEMO_PRACTICE map frontend → API → explicit SQL. Current uncommitted working tree: `{branch}`, HEAD `{head}`. No merge/deployment/team approval is implied.

## Contents and verification

Includes the actual current React/Vite source/theme/home/navigation, public build assets, exact package lock, configs/template, all frontend/browser tests/helpers, actual saved results, six public desktop/mobile screenshots and backend API/security context. Necessary backend/db.py correction and its actual test source are included. SQL context is preserved, not a new frontend schema. No raw/curated data, credentials/.env, environment/node_modules, database storage, other ZIPs or whole team-handoff export is included.

Actual results: 30 Vitest tests (isolated API/provider mocks), three Playwright public smoke tests against actual local Vite/FastAPI/restricted PostgreSQL, and 44 actual-login backend tests with signed fixture identities/cleaned civic fixtures. Typecheck/build pass; eight React lint warnings and main-JS >500 kB warning remain. Npm audit reports zero. These are not live Supabase/provider, genuine authenticated civic UI, production performance or deployment tests. Earlier 31/15/87 result groups are saved historical context, not rerun in this frontend phase. Failure summaries are in frontend_review_findings; complete earlier terminal logs are not claimed.

Runtime's actual HTTP error was reproduced and corrected by prepare_threshold=None alongside DISCARD ALL, not by weakening SQL/identity checks. No migration/source value changed; 60/60 pool and 30/30 HTTP probe reads now pass, imported fields/counts unchanged, no fixtures remain. Frontend Auth is explicitly unavailable without approved real configuration; test mocks do not enable a runtime fixture login. Comment ownership comes from server is_owner, not names/client IDs; UUID-key retries and revision checks are documented in acceptance.

## Reproduction / prerequisites

After authorized npm installation: npm ci; npm run typecheck; npm test; npm run build; npm run lint. Unit tests can run without PostgreSQL/Auth access. For actual public browser smoke, run the existing isolated backend (private runtime credential never bundled), npm run dev -- --port 5173 --strictPort, then npm run test:browser. Browser uses AGORA_BROWSER_EXECUTABLE, the existing cached macOS Chromium if found, or an independently installed Playwright browser. No binary is bundled or automatically installed by tests.

Backend tests/source load need the existing pinned accepted datasets/manifests and private local login. Ignored raw/curated inputs are intentionally excluded; use matching existing inputs, not moving latest downloads. Follow the prior backend report/operator instructions for a fresh isolated target; never run all SQL against shared Supabase or copy another laptop's DB storage/credentials. Legacy regression tests also need original historical docs/inputs omitted here; inspect_backend needs the prior backend-v1 ZIP for checksum comparison. This ZIP is code/review context, not a full data reproduction archive.

Real Auth requires intended project URL, browser-safe publishable/anon key, enabled supported method, approved same-origin callback, backend issuer/algorithm/CORS. Only placeholders are included. Never use service-role/DB credentials in VITE_* variables. Vite's local /api proxy is configured; existing Vercel SPA rewrite is unchanged, and hosted API routing/SSL/secret configuration remains pending. No remote user/admin was created to fill empty views.

## Exact test source/helper inventory

'''+''.join('- `'+n+'`\n' for n in required)+'''
Recorded frontend source hashes and backend test-source hashes are checked before packaging. Every member's path/bytes/SHA-256 is in MANIFEST.json, excluding the manifest itself. The index contains ZIP and internal-manifest hashes. Members are read back and checked after creation. Textual files are scanned for exact known private local credential values (in memory only), authenticated URLs, query secrets, private-key headers and common tokens. Raster screenshots/images are not OCR-scanned; bounded checks do not guarantee absence of unknown/encoded secrets. Packaging-only redactions, if any, are declared in the index; original files remain unchanged.
'''
 files['REVIEW_README.md']=readme.encode()
 secrets=[]
 def collect(v):
  if isinstance(v,dict):
   for k,x in v.items():
    if isinstance(x,str) and re.search('key|token|password|secret',k,re.I) and len(x)>=8:secrets.append(x)
    elif isinstance(x,(dict,list)):collect(x)
  elif isinstance(v,list):
   for x in v:collect(x)
 for n in ['census.json','backend-runtime.json']:
  p=ROOT/'.local'/n
  if p.exists():collect(json.loads(p.read_text()))
 patterns=[('authenticated_url',r'(?i)\b(?:postgres(?:ql)?|https?)://[^\s/\"\x27<>:@]+:[^\s/\"\x27<>@]+@'),('query_secret',r'(?i)[?&](?:api_?key|token|password|secret)=(?!REDACTED|%3C|<)[A-Za-z0-9_\-]{12,}'),('private_key',r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),('known_token',r'\b(?:gh[pousr]_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16}|sk-[A-Za-z0-9]{32,})\b')]
 count=0;redactions=[]
 for n,b in list(files.items()):
  if b.startswith(b'\x89PNG'):continue
  t=b.decode('utf8');count+=1
  for secret in secrets:
   if secret in t:t=t.replace(secret,'REDACTED_PACKAGING_SECRET');redactions.append({'path':n,'kind':'exact credential'})
  for kind,pattern in patterns:
   if re.search(pattern,t):t=re.sub(pattern,'REDACTED_PACKAGING_SECRET',t);redactions.append({'path':n,'kind':kind})
  files[n]=t.encode()
 manifest={'format':'agora-frontend-review-manifest-v1','branch':branch,'head':head,'uncommitted_working_tree':True,'files':[{'path':n,'bytes':len(b),'sha256':sha(b)} for n,b in sorted(files.items())]}
 mb=(json.dumps(manifest,indent=2,sort_keys=True)+'\n').encode();files['MANIFEST.json']=mb
 out=ROOT/'docs/implementation/packages';v=1
 while (out/f'agora-frontend-review-v{v}.zip').exists() or (out/f'agora-frontend-review-v{v}.index.json').exists():v+=1
 stem=f'agora-frontend-review-v{v}';zp=out/(stem+'.zip')
 with zipfile.ZipFile(zp,'x',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for n,b in sorted(files.items()):z.writestr(n,b)
 with zipfile.ZipFile(zp) as z:
  assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))==len(files)
  for entry in manifest['files']:
   b=z.read(entry['path']);assert len(b)==entry['bytes'] and sha(b)==entry['sha256']
  assert z.read('MANIFEST.json')==mb
  for n in required:assert n in z.namelist()
 index={'zip':zp.name,'bytes':zp.stat().st_size,'sha256':sha(zp.read_bytes()),'member_count':len(files),'internal_manifest_sha256':sha(mb),'members_verified':True,'required_test_sources_verified':required,'recorded_source_hashes_verified':True,'text_files_scanned':count,'redactions':redactions,'scan_limitations':'Known exact credentials/common patterns, not raster OCR or unknown/encoded-secret guarantee','branch':branch,'head':head,'results':{'frontend_tests':30,'real_public_browser_tests':3,'backend_tests':44,'hosted_supabase_e2e':False}}
 ip=out/(stem+'.index.json');ip.write_text(json.dumps(index,indent=2,sort_keys=True)+'\n')
 print(json.dumps({'zip':str(zp),'index':str(ip),'members':len(files),'bytes':index['bytes'],'redactions':len(redactions)},indent=2))
if __name__=='__main__':main()
