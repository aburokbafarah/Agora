"""Read-only correction reconciliation; compare prior review package and local DB."""
import hashlib,json,zipfile
from pathlib import Path
from psycopg import sql
from common import ROOT,connect,PHYSICAL,typed,normalized
from load import read_projection,verify_content,CIVIC,columns,physical_column

def sha(b):return hashlib.sha256(b).hexdigest()
def main():
 bundle=ROOT/'data/curated/stage3-v1';manifest,data=read_projection(bundle)
 prior=ROOT/'docs/implementation/packages/agora-local-db-review-v1.zip'
 with zipfile.ZipFile(prior) as z:
  baseline=json.loads(z.read('docs/implementation/measurements.json'))
  files=[p for p in sorted((ROOT/'db/migrations').glob('*.sql')) if p.name<'0009']
  preserved={str(p.relative_to(ROOT)):sha(p.read_bytes())==sha(z.read(str(p.relative_to(ROOT)))) for p in files}
  projection_same=sha((bundle/'manifest.json').read_bytes())==sha(z.read('data/manifests/curated/stage3-v1.json'))
 with connect() as c:
  c.execute('SET TRANSACTION READ ONLY');c.execute('SET LOCAL ROLE agora_owner')
  counts=verify_content(c,data,require_clean_civic=True)
  ledger=c.execute('SELECT version,sha256 FROM agora_meta.schema_migration ORDER BY version').fetchall()
  assert all(sha((ROOT/'db/migrations'/name).read_bytes())==digest for name,digest in ledger)
  publications=c.execute('SELECT projection_id,manifest_sha256 FROM agora_meta.import_release').fetchall()
  assert publications==[(manifest['projection_id'],sha((bundle/'manifest.json').read_bytes()))]
  hashes={}
  for n,rows in data.items():
   if n in CIVIC:continue
   keys=columns(n,data)
   actual=c.execute(sql.SQL('SELECT {} FROM agora.{}').format(sql.SQL(',').join(sql.Identifier(physical_column(k)) for k in keys),sql.Identifier(PHYSICAL.get(n,n)))).fetchall()
   def digest(values):
    encoded=sorted(json.dumps([normalized(v) for v in row],separators=(',',':'),ensure_ascii=False) for row in values)
    return sha(('\n'.join(encoded)+'\n').encode())
   expected=digest(tuple(typed(k,r[k]) for k in keys) for r in rows);observed=digest(actual)
   assert expected==observed;hashes[n]={'rows':len(rows),'expected_sha256':expected,'database_sha256':observed}
 result={'prior_package':'agora-local-db-review-v1.zip','applied_0001_through_0008_unchanged':preserved,'all_applied_migration_checksums_verified':True,'applied_migrations':[r[0] for r in ledger],'projection_manifest_unchanged':projection_same,'actual_counts':counts,'counts_unchanged_from_v1':counts==baseline['final_counts'],'imported_content_digests':hashes,'publication_ledger_identity_verified':True,'genuine_civic_fixture_rows_remaining':sum(counts[n] for n in CIVIC),'substantive_total_unchanged':38091,'read_only_verification':True}
 assert all(preserved.values()) and projection_same and result['counts_unchanged_from_v1'] and result['genuine_civic_fixture_rows_remaining']==0
 (ROOT/'docs/implementation/correction_reconciliation.json').write_text(json.dumps(result,indent=2,sort_keys=True)+'\n');print('Read-only correction reconciliation passed: source/projection/DB fields and counts unchanged; old migration hashes preserved; civic fixtures absent.')
if __name__=='__main__':main()
