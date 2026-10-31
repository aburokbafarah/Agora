"""Independent release/schema/lineage verification, without a database or source mutation."""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
from pathlib import Path
from datetime import date
from decimal import Decimal

from curate import ROOT, parse_acs, parse_yyyymm, parse_money, burden, unique, canonical
from relational_design import closure


def source_version_matches(source_record_id, claimed_version, records, assets):
    if source_record_id not in records:
        raise ValueError('Missing lineage record')
    record=records[source_record_id]
    if record['asset_id'] not in assets or assets[record['asset_id']]['version_id']!=claimed_version:
        raise ValueError('Lineage points to a different capture')
    if record['disposition'] not in ('accepted','accepted_reference_geometry'):
        raise ValueError('Lineage points to an excluded/rejected record')
    return json.loads(record['source_key'])


def verify(bundle, repeat=None):
    manifest=json.loads((bundle/'manifest.json').read_text())
    for relative,checksum in manifest['input_checksums'].items():
        if hashlib.sha256((ROOT/relative).read_bytes()).hexdigest()!=checksum:
            raise ValueError('Pinned input changed: '+relative)
    for name,entry in manifest['files'].items():
        data=(bundle/name).read_bytes()
        if len(data)!=entry['bytes'] or hashlib.sha256(data).hexdigest()!=entry['sha256']:
            raise ValueError('Output checksum differs: '+name)
        if repeat is not None and data!=(repeat/name).read_bytes():
            raise ValueError('Repeat differs: '+name)
    if repeat is not None and (bundle/'manifest.json').read_bytes()!=(repeat/'manifest.json').read_bytes():
        raise ValueError('Repeat manifest differs')
    tables={name:[json.loads(line) for line in (bundle/(name+'.jsonl')).open()]
            for name in manifest['relation_counts'] if name!='source_value'}
    schema=json.loads((ROOT/'docs/model/relational_schema.json').read_text())
    specs={r['relation']:r for r in schema['relation_specs']}
    checked_keys=0
    checked_fields=0
    for name,rows in tables.items():
        if len(rows)!=manifest['relation_counts'][name]:raise ValueError('Count differs: '+name)
        spec=specs[name];names={a['name'] for a in spec['attributes']}
        mandatory={a['name'] for a in spec['attributes'] if not a['nullable']}
        for row in rows:
            if set(row)!=names or any(row[f] is None for f in mandatory):
                raise ValueError('Schema/required-attribute mismatch: '+name)
            checked_fields+=len(row)
        for key in spec['candidate_keys']:
            unique(rows,key);checked_keys+=1
    for spec in specs.values():
        names={a['name'] for a in spec['attributes']}
        for key in spec['candidate_keys']:
            if not set(key)<=names or closure(key,spec['functional_dependencies'])!=names:
                raise ValueError('Invalid FD/key specification: '+spec['relation'])
        for fk in spec['foreign_keys']:
            if fk['target_attributes'] not in specs[fk['target_relation']]['candidate_keys']:
                raise ValueError('FK target is not a candidate key')
    records={r['record_id']:r for r in tables['source_record']}
    assets={r['asset_id']:r for r in tables['source_asset']}
    geographies={r['geography_id']:r for r in tables['geography']}
    series={r['series_id']:r for r in tables['observation_series']}
    indicators={r['indicator_id']:r for r in tables['indicator']}
    observations={r['evidence_id']:r for r in tables['observation']}
    organizations={r['organization_id']:r for r in tables['organization']}
    crashes={r['crash_id']:r for r in tables['crash']}
    raw_required=set();checks=Counter()
    for row in tables['source_observation']:
        obs=observations[row['evidence_id']]; context=series[obs['series_id']]
        key=source_version_matches(row['source_record_id'],context['version_id'],records,assets)
        expected=key['locationid'] if 'locationid' in key else key['state']+key['county']+key['tract']
        if geographies[obs['geography_id']]['geoid']!=expected:raise ValueError('Source/geography lineage mismatch')
        indicator=indicators[context['indicator_id']]
        fields=[indicator['code']+suffix for suffix in ('E','M','EA','MA')] if indicator['namespace']=='ACS' else [
            'data_value','low_confidence_limit','high_confidence_limit','year','datavaluetypeid']
        raw_required.update((row['source_record_id'],f) for f in fields)
        checks['source_observation_lineage']+=1
    for row in tables['crash_record']:
        key=source_version_matches(row['source_record_id'],row['version_id'],records,assets)
        crash=crashes[row['crash_id']]
        if key['ST_CASE']!=crash['st_case'] or int(key['YEAR'])!=crash['year']:
            raise ValueError('Crash identity lineage mismatch')
        raw_required.update((row['source_record_id'],f) for f in ('YEAR','MONTH','DAY','COUNTY','HOUR','MINUTE','FATALS'))
        checks['crash_record_lineage']+=1
    for row in tables['organization_snapshot']:
        key=source_version_matches(row['source_record_id'],row['version_id'],records,assets)
        if key['EIN']!=organizations[row['organization_id']]['ein']:raise ValueError('EIN lineage mismatch')
        raw_required.update((row['source_record_id'],f) for f in ('NAME','CITY','STATE','NTEE_CD','STATUS','SUBSECTION','RULING','TAX_PERIOD','ASSET_AMT','INCOME_AMT','REVENUE_AMT'))
        checks['organization_snapshot_lineage']+=1
    for row in tables['geography_boundary']:
        key=source_version_matches(row['source_record_id'],row['version_id'],records,assets)
        if key['GEOID']!=geographies[row['geography_id']]['geoid']:raise ValueError('Boundary lineage mismatch')
        checks['geography_boundary_lineage']+=1
    raw_seen=set();needed_values={}
    with (bundle/'source_value.jsonl').open() as handle:
        for line in handle:
            row=json.loads(line);key=(row['record_id'],row['field_name'])
            if key in raw_seen or key[0] not in records:raise ValueError('Duplicate/orphan raw field')
            value=json.loads(row['raw_json'])
            if isinstance(value,(list,dict)):raise ValueError('Non-scalar SourceValue')
            raw_seen.add(key)
            if key in raw_required:needed_values[key]=value
    if not raw_required<=raw_seen:raise ValueError('Missing original raw value/annotation for curated fact')
    if len(raw_seen)!=manifest['relation_counts']['source_value']:raise ValueError('Raw field count differs')
    uncertainty={r['evidence_id']:r for r in tables['observation_uncertainty']}
    for row in tables['source_observation']:
        obs=observations[row['evidence_id']];context=series[obs['series_id']]
        indicator=indicators[context['indicator_id']];rid=row['source_record_id'];u=uncertainty[row['evidence_id']]
        raw=lambda field:needed_values[(rid,field)]
        if indicator['namespace']=='CDC_PLACES':
            if Decimal(obs['value'])!=Decimal(raw('data_value')) or Decimal(u['ci_low'])!=Decimal(raw('low_confidence_limit')) or Decimal(u['ci_high'])!=Decimal(raw('high_confidence_limit')):
                raise ValueError('CDC value/interval lineage mismatch')
            if raw('year')!='2023' or context['estimate_type']!=raw('datavaluetypeid'):
                raise ValueError('CDC period/type mismatch')
            checks['cdc_values_and_intervals']+=1
        else:
            code=indicator['code'];moe=parse_acs(raw(code+'M'),raw(code+'MA'),'moe')
            if u['moe']!=moe['value'] or u['moe_status']!=moe['status']:
                raise ValueError('ACS MOE lineage mismatch')
            checks['acs_moe_decoding']+=1
    for row in tables['organization_snapshot']:
        rid=row['source_record_id'];raw=lambda field:needed_values[(rid,field)]
        expected={'name':raw('NAME')}
        for target,source in [('mailing_city','CITY'),('mailing_state','STATE'),('ntee_code','NTEE_CD'),('status_code','STATUS'),('subsection_code','SUBSECTION')]:expected[target]=raw(source) or None
        for target,status,source in [('ruling_period','ruling_status','RULING'),('tax_period','tax_period_status','TAX_PERIOD')]:expected[target],expected[status]=parse_yyyymm(raw(source))
        for target,source in [('asset_amount','ASSET_AMT'),('income_amount','INCOME_AMT'),('revenue_amount','REVENUE_AMT')]:expected[target]=parse_money(raw(source))
        if any(row[k]!=v for k,v in expected.items()):raise ValueError('IRS attribute lineage mismatch')
        checks['organization_attributes_from_raw_fields']+=1
    for row in tables['crash_record']:
        rid=row['source_record_id'];raw=lambda field:needed_values[(rid,field)]
        expected={'occurred_on':date(int(raw('YEAR')),int(raw('MONTH')),int(raw('DAY'))).isoformat(),'fatalities':int(raw('FATALS'))}
        for field,maximum in [('hour',23),('minute',59)]:
            token=int(raw(field.upper()));expected[field]=token if 0<=token<=maximum else None
        county=raw('COUNTY').strip();expected['county_geography_id']='geo:2020:county:18'+county.zfill(3) if county.isdigit() and 1<=int(county)<=996 else None
        if any(row[k]!=v for k,v in expected.items()):raise ValueError('FARS attribute lineage mismatch')
        checks['crash_attributes_from_raw_fields']+=1
    # Re-evaluate the ACS decoding from actual retained tokens, checking the typed
    # observation rather than assuming its source-row FK implies correct parsing.
    for row in tables['source_observation']:
        obs=observations[row['evidence_id']];context=series[obs['series_id']];indicator=indicators[context['indicator_id']]
        if indicator['namespace']!='ACS':continue
        rid=row['source_record_id'];code=indicator['code']
        parsed=parse_acs(needed_values[(rid,code+'E')],needed_values[(rid,code+'EA')])
        if any(obs[target]!=parsed[source] for target,source in [('value','value'),('quality_status','status'),('censor_threshold','censor_threshold')]):
            raise ValueError('ACS token-to-value lineage differs')
        checks['acs_decoding_from_raw_fields']+=1
    inputs=defaultdict(dict)
    for row in tables['derivation_input']:
        derived=observations[row['derived_evidence_id']];component=observations[row['component_evidence_id']]
        ds,cs=series[derived['series_id']],series[component['series_id']]
        if derived['geography_id']!=component['geography_id'] or any(ds[k]!=cs[k] for k in ('period_id','version_id')):
            raise ValueError('Cross-grain/period derived input')
        inputs[row['derived_evidence_id']][int(row['input_role'][-3:])]={'value':component['value'],'status':component['quality_status']}
    for row in tables['derived_observation']:
        obs=observations[row['evidence_id']];context=series[obs['series_id']]
        severe=context['indicator_id'].endswith('GE50')
        expected_roles={1,11,10} if severe else {1,11,7,8,9,10}
        if set(inputs[row['evidence_id']])!=expected_roles:raise ValueError('Wrong formula input roles')
        calculated=burden(inputs[row['evidence_id']],severe)
        if obs['value']!=calculated['value'] or obs['quality_status']!=calculated['status'] or any(
                row[f]!=calculated[f] for f in ('numerator','denominator')):raise ValueError('Derived arithmetic lineage mismatch')
        checks['derived_arithmetic_and_roles']+=1
    return {'passed':True,'canonical_output_files_checked':len(manifest['files']),
            'output_manifests_identical':repeat is not None,'candidate_key_checks':checked_keys+1,
            'non_audit_schema_values_checked':checked_fields,'raw_scalar_fields_checked':len(raw_seen),
            'lineage_checks':dict(checks),'fd_specs_checked':len(specs),'source_record_counts':len(records),
            'database_loaded_rows_created':0,
            'limitations':['No SQL/trigger/RLS/concurrency/authorization tests.',
                           'Closure verifies stated FDs, not their semantic completeness.',
                           'No crash spatial assignment or causal/cross-period aggregation.']}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--bundle',type=Path,required=True);parser.add_argument('--repeat',type=Path)
    parser.add_argument('--report',type=Path,default=ROOT/'docs/data/phase2_verification.json')
    args=parser.parse_args();result=verify(args.bundle,args.repeat)
    result['verifier_sha256']=hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
    args.report.write_text(json.dumps(result,indent=2,sort_keys=True)+'\n');print(json.dumps(result,indent=2))


if __name__=='__main__':main()
