"""Build a portable deterministic restricted audit archive; never alter accepted data."""
import argparse,gzip,hashlib,json,tarfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build(target):
 target=target.resolve()
 if target.exists():raise ValueError('Archive exists; choose a new name')
 base=ROOT/'data/curated/phase2-v1-final';candidate=ROOT/'data/curated/review-v3-candidate'
 manifest=json.load(open(candidate/'manifest.json'))
 paths={ROOT/r['path'] for r in manifest['external_artifacts'].values()}
 paths.update(base/n for n in ['manifest.json','geographic_identifier_sets.json','geography_validation.json','quality_summary.json','reconciliation.json','source_columns.json'])
 paths.update(ROOT/p for p in ['data/phase2_rules.json','docs/data/cdc_measure_acceptance.json','docs/data/PHASE2_MAPPING.json','docs/review/official_candidates.json','docs/review/model/baseline_conceptual.json','docs/review/model/baseline_relational.json'])
 paths.update((ROOT/'scripts/review').glob('*.py'))
 index={'status':'restricted portable local audit archive; off-device backup not performed','members':{str(p.relative_to(ROOT)):{'bytes':p.stat().st_size,'sha256':sha(p)} for p in sorted(paths)}}
 with target.open('wb') as raw:
  with gzip.GzipFile(filename='',mode='wb',fileobj=raw,mtime=0) as gz:
   with tarfile.open(fileobj=gz,mode='w|') as tar:
    for p in sorted(paths):
     info=tarfile.TarInfo(str(p.relative_to(ROOT)));info.size=p.stat().st_size;info.mode=0o600;info.mtime=0
     with p.open('rb') as handle:tar.addfile(info,handle)
 index.update(archive_path=str(target.relative_to(ROOT)),archive_sha256=sha(target),archive_bytes=target.stat().st_size)
 return index
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('--index',type=Path,required=True);a=p.parse_args()
 if not a.output.resolve().is_relative_to((ROOT/'data/curated').resolve()):raise ValueError('Restricted archive must remain under ignored curated data')
 a.index.write_text(json.dumps(build(a.output),indent=2,sort_keys=True)+'\n')
