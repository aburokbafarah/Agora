"""Focused conceptual-first closure revision; no data curation or SQL implementation."""
import copy,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3];MODEL=ROOT/'docs/review/model';OLD=ROOT/'docs/review/history/preclosure40'
sys.path.insert(0,str(ROOT/'scripts/review'));sys.path.insert(0,str(ROOT/'scripts/data'))
from consolidate import domain,write_reference
VERSION='closure-v1'
def dump(p,x):p.write_text(json.dumps(x,indent=2,sort_keys=True,ensure_ascii=False)+'\n')
def build():
 m=json.load(open(OLD/'conceptual_model.json'));m['model_version']=VERSION
 m['status']='RECOMMENDED FOR TEAM REVIEW; not approved or implemented'
 e=m['entities']
 e['Organization']['attributes']=['organization_id (internal stable key)','display_name','EIN (optional, unique when present)','official_url (optional)','verification_state','identity_checked_at (optional)','verification_note (optional)']
 e['Organization']['semantic_keys']=['organization_id'];e['Organization']['conditional_unique']=['EIN when non-NULL; not a key for non-IRS providers']
 e['User']['attributes']=['user_id (stable application UUID)','auth_subject (optional, unique when present)','username (canonical, optional after deletion)','display_name','account_state','bio (optional)','latitude, longitude (private, optional)','map_visibility','joined_on']
 e['User']['semantic_keys']=['user_id'];e['User']['conditional_unique']=['auth_subject when non-NULL','username when non-NULL']
 e['Issue']['attributes']+=['publication_state','published_at (optional)']
 e['Opportunity']['attributes']+=['publication_state','route_state','route_checked_at (optional)','published_at (optional)']
 e['Comment']['attributes']+=['visibility_state'];e['Comment']['attributes']=[x.replace('body','body (optional only if tombstoned)') for x in e['Comment']['attributes']]
 e['GeographyCompatibility']={'name':'GeographyCompatibility','attributes':['compatibility_id','operation','policy_revision (batch SHA-256)','decision','valid_from, valid_until','rationale'],'semantic_keys':['compatibility_id','(source capture, geography, target capture, operation, policy_revision)'],'weak':False}
 def rel(name,left,right,lr='1,1',rr='0,N',module='12_compatibility'):
  m['relationships'].append({'module':module,'name':name,'participants':[{'entity':left,'role':left,'min_max':lr},{'entity':right,'role':right,'min_max':rr}],'attributes':[],'identifying':False})
 rel('SourceCapture','GeographyCompatibility','DatasetVersion');rel('ReportingArea','GeographyCompatibility','Geography');rel('TargetCapture','GeographyCompatibility','DatasetVersion');rel('ApprovesCompatibility','GeographyCompatibility','Admin','0,1')
 rel('VerifiesIdentity','Organization','Admin','0,1','0,N','09_citations_organizations')
 rel('PublishesIssue','Issue','Admin','0,1','0,N','03_moderation');rel('PublishesOpportunity','Opportunity','Admin','0,1','0,N','04_opportunities')
 for r in m['relationships']:
  if r['name']=='LocatedIn' and r['participants'][0]['entity']=='LocalIssue':r['participants'][0]['min_max']='0,1'
 # The existing conceptual RepliesTo relationship now translates to its own relation.
 m['constraints']=[x for x in m['constraints'] if 'folded' not in x.lower() and 'source_kind' not in x and 'external registry' not in x.lower()]
 m['constraints'] += ['RepliesTo is a separate relationship keyed by child Comment. Roots have no relationship row; same-issue and cycles remain cross-row assertions.',
 'GeographyCompatibility binds a capture/geography/target/operation/revision to actual reviewer and time validity. Pending proposal rows confer no permission.',
 'Organization internal identity is independent of nullable unique EIN. Provider identity, action coverage, route publication and slot availability are distinct.',
 'User is a stable application profile with optional unique auth subject owned by Supabase Auth; no application password/email store. Deleted profiles retain only tombstone identity.',
 'Publication and lifecycle decisions are recommendations pending team approval; see LIFECYCLE_CONTRACT.md.']
 dump(MODEL/'conceptual_model.json',m) # Conceptual change precedes relational translation.
 schema=json.load(open(OLD/'relational_schema.json'));spec={r['relation']:r for r in schema['relation_specs']}
 def update(n,add=(),drop=(),nullable=(),keys=None):
  r=spec[n];r['attributes']=[a for a in r['attributes'] if a['name'] not in drop]
  for a in r['attributes']:
   if a['name'] in nullable:a['nullable']=True
  for name,logical,null in add:r['attributes'].append({'name':name,'domain':logical,'nullable':null})
  r['foreign_keys']=[f for f in r['foreign_keys'] if not set(f['attributes'])&set(drop)]
  if keys:r['candidate_keys']=keys;r['primary_key']=keys[0]
  r.pop('conditional_dependencies',None)
 def fk(n,a,target,key='user_id',action='RESTRICT'):
  spec[n]['foreign_keys'].append({'attributes':[a],'target_relation':target,'target_attributes':[key],'on_delete':action})
 text='nonempty plain Unicode text; no executable markup'
 utc='UTC instant; validity evaluated per operation, not only at process startup'
 update('organization',add=[('display_name',text,False),('official_url','HTTPS official identity source; nullable until actually verified',True),('verification_state','registry_only | pending_review | identity_verified | rejected | archived',False),('identity_checked_at',utc,True),('identity_reviewer_id','actual Admin identity, not an importer',True),('verification_note',text,True)],nullable=['ein'],keys=[['organization_id']])
 spec['organization']['conditional_unique_keys']=[{'attributes':['ein'],'where':'ein IS NOT NULL'}];fk('organization','identity_reviewer_id','admin')
 spec['organization']['integrity_rules']=['EIN is optional nine-digit text and unique only when present; never invent EIN for government/non-IRS provider.', 'identity_verified requires official_url, real active reviewer, checked_at and a source-backed identity decision; IRS registration alone remains registry_only.', 'Identity review establishes existence/identity, not services, coverage, eligibility, route intake or scheduled capacity. Stable organization_id never recomputed after EIN/label correction.']
 update('user',add=[('auth_subject','nullable unique UUID referencing Supabase auth.users.id; external managed identity',True),('account_state','active | suspended | closing | deleted',False)],drop=['email'],nullable=['username'],keys=[['user_id']])
 for a in spec['user']['attributes']:
  if a['name']=='user_id':a['domain']='stable application UUID, independent of auth-subject lifetime; no imported fake profiles'
  if a['name']=='username':a['domain']='trim ASCII whitespace, lowercase ASCII [a-z0-9_]{3,32}; NULL only for deleted profile; unique among non-NULL'
 spec['user']['conditional_unique_keys']=[{'attributes':['auth_subject'],'where':'auth_subject IS NOT NULL'},{'attributes':['username'],'where':'username IS NOT NULL'}]
 spec['user']['external_foreign_keys']=[{'attributes':['auth_subject'],'target':'auth.users(id)','on_delete':'SET NULL','ownership':'Supabase managed; never cascades application civic history'}]
 spec['user']['integrity_rules']=['Active profile requires a real verified Auth subject; no app passwords or email shadow store.', 'Deleted profile has NULL auth_subject/username/bio/location/coordinates and display_name=Deleted user; profile UUID retained for civic references.', 'Every authenticated write checks live account_state=active; an unexpired JWT alone does not bypass a closing/suspended profile.']
 for n in ('issue','opportunity'):
  update(n,add=[('publication_state','draft | pending_review | published | archived',False),('publisher_id','actual reviewing Admin identity; nullable before first publication',True),('published_at',utc,True)])
  fk(n,'publisher_id','admin')
  spec[n]['integrity_rules']+=['Only real active Admin publishes; ordinary owner creates/edits drafts and submits review. Public reads only published rows.', 'Published edits that change scope/content/provider/route return to pending_review; archive is reversible withholding, not cascading deletion.']
 update('opportunity',add=[('route_state','unverified | listed | withdrawn',False),('route_checked_at',utc,True)])
 spec['opportunity']['integrity_rules']+=['Published requires approval_status=approved, verified Organization identity, official association verification, route_state=listed, current route check and reviewed coverage intersecting declared issue scope.', 'Freeze issue_id and organization_id once any real Contribution references listing; archival/new listing is the correction path. No automatic reassignment.','Scheduled availability is not implied by a published route; no capacities/slots introduced.']
 update('local_issue',nullable=['location_id'])
 spec['organization']['assumptions']='Internal organization identity is the only universal key. EIN uniquely identifies IRS-backed identity only when supplied; names/URLs are not unique. IRS snapshots do not establish present services.'
 spec['user']['assumptions']='Application UUID is stable; subject and canonical username uniqueness are conditional on non-NULL. Email remains entirely provider-owned.'
 update('comment',add=[('visibility_state','visible | hidden | tombstoned',False)],drop=['parent_comment_id'],nullable=['body'])
 spec['comment']['normal_form']='BCNF under comment_id→own content/author/issue/state; parent issue equality is a separate cross-row assertion.'
 spec['comment']['integrity_rules']=['Roots have no CommentReply row; parent relation does not duplicate issue_id.', 'Hard deletion only of an unreferenced leaf, otherwise tombstone body and keep identity, replies and report targets.', 'Only own visible content may be corrected by ordinary author; moderation hides, it does not rewrite authorship.']
 spec['comment_reply']={'relation':'comment_reply','conceptual_meaning':'One optional parent relationship for a child Comment; roots have no row.','attributes':[{'name':'child_comment_id','domain':'existing Comment key; one current parent per child','nullable':False},{'name':'parent_comment_id','domain':'existing different Comment key','nullable':False}],'primary_key':['child_comment_id'],'candidate_keys':[['child_comment_id']],'foreign_keys':[],'curated_rows':0,'generated_in_phase2':False,'assumptions':'Each child has at most one parent; many children may share parent.','normal_form':'BCNF for child→parent; equality of their issue values and acyclicity are cross-row assertions.','integrity_rules':['Reject self-parent, duplicate child parent, cycles and cross-issue edges; lock coordinated edits/reparenting to prevent races.','No edge deletion as a side effect of parent removal; tombstone parent instead.']}
 fk('comment_reply','child_comment_id','comment','comment_id');fk('comment_reply','parent_comment_id','comment','comment_id')
 attrs=[('compatibility_id','stable review record identity',False),('source_version_id','exact DatasetVersion key, never publisher label',False),('geography_id','exact scheme-qualified reporting Geography key',False),('target_version_id','exact reporting source capture or polygon capture, operation-dependent',False),('operation','identifier_link | display | compare | aggregate; no implication hierarchy',False),('policy_revision','64 lowercase hex SHA-256 of canonical complete batch excluding revision field; trusted deployment pin',False),('decision','proposed | approved | revoked',False),('valid_from',utc,False),('valid_until',utc,False),('reviewer_id','actual Admin reviewer; NULL only for proposed',True),('rationale',text,False)]
 spec['geography_compatibility']={'relation':'geography_compatibility','conceptual_meaning':'One operation-specific compatibility review for reporting area/source/target captures within a pinned policy batch.','attributes':[{'name':a,'domain':d,'nullable':null} for a,d,null in attrs],'primary_key':['compatibility_id'],'candidate_keys':[['compatibility_id'],['source_version_id','geography_id','target_version_id','operation','policy_revision']],'foreign_keys':[],'curated_rows':0,'generated_in_phase2':False,'assumptions':'Exact tuple approval; compare requires two area entries and identical series semantics; no aggregation approved.','normal_form':'BCNF under review identity and complete semantic tuple; revision is batch identity, not duplicated separate hash metadata.','integrity_rules':['Approve only with actual reviewer and bounded validity. identifier_link never authorizes display/compare/aggregate.','No currently approved production entries are generated by this closure review. Proposed file examples and fixtures confer no authority.','Revision pin, canonical integrity, explicit operation, capture/area membership and live expiry are all fail-closed checks.']}
 for a,t,k in [('source_version_id','dataset_version','version_id'),('target_version_id','dataset_version','version_id'),('geography_id','geography','geography_id'),('reviewer_id','admin','user_id')]:fk('geography_compatibility',a,t,k)
 # Referencing logical key domains must match the declared target, including profile UUIDs.
 for n,r in spec.items():
  for f in r['foreign_keys']:
   if len(f['attributes'])==1:
    target=next(a for a in spec[f['target_relation']]['attributes'] if a['name']==f['target_attributes'][0])
    next(a for a in r['attributes'] if a['name']==f['attributes'][0])['domain']=target['domain']
 # Ordinary key FDs are distinct from conditional uniqueness and graph assertions.
 for n,r in spec.items():
  names=[a['name'] for a in r['attributes']]
  r['functional_dependencies']=[{'determinant':k,'dependent':[a for a in names if a not in k]} for k in r['candidate_keys'] if set(k)!=set(names)]
 schema.update(model_version=VERSION,status='RECOMMENDED CLOSURE, NOT TEAM APPROVED; no SQL implementation',relation_specs=list(spec.values()),data_contract_note='Existing review-v3 data files are preserved. New organization/profile/lifecycle columns and two new relations are logical proposals, not regenerated curated outputs.')
 dump(MODEL/'relational_schema.json',schema)
 write_reference(spec)
 for name in ('COMPACT_SCHEMA.md','FD_WORKSHEET.md'):
  p=MODEL/name;s=p.read_text();s=s.replace('\n\n','\n\n**Version: closure-v1 — recommended, not approved.** Existing row counts refer to preserved pre-closure files, not full conformance to newly proposed fields.\n\n',1)
  if name=='FD_WORKSHEET.md':
   s+='\n## Per-relation normal form and conditional keys\n\n'
   for n,r in spec.items():s+='- **'+n+'**: '+r['normal_form']+' Conditional uniqueness: '+json.dumps(r.get('conditional_unique_keys',[]))+'.\n'
  p.write_text(s)
 print('closure-v1 conceptual model translated into',len(spec),'recommended relations; no data outputs altered')
if __name__=='__main__':build()
