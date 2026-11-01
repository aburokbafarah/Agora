"""Local editable textbook-style conceptual model. No database DDL or cloud tools."""
import argparse
from html import escape
import json
from pathlib import Path
import textwrap
import hashlib

ROOT = Path(__file__).resolve().parents[2]
MODEL = ROOT/'docs/review/model'


def entity(name, attrs, keys, weak=False):
    return {'name': name, 'attributes': attrs.split('|') if attrs else [],
            'semantic_keys': keys, 'weak': weak}


def conceptual():
    e = {}
    def add(name, attrs, keys, weak=False):
        e[name] = entity(name, attrs, keys, weak)
    add('User', 'user_id|username|email (private)|display_name|bio|latitude, longitude (private)|map_visibility|joined_on', ['user_id', 'username', 'email'])
    add('Admin', 'role_active', ['inherited User identity'])
    add('Message', 'message_id|body|sent_at|read_at (optional)', ['message_id'])
    add('Category', 'category_id|name|description', ['category_id', 'name'])
    add('Issue', 'issue_id|title|description|created_at', ['issue_id'])
    add('LocalIssue', 'status|photo_url (optional)', ['inherited Issue identity'])
    add('WorldIssue', 'scope', ['inherited Issue identity'])
    add('Comment', 'comment_id|body|created_at', ['comment_id'])
    add('Report', 'report_id|reason|details (optional)|status', ['report_id'])
    add('Opportunity', 'opportunity_id|title|description|url (optional)|organization_display_text|approval_status', ['opportunity_id'])
    add('VolunteerShift', 'shift_date|hours_needed', ['inherited Opportunity identity'])
    add('Petition', 'signature_goal|deadline', ['inherited Opportunity identity'])
    add('Event', 'start_time|end_time|venue', ['inherited Opportunity identity'])
    add('Contribution', 'contribution_id|type|hours (conditional)|notes (optional)|occurred_on', ['contribution_id'])
    add('Location', 'location_id|city|state|country|latitude, longitude (optional)', ['location_id', '(city, state, country)'])
    add('Dataset', 'dataset_id|namespace|name|publisher', ['dataset_id', 'namespace'])
    add('DatasetVersion', 'version_id|release_label|captured_at|geographic_basis', ['capture/version identity'])
    add('SourceAsset', 'asset_id|asset_name|url (redacted)|sha256|byte_count|format|role|raw_path', ['asset_id', '(capture, asset_name)', 'raw_path'])
    add('SourceRecord', 'source_key (partial)|row_ordinal (alternate partial)|disposition|reason (optional)', ['asset + source_key', 'asset + row_ordinal'], True)
    add('SourceValue', 'field_name (partial)|raw_json (typed scalar serialization)', ['source record + field_name'], True)
    add('QualityWarning', 'field_name (partial)|code (partial)', ['source record + field_name + code'], True)
    add('Column', 'position (partial)|name|data_type|min, max (optional)|distinct_count, null_count (optional)', ['asset + position', 'asset + name'], True)
    add('Transformation', 'transformation_id|policy_version|implementation_sha256|rules_sha256', ['transformation_id'])
    add('CurationRelease', 'curation_id|input_fingerprint|actor_kind', ['curation_id'])
    add('GeographyScheme', 'scheme_id|namespace|geo_type|definition_vintage', ['scheme_id', '(namespace, type, definition_vintage)'])
    add('Geography', 'geography_id|geoid', ['geography_id', '(scheme, geoid)'])
    add('Scope', 'scope_code|label', ['scope_code'])
    add('CRS', 'crs_id|definition_wkt', ['crs_id'])
    add('GeometryLayer', 'geometry_storage', ['inherited DatasetVersion identity'])
    add('Indicator', 'indicator_id|namespace|code|definition_version|label, definition|universe, unit|case_definition_period|definition_url|interpretation_limit|value_kind', ['indicator_id', '(namespace, code, definition_version)'])
    add('Period', 'period_id|period_kind|start_date|end_date|label', ['period_id', '(period_kind, start_date)'])
    add('ObservationSeries', 'series_id|estimate_type', ['series_id', '(source version, indicator, estimate type)'])
    add('Evidence', 'evidence_id', ['evidence_id'])
    add('Observation', 'value (optional)|quality_status|censor_threshold (optional)', ['inherited Evidence identity', '(series, reporting geography)'])
    add('SourceObservation', '', ['inherited Observation identity'])
    add('DerivedObservation', 'numerator (optional)|denominator (optional)', ['inherited Observation identity'])
    add('UncertaintyMethod', 'method_id|confidence_level (optional)|description', ['method_id'])
    add('Crash', 'crash_id|year|st_case (text)', ['crash_id', '(year, st_case)'])
    add('CrashRecord', 'occurred_on|hour, minute (optional)|fatalities', ['inherited Evidence identity', '(crash, source version)', 'source record'])
    add('Statistic', 'label|value|unit|year', ['inherited Evidence/stat_id identity'])
    add('Organization', 'organization_id|EIN (text)', ['organization_id', 'EIN'])
    add('OrganizationSnapshot', 'name|mailing_city, mailing_state|NTEE, status, subsection codes|ruling/tax periods + statuses|asset, income, revenue amounts (optional)', ['organization + source version', 'source record'], True)
    add('RecommendationPolicy', 'policy_id|algorithm_name|version|interest_weight|distance_weight|activity_weight', ['policy_id', '(algorithm_name, version)'])
    add('AnalysisQuery', 'query_id|question|status|asked_at', ['query_id'])
    add('AnalysisResult', 'result_no (partial)|sub_question|method|value (optional)|p_value (optional)', ['query + result_no'], True)
    relationships = []
    def rel(module, name, left, right, left_range='0,N', right_range='1,1', attrs='', weak=False, roles=None):
        relationships.append({'module': module, 'name': name,
                              'participants': [{'entity': left, 'role': (roles or [left,right])[0], 'min_max': left_range},
                                               {'entity': right, 'role': (roles or [left,right])[1], 'min_max': right_range}],
                              'attributes': attrs.split('|') if attrs else [], 'identifying': weak})
    # Ranges are incidences per instance of the endpoint entity: e.g. each Issue has one poster.
    rel('01_social', 'Sends', 'Message', 'User', '1,1', '0,N', roles=['message', 'sender'])
    rel('01_social', 'Receives', 'Message', 'User', '1,1', '0,N', roles=['message', 'recipient'])
    rel('01_social', 'Connects', 'User', 'User', '0,N', '0,N', 'status|since', roles=['requester','addressee'])
    rel('01_social', 'RecommendsUser', 'User', 'User', '0,N', '0,N', 'score|interest_score|distance_score|activity_score', roles=['viewer','suggested'])
    rel('01_social', 'InterestedIn', 'User', 'Category', '0,N', '0,N', 'weight')
    rel('01_social', 'LivesIn', 'User', 'Location', '0,1', '0,N')
    rel('02_discussion', 'Posts', 'Issue', 'User', '1,1', '0,N')
    rel('02_discussion', 'BelongsTo', 'Issue', 'Category', '0,N', '0,N')
    rel('02_discussion', 'Follows', 'User', 'Issue', '0,N', '0,N', 'followed_at')
    rel('02_discussion', 'RecommendsIssue', 'User', 'Issue', '0,N', '0,N', 'score|interest_score|distance_score|activity_score')
    rel('02_discussion', 'Writes', 'Comment', 'User', '1,1', '0,N')
    rel('02_discussion', 'Discusses', 'Comment', 'Issue', '1,1', '0,N')
    rel('02_discussion', 'RepliesTo', 'Comment', 'Comment', '0,1', '0,N', roles=['child','parent'])
    rel('03_moderation', 'Files', 'Report', 'User', '1,1', '0,N')
    rel('03_moderation', 'Reviews', 'Report', 'Admin', '0,1', '0,N')
    rel('03_moderation', 'FlagsComment', 'Report', 'Comment', '0,1', '0,N')
    rel('03_moderation', 'FlagsIssue', 'Report', 'Issue', '0,1', '0,N')
    rel('03_moderation', 'LocatedIn', 'LocalIssue', 'Location', '1,1', '0,N')
    rel('04_opportunities', 'Offers', 'Opportunity', 'Issue', '1,1', '0,N')
    rel('04_opportunities', 'HeldAt', 'Opportunity', 'Location', '0,1', '0,N')
    rel('04_opportunities', 'VerifiedProvider', 'Opportunity', 'Organization', '0,1', '0,N', 'verification_url|verified_at|verification_note')
    rel('04_opportunities', 'Logs', 'Contribution', 'User', '1,1', '0,N')
    rel('04_opportunities', 'DirectSupport', 'Contribution', 'Issue', '0,1', '0,N')
    rel('04_opportunities', 'Through', 'Contribution', 'Opportunity', '0,1', '0,N')
    rel('05_provenance', 'HasVersion', 'DatasetVersion', 'Dataset', '1,1', '0,N')
    rel('05_provenance', 'HasAsset', 'SourceAsset', 'DatasetVersion', '1,1', '0,N')
    rel('05_provenance', 'ContainsRecord', 'SourceRecord', 'SourceAsset', '1,1', '0,N', weak=True)
    rel('05_provenance', 'RetainsValue', 'SourceValue', 'SourceRecord', '1,1', '0,N', weak=True)
    rel('05_provenance', 'Warns', 'QualityWarning', 'SourceRecord', '1,1', '0,N', weak=True)
    rel('05_provenance', 'HasColumn', 'Column', 'SourceAsset', '1,1', '0,N', weak=True)
    rel('05_provenance', 'CurationActor', 'CurationRelease', 'User', '0,1', '0,N')
    rel('05_provenance', 'ProducedBy', 'CurationRelease', 'Transformation', '1,1', '0,N')
    rel('05_provenance', 'Uploads', 'SourceAsset', 'User', '0,1', '0,N', 'uploaded_at')
    rel('06_geography', 'UsesDefinition', 'Geography', 'GeographyScheme', '1,1', '0,N')
    rel('06_geography', 'PartOf', 'Geography', 'Geography', '0,1', '0,N', roles=['child','parent'])
    rel('06_geography', 'InScope', 'Geography', 'Scope', '0,N', '0,N')
    rel('06_geography', 'LayerOf', 'GeometryLayer', 'DatasetVersion', '1,1', '0,1')
    rel('06_geography', 'DeclaredCRS', 'GeometryLayer', 'CRS', '1,1', '0,N')
    rel('06_geography', 'Boundary', 'Geography', 'GeometryLayer', '0,N', '0,N', 'label|land_area_m2, water_area_m2|internal_point|polygon WKB|geometry_status')
    rel('06_geography', 'BoundarySource', 'Geography', 'SourceRecord', '0,N', '0,1', 'boundary layer role')
    rel('07_observations', 'SeriesRelease', 'ObservationSeries', 'DatasetVersion', '1,1', '0,N')
    rel('07_observations', 'Measures', 'ObservationSeries', 'Indicator', '1,1', '0,N')
    rel('07_observations', 'ReferencesPeriod', 'ObservationSeries', 'Period', '1,1', '0,N')
    rel('07_observations', 'InSeries', 'Observation', 'ObservationSeries', '1,1', '0,N')
    rel('07_observations', 'ForGeography', 'Observation', 'Geography', '1,1', '0,N')
    rel('07_observations', 'QuantifiedBy', 'Observation', 'UncertaintyMethod', '0,1', '0,N', 'MOE, MOE status|CI low, CI high')
    rel('08_lineage', 'ObservedFrom', 'SourceObservation', 'SourceRecord', '1,1', '0,N')
    rel('08_lineage', 'DerivedUsing', 'DerivedObservation', 'Transformation', '1,1', '0,N')
    rel('08_lineage', 'UsesComponent', 'DerivedObservation', 'SourceObservation', '1,N', '0,N', 'input_role')
    rel('08_lineage', 'DefinitionSource', 'Indicator', 'SourceAsset', '1,N', '0,N')
    rel('08_lineage', 'HasCrashRecord', 'CrashRecord', 'Crash', '1,1', '0,N')
    rel('08_lineage', 'CrashVersion', 'CrashRecord', 'DatasetVersion', '1,1', '0,N')
    rel('08_lineage', 'CrashSource', 'CrashRecord', 'SourceRecord', '1,1', '0,1')
    rel('08_lineage', 'OccurredInCounty', 'CrashRecord', 'Geography', '0,1', '0,N')
    rel('09_citations_organizations', 'Cites', 'Issue', 'Evidence', '0,N', '0,N', 'rationale|linked_at')
    rel('09_citations_organizations', 'CitationAuthor', 'Issue', 'User', '0,N', '0,N', 'citation role: author of Issue–Evidence citation')
    rel('09_citations_organizations', 'SnapshotOf', 'OrganizationSnapshot', 'Organization', '1,1', '0,N', weak=True)
    rel('09_citations_organizations', 'SnapshotVersion', 'OrganizationSnapshot', 'DatasetVersion', '1,1', '0,N', weak=True)
    rel('09_citations_organizations', 'SnapshotSource', 'OrganizationSnapshot', 'SourceRecord', '1,1', '0,1')
    rel('09_citations_organizations', 'StatisticSource', 'Statistic', 'DatasetVersion', '1,1', '0,N')
    rel('10_analysis', 'Asks', 'AnalysisQuery', 'User', '1,1', '0,N')
    rel('10_analysis', 'Analyzes', 'AnalysisQuery', 'Dataset', '1,1', '0,N')
    rel('10_analysis', 'Answers', 'AnalysisResult', 'AnalysisQuery', '1,1', '0,N', weak=True)
    isa = [
        {'parent':'User','children':['Admin'],'completeness':'partial','disjointness':'single subclass','module':'01_social'},
        {'parent':'Issue','children':['LocalIssue','WorldIssue'],'completeness':'partial; baseline cover unspecified','disjointness':'not imposed; review if needed','module':'03_moderation'},
        {'parent':'Opportunity','children':['VolunteerShift','Petition','Event'],'completeness':'partial preserved; generic opportunities allowed','disjointness':'overlap allowed; baseline did not assert exclusivity','module':'04_opportunities'},
        {'parent':'Evidence','children':['Observation','CrashRecord','Statistic'],'completeness':'total proposed','disjointness':'disjoint','module':'07_observations'},
        {'parent':'Observation','children':['SourceObservation','DerivedObservation'],'completeness':'total','disjointness':'disjoint','module':'08_lineage'}]
    constraints = [
        'Every Report has exactly one FlagsComment or FlagsIssue target; reviewer is optional and must be an Admin when assigned.',
        'A reply and its parent discuss the same Issue; no self-reply and no reply cycles.',
        'Each Contribution uses exactly one DirectSupport or Through path. Through implies support of the Opportunity owning Issue; do not store that Issue twice.',
        'Boundary is identified by Geography + GeometryLayer and has exactly one source record; BoundarySource is dependent on that Boundary instance, not a separate unconstrained Geography edge.',
        'Cites is a citation association identified by Issue + Evidence; each citation has exactly one real User author. CitationAuthor is shorthand for this association, not an independent Issue–User fact.',
        'OrganizationSnapshot is jointly identified by Organization + DatasetVersion; neither parent alone is sufficient.',
        'Auth ownership is deferred. User is an application profile; password_hash is removed from the proposal. No local credentials table is introduced.',
        'Uploads is optional: system acquisitions have no uploader; CurationRelease actor_kind=automation does not imply a human User.',
        'LocalIssue/WorldIssue cover/exclusivity are left unspecified as in the baseline; a stronger rule is an optional product decision.',
        'Statistic remains a manual/general Evidence subtype. Event remains an Opportunity subtype; a Crash is not an Event.',
        'SourceValue is restricted audit context. Raw JSON is a scalar encoding; source files remain the authority.',
        'GeographyAlignment is a ternary source-version / reporting-geography / boundary-layer association, with alignment_status. It does not assert geometric equality.'
    ]
    relationships = [r for r in relationships if r['name'] not in {'BoundarySource', 'CitationAuthor', 'LayerOf'}]
    isa.append({'parent':'DatasetVersion','children':['GeometryLayer'],'completeness':'partial geometry-bearing subset',
                'disjointness':'single subclass','module':'06_geography'})
    relationships.append({'module':'10_analysis','name':'UsesVersion',
                          'participants':[{'entity':'AnalysisQuery','role':'query','min_max':'0,N'},
                                          {'entity':'DatasetVersion','role':'captured input','min_max':'0,N'}],
                          'attributes':['input_role'],'identifying':False,
                          'joint_key':['AnalysisQuery','input_role']})
    for relationship in relationships:
        if relationship['name'] in {'RecommendsUser','RecommendsIssue'}:
            relationship['participants'].append({'entity':'RecommendationPolicy','role':'scoring policy','min_max':'0,N'})
            relationship['attributes'][0]='score (derived)'
            relationship['joint_key']=[p['role'] for p in relationship['participants'][:2]]
            relationship['at_most_one_target']='RecommendationPolicy'
        if relationship['name'] == 'Boundary':
            relationship['participants'].append({'entity':'SourceRecord','role':'boundary source record','min_max':'0,1'})
            relationship['joint_key'] = ['Geography','GeometryLayer']
            relationship['at_most_one_target'] = 'SourceRecord'
        if relationship['name'] == 'Cites':
            relationship['participants'].append({'entity':'User','role':'citation author','min_max':'0,N'})
            relationship['joint_key'] = ['Issue','Evidence']
            relationship['at_most_one_target'] = 'User'
    relationships.append({'module':'06_geography','name':'GeographyAlignment',
                          'participants':[{'entity':'DatasetVersion','role':'statistical source version','min_max':'0,N'},
                                          {'entity':'Geography','role':'reporting unit','min_max':'0,N'},
                                          {'entity':'GeometryLayer','role':'candidate map layer','min_max':'0,N'}],
                          'attributes':['alignment_status'],'identifying':False,
                          'joint_key':['DatasetVersion','Geography','GeometryLayer']})
    constraints = [c.replace('BoundarySource is dependent on that Boundary instance, not a separate unconstrained Geography edge.',
                            'the ternary Boundary diamond includes that source record.')
                  .replace('CitationAuthor is shorthand for this association, not an independent Issue–User fact.',
                           'the ternary Cites diamond includes that author; Issue + Evidence determines it.')
                   for c in constraints]
    constraints.append('GeometryLayer is a geometry-bearing DatasetVersion ISA subset, not an entity lacking an identity; one layer per selected capture is the bounded source contract.')
    constraints.append('Recommendation policy and components determine derived score; no score, policy weights or recommendation rows are fabricated in Phase 2.')
    return {'notation':'Team baseline: entity boxes with attributes inside; underlined keys; relationship diamonds; relationship-attribute ovals; double boxes/diamonds for justified weak entities; ISA triangles pointing to superclass. No relational FK attributes.',
            'range_convention':'Endpoint min,max denotes how many relationship instances one instance of that endpoint participates in. An arrow toward the opposite entity denotes its being the at-most-one target; filled dot at that target means exactly one.',
            'entities':e,'relationships':relationships,'isa':isa,'constraints':constraints}


