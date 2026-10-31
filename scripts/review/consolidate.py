"""Produce a separate design-review candidate from accepted Phase 2 files. No SQL."""
import argparse,copy,hashlib,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts/data'))
from decisions import EXTERNAL,DEFER,COMPUTED,MERGE,NEW
import render_model as diagrams
from relational_design import closure
BASE=ROOT/'data/curated/phase2-v1-final'
OUT=ROOT/'docs/review/model'
def dump(path,value):path.write_text(json.dumps(value,indent=2,sort_keys=True,ensure_ascii=False)+'\n')
def rows(name):return [json.loads(l) for l in (BASE/(name+'.jsonl')).open()]
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()

def conceptual():
 m=json.loads((OUT/'baseline_conceptual.json').read_text())
 remove={'SourceValue','QualityWarning','Transformation','CurationRelease','Scope','GeographyScheme','CRS','GeometryLayer','RecommendationPolicy','Message','Column','Statistic'}
 # UncertaintyMethod remains a small relational dictionary; conceptually optional uncertainty
 # relationship owns its confidence/method attributes on the observation, not another workflow.
 m['entities']={k:v for k,v in m['entities'].items() if k not in remove|{'Crash'}}
 m['relationships']=[r for r in m['relationships'] if not any(p['entity'] in remove|{'Crash'} for p in r['participants']) and r['name'] not in {'SnapshotOf','SnapshotVersion','UsesComponent','DefinitionSource','Uploads','Boundary','GeographyAlignment','UsesDefinition','InScope','VerifiedProvider'}]
 m['isa']=[i for i in m['isa'] if i['parent'] not in remove and all(c not in remove for c in i['children'])]
 m['isa'].append({'parent':'Evidence','children':['Observation','CrashRecord'],'completeness':'total in recommended scope','disjointness':'disjoint','module':'07_observations'}) if not any(i['parent']=='Evidence' for i in m['isa']) else None
 for i in m['isa']:
  if i['parent']=='Evidence':i['children']=['Observation','CrashRecord']
 def ent(n,attrs,key,weak=False):m['entities'][n]={'name':n,'attributes':attrs,'semantic_keys':key,'weak':weak}
 ent('Geography',['geography_id','namespace, type, definition_vintage','geoid'],['geography_id','(namespace,type,vintage,geoid)'])
 m['entities']['Issue']['attributes'].append('content_origin')
 m['entities']['Observation']['attributes']+=[]
 m['entities']['DatasetVersion']['attributes']+=['declared_crs (geometry captures only)']
 m['entities']['CrashRecord']['attributes']=['evidence_id (inherited key)','st_case (text)','occurred_on','hour, minute (optional)','fatalities']
 m['entities']['Observation']['attributes']=['evidence_id (inherited key)','value (optional)','quality_status','censor_threshold (optional)','MOE, MOE_status, CI bounds (optional)']
 m['entities']['DerivedObservation']['attributes']=['evidence_id (inherited key)']
 m['entities']['SourceObservation']['attributes']=['evidence_id (inherited key)']
 m['entities']['Admin']['attributes'].insert(0,'user_id (inherited key)')
 for n,key in [('LocalIssue','issue_id'),('WorldIssue','issue_id'),('VolunteerShift','opportunity_id'),('Petition','opportunity_id'),('Event','opportunity_id')]:m['entities'][n]['attributes'].insert(0,key+' (inherited key)')
 ent('DerivationInput',['input_role (partial key)'],['derived observation + input_role'],True)
 def rel(n,parts,attrs=(),key=(),weak=False,module='11_workflow_scope'):
  m['relationships'].append({'module':module,'name':n,'participants':[{'entity':e,'role':role,'min_max':rng} for e,role,rng in parts],'attributes':list(attrs),'joint_key':list(key),'identifying':weak})
 rel('DeclaresScope',[('LocalIssue','local issue','1,N'),('Geography','reporting scope','0,N'),('User','declaring administrator','0,N')],['scope_note','source_url (optional)','declared_at'],['LocalIssue','Geography'])
 rel('Covers',[('Opportunity','action','0,N'),('Geography','verified coverage','0,N'),('User','reviewing administrator','0,N')],['coverage_note','source_url','verified_at'],['Opportunity','Geography'])
 rel('Curates',[('Opportunity','listing','1,1'),('User','curator','0,N')])
 rel('Boundary',[('Geography','reporting unit','0,N'),('DatasetVersion','geometry capture','0,N'),('SourceRecord','boundary witness','0,1')],['polygon WKB','label, areas, internal point','geometry_status'],['Geography','DatasetVersion'],module='06_geography')
 rel('HasInput',[('DerivedObservation','owner','1,N'),('DerivationInput','role','1,1')],key=['DerivedObservation','input_role'],weak=True,module='08_lineage')
 rel('UsesSource',[('DerivationInput','input role','1,1'),('SourceObservation','component','0,N')],module='08_lineage')
 rel('SnapshotIdentity',[('Organization','organization owner','0,N'),('DatasetVersion','capture owner','0,N'),('OrganizationSnapshot','jointly identified snapshot','1,1')],key=['Organization','DatasetVersion'],weak=True,module='09_citations_organizations')
 rel('VerifiedProvider',[('Opportunity','listing','0,1'),('Organization','verified IRS identity','0,N')],['verification_url','verified_at','verification_note'],module='04_opportunities')
 # Runtime recommendations retain conceptual relationships, without stored caches/policy entity.
 for n,parts in [('RecommendsUser',[('User','viewer','0,N'),('User','suggested','0,N')]),('RecommendsIssue',[('User','viewer','0,N'),('Issue','suggested issue','0,N')])]:
  m['relationships']=[r for r in m['relationships'] if r['name']!=n]
  rel(n,parts,['score (derived)','component explanation (derived)','policy hash (derived)'],module='01_social' if n.endswith('User') else '02_discussion')
 for r in m['relationships']:
  if r['name']=='QuantifiedBy':
   r['participants'][0]['entity']='ObservationSeries';r['participants'][0]['role']='series';r['participants'][0]['min_max']='1,1';r['attributes']=[];r['name']='UsesUncertaintyMethod'
  if r['name']=='Cites':r['attribute_attachment']='directly to relationship diamond; author is a participant, not owner of rationale'
 m['constraints']+=['LocalIssue scope is explicit administrator declaration, never derived from Cites, Location or IRS mailing city.', 'Approved discoverable Opportunity needs verified coverage and provider facts; coverage must intersect its declared issue scope by identity/ancestry in a compatible scheme.', 'DerivationInput is weak under DerivedObservation+role. Two roles may reference the same SourceObservation; a binary relationship pair alone would not represent that.', 'Connects remains directed requester/addressee. No canonical unordered pair policy.', 'Conceptual Source/Derived ISA maps to one tagged Observation relation; no subtype tables are required. Deferred features remain in baseline files, not recommended panels.']
 dump(OUT/'conceptual_model.json',m)
 diagrams.MODEL=OUT
 # Inherited keys explicitly display and underline. This renderer is locally copied below.
 diagrams.render_diagrams(m)
 return m

