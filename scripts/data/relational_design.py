"""Generate a reviewable relational specification/FD worksheet, never SQL."""
import argparse
import json
from pathlib import Path

from curate import ROOT, KEYS, FKS, canonical

OUT=ROOT/'docs/model'

# Nullability is a semantic decision, not inferred from the observed snapshot.
NULLABLE={
 'source_record':{'reason'}, 'curation_release':{'actor_user_id'}, 'geography':{'parent_geography_id'},
 'observation':{'value','censor_threshold'},
 'observation_uncertainty':{'moe','ci_low','ci_high'}, 'uncertainty_method':{'confidence_level'},
 'derived_observation':{'numerator','denominator'}, 'crash_record':{'county_geography_id','hour','minute'},
 'organization_snapshot':{'mailing_city','mailing_state','ntee_code','status_code','subsection_code','ruling_period','tax_period',
                          'asset_amount','income_amount','revenue_amount'},
 'user':{'bio','latitude','longitude','location_id'}, 'message':{'read_at'}, 'local_issue':{'photo_url'},
 'report':{'details','reviewer_id','comment_id','issue_id'}, 'opportunity':{'url','location_id'},
 'contribution':{'hours','notes'}, 'location':{'latitude','longitude'},
 'column':{'numeric_min','numeric_max','distinct_count','null_count'}, 'analysis_result':{'value','p_value'}
}
INTEGER={'byte_count','row_ordinal','land_area_m2','water_area_m2','year','hour','minute','fatalities','position',
         'signature_goal','result_no','distinct_count','null_count'}
DECIMAL={'value','moe','ci_low','ci_high','censor_threshold','confidence_level','numerator','denominator',
         'internal_latitude','internal_longitude','asset_amount','income_amount','revenue_amount',
         'latitude','longitude','hours','hours_needed','weight','interest_score','distance_score','activity_score',
         'interest_weight','distance_weight','activity_weight','numeric_min','numeric_max','p_value'}
TIMESTAMPS={'captured_at','joined_on','sent_at','read_at','created_at','followed_at','verified_at','linked_at','uploaded_at','asked_at','start_time','end_time'}
DATES={'occurred_on','shift_date','deadline','start_date','end_date'}

