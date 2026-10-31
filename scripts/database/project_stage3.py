"""Immutable dependency-closed Stage 3 source-only projection; no DB/network/credentials."""
import argparse,hashlib,json
from pathlib import Path
from decimal import Decimal
ROOT=Path(__file__).resolve().parents[2]
BASE=ROOT/'data/curated/review-v3-candidate';PRIOR=ROOT/'data/curated/phase2-v1-final'
TIGER2020='20261030T003714587632Z-tiger'
ORDER=['dataset','dataset_version','source_asset','source_record','geography','uncertainty_method','period','indicator','observation_series','evidence','geography_boundary','observation','crash_record','location','user','admin','issue','local_issue','category','belongs_to','local_issue_geography','issue_evidence','comment','geography_compatibility']
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def rows(name):return [json.loads(line) for line in (BASE/(name+'.jsonl')).open()]
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False)
def project(target):
 target=target.resolve()
 if not target.is_relative_to((ROOT/'data/curated').resolve()) or target.exists():raise ValueError('Choose a NEW directory under data/curated; never overwrite a bundle')
 input_hashes={}
 for base in (BASE,PRIOR):
  manifest=json.loads((base/'manifest.json').read_text());input_hashes[str((base/'manifest.json').relative_to(ROOT))]=sha(base/'manifest.json')
  for name,entry in manifest['files'].items():
   if sha(base/name)!=entry['sha256']:raise ValueError('Accepted bundle checksum mismatch: '+name)
 for name,digest in json.loads((PRIOR/'manifest.json').read_text())['input_checksums'].items():
  if sha(ROOT/name)!=digest:raise ValueError('Pinned input changed: '+name)
  input_hashes[name]=digest
 source_obs={r['evidence_id'] for r in rows('observation') if r['source_record_id'] is not None}
 data={n:[] for n in ORDER}
 data['observation']=[r for r in rows('observation') if r['evidence_id'] in source_obs]
 series_ids={r['series_id'] for r in data['observation']}
 data['observation_series']=[r for r in rows('observation_series') if r['series_id'] in series_ids]
 indicator_ids={r['indicator_id'] for r in data['observation_series']}
 data['indicator']=[r for r in rows('indicator') if r['indicator_id'] in indicator_ids]
 data['geography']=rows('geography')
 data['geography_boundary']=[r for r in rows('geography_boundary') if r['version_id']==TIGER2020]
 data['crash_record']=rows('crash_record')
 fact_ids=source_obs|{r['evidence_id'] for r in data['crash_record']}
 data['evidence']=[r for r in rows('evidence') if r['evidence_id'] in fact_ids]
 record_ids={r['source_record_id'] for n in ('observation','crash_record','geography_boundary') for r in data[n]}
 data['source_record']=[r for r in rows('source_record') if r['record_id'] in record_ids]
 # Keep non-IRS product/capture documentation, including 2024 source context of
 # geography identity/QC, without importing its second boundary representation.
 data['dataset']=[r for r in rows('dataset') if r['namespace']!='irs']
 products={r['dataset_id'] for r in data['dataset']}
 data['dataset_version']=[r for r in rows('dataset_version') if r['dataset_id'] in products]
 versions={r['version_id'] for r in data['dataset_version']}
 data['source_asset']=[r for r in rows('source_asset') if r['version_id'] in versions]
 periods={r['period_id'] for r in data['observation_series']};methods={r['method_id'] for r in data['observation_series']}
 data['period']=[r for r in rows('period') if r['period_id'] in periods]
 data['uncertainty_method']=[r for r in rows('uncertainty_method') if r['method_id'] in methods]
 for n,records in data.items():
  for r in records:
   for field in ('value','moe','ci_low','ci_high','censor_threshold','internal_latitude','internal_longitude'):
    if field in r and r[field] is not None:
     d=Decimal(r[field])
     if not d.is_finite() or d.as_tuple().exponent < -9:raise ValueError('Measurement exceeds reviewed exact decimal domain')
  records.sort(key=canonical)
 target.mkdir(parents=True)
 for n,records in data.items():(target/(n+'.jsonl')).write_text(''.join(canonical(r)+'\n' for r in records))
 counts={n:len(rs) for n,rs in data.items()}
 conservative={'observation':sum(r['quality_status']=='exact' for r in data['observation']),'geography':counts['geography'],'geography_boundary':counts['geography_boundary'],'indicator':counts['indicator'],'crash_record':counts['crash_record']}
 manifest={'format':'agora-stage3-projection-v1','projection_id':'stage3-v1','model_version':'closure-v1','generator_sha256':sha(Path(__file__)),
 'input_checksums':dict(sorted(input_hashes.items())),'relation_counts':counts,'load_order':ORDER,
 'substantive_basis':conservative,'conservative_substantive_total':sum(conservative.values()),
 'files':{p.name:{'sha256':sha(p),'bytes':p.stat().st_size} for p in sorted(target.iterdir())},
 'exclusions':{'derived_observations':len(rows('observation'))-counts['observation'],'IRS_identity_and_snapshot':'not in Stage 3 slice','TIGER_2024_boundaries':'retained outside selected projection','genuine_profiles_and_content':'empty; setup not authorized','compatibility_approvals':0},
 'source_dependencies':'Referenced source records plus all non-IRS captured assets/documentation; parent geography and source context retained.',
 'not_claimed':'Projection counts are not database-loaded counts; no compatibility inferred from GEOIDs.'}
 (target/'manifest.json').write_text(json.dumps(manifest,indent=2,sort_keys=True)+'\n')
 print(json.dumps({'projection':str(target.relative_to(ROOT)),'counts':counts,'conservative_total':sum(conservative.values())}))
 return manifest
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);a=p.parse_args();project(a.output)