def candidate(target):
 if target.exists():raise ValueError('Candidate already exists; choose a new version')
 target.mkdir(parents=True)
 data={}
 counts=json.loads((BASE/'manifest.json').read_text())['relation_counts']
 for name in counts:
  if name in EXTERNAL or name in MERGE:continue
  data[name]=rows(name)
 schemes={r['scheme_id']:r for r in rows('geography_scheme')}
 for r in data['geography']:
  s=schemes[r.pop('scheme_id')];r.update(namespace=s['namespace'],geo_type=s['geo_type'],definition_vintage=s['definition_vintage'])
 layer={r['version_id']:r for r in rows('geometry_layer')}
 for r in data['dataset_version']:r['declared_crs']=layer.get(r['version_id'],{}).get('crs_id')
 indicators={r['indicator_id']:r['asset_id'] for r in rows('indicator_source')}
 for r in data['indicator']:r['definition_asset_id']=indicators[r['indicator_id']]
 sources={r['evidence_id']:r for r in rows('source_observation')}
 series_context={}
 uncertainty={r['evidence_id']:r for r in rows('observation_uncertainty')}
 for r in data['observation']:
  eid=r['evidence_id'];source_kind='source' if eid in sources else 'derived'
  r['source_record_id']=sources.get(eid,{}).get('source_record_id')
  r.update({k:v for k,v in uncertainty[eid].items() if k not in {'evidence_id','method_id'}})
  context={'method_id':uncertainty[eid]['method_id']}
  if r['series_id'] in series_context and series_context[r['series_id']]!=context:raise ValueError('Conflicting series method/kind')
  series_context[r['series_id']]=context
 for r in data['observation_series']:r.update(series_context[r['series_id']])
 crashes={r['crash_id']:r for r in rows('crash')}
 for r in data['crash_record']:r['st_case']=crashes[r.pop('crash_id')]['st_case']
 # Keep all physical source rows in restricted provenance, including exclusions. No excluded
 # CDC row becomes an Observation merely because its source identity is auditable.
 for name,records in sorted(data.items()):
  records.sort(key=lambda r:json.dumps(r,sort_keys=True,separators=(',',':')))
  (target/(name+'.jsonl')).write_text(''.join(json.dumps(r,sort_keys=True,separators=(',',':'))+'\n' for r in records))
 # External files are durable references, not lossy discarded facts or duplicate public data.
 external={name:{'path':str((BASE/(name+'.jsonl')).relative_to(ROOT)),'sha256':sha(BASE/(name+'.jsonl')),'rows':counts.get(name,0)} for name in EXTERNAL if name in counts}
 for name in MERGE:
  if name in counts:external[name]={'path':str((BASE/(name+'.jsonl')).relative_to(ROOT)),'sha256':sha(BASE/(name+'.jsonl')),'rows':counts[name]}
 manifest={'format':'agora-review-candidate-v2','status':'proposed file contract; zero database-loaded rows','base_manifest_sha256':sha(BASE/'manifest.json'),
 'generator_sha256':sha(Path(__file__)),'policy_sha256':sha(Path(__file__).parent/'decisions.py'),
 'relation_counts':{k:len(v) for k,v in sorted(data.items())},'external_artifacts':external,
 'files':{p.name:{'sha256':sha(p),'bytes':p.stat().st_size} for p in sorted(target.iterdir())}}
 dump(target/'manifest.json',manifest)
 return data,manifest