PURPOSE={
 'dataset':'A publisher product, independent of releases, files or uploaders.',
 'dataset_version':'One immutable acquisition snapshot of a product; release labels alone are not unique.',
 'source_asset':'One exact received asset within a capture; identical hashes do not collapse distinct receipts.',
 'source_record':'One physical source row within an asset, including excluded rows and their disposition.',
 'source_value':'One restricted raw reader-value scalar for a retained source field; JSON is a typed scalar encoding.',
 'quality_warning':'One distinct source-row / field / warning-code diagnostic; not an extra substantive observation.',
 'transformation':'One exact processing specification identified by pinned code/rules/review/environment hash mapping.',
 'curation_release':'One reproducible bundle definition. Actor_kind documents automation; no human uploader is fabricated.',
 'geography_scheme':'A geographic identifier namespace/type/definition-vintage, separating type metadata from each geography.',
 'geography':'One reporting-unit identity within a scheme, not its polygon representation.',
 'scope':'One declared comparison or pilot scope.',
 'geography_scope':'Membership of an existing reporting geography in a scope; not evidence of service coverage.',
 'crs':'One registered CRS definition, here the fixed EPSG:4269 definition.',
 'geometry_layer':'Geometry-bearing DatasetVersion ISA subset; one polygon layer per selected capture, with declared CRS/storage.',
 'geography_boundary':'One reporting geography in one polygon layer, sourced by exactly one raw shapefile record.',
 'geography_alignment':'One source version/reporting geography/candidate boundary layer correspondence with an explicit status.',
 'indicator':'One namespace/code/definition-version measure; definitions/universes/units are not repeated in observations.',
 'indicator_source':'A measure-definition reference to an acquired dictionary asset; local reviewed rules are also bundle inputs.',
 'period':'One kind/start-defined reference window; kind fixes duration in this bounded design.',
 'observation_series':'One released indicator and estimate type, with one declared reference period for the accepted sources.',
 'evidence':'A citable source/derived fact identity; total disjoint Observation, CrashRecord or manual Statistic subtype.',
 'observation':'One series/reporting-geography fact. Numeric point estimate optional; censoring and missingness explicit.',
 'source_observation':'Source Observation subtype: each observation links to exactly one original source row; one ACS row supports many variables.',
 'observation_uncertainty':'At most one attached uncertainty tuple per observation; never counted as another estimate.',
 'uncertainty_method':'An uncertainty method with its confidence level; no invented derived confidence.',
 'derived_observation':'Derived Observation subtype, with retained numerator/denominator and exact transformation.',
 'derivation_input':'One named original component role within a derived observation.',
 'crash':'A FARS crash identity across captures, year plus source case number.',
 'crash_record':'One versioned description of a crash, including known date, optional time components and fatalities.',
 'organization':'An institution identifier; EIN is text. Names and mailing attributes belong to captures, not immutable identity.',
 'organization_snapshot':'One organization/source-version snapshot of IRS facts, not verified civic relevance or service eligibility.'
}
INTEGRITY={
 'source_record':['Disposition is accepted, accepted_reference_geometry, excluded_measure, excluded_scope or rejected; reason is null only where no explanation is needed.',
                  'Data-row source count = accepted + excluded + rejected; do not count unpivoting as new source rows.'],
 'source_value':['raw_json decodes one original reader scalar including null versus empty string; no street/contact fields from IRS are copied here.',
                 'Physical bytes remain in immutable SourceAsset, so DBF reader numeric conversion is not a claim of byte-preserved cell padding.'],
 'curation_release':['Automated actor implies actor_user_id IS NULL; a future human actor requires a real User. No uploader default.'],
 'geography':['Parent must be an existing less-granular unit in the compatible definition scheme; no self-parent/cycles.',
              'geoid remains width-validated text; never float-convert or pad a malformed source identifier.'],
 'geography_scheme':['For accepted US_CENSUS schemes: state width 2, county width 5, tract width 11; definition_vintage denotes code identity cohort, not a claim that legal boundaries are frozen.'],
 'geography_boundary':['Polygon/MultiPolygon must be valid and nonempty; repairs explicit, raw untouched.',
                       'SourceRecord identifies the same GEOID and source version; WKB uses layer CRS.',
                       'Internal point is not necessarily a centroid; area units m²; zero not missing.'],
 'geography_alignment':['A correspondence must not be interpreted as geometric equality; nonidentical 2020/2024 shapes remain distinct.'],
 'indicator':['Only the six accepted CDC codes are initial; other 34 remain excluded. ACS has 14 source variables plus two declared Agora rate definitions.'],
 'period':['survey_reference_year is Jan 1–Dec 31; acs_five_year is a calendar five-year interval. Under these definitions (kind,start) determines end.',
           'A future irregular period kind needs its own key/window rules, never silently reuse an existing kind.'],
 'observation_series':['Accepted publisher contract: (version,indicator,estimate_type) identifies one reference period; pipeline rejects a conflicting period.',
                       'No functional dependency from release year to all source reference years is assumed.'],
 'evidence':['Exactly one Observation, CrashRecord or Statistic subtype; no generated Issue/actor is required.'],
 'observation':['Quality exact means a usable numeric token, not absence of sampling/model uncertainty.',
                'Top/bottom-coded or unavailable/suppressed values have value NULL; censor thresholds are annotation display bounds, not ordinary measurements.',
                'Exactly one SourceObservation or DerivedObservation subtype; no duplicate series/geography facts.'],
 'source_observation':['SourceRecord must have accepted disposition; indicator/source fields follow PHASE2_MAPPING.md.'],
 'observation_uncertainty':['Nonnegative valid MOE; CI low ≤ point ≤ high where supplied; method gives confidence level.',
                            'No derived MOE is manufactured; unavailable MOE remains NULL with status.'],
 'derivation_input':['Input must be a source observation in the same geography, period and source version as the derived observation.',
                     'Roles are unique per derivation; formula requires all components exact and denominator > 0; no missing pair filling.'],
 'derived_observation':['Numerator/denominator reflect retained components; percent rounded half-even to six decimals only for valid inputs.',
                        'Rate is stored on Observation; it is not redundantly copied alongside numerator/denominator here.'],
 'crash':['year is actual crash year; ST_CASE is six-character text combining state and case; (year,st_case) is stable across releases.'],
 'crash_record':['year(occurred_on) must equal referenced Crash.year; raw year/month/day retained in SourceValue.',
                 'hour 0–23 or NULL; minute 0–59 or NULL; raw 99 is unknown, never a timestamp.',
                 'Fatalities > 0; county relationship only, no point-to-tract enrichment attempted.',
                 'Do not persist redundant county/time status or a second copy of crash year; derive status views from NULLs and raw warning codes.'],
 'organization_snapshot':['EIN/identity is not a service area. Mailing state/city are coarse source facts.',
                          'Missing codes, missing dates, zero tokens and invalid date states are distinct; legitimate signed income/revenue retained.',
                          'No STREET, ICO, SORT_NAME, ZIP, contact details, geocoded residence, eligibility or fabricated civic relevance.']
}
ASSUMPTIONS={
 'geography':'Scheme metadata is factored out; scheme/type/vintage are not repeatedly stored or inferred as extra candidate keys from this snapshot.',
 'source_record':'Source_key and row_ordinal each uniquely locate a record within its particular physical asset; neither is global.',
 'source_asset':'A raw_path names one immutable received asset; URL and SHA256 are deliberately not assumed candidate keys.',
 'organization':'EIN is a valid identity in this IRS namespace; other publishers need a separate namespace policy.',
 'crash':'FARS year + six-character ST_CASE identifies the event; release is captured on CrashRecord, not a second crash event.',
 'observation_series':'One reference period per released indicator/type is an explicit accepted-source constraint, not an accidental inferred FD.',
 'observation':'Only (series,geography) identifies the estimate; geography alone, indicator alone and an observed unique numeric value are not keys.'
}