def svg_text(x, y, value, size=16, fill='#172338', underline=False, anchor='middle'):
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="DejaVu Sans,Arial,sans-serif" font-size="{size}" fill="{fill}"'+(' text-decoration="underline"' if underline else '')+'>'+escape(value)+'</text>'


def render_diagrams(model):
    MODEL.mkdir(parents=True, exist_ok=True)
    modules = sorted({r['module'] for r in model['relationships']})
    outputs=[]
    for module in modules:
        rows=[r for r in model['relationships'] if r['module']==module]
        isa=[i for i in model['isa'] if i['module']==module]
        header=190
        row_heights=[530 if len(r['participants'])>2 else 300 for r in rows]
        height=header+sum(row_heights)+len(isa)*310+170
        parts=[f'<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="{height}" viewBox="0 0 1800 {height}">',
               '<rect width="100%" height="100%" fill="#fbfcfe"/>',
               '<metadata>model_version='+escape(model.get('model_version','preclosure40'))+'; conceptual_sha256='+hashlib.sha256((MODEL/'conceptual_model.json').read_bytes()).hexdigest()+'; relational_sha256='+hashlib.sha256((MODEL/'relational_schema.json').read_bytes()).hexdigest()+'</metadata>',
               '<defs><marker id="one" markerWidth="12" markerHeight="10" refX="10" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10" fill="none" stroke="#243b5a" stroke-width="1.5"/></marker></defs>',
               svg_text(65,55,'AGORA · '+model.get('model_version','review')+' · E/R · '+module.replace('_',' '),30,anchor='start'),
               svg_text(65,95,'Repeated boxes denote the same entity set across modules. Attributes are conceptual; there are no FK columns.',18,anchor='start'),
               svg_text(65,125,'Underlined key · double box/diamond = weak/support · triangle points to superclass · filled dot = exactly-one target',16,anchor='start'),
               svg_text(65,155,'Endpoint (min,max) labels are participation counts for one endpoint instance. Cross-relationship constraints: conceptual_model.json.',16,anchor='start')]
        def box(name,x,y,w=470,h=230):
            ent=model['entities'][name]
            parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="2" fill="#fff7d4" stroke="#52647b" stroke-width="2"/>')
            if ent['weak']: parts.append(f'<rect x="{x+6}" y="{y+6}" width="{w-12}" height="{h-12}" fill="none" stroke="#52647b"/>')
            parts.append(svg_text(x+18,y+31,name,23,anchor='start'))
            parts.append(f'<line x1="{x}" y1="{y+45}" x2="{x+w}" y2="{y+45}" stroke="#52647b"/>')
            attrs=ent['attributes'] or ['(attributes inherited)']
            # Attributes remain inside the team-style entity box, never an FK list.
            font=15 if len(attrs)>7 else 17
            line_h=17 if len(attrs)>7 else 21
            for i,value in enumerate(attrs):
                parts.append(svg_text(x+18,y+68+i*line_h,value,font,underline=('inherited key' in value or 'partial key' in value or (i==0 and name not in {'OrganizationSnapshot','SourceObservation','DerivedObservation'})),anchor='start'))
        for i,r in enumerate(rows):
            y=header+sum(row_heights[:i])
            left,right=r['participants'][:2]
            nary=len(r['participants'])>2
            box(left['entity'],50,y)
            box(right['entity'],1280,y)
            cy=y+92
            diamond=f'900,{cy-45} 1110,{cy} 900,{cy+45} 690,{cy}'
            parts.append(f'<polygon points="{diamond}" fill="#e9eff9" stroke="#52647b" stroke-width="2"/>')
            if r['identifying']:parts.append(f'<polygon points="900,{cy-38} 1092,{cy} 900,{cy+38} 708,{cy}" fill="none" stroke="#52647b"/>')
            parts.append(svg_text(900,cy+6,r['name'],18))
            # Participation of the LEFT endpoint determines at-most-one target on RIGHT.
            for endpoint, rng, x1,x2 in [('left',left['min_max'],520,690),('right',right['min_max'],1280,1110)]:
                # The arrow at an entity is controlled by the opposite endpoint range.
                opposite = right['min_max'] if endpoint=='left' else left['min_max']
                entity_x = 520 if endpoint=='left' else 1280
                diamond_x = 690 if endpoint=='left' else 1110
                if not nary and opposite.endswith(',1'):
                    parts.append(f'<line x1="{diamond_x}" y1="{cy}" x2="{entity_x}" y2="{cy}" stroke="#243b5a" stroke-width="2" marker-end="url(#one)"/>')
                    if opposite.startswith('1,'):parts.append(f'<circle cx="{entity_x}" cy="{cy}" r="5" fill="#243b5a"/>')
                else:parts.append(f'<line x1="{x1}" y1="{cy}" x2="{x2}" y2="{cy}" stroke="#243b5a" stroke-width="2"/>')
                parts.append(svg_text((x1+x2)/2,cy-18,'('+rng+')',17))
            parts.append(svg_text(600,cy+35,left['role'],13))
            parts.append(svg_text(1200,cy+35,right['role'],13))
            if nary:
                third=r['participants'][2]
                box(third['entity'],665,y+270)
                arrow=' marker-end="url(#one)"' if r.get('at_most_one_target')==third['entity'] or r['identifying'] else ''
                parts.append(f'<line x1="900" y1="{cy+45}" x2="900" y2="{y+270}" stroke="#243b5a" stroke-width="2"{arrow}/>')
                parts.append(svg_text(1035,y+210,third['role'],15))
                parts.append(svg_text(1035,y+238,'('+third['min_max']+')',16))
                parts.append(svg_text(900,y+525,'Joint key: '+' + '.join(r.get('joint_key',[])),15))
            for j,attr in enumerate(r['attributes']):
                if nary:
                    xx=360 if j%2==0 else 1440; yy=y+290+(j//2)*65
                    start=795 if j%2==0 else 1005
                    lane=600 if j%2==0 else 1200
                    edge=xx+150 if j%2==0 else xx-150
                    parts.append(f'<path d="M {start},{cy+22} H {lane} V {yy} H {edge}" fill="none" stroke="#8492a8"/>')
                    radius=150
                else:
                    xx=540+(j+.5)*720/len(r['attributes']); yy=y+205
                    radius=min(120,(720/len(r['attributes'])-10)/2)
                    parts.append(f'<line x1="900" y1="{cy+45}" x2="{xx}" y2="{yy-15}" stroke="#8492a8"/>')
                parts.append(f'<ellipse cx="{xx}" cy="{yy}" rx="{radius}" ry="22" fill="#eef6f3" stroke="#657f75"'+(' stroke-dasharray="5,4"' if '(derived)' in attr else '')+'/>')
                parts.append(svg_text(xx,yy+5,attr,13 if nary else 12,underline=attr in r.get('joint_key',[])))
        for i,link in enumerate(isa):
            yy=header+sum(row_heights)+i*310
            parts.append(svg_text(900,yy+25,link['parent']+' ISA hierarchy · '+link['completeness']+' · '+link['disjointness'],19))
            parts.append(f'<rect x="710" y="{yy+45}" width="380" height="50" fill="#fff7d4" stroke="#52647b"/>')
            parts.append(svg_text(900,yy+77,link['parent'],21))
            parts.append(f'<polygon points="900,{yy+112} 860,{yy+172} 940,{yy+172}" fill="#eef0f7" stroke="#52647b"/>')
            parts.append(svg_text(900,yy+155,'isa',17))
            parts.append(f'<line x1="900" y1="{yy+112}" x2="900" y2="{yy+95}" stroke="#52647b"/>')
            children=link['children']
            for j,child in enumerate(children):
                x=900+(j-(len(children)-1)/2)*500
                parts.append(f'<line x1="900" y1="{yy+172}" x2="{x}" y2="{yy+225}" stroke="#52647b"/>')
                parts.append(f'<rect x="{x-215}" y="{yy+225}" width="430" height="55" fill="#fff7d4" stroke="#52647b"/>')
                parts.append(svg_text(x,yy+260,child,21))
        parts.append(svg_text(65,height-65,'PROPOSAL FOR REVIEW · no schema implementation · authentic source data do not create civic activity',18,anchor='start'))
        parts.append('</svg>')
        target=MODEL/(module+'.svg');target.write_text('\n'.join(parts)+'\n');outputs.append(target.name)
    gallery='<!doctype html><html><meta charset="utf-8"><title>Agora proposed conceptual ER</title><style>body{font:18px system-ui;margin:30px;background:#f4f6fa}img{width:100%;background:white;margin:16px 0}a{color:#164e83}</style><h1>Agora proposed conceptual E/R</h1><p>Textbook-compatible team notation. These are modular views of one conceptual model, not tables or a crow’s-foot diagram. Repeated names refer to the same entity set. See conceptual_model.json and CONCEPTUAL_MODEL.md for keys and cross-edge constraints.</p>'
    for name in outputs:gallery+=f'<h2>{escape(name)}</h2><a href="{name}">Editable SVG source</a><img src="{name}" alt="Conceptual ER module {name}">'
    (MODEL/'conceptual_ER.html').write_text(gallery+'</html>\n')
    return outputs


def main():
    MODEL.mkdir(parents=True, exist_ok=True)
    source=MODEL/'conceptual_model.json'
    # Initial model exists before relational worksheet generation; subsequent renders
    # read that editable source, preserving reviewer edits.
    if not source.exists(): raise ValueError('Current conceptual source required; refusing fallback to an older proposal')
    model=json.loads(source.read_text())
    paths=render_diagrams(model)
    from overview import render
    render()
    paths=["overview.svg"]+paths
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--png',action='store_true')
    args=parser.parse_args()
    if args.png:
        import cairosvg
        for name in paths:
            cairosvg.svg2png(url=str(MODEL/name),write_to=str(MODEL/name.replace('.svg','.png')),output_width=1800)
    print('Wrote editable conceptual model and '+str(len(paths))+' local SVG modules.')


if __name__=='__main__':main()
