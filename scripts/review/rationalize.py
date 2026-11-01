"""Audit each original relation with a single ranked placement decision."""
import json
from pathlib import Path
from decisions import EXTERNAL,DEFER,COMPUTED,MERGE,NEW
ROOT=Path(__file__).resolve().parents[2]
WORK={
'dataset':('A','Publisher attribution and product browse'), 'dataset_version':('A','Pin comparison/citation to actual capture and declared geometry CRS'),
'source_asset':('A','Open source URL/hash from a citation; essential file identity'), 'source_record':('B','Trace actual row/natural key without exposing its personal raw fields; restricted provenance'),
'geography':('A','Local scope, ancestry filtering, geography-specific evidence'), 'geography_boundary':('A','Choose a reviewed map layer for a reporting identity'),
'indicator':('A','Interpret evidence definition, universe and unit'), 'period':('B','Reject unlike reference windows; one dictionary defines each actual period'),
'evidence':('B','One typed immutable citation target shared by observations and crash facts; no duplicate numeric values'),
'observation_series':('B','Pin one product/indicator/type/reference window without repeating context 37,246 times'),
'observation':('A','Browse/compare usable values with censor/uncertainty and source witness'), 'uncertainty_method':('B','Shared 90/95%/not-computed semantics, not a table per uncertainty column'),
'derivation_input':('B','Trace original ACS roles and recompute rates; role-key permits same component in different roles'),
'crash_record':('A','County/year fatal crash evidence with unknown time preserved'), 'organization':('A','Stable IRS reference identity; not provider verification'),
'organization_snapshot':('A','View a captured registration without treating current name/city as timeless'),
'location':('A','Original city/venue browse and optional representative coordinates; never a tract match'),
'user':('A','Ownership, real contributions and opt-in matching; profile not auth password store'), 'admin':('B','Authorize scope curation and moderation, not dummy importer'),
'connects':('B','Original directed requester/addressee requests; reverse pair independent'),
'issue':('A','Actual authored civic issue description and poster'), 'local_issue':('A','Local issue status; explicit Geography bridge supplies reporting scope'),
'world_issue':('A','Preserve original national/global issue capability; no acquired world data yet'), 'category':('A','Team-controlled taxonomy supporting discovery/matching'),
'belongs_to':('B','Issue/category many-to-many without duplicating issue text'), 'interested_in':('B','Real user topic preferences for explainable matching'),
'follows':('B','Original following function and real interaction signal'), 'comment':('A','Real issue discussion and same-issue parent constraint'),
'report':('B','Original moderation with exactly-one target and optional pending reviewer'),
'opportunity':('A','Reviewed issue-linked action listing; verified provider and venue optional facts'),
'volunteer_shift':('A','Original scheduled shift fields only when real dates/hours exist'), 'petition':('A','Original petition goal/deadline only from real listing'),
'event':('A','Original scheduled event subtype; never confuse FARS accident with civic Event'), 'contribution':('A','Real owner-recorded participation; direct issue XOR opportunity support'),
'issue_evidence':('B','Issue/evidence many-to-many citation with actual author and rationale'),
'analysis_query':('A','Original real question and owned analysis request'), 'analysis_input':('B','Pin each analysis role to exact input capture'),
'analysis_result':('A','Original weak result sequence with methods and bounded outputs')}
base=json.load(open(ROOT/'docs/review/model/baseline_relational.json'))['relation_specs']
audit=[]
for r in base:
 n=r['relation'];count=r['curated_rows'];target=n
 if n in EXTERNAL:cls='D';placement='external durable files/configuration';reason=EXTERNAL[n];cost='Application no longer joins this table; must verify registry/artifact hashes and preserve durable access. Raw facts remain recoverable.'
 elif n in DEFER:cls='E';placement='deferred design';reason=DEFER[n];cost='No first-scope implementation; team approval needed because original capability remains promised. Reintroduction needs domain/ownership review.'
 elif n in COMPUTED:cls='C';placement='runtime result, not persisted relation';reason=COMPUTED[n];cost='Avoid stale/private pair cache; recompute eligible candidates and include policy hash. Add cache only with measured need.'
 elif n in MERGE:cls='B';target,reason=MERGE[n];placement='fold into '+target;cost='Fewer one-to-one joins; nullable/conditional checks become visible on owner. Original normalized projections remain external for audit.'
 else:
  cls,reason=WORK[n];placement='restricted relational provenance' if n=='source_record' else 'application database'
  cost={'source_record':'Retain 159,993 compact row locators including excluded-row disposition; restrict access and indexes. Removing it would make each source trace depend on parsing external catalogues.',
  'evidence':'38,094 identity/type rows but a single FK target for citations. Eliminating it requires target XOR across every citation; keep the integrity benefit.',
  'period':'Only two real rows; separate duration/window meanings are useful and avoid conditional date FDs in each series.',
  'uncertainty_method':'Three rows, stable shared confidence meaning; merge would repeat method→confidence non-key dependency.',
  'organization':'44,650 IDs; separate stable provider key earns cost once verified matches exist; names not keys.',
  'organization_snapshot':'44,650 captured states; retaining temporal grain prevents future IRS capture overwrite.',
  'observation_series':'22 contexts; low-cost lookup prevents unit/period/version fanout and metadata repetition.'}.get(n,'Keep the distinct entity/association grain and candidate-key enforcement; merging would repeat owning facts or change cardinality. No extra feature implementation is implied by retaining its contract.')
 keys=r['candidate_keys'];fds=r['functional_dependencies']
 audit.append({'relation':n,'meaning_and_grain':r['conceptual_meaning'],'workflow_or_integrity':reason,'actual_phase2_file_rows':count,
 'expected_recommended_rows':count if placement in ('application database','restricted relational provenance') else (0 if n in DEFER|COMPUTED else None),
 'future_rows':'0 actual civic rows; grows only through real transactions' if count==0 else 'Pinned count shown; new captures may add versioned rows, never duplicated as extra evidence',
 'candidate_keys':keys,'significant_FDs':fds,'classification':cls,'placement':placement,'recommended_target':target,'cost_and_tradeoff':cost})