def specifications(data):
 base=json.loads((OUT/'baseline_relational.json').read_text())['relation_specs']
 specs={r['relation']:copy.deepcopy(r) for r in base if r['relation'] not in set(EXTERNAL)|set(DEFER)|set(COMPUTED)|set(MERGE)}
 def modify(n,add=(),drop=(),keys=None):
  r=specs[n];r['attributes']=[a for a in r['attributes'] if a['name'] not in drop]+[{'name':a,'nullable':null,'domain':domain(a,n)} for a,null in add]
  if keys:r['candidate_keys']=keys;r['primary_key']=keys[0]
  r['foreign_keys']=[f for f in r['foreign_keys'] if not set(f['attributes'])&set(drop) and f['target_relation'] in specs]
 def fk(n,attr,target,key):specs[n]['foreign_keys'].append({'attributes':[attr],'target_relation':target,'target_attributes':[key],'on_delete':'RESTRICT'})
 modify('issue',[('content_origin',False)])
 modify('geography',[(a,False) for a in ('namespace','geo_type','definition_vintage')],['scheme_id'],[['geography_id'],['namespace','geo_type','definition_vintage','geoid']])
 modify('dataset_version',[('declared_crs',True)])
 modify('indicator',[('definition_asset_id',False)]);fk('indicator','definition_asset_id','source_asset','asset_id')
 modify('observation',[(k,k in {'source_record_id','moe','ci_low','ci_high'}) for k in ('source_record_id','moe','moe_status','ci_low','ci_high')])
 fk('observation','source_record_id','source_record','record_id')
 modify('observation_series',[('method_id',False)]);fk('observation_series','method_id','uncertainty_method','method_id')
 # UncertaintyMethod was not externalized; data retained unchanged.
 modify('crash_record',[('st_case',False)],['crash_id'],[['evidence_id'],['version_id','st_case'],['source_record_id']])
 modify('comment',[('parent_comment_id',True)]);fk('comment','parent_comment_id','comment','comment_id')
 modify('contribution',[('direct_issue_id',True),('opportunity_id',True)]);fk('contribution','direct_issue_id','issue','issue_id');fk('contribution','opportunity_id','opportunity','opportunity_id')
 modify('opportunity',[(k,True) for k in ('organization_id','verification_url','verified_at','verification_note')]+[('curator_user_id',False)])
 fk('opportunity','organization_id','organization','organization_id');fk('opportunity','curator_user_id','user','user_id')
 # No cascading deletion of immutable evidence or user activity. Deleting a contribution
 # deletes only that owned row; there are no child support-path rows.
 for name,r in specs.items():
  for f in r['foreign_keys']:
   if f['target_relation'] in MERGE:f['target_relation']=MERGE[f['target_relation']][0]
   if f['target_relation']=='geometry_layer':f['target_relation']='dataset_version'
   if f['target_relation'] not in specs:raise ValueError(('Unresolved FK',name,f))
 for name,reason in NEW.items():
  first='issue_id' if name.startswith('local') else 'opportunity_id';owner='local_issue' if name.startswith('local') else 'opportunity'
  specs[name]={'relation':name,'conceptual_meaning':reason,'attributes':[{'name':a,'nullable':null,'domain':domain(a,name)} for a,null in [(first,False),('geography_id',False),('reviewer_id',False),('source_url',name.startswith('local')),('note',False),('reviewed_at',False)]],
  'candidate_keys':[[first,'geography_id']],'primary_key':[first,'geography_id'],'foreign_keys':[{'attributes':[a],'target_relation':t,'target_attributes':[key],'on_delete':'RESTRICT'} for a,t,key in [(first,owner,first),('geography_id','geography','geography_id'),('reviewer_id','admin','user_id')]],'integrity_rules':[reason],'assumptions':'One current reviewed scope assertion per owner/geography; history external until required.'}
 for name,r in specs.items():
  for a in r['attributes']:a['domain']=domain(a['name'],name)
  attrs=[a['name'] for a in r['attributes']]
  r['functional_dependencies']=[{'determinant':k,'dependent':[a for a in attrs if a not in k]} for k in r['candidate_keys'] if set(k)!=set(attrs)]
  r['normal_form']='BCNF under stated key FDs; conditional and arithmetic dependencies discussed in FD_ANALYSIS.md'
  r['curated_rows']=len(data.get(name,[]));r['generated_in_phase2']=name in data
  r.pop('fd_completeness_limit',None)
  r['foreign_keys']=[f for f in r['foreign_keys'] if f['target_relation'] in specs]
 # Composite temporal witness invariants are explicit nonlocal constraints, not hidden FK claims.
 specs['derivation_input']['foreign_keys']=[{'attributes':['derived_evidence_id'],'target_relation':'observation','target_attributes':['evidence_id'],'on_delete':'RESTRICT'},{'attributes':['component_evidence_id'],'target_relation':'observation','target_attributes':['evidence_id'],'on_delete':'RESTRICT'}]
 specs['crash_record']['integrity_rules']=['ST_CASE six digits, source year equals occurred_on year and one-year DatasetVersion contract; CK(version_id,st_case).','hour 0..23 or NULL, minute 0..59 or NULL; unknown source tokens retained externally. No invented timestamp.','county FK resolves official reporting code; fatalities positive; RESTRICT immutable source/evidence deletion.']
 specs['evidence']['integrity_rules']=['Exactly one Observation or CrashRecord, matching evidence_kind; manual Statistic deferred.']
 specs['derivation_input']['integrity_rules']=['PK(derived_evidence_id,input_role). Same component_evidence_id may appear under distinct roles; no uniqueness on the component pair.','Derived target series estimate_type=derived_ratio; components have a real source_record_id; same version/period/geography and exact required role set.']
 specs['analysis_query']['integrity_rules']=['Approved pinned datasets only in first scope; arbitrary upload profiling explicitly deferred for team approval.']
 specs['contribution']['integrity_rules']=['Exactly one direct_issue_id/opportunity_id is non-NULL. If indirect, resolve the issue through Opportunity; do not persist a duplicate supported issue.','Owner user alone can edit/delete; administrator moderation policy explicit. Delete only owned contribution, never Opportunity/Issue.','Hours > 0 only for volunteered; otherwise NULL. occurred_on cannot be future at transaction date.']
 specs['comment']['integrity_rules']=['Parent optional; parent and child must share issue_id; reject cycles at database transaction boundary. RESTRICT parent deletion until replies are reparented/tombstoned.']
 specs['connects']['integrity_rules']=['Directed requester/addressee pair; requester != addressee. Reverse pair is distinct. Only recipient accepts/rejects request; reciprocal accepted edges are not inferred.']
 specs['observation']['integrity_rules']=['Source observations have source_record_id; derived_ratio series have NULL source_record_id and complete original-role inputs. No redundant source-kind flag stored.','Censored/unavailable/suppressed values NULL, threshold only for censored; exact numeric values retain source unit through Indicator.','MOE/CI attach to one estimate, method controls confidence. Derived method not_computed, no fabricated MOE.','Same-grain derivation, role cover and source-disposition checks need cross-row enforcement.']
 dump(OUT/'relational_schema.json',{'status':'recommended review candidate; no implementation','relation_specs':list(specs.values()),'baseline_count':64})
 return specs