def application():
    specs={}
    def add(name,attrs,keys,purpose,fks=(),rules=(),assumption=None):
        specs[name]={'attributes':attrs.split(), 'candidate_keys':[list(k) for k in keys],
                     'purpose':purpose,'foreign_keys':list(fks),'integrity_rules':list(rules),
                     'assumptions':assumption or 'Only the listed semantic key dependencies are asserted; snapshot uniqueness of other values is not a proof.'}
    add('location','location_id city state country latitude longitude',[('location_id',),('city','state','country')],
        'Baseline named city-context label, separate from census reporting geography.',
        rules=['City/state/country key is an application label-deduplication contract, not proof of unique real-world municipality identity.',
               'Representative coordinates optional; do not infer census membership from city names.'])
    add('user','user_id username email display_name bio latitude longitude map_visibility joined_on location_id',
        [('user_id',),('username',),('email',)],'Baseline application profile, with auth ownership deferred.',
        [('location_id','location','location_id')],
        ['Username/email uniqueness requires a reviewed canonicalization/collation policy; both are semantic alternate keys under that contract.',
         'No password_hash, local password table, seeded user or chosen external auth ownership. Auth binding requires later team decision.',
         'map_visibility ∈ hidden/city_only/approximate; private email/coordinates are not public import fields.'])
    add('admin','user_id role_active',[('user_id',)],'Baseline optional User ISA moderator role; inactive roles preserve review identity.',
        [('user_id','user','user_id')],['Admin is a User; role_active controls new assignments; historical reviewers are retained.'])
    add('message','message_id body sent_at read_at sender_id recipient_id',[('message_id',)],'One private message.',
        [('sender_id','user','user_id'),('recipient_id','user','user_id')],['read_at optional and not earlier than sent_at.'])
    add('connects','requester_id addressee_id status since',[('requester_id','addressee_id')],'One directed social-request pair as in baseline.',
        [('requester_id','user','user_id'),('addressee_id','user','user_id')],['No self-request; status domain must be reconciled with existing UI. Undirected/history redesign is optional, not silently adopted.'])
    add('recommendation_policy','policy_id algorithm_name version interest_weight distance_weight activity_weight',
        [('policy_id',),('algorithm_name','version')],'One declared recommendation formula/version; no policy or weights are fabricated.',
        rules=['Nonnegative weights sum to one for the weighted-component policy; final weights/algorithm remain product-review decisions.'])
    for name,fields in [('recommends_user','viewer_id suggested_id'),('recommends_issue','user_id issue_id')]:
        pair=fields.split();fks=[(f,'issue' if f=='issue_id' else 'user', 'issue_id' if f=='issue_id' else 'user_id') for f in pair]
        add(name,fields+' policy_id interest_score distance_score activity_score',[tuple(pair)],
            'Current recommendation component cache for a baseline user/issue recommendation feature.',
            fks+[('policy_id','recommendation_policy','policy_id')],
            ['Total score is a derived query/view value, not stored redundantly with its inputs.',
             'Pair identifies current cache entry; optional history extension is deferred. No cache rows are generated in Phase 2.'])
    add('issue','issue_id title description created_at poster_id',[('issue_id',)],'Baseline civic issue created by a real User.',
        [('poster_id','user','user_id')],['Imported public facts never manufacture issues or posters.'])
    add('local_issue','issue_id status photo_url location_id',[('issue_id',)],'Baseline Issue ISA local subclass.',
        [('issue_id','issue','issue_id'),('location_id','location','location_id')],['status ∈ open/in_progress/resolved; LocalIssue/WorldIssue cover/exclusivity remain unspecified as in baseline; strengthening is optional and requires review.'])
    add('world_issue','issue_id scope',[('issue_id',)],'Baseline Issue ISA wider-scope subclass.',
        [('issue_id','issue','issue_id')],['scope ∈ global/national; no fake local geography required.'])
    add('category','category_id name description',[('category_id',),('name',)],'Baseline civic classification, not a statistical indicator.')
    add('belongs_to','issue_id category_id',[('issue_id','category_id')],'Issue–Category membership.',
        [('issue_id','issue','issue_id'),('category_id','category','category_id')])
    add('interested_in','user_id category_id weight',[('user_id','category_id')],'User–Category interest with relationship weight.',
        [('user_id','user','user_id'),('category_id','category','category_id')],['weight domain declared by recommendation policy.'])
    add('follows','user_id issue_id followed_at',[('user_id','issue_id')],'Baseline User–Issue follow relationship.',
        [('user_id','user','user_id'),('issue_id','issue','issue_id')])
    add('comment','comment_id body created_at author_id issue_id',[('comment_id',)],'One baseline comment on exactly one issue.',
        [('author_id','user','user_id'),('issue_id','issue','issue_id')],['Parent relationship stored separately; body may be tombstoned instead of orphaning replies.'])
    add('comment_reply','child_comment_id parent_comment_id',[('child_comment_id',)],'Optional child→parent relationship, at most one parent per child.',
        [('child_comment_id','comment','comment_id'),('parent_comment_id','comment','comment_id')],
        ['Child and parent Comment.issue_id must agree; no self-parent or cycles.',
         'Same-issue/cycle checks need deferred cross-row validation or a later reviewed trigger; key/FKs alone do not prove them.'])
    add('report','report_id reason details status filer_id reviewer_id comment_id issue_id',[('report_id',)],'Baseline moderation report with exclusive optional target roles.',
        [('filer_id','user','user_id'),('reviewer_id','admin','user_id'),('comment_id','comment','comment_id'),('issue_id','issue','issue_id')],
        ['Exactly one of comment_id/issue_id is present; do not also copy a comment target’s owning issue into the other target field.',
         'reviewer optional for pending; resolved review requires a real Admin reviewer. No fabricated reviewer.',
         'reason ∈ spam/harassment/misinformation/off_topic/other; status ∈ pending/action_taken/dismissed.'])
    add('opportunity','opportunity_id title description url organization_display_text approval_status issue_id location_id',[('opportunity_id',)],
        'Baseline opportunity belonging to one Issue; organization caption remains distinct from institutional identity.',
        [('issue_id','issue','issue_id'),('location_id','location','location_id')],
        ['approval_status ∈ pending/approved/rejected; organization_display_text is an independent presentation caption, not a key or canonical Organization.name.',
         'Verified institutional link is optional and separate. Mailing addresses cannot populate it automatically.'])
    add('opportunity_organization','opportunity_id organization_id verification_url verified_at verification_note',[('opportunity_id',)],
        'Optional verified provider relationship, one organization per opportunity in this bounded proposal.',
        [('opportunity_id','opportunity','opportunity_id'),('organization_id','organization','organization_id')],
        ['Require real verification evidence; no rows created from IRS city/name matching. Multiple-provider extension remains optional.'])
    add('volunteer_shift','opportunity_id shift_date hours_needed',[('opportunity_id',)],'Baseline Opportunity ISA volunteer subtype.',
        [('opportunity_id','opportunity','opportunity_id')],['hours_needed > 0.'])
    add('petition','opportunity_id signature_goal deadline',[('opportunity_id',)],'Baseline Opportunity ISA petition subtype.',
        [('opportunity_id','opportunity','opportunity_id')],['signature_goal > 0.'])
    add('event','opportunity_id start_time end_time venue',[('opportunity_id',)],'Baseline Opportunity ISA event subtype, never a fatal crash.',
        [('opportunity_id','opportunity','opportunity_id')],['end_time ≥ start_time; opportunity subclasses may overlap as baseline did not assert exclusivity.'])
    add('contribution','contribution_id type hours notes occurred_on user_id',[('contribution_id',)],'Baseline real contribution, with nonredundant support path.',
        [('user_id','user','user_id')],['type ∈ volunteered/signed/donated/attended/other; hours > 0 only for volunteered.',
         'Exactly one ContributionIssue or ContributionOpportunity row; Through derives the supported issue from Opportunity.',
         'Source files do not generate contribution/participation rows.'])
    add('contribution_issue','contribution_id issue_id',[('contribution_id',)],'Direct issue support, exclusive of contribution-through-opportunity.',
        [('contribution_id','contribution','contribution_id'),('issue_id','issue','issue_id')],['Cross-table XOR with contribution_opportunity, deferred validation required.'])
    add('contribution_opportunity','contribution_id opportunity_id',[('contribution_id',)],'Support through an opportunity; issue is derived rather than duplicated.',
        [('contribution_id','contribution','contribution_id'),('opportunity_id','opportunity','opportunity_id')],['Do not store a second issue_id here. Cross-table XOR with contribution_issue.'])
    add('issue_evidence','issue_id evidence_id author_id rationale linked_at',[('issue_id','evidence_id')],
        'Ternary conceptual citation: Issue + Evidence identifies one User-authored citation and its attributes.',
        [('issue_id','issue','issue_id'),('evidence_id','evidence','evidence_id'),('author_id','user','user_id')],
        ['Evidence may support many real issues and each issue many facts. No mandatory issue back-link on bulk observations.',
         'Crash citations target a particular CrashRecord/version; no ambiguity across revised captures.'])
    add('asset_upload','asset_id user_id uploaded_at',[('asset_id',)],'Optional human-upload provenance only when an actual human upload occurred.',
        [('asset_id','source_asset','asset_id'),('user_id','user','user_id')],['Automated publisher captures have no row, not a dummy uploader.'])
    add('column','asset_id position name data_type numeric_min numeric_max distinct_count null_count',
        [('asset_id','position'),('asset_id','name')],'Baseline Column weak entity, corrected to belong to a physical source asset.',
        [('asset_id','source_asset','asset_id')],['Position is a partial key; name unique within physical asset.',
         'Optional numeric/profile statistics must come from actual asset profiling; not synthesized by copying a global profile. No rows generated yet.'])
    add('statistic','evidence_id label value unit year version_id',[('evidence_id',)],'Baseline generic/manual Statistic retained as Evidence subtype.',
        [('evidence_id','evidence','evidence_id'),('version_id','dataset_version','version_id')],['Manual/general statistics need actual provenance and issue citation links; no imported fake statistics.'])
    add('analysis_query','query_id question status asked_at asker_id dataset_id',[('query_id',)],'Baseline analytical request with primary product context.',
        [('asker_id','user','user_id'),('dataset_id','dataset','dataset_id')],['status ∈ pending/complete/failed; capture-level inputs documented separately.'])
    add('analysis_input','query_id input_role version_id',[('query_id','input_role')],'Exact dataset-version inputs for reproducible analysis; no existing feature is removed.',
        [('query_id','analysis_query','query_id'),('version_id','dataset_version','version_id')],['One version per named input role; source periods and modeled-estimate limits constrain analysis.'])
    add('analysis_result','query_id result_no sub_question method value p_value',[('query_id','result_no')],'Baseline AnalysisResult weak entity owned by the query.',
        [('query_id','analysis_query','query_id')],['result_no is partial key; method ∈ correlation/group_comparison/trend/summary; p_value optional in [0,1].',
         'Permitted method for a data source must be reviewed; PLACES does not authorize local trend/intervention-effect claims.'])
    return specs