(ROOT/'docs/review/relation_audit.json').write_text(json.dumps({'baseline_count':64,'recommended_count':40,'baseline_kept':38,'folded':8,'external_artifacts':12,'deferred':4,'computed_not_stored':2,'new_scope_associations':2,'relations':audit},indent=2)+'\n')
lines=['# Relation rationalization','', '**Recommendation: 40 implemented logical relations**, derived from individual needs, not a table-count target. Current proposal: 64. Keep 38 baseline relations, fold eight owner/support projections, externalize 12 audit/configuration relations, defer four feature relations, and compute two recommendation result sets. Add two necessary explicit scope associations. Deferred feature count is four relation contracts; upload/profiling is one coupled capability. No database is implemented.','', 'Classes: A core application/evidence; B necessary association/integrity; C optional operational result; D external reproducibility/configuration; E deferred feature. Placement is separate from classification: a B projection can be folded without removing its integrity meaning.','', 'SourceValue and warnings remain immutable checksummed files, not discarded data. The accepted bundle, original schema and original conceptual files remain untouched. The new candidate manifest references external audit hashes; durable storage/backup is a future publication condition, not a claim that a laptop path is sufficient production durability.','', '| Original relation | Class | Placement / target | Actual rows → proposed stored rows |','|---|---|---|---|']
for r in audit:lines.append(f'| {r["relation"]} | {r["classification"]} | {r["placement"]} | {r["actual_phase2_file_rows"]:,} → {r["expected_recommended_rows"] if r["expected_recommended_rows"] is not None else "represented externally/folded"} |')
lines+=['','## Individual decisions','']
for r in audit:
 lines += ['### '+r['relation'],'',r['meaning_and_grain'],'', '**Serves / decision:** '+r['workflow_or_integrity'], '', '**Keys:** '+'; '.join('('+','.join(k)+')' for k in r['candidate_keys'])+'. **Significant original FDs:** '+'; '.join(','.join(f['determinant'])+' → '+','.join(f['dependent']) for f in r['significant_FDs'])+'.', '', '**Cost:** '+r['cost_and_tradeoff']+' '+r['future_rows']+'.','']
lines+=['## New associations','']+[f'- `{n}`: {why} Expected current rows: 0; real administrator declarations required.' for n,why in NEW.items()]
(ROOT/'docs/review/RELATION_RATIONALIZATION.md').write_text('\n'.join(lines)+'\n')