# Precise logical domains are contracts, not SQL migrations. Wider numeric scale remains
# possible for future source contracts; no floating point parsing of identifiers/measurements.
def domain(a,n):
 enums={'content_origin':'administrator_curated | user_authored; public datasets never create authored civic issues','map_visibility':'hidden | city_only | approximate','reason':'spam | harassment | misinformation | off_topic | other' if n=='report' else 'nullable exclusion diagnostic string',
 'source_kind':'source | derived','evidence_kind':'observation | crash_record','geo_type':'state | county | tract','namespace':'US_CENSUS' if n=='geography' else 'CDC_PLACES | ACS | AGORA_DERIVED' if n=='indicator' else 'acs | cdc | tiger | irs | fars',
 'declared_crs':'EPSG:4269 for retained polygon captures; NULL for nongeometry capture','definition_vintage':'four ASCII digits, currently 2020','unit':'persons | renter_occupied_housing_units | USD_2024 | USD_per_month | percent; retain exact source unit label in Indicator mapping',
 'quality_status':'exact | unavailable | suppressed | not_applicable | missing | top_coded | bottom_coded | nonpositive_denominator; reject unpublished invalid tokens',
 'estimate_type':'CrdPrv | acs5_estimate | derived_ratio','method_id':'acs_moe_90 | cdc_simulation_95 | derived_moe_not_computed','moe_status':'exact | moe_unavailable | moe_unavailable_censored_median | not_provided | not_computed; future parser statuses require review',
 'role':'data | dictionary | documentation | metadata | geography_reference; exact pinned acquisition role required', 'hour':'integer 0..23 or NULL=source unknown 99', 'minute':'integer 0..59 or NULL=source unknown 99', 'period_kind':'survey_reference_year | acs_five_year','value_kind':'modeled_prevalence | source_estimate | derived_rate','scope':'global | national','data_type':'numeric | categorical | datetime | text | boolean','format':'publisher MIME/validated asset format string','disposition':'accepted | accepted_reference_geometry | excluded_measure | excluded_scope | rejected','geometry_status':'valid | repaired_make_valid','geometry_wkb_hex':'nonempty valid Polygon/MultiPolygon WKB hex in capture declared_crs; not EPSG:4326 by inference','geographic_basis':'documented reporting-cohort/capture description; no equality from labels',
 'ruling_status':'valid | missing | zero_token | invalid','tax_period_status':'valid | missing | zero_token | invalid'}
 if a in enums:return enums[a]
 if a=='status':return {'connects':'pending | accepted | rejected | blocked','local_issue':'open | in_progress | resolved','report':'pending | action_taken | dismissed','analysis_query':'pending | complete | failed'}.get(n,'reviewed controlled status token')
 if a=='approval_status':return 'pending | approved | rejected'
 if a=='type':return 'volunteered | signed | donated | attended | other'
 if a=='method':return 'correlation | group_comparison | trend | summary; bounded approved analytical methods'
 if a=='ein':return 'exactly 9 ASCII digits as text, including leading zeros'
 if a=='st_case':return 'exactly 6 ASCII digits as text; 18 prefix in Indiana; one-year release key context'
 if a=='geoid':return 'ASCII digits as text; state=2, county=5, tract=11 characters; scheme-qualified'
 if a in {'sha256','input_fingerprint','implementation_sha256','rules_sha256'}:return '64 lowercase hexadecimal SHA-256 characters'
 if a=='input_role':return 'B25070_001 | B25070_007 | B25070_008 | B25070_009 | B25070_010 | B25070_011, unique within derivation'
 if a in {'ruling_period','tax_period'}:return 'YYYY-MM calendar month or NULL; original zero/missing state retained separately'
 if a in {'mailing_state','state'}:return 'source postal state code text; no inferred service geography'
 if a in {'ntee_code','status_code','subsection_code'}:return 'original publisher code text, leading zeros retained; blank→NULL, zero token stays text; no service inference'
 if a in {'latitude','internal_latitude'}:return 'finite decimal degrees [-90,90]; NULL only if attribute nullable'
 if a in {'longitude','internal_longitude'}:return 'finite decimal degrees [-180,180]; NULL only if attribute nullable'
 if a in {'value','censor_threshold','moe','ci_low','ci_high'}:return 'finite base-10 decimal; unit inherited from Indicator; percent in [0,100], USD medians nonnegative, counts nonnegative integers; MOE≥0; NULL=explicit unavailable/censored/no uncertainty per status'
 if a=='confidence_level':return 'decimal probability: 0.90 ACS, 0.95 CDC, NULL for not-computed derived method'
 if a in {'asset_amount','income_amount','revenue_amount'}:return 'signed base-10 USD integer decimal, including valid negatives; NULL=blank, 0=reported zero'
 if a in {'weight','interest_score','distance_score','activity_score','interest_weight','distance_weight','activity_weight'}:return 'finite decimal [0,1]; policy-normalized, never inferred when missing'
 if a in {'hours','hours_needed'}:return 'finite decimal hours >0; hours NULL unless volunteered'
 if a=='p_value':return 'finite decimal probability [0,1] or NULL when no valid statistical test'
 if a in {'fatalities','signature_goal','result_no','position','row_ordinal'}:return 'positive integer; source row ordinal 1-based'
 if a in {'byte_count','land_area_m2','water_area_m2','distinct_count','null_count'}:return 'nonnegative integer; area m², bytes octets; zero not missing'
 if a=='role_active':return 'boolean; true iff administrator currently authorized'
 if a in {'start_date','end_date','occurred_on','shift_date','deadline'}:return 'ISO calendar date YYYY-MM-DD; FARS date has no timezone; windows inclusive'
 if a.endswith('_at') or a in {'joined_on','since','followed_at','start_time','end_time'}:return 'timezone-aware UTC instant ISO-8601; NULL only when optional action has not occurred; never invented from FARS date'
 if a.endswith('_id') or a in {'requester_id','addressee_id','viewer_id','suggested_id'}:return 'nonempty stable opaque text identity; referenced domain exactly matches target key; human profile ID provider-owned/deferred'
 if 'url' in a:return 'absolute HTTPS publisher/source URL, no credential query values; NULL=not supplied, never a synthetic verification'
 if a=='email':return 'private canonical email address; case/Unicode canonicalization must be approved before unique index'
 if a=='username':return 'nonempty canonical public handle; reviewed case/Unicode uniqueness policy'
 if a=='country':return 'ISO 3166-1 alpha-2 country code; city label context only'
 if a=='source_key':return 'canonical JSON scalar-string encoding of asset-scoped natural key; exact mapping in PHASE2_MAPPING.json'
 if a=='raw_path':return 'immutable repository-relative asset path, unique per captured receipt; no secret paths'
 if a in {'policy_version','definition_version','release_label'}:return 'nonempty version/capture label; never a substitute for immutable capture identity'
 if a=='code':return 'reviewed namespace code: six CDC codes, 14 ACS variables or two derived rate codes'
 if a in {'universe','definition','case_definition_period','interpretation_limit','description','definition_wkt','label','name','title','body','notes','note','details','rationale','verification_note','sub_question','question','display_name','bio','mailing_city','city','venue','organization_display_text','publisher','asset_name'}:return 'Unicode text preserving stated source or author meaning; required nonempty unless nullable; no HTML execution; names/cities do not prove identity/service area'
 return 'nonempty Unicode controlled metadata token; permitted values explicitly enumerated in pinned source dictionary; no inference from numeric spelling'