def domain(field,relation):
    if field in INTEGER:return 'integer (source range and semantic constraints apply)'
    if field in DECIMAL:return 'finite decimal; JSONL encodes decimal strings to preserve precision'
    if field in TIMESTAMPS:return 'timezone-aware datetime / explicit source UTC; future application timestamps require policy'
    if field in DATES:return 'calendar date ISO YYYY-MM-DD; no implicit timezone'
    if field=='role_active':return 'boolean'
    if field.endswith('sha256') or field in {'input_fingerprint'}:return '64 lowercase hexadecimal characters'
    if field in {'ruling_period','tax_period'}:return 'calendar year-month YYYY-MM'
    if field in {'ein'}:return 'text, exactly nine digits; leading zeros retained'
    if field=='st_case':return 'text, exactly six digits'
    if field=='geoid':return 'text; width specified by GeographyScheme'
    if field=='raw_json':return 'text containing one typed JSON scalar; distinguish null from empty string'
    if field=='geometry_wkb_hex':return 'hex-encoded valid Polygon/MultiPolygon WKB in GeometryLayer CRS'
    if field.endswith('_id') or field in {'requester_id','addressee_id'}:return 'opaque stable text identity; profile/auth key ownership deferred for User IDs'
    return 'text; controlled vocabulary where an integrity rule supplies one'


