"""Separate attributable repository checks, with credential values never printed."""
import hashlib
import json
from pathlib import Path
import re
import stat
import subprocess

ROOT=Path(__file__).resolve().parents[2]
def git(*args):
    p=subprocess.run(['git',*args],cwd=ROOT,capture_output=True,text=True)
    return p.returncode,p.stdout

def audit():
    checks={}
    for name,args in [('diff_check',('diff','--check')),('cached_diff_check',('diff','--cached','--check'))]:
        code,_=git(*args);checks[name]={'exit_code':code,'passed':code==0}
    ignored=['.local/census.json','data/raw/probe','data/staging/probe','data/curated/probe','.venv-data/probe']
    checks['ignored_paths']={p:git('check-ignore','-q','--no-index',p)[0]==0 for p in ignored}
    checks['credentials_untracked']=not bool(git('ls-files','--','.local/census.json')[1].strip())
    checks['no_tracked_generated_or_private_files']=not bool(git('ls-files','--','.local','data/raw','data/staging','data/curated','.venv-data')[1].strip())
    checks['credential_file_mode']=oct(stat.S_IMODE((ROOT/'.local/census.json').stat().st_mode))
    trackable=['scripts/data/curate.py','scripts/data/test_phase2.py','docs/data/PHASE2_REPORT.md',
               'data/phase2_rules.json','data/manifests/curated/phase2-v1.json','docs/model/conceptual_model.json']
    checks['trackable_required_files']={p:git('check-ignore','-q','--no-index',p)[0]==1 for p in trackable}
    # Read credentials only in process memory, never include values in outputs/errors.
    secret_values=[]
    def collect(value):
        if isinstance(value,dict):
            for k,v in value.items():
                if isinstance(v,str) and re.search(r'key|token|secret|password',k,re.I) and v:secret_values.append(v)
                elif isinstance(v,(dict,list)):collect(v)
        elif isinstance(value,list):
            for v in value:collect(v)
    collect(json.loads((ROOT/'.local/census.json').read_text()))
    paths=list((ROOT/'data/manifests').rglob('*.json'))+list((ROOT/'docs').rglob('*.json'))+list((ROOT/'docs').rglob('*.md'))
    paths+=list((ROOT/'data').rglob('*.log'))
    paths+=[ROOT/'data/curated/phase2-v1-final/source_asset.jsonl',ROOT/'data/curated/phase2-v1-final/manifest.json']
    exact_leaks=0;query_leaks=0
    for p in paths:
        text=p.read_text(errors='replace')
        exact_leaks+=int(any(v in text for v in secret_values))
        query_leaks+=len(re.findall(r'[?&](?:key|api_key|apikey|token)=(?!REDACTED|%3CREDACTED|<redacted)[A-Za-z0-9_-]{12,}',text,re.I))
    checks['credential_scan']={'files_checked':len(paths),'exact_secret_matches':exact_leaks,'unredacted_query_tokens':query_leaks,'values_printed':False}
    checks['branch']=git('branch','--show-current')[1].strip()
    checks['passed']=(all(checks[n]['passed'] for n in ('diff_check','cached_diff_check'))
        and all(checks['ignored_paths'].values()) and all(checks['trackable_required_files'].values())
        and checks['credentials_untracked'] and checks['no_tracked_generated_or_private_files']
        and exact_leaks==query_leaks==0 and checks['credential_file_mode']=='0o600')
    return checks
if __name__=='__main__':
    result=audit();(ROOT/'docs/data/phase2_git_audit.json').write_text(json.dumps(result,indent=2,sort_keys=True)+'\n')
    print(json.dumps(result,indent=2));raise SystemExit(0 if result['passed'] else 1)