def write_reference(specs):
 compact=['# Recommended compact relational reference','', 'Proposed logical contract; no SQL or database loaded. PK under `PK`; alternate keys under `AK`. NULL semantics and precise domains are in relational_schema.json / FD_WORKSHEET.md.','', '| Relation | Attributes | Keys | Rows on disk |','|---|---|---|---:|']
 detail=['# Detailed logical domains, keys, FDs and constraints','', 'See FD_ANALYSIS.md for actual decomposition arguments and non-FD assertions. No boilerplate proof from surrogate identity.','']
 for n,r in specs.items():
  attrs=', '.join(a['name']+('?' if a['nullable'] else '') for a in r['attributes'])
  keys='PK '+','.join(r['primary_key'])+'; AK '+'; '.join(','.join(k) for k in r['candidate_keys'][1:])
  compact.append(f'| {n} | {attrs} | {keys} | {r["curated_rows"]:,} |')
  detail += ['## '+n,'',r['conceptual_meaning'],'',keys,'','| Attribute | Logical domain | Nullable |','|---|---|---|']
  detail += ['| '+a['name']+' | '+a['domain'].replace('|',' / ')+' | '+str(a['nullable'])+' |' for a in r['attributes']]
  detail += ['','FDs: '+'; '.join(','.join(f['determinant'])+' → '+','.join(f['dependent']) for f in r['functional_dependencies']), '', 'FKs: '+'; '.join(','.join(f['attributes'])+' → '+f['target_relation']+'('+','.join(f['target_attributes'])+'), '+f['on_delete'] for f in r['foreign_keys']), '', 'Rules: '+'; '.join(r.get('integrity_rules',[])),'', 'FD assumption: '+r.get('assumptions','Only declared key determinants; no snapshot-only uniqueness assumption.'),'']
 (OUT/'COMPACT_SCHEMA.md').write_text('\n'.join(compact)+'\n');(OUT/'FD_WORKSHEET.md').write_text('\n'.join(detail)+'\n')

def main():
 p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);args=p.parse_args()
 if not args.output.resolve().is_relative_to((ROOT/'data/curated').resolve()):raise ValueError('Use ignored curated candidate path')
 conceptual() # Conceptual revision first, then actual contract projection, then relations.
 data,manifest=candidate(args.output)
 specs=specifications(data);write_reference(specs)
 print(json.dumps({'recommended_relations':len(specs),'populated_relations':len(data),'counts':manifest['relation_counts']}))
if __name__=='__main__':main()