def closure(attrs,fds):
    result=set(attrs)
    while True:
        previous=set(result)
        for fd in fds:
            if set(fd['determinant'])<=result:result.update(fd['dependent'])
        if result==previous:return result


def build(bundle):
    manifest=json.loads((bundle/'manifest.json').read_text())
    specs={}
    for name,keys in KEYS.items():
        first=json.loads(next((bundle/(name+'.jsonl')).open()))
        specs[name]={'attributes':sorted(first),'candidate_keys':[list(k) for k in keys],
                     'purpose':PURPOSE[name],'foreign_keys':FKS.get(name,[]),
                     'integrity_rules':INTEGRITY.get(name,[]),
                     'assumptions':ASSUMPTIONS.get(name,'Only the listed semantic keys determine all attributes; no extra FD is inferred from coincidentally unique values.')}
    specs.update(application())
    specs['curation_release']['foreign_keys']=specs['curation_release']['foreign_keys']+[('actor_user_id','user','user_id')]
    rows=[]
    for name,spec in specs.items():
        attrs=spec['attributes'];keys=spec['candidate_keys']
        fds=[{'determinant':key,'dependent':[a for a in attrs if a not in key]} for key in keys]
        fds=[fd for fd in fds if fd['dependent']]
        fk=[]
        for field,target,target_field in spec['foreign_keys']:
            cascade=name in {'belongs_to','interested_in','follows','recommends_user','recommends_issue','analysis_result'}
            fk.append({'attributes':[field],'target_relation':target,'target_attributes':[target_field],
                       'on_delete':'CASCADE' if cascade else 'RESTRICT',
                       'note':'Owned/cache association only; never cascade from public data into user activity.' if cascade else
                              'Preserve evidence/audit ownership; use a reviewed tombstone/lifecycle policy instead of orphaning rows.'})
        for key in keys:
            if closure(key,fds)!=set(attrs):raise ValueError('Candidate key closure incomplete: '+name)
        bcnf=all(closure(fd['determinant'],fds)==set(attrs) for fd in fds)
        rows.append({'relation':name,'conceptual_meaning':spec['purpose'],
                     'attributes':[{'name':a,'domain':domain(a,name),'nullable':a in NULLABLE.get(name,set())} for a in attrs],
                     'candidate_keys':keys,'primary_key':keys[0],'foreign_keys':fk,'functional_dependencies':fds,
                     'normal_form':'BCNF relative to explicitly stated FDs' if bcnf else 'Review required',
                     'fd_completeness_limit':'Semantic FD list requires reviewer agreement; closure checks do not prove that no additional real-world FDs exist.',
                     'assumptions':spec['assumptions'],'integrity_rules':spec['integrity_rules'],
                     'curated_rows':manifest['relation_counts'].get(name,0),
                     'generated_in_phase2':name in manifest['relation_counts']})
    return {'status':'PROPOSED REVIEW SPECIFICATION; no SQL, database, backend or auth implementation',
            'conceptual_source':'conceptual_model.json','relation_specs':rows,
            'normalization_scope':'FD-based relation analysis assumes typed non-null logical values; optional-role NULLs and cross-relation assertions need separate integrity enforcement.',
            'decomposition_analysis':'NORMALIZATION.md; local FDs and nonlocal constraints are distinguished explicitly.'}


