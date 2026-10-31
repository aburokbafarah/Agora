"""Transactional COPY with fixed local target, immutable checksums and content-verified reruns."""
import argparse,hashlib,json
from pathlib import Path
from decimal import Decimal
from psycopg import sql
from psycopg.types.json import Jsonb
from common import connect,ROOT,PHYSICAL,typed,normalized
CIVIC={'location','user','admin','issue','local_issue','category','belongs_to','local_issue_geography','issue_evidence','comment','geography_compatibility'}

def read_projection(bundle):
 bundle=bundle.resolve()
 if not bundle.is_relative_to((ROOT/'data/curated').resolve()):raise ValueError('Projection must be an ignored local immutable bundle')
 manifest=json.loads((bundle/'manifest.json').read_text());data={}
 if manifest['format']!='agora-stage3-projection-v1' or manifest['model_version']!='closure-v1':raise ValueError('Unrecognized projection')
 for name,entry in manifest['files'].items():
  p=bundle/name
  if p.parent!=bundle or p.stat().st_size!=entry['bytes'] or hashlib.sha256(p.read_bytes()).hexdigest()!=entry['sha256']:raise ValueError('Projection file mismatch')
 for name in manifest['load_order']:
  data[name]=[json.loads(line) for line in (bundle/(name+'.jsonl')).open()]
  if len(data[name])!=manifest['relation_counts'][name]:raise ValueError('Projection count mismatch')
  if name in CIVIC and data[name]:raise ValueError('Identity/content/approval setup is not authorized')
 for relative,digest in manifest['input_checksums'].items():
  if hashlib.sha256((ROOT/relative).read_bytes()).hexdigest()!=digest:raise ValueError('Pinned input changed: '+relative)
 return manifest,data

def columns(name,data):
 if data[name]:return sorted(data[name][0])
 return []
def physical_column(k):return 'geometry_wkb' if k=='geometry_wkb_hex' else k

def verify_content(conn,data,*,require_clean_civic=False):
 """Compare every imported field; civic emptiness is only an initial-target contract."""
 results={}
 civic_counts=dict(conn.execute('SELECT * FROM agora.stage3_civic_counts()').fetchall()) if require_clean_civic else {}
 for name,rows in data.items():
  if name in CIVIC and not require_clean_civic:
   continue
  table=PHYSICAL.get(name,name)
  count=civic_counts[name] if name in CIVIC else conn.execute(sql.SQL('SELECT count(*) FROM agora.{}').format(sql.Identifier(table))).fetchone()[0]
  if count!=len(rows):raise ValueError('Database count differs: '+name)
  if rows:
   keys=columns(name,data)
   query=sql.SQL('SELECT {} FROM agora.{}').format(sql.SQL(',').join(sql.Identifier(physical_column(k)) for k in keys),sql.Identifier(table))
   actual=conn.execute(query).fetchall()
   expected=[tuple(normalized(typed(k,r[k])) for k in keys) for r in rows]
   actual=[tuple(normalized(v) for v in row) for row in actual]
   sortkey=lambda x:json.dumps(x,separators=(',',':'),ensure_ascii=False)
   if sorted(actual,key=sortkey)!=sorted(expected,key=sortkey):raise ValueError('Database field content differs: '+name)
  results[name]=count
 return results

def load_transaction(c,manifest,data,digest,*,inject_failure=False):
 c.execute("SELECT pg_advisory_xact_lock(hashtextextended('agora-stage3-load',0))")
 c.execute('SET LOCAL ROLE agora_loader')
 releases=c.execute('SELECT projection_id FROM agora_meta.import_release').fetchall()
 if any(row[0]!=manifest['projection_id'] for row in releases):raise ValueError('Unsupported additional source release; no rows changed')
 existing=c.execute('SELECT manifest_sha256 FROM agora_meta.import_release WHERE projection_id=%s',(manifest['projection_id'],)).fetchone()
 if existing:
  if existing[0]!=digest:raise ValueError('Conflicting projection identity/manifest; no rows changed')
  counts=verify_content(c,data,require_clean_civic=False)
  return {'result':'identical_rerun_verified','counts':counts,'manifest_sha256':digest}
 # Never merge into a partially populated or unrelated database.
 civic_counts=dict(c.execute('SELECT * FROM agora.stage3_civic_counts()').fetchall())
 for name in data:
  if name in CIVIC:
   if civic_counts[name]:raise ValueError('Identity/content target is not empty')
   continue
  if c.execute(sql.SQL('SELECT EXISTS(SELECT FROM agora.{} LIMIT 1)').format(sql.Identifier(PHYSICAL.get(name,name)))).fetchone()[0]:raise ValueError('Target is not empty and has no matching release')
 for name in manifest['load_order']:
  if not data[name]:continue
  keys=columns(name,data)
  statement=sql.SQL('COPY agora.{} ({}) FROM STDIN').format(sql.Identifier(PHYSICAL.get(name,name)),sql.SQL(',').join(sql.Identifier(physical_column(k)) for k in keys))
  with c.cursor().copy(statement) as copy:
   for row in data[name]:copy.write_row(tuple(typed(k,row[k]) for k in keys))
  if inject_failure and name=='source_record':raise RuntimeError('Deliberate test-only failure after COPY; transaction must roll back')
 c.execute('SET CONSTRAINTS ALL IMMEDIATE')
 counts=verify_content(c,data,require_clean_civic=True)
 c.execute('INSERT INTO agora_meta.import_release(projection_id,manifest_sha256,counts) VALUES(%s,%s,%s)',(manifest['projection_id'],digest,Jsonb(counts)))
 return {'result':'loaded_and_verified','counts':counts,'manifest_sha256':digest,'conservative_substantive_total':manifest['conservative_substantive_total']}

def load(bundle,*,inject_failure=False):
 manifest,data=read_projection(bundle);digest=hashlib.sha256((bundle/'manifest.json').read_bytes()).hexdigest()
 with connect() as c:return load_transaction(c,manifest,data,digest,inject_failure=inject_failure)

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--projection',type=Path,default=ROOT/'data/curated/stage3-v1');a=p.parse_args()
 result=load(a.projection);(ROOT/'docs/implementation/load_results.json').write_text(json.dumps(result,indent=2,sort_keys=True)+'\n');print(json.dumps(result,indent=2))
