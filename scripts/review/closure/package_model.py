"""Allowlisted, deterministic, self-contained public model bundle; excludes all data files."""
import argparse,hashlib,json,re,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3];MODEL=ROOT/'docs/review/model';DEST=ROOT/'docs/review/packages'
VERSION='closure-v1'
def sha(data):return hashlib.sha256(data).hexdigest()
def build(output):
 if output.exists():raise ValueError('Bundle exists; choose a separate version or preserve it first')
 conceptual=json.loads((MODEL/'conceptual_model.json').read_text());schema=json.loads((MODEL/'relational_schema.json').read_text())
 if conceptual.get('model_version')!=VERSION or schema.get('model_version')!=VERSION:raise ValueError('Wrong current model version')
 modules={r['module'] for r in conceptual['relationships']}|{'overview'}
 names=['COMPACT_SCHEMA.md','FD_WORKSHEET.md','FD_ANALYSIS.md','CONCEPTUAL_MODEL.md','conceptual_model.json','relational_schema.json','overview.json','conceptual_ER.html']
 names+=[n+suffix for n in sorted(modules) for suffix in ('.svg','.png')]
 paths=[MODEL/n for n in names]
 paths+=[ROOT/'docs/review'/n for n in ['DESIGN_CLOSURE.md','COMPATIBILITY_CONTRACT.md','REPLY_PROVIDER_DECISIONS.md','LIFECYCLE_CONTRACT.md','STAGE3_SLICE.md','stage3_scope.json','closure_test_results.json']]
 paths+=[Path(__file__).parent/n for n in ['compatibility_contract.py','reply_contract.py','test_closure.py']]
 payload={str(p.relative_to(ROOT)):p.read_bytes() for p in paths}
 # No recursive inclusion of history, manifests, credentials, fixtures/data or audit archives.
 if any(n.startswith('data/') or 'baseline' in n or 'history/' in n for n in payload):raise ValueError('Non-model input')
 csha=sha((MODEL/'conceptual_model.json').read_bytes());rsha=sha((MODEL/'relational_schema.json').read_bytes())
 for n in sorted(modules):
  svg=(MODEL/(n+'.svg')).read_text()
  if not all(token in svg for token in (VERSION,csha,rsha)):raise ValueError('Stale diagram '+n)
 payload['README.md']=('''# Agora current model for external review — closure-v1

RECOMMENDATION ONLY. No team approval, database or application enforcement is claimed.
Start with docs/review/DESIGN_CLOSURE.md and docs/review/model/overview.png.
The compact schema, detailed worksheet, FD analysis, conceptual explanation and both
editable JSON sources describe this same version. conceptual_ER.html is a local
SVG gallery; every diagram has a readable PNG. Baseline 40/64 proposals are excluded.

MANIFEST.json lists every other member's exact size/SHA-256. The archive's outer
checksum/index is provided separately by the sender, because a manifest cannot hash
itself recursively. Verify member hashes before relying on the files. No secrets,
raw/curated/private datasets, activity rows, audit archive or credentials are included.
Counts in documents are file projections, not loaded rows or available opportunities.

Standalone stdlib file-contract tests (no database, network or project datasets):
python3 -m unittest discover -s scripts/review/closure -p test_closure.py -v

These use clearly synthetic policy approvals with public capture/GEOID identifiers;
they are not production reviewer decisions or SQL tests. Tests/results in this bundle
also report the repository's historical data regressions, which require the original
private/restricted repository inputs to rerun and are intentionally not included.
JSON/SVG are editable sources. PNG rendering uses CairoSVG in the original repository;
no rendering install is necessary to inspect this self-contained package offline.
''').encode()
 # Compare actual private credential strings only in memory; never print their values.
 secret_values=[]
 private=ROOT/'.local/census.json'
 def collect(x):
  if isinstance(x,dict):
   for k,v in x.items():
    if isinstance(v,str) and re.search('key|token|secret|password',k,re.I) and v:secret_values.append(v.encode())
    elif isinstance(v,(dict,list)):collect(v)
  elif isinstance(x,list):
   for v in x:collect(v)
 if private.exists():collect(json.loads(private.read_text()))
 for name,data in payload.items():
  if any(v in data for v in secret_values):raise ValueError('Credential scan failed; values withheld')
  if name.endswith(('.md','.json','.svg','.html','.py')) and re.search(rb'[?&](?:key|api_key|token)=(?!REDACTED|%3C)[A-Za-z0-9_-]{12,}',data,re.I):raise ValueError('Credential-like URL; values withheld')
 manifest={'format':'agora-public-model-bundle-v1','model_version':VERSION,'status':'recommended, not approved; no implementation','conceptual_sha256':csha,'relational_sha256':rsha,'excluded':'All raw/private/curated datasets, credentials, source-row audit files and older proposals','files':{name:{'bytes':len(data),'sha256':sha(data)} for name,data in sorted(payload.items())}}
 payload['MANIFEST.json']=(json.dumps(manifest,indent=2,sort_keys=True)+'\n').encode()
 output.parent.mkdir(parents=True,exist_ok=True)
 with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for name,data in sorted(payload.items()):
   info=zipfile.ZipInfo(name,(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o100644<<16;z.writestr(info,data)
 with zipfile.ZipFile(output) as z:
  if set(z.namelist())!=set(payload):raise ValueError('Unexpected bundle member')
  for name,entry in manifest['files'].items():
   data=z.read(name)
   if len(data)!=entry['bytes'] or sha(data)!=entry['sha256']:raise ValueError('Bundle verification failed')
 return {'model_version':VERSION,'archive':str(output.relative_to(ROOT)),'archive_sha256':sha(output.read_bytes()),'archive_bytes':output.stat().st_size,'members':len(payload),'manifest_sha256':sha(payload['MANIFEST.json']),'secret_matches':0,'raw_private_dataset_members':0,'diagram_source_hashes_verified':True,'all_member_checksums_verified':True}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--output',type=Path,default=DEST/'agora-model-closure-v1.zip');p.add_argument('--index',type=Path,default=DEST/'agora-model-closure-v1.index.json');a=p.parse_args()
 result=build(a.output.resolve());a.index.write_text(json.dumps(result,indent=2,sort_keys=True)+'\n');print(json.dumps(result,indent=2))