def markdown(schema):
    text=['# Proposed relational schema and per-relation FD worksheet','',schema['status'],'',
          'Derived from the conceptual entity/relationship model and actual source grains. No SQL DDL is generated.',
          'PKs are selected design keys; every stated alternate semantic key is listed. Zero-row application relations preserve the baseline proposal and contain no synthetic records.',
          'See NORMALIZATION.md for lossless-join/dependency-preservation arguments and constraints requiring deferred cross-row enforcement.','']
    for r in schema['relation_specs']:
        text += ['## '+r['relation'],'',r['conceptual_meaning'],'',
                 '**Grain/keys:** PK `'+', '.join(r['primary_key'])+'`; candidate keys: '+
                 '; '.join('`('+', '.join(key)+')`' for key in r['candidate_keys'])+'.',
                 '**Curated rows:** '+str(r['curated_rows'])+' ('+('actual generated relation' if r['generated_in_phase2'] else 'design only; no fabricated population')+').','',
                 '| Attribute | Domain | Nullable |','|---|---|---|']
        for a in r['attributes']:text.append('| '+a['name']+' | '+a['domain']+' | '+('yes' if a['nullable'] else 'no')+' |')
        text+=['','**Nontrivial FDs:**']
        text += ['','; '.join('`'+', '.join(fd['determinant'])+' → '+', '.join(fd['dependent'])+'`' for fd in r['functional_dependencies'])+'.' if r['functional_dependencies'] else 'No nontrivial FDs are asserted; the whole tuple is the relationship key.']
        text += ['','**Assumptions:** '+r['assumptions'],'','**Normal-form analysis:** '+r['normal_form']+
                 '. Every listed FD determinant closes to all attributes; this uses the semantic alternate keys, not merely a surrogate key. '+r['fd_completeness_limit']]
        text += ['','**Foreign keys / deletion:**']
        if not r['foreign_keys']:text+=['','None.']
        else:
            text+=['','| Attributes | Referenced key | Intended deletion |','|---|---|---|']
            for f in r['foreign_keys']:text.append('| '+', '.join(f['attributes'])+' | '+f['target_relation']+'('+', '.join(f['target_attributes'])+') | '+f['on_delete']+' |')
        text+=['','**Additional integrity rules:**','']
        text += ['- '+rule for rule in r['integrity_rules']] or ['- Key/domain/FK rules above; no additional semantic constraint is inferred from current values.']
        text+=['','**Decomposition note:** This relation is an output of the named decompositions in NORMALIZATION.md or a direct baseline entity/relationship translation. No further decomposition is needed under its stated FD set. Its parent joins use the referenced unique key; optional absent rows must be reconstructed as optional roles, not invented rows.','']
    return '\n'.join(text)+'\n'


def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--bundle',type=Path,required=True);args=parser.parse_args()
    if not (OUT/'conceptual_model.json').exists():raise ValueError('Conceptual model must exist first')
    schema=build(args.bundle)
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/'relational_schema.json').write_text(json.dumps(schema,indent=2,ensure_ascii=False)+'\n')
    (OUT/'RELATIONAL_SCHEMA.md').write_text(markdown(schema))
    print('Wrote proposed relational specification for',len(schema['relation_specs']),'relations; no SQL created.')


if __name__=='__main__':main()
