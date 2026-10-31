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
 for p in (ROOT/'docs/implementation/real_auth_public_screenshots').glob('*.png'):add(p)
 for n in ['REAL_AUTH_E2E_ACCEPTANCE.md','LOCAL_HOUSING_DEMO_PROPOSAL.md','local_housing_demo_proposal.json','real_auth_proposal_verification.json','real_auth_e2e_verification.json'] :add(ROOT/'docs/implementation'/n)
 for name in ['DEMO_CODE_MAP.md','DEMO_PRACTICE.md']:add(ROOT/'team-handoff/06_IMPLEMENTATION_AND_TESTING'/name)
 for name in ['STAGE3_SLICE.md','stage3_scope.json','LIFECYCLE_CONTRACT.md','COMPATIBILITY_CONTRACT.md']:add(ROOT/'docs/review'/name)
 for name in ['data/phase2_rules.json','data/sources.json','data/manifests/curated/stage3-v1.json']:add(ROOT/name)
 backend=json.loads(files['docs/implementation/backend_test_results.json'])
 for record in backend['test_sources']:assert record['path'] in files and sha(files[record['path']])==record['sha256']
 required=[str(p.relative_to(ROOT)) for base in ['tests/frontend','tests/browser','tests/backend'] for p in sorted((ROOT/base).glob('*')) if p.suffix in ('.ts','.tsx','.py')]
 for name in required:assert name in files,name
 branch=subprocess.check_output(['git','branch','--show-current'],cwd=ROOT,text=True).strip();head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
 readme=f"""# Agora real Auth preparation review — incomplete genuine E2E

Start at docs/implementation/REAL_AUTH_E2E_ACCEPTANCE.md and LOCAL_HOUSING_DEMO_PROPOSAL.md. Live Supabase verification and genuine authenticated comment CRUD are BLOCKED on project configuration, consenting identity and explicit local administrator/content approval. No administrator or issue was inserted/published. No hosted changes or remote accounts.

Branch `{branch}`, HEAD `{head}`; current uncommitted working tree, no team approval/merge/deployment implied. Includes complete frontend source/build configuration, actual tests/helpers/results, backend/SQL context, proposal and public-only screenshots. No datasets, credentials, environments, database storage or other ZIPs.

Actual results: 33 frontend mock/component tests, 44 restricted-login backend tests with signed fixture identities and cleanup, three actual public browser tests; typecheck/build pass. Existing main JS chunk warning remains. Public desktop/mobile images contain no signed-in identity. Earlier 31/15/87 SQL/regression ledgers and frontend_verification describe earlier runs, not this phase; real_auth_e2e_verification.json is the current ledger.

Execution: install locked project dependencies in a separate review workspace as authorized; npm test/typecheck/build. Browser tests require running local Vite/backend/isolated PostgreSQL; backend tests require accepted external inputs and private local configuration, intentionally excluded. Migrations are ordered context only: do not run against shared services. Auth configuration templates contain placeholders only. Genuine demo requires the explicit approvals listed in acceptance. No actual account credentials belong in reports.

Source/test purpose is mapped by DEMO_CODE_MAP.md. All test sources/helpers under tests/frontend, tests/browser and tests/backend are included. Exact inventory follows:\n""" + ''.join('- `'+n+'`\n' for n in required) + """

MANIFEST.json records every other member size/SHA-256; separate index records ZIP/manifest hashes, read-back verification and scan scope/redactions. Text scan checks known local credentials in memory, common token/URL patterns and nonreserved email addresses; no raster OCR or guarantee against unknown/encoded secrets. Any sanitization affects packaging copies only. Public screenshots need no personal-identity redaction.
"""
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
  email_pattern=r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"
  def redact_email(m):
   address=m.group(0); domain=address.rsplit('@',1)[1].lower()
   if domain.endswith(('.test','.invalid')) or domain in ('example.com','example.org','example.net'):return address
   redactions.append({'path':n,'kind':'nonreserved email address'});return 'REDACTED_EMAIL@example.invalid'
  t=re.sub(email_pattern,redact_email,t)
  files[n]=t.encode()
 manifest={'format':'agora-real-auth-review-manifest-v1','branch':branch,'head':head,'uncommitted_working_tree':True,'files':[{'path':n,'bytes':len(b),'sha256':sha(b)} for n,b in sorted(files.items())]}
 mb=(json.dumps(manifest,indent=2,sort_keys=True)+'\n').encode();files['MANIFEST.json']=mb
 out=ROOT/'docs/implementation/packages';v=1
 while (out/f'agora-real-auth-review-v{v}.zip').exists() or (out/f'agora-real-auth-review-v{v}.index.json').exists():v+=1
 stem=f'agora-real-auth-review-v{v}';zp=out/(stem+'.zip')
 with zipfile.ZipFile(zp,'x',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for n,b in sorted(files.items()):z.writestr(n,b)
 with zipfile.ZipFile(zp) as z:
  assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))==len(files)
  for entry in manifest['files']:
   b=z.read(entry['path']);assert len(b)==entry['bytes'] and sha(b)==entry['sha256']
  assert z.read('MANIFEST.json')==mb
  for n in required:assert n in z.namelist()
 index={'zip':zp.name,'bytes':zp.stat().st_size,'sha256':sha(zp.read_bytes()),'member_count':len(files),'internal_manifest_sha256':sha(mb),'members_verified':True,'required_test_sources_verified':required,'recorded_source_hashes_verified':True,'text_files_scanned':count,'redactions':redactions,'scan_limitations':'Known exact credentials/common patterns, not raster OCR or unknown/encoded-secret guarantee','branch':branch,'head':head,'results':{'frontend_tests':33,'real_public_browser_tests':3,'backend_tests':44,'hosted_supabase_e2e':False}}
 ip=out/(stem+'.index.json');ip.write_text(json.dumps(index,indent=2,sort_keys=True)+'\n')
 print(json.dumps({'zip':str(zp),'index':str(ip),'members':len(files),'bytes':index['bytes'],'redactions':len(redactions)},indent=2))
if __name__=='__main__':main()
