"""Profile acquired snapshots only; no cleaning, curation, or database loading."""
from collections import Counter
import csv
from decimal import Decimal, InvalidOperation
import hashlib
import io
import json
from pathlib import Path
import struct
import zipfile

from acquire import ROOT, SOURCES, now


def dbf_attributes(data):
    """Read DBF attributes, not shapefile geometry; retain all values as text."""
    count = struct.unpack_from('<I', data, 4)[0]
    header, width = struct.unpack_from('<HH', data, 8)
    fields = []
    offset = 32
    while offset < header and data[offset] != 13:
        name = data[offset:offset+11].split(b'\0')[0].decode('ascii')
        fields.append((name, data[offset+16], chr(data[offset+11])))
        offset += 32
    if sum(f[1] for f in fields) + 1 != width or len(data) < header + count*width:
        raise ValueError('Truncated or unsupported DBF')
    rows, deleted = [], 0
    for i in range(count):
        record = data[header+i*width:header+(i+1)*width]
        if record[0:1] == b'*':
            deleted += 1
            continue
        if record[0:1] != b' ':
            raise ValueError('Invalid DBF record flag')
        pos, row = 1, {}
        for name, length, _ in fields:
            row[name] = record[pos:pos+length].decode('ascii').strip()
            pos += length
        rows.append(row)
    return rows, {'record_count': count, 'deleted_records': deleted,
                  'field_definitions': fields, 'geometry_status': 'not inspected'}


def numeric(value):
    try:
        n = Decimal(str(value))
        return n if n.is_finite() else None
    except (InvalidOperation, ValueError):
        return None


def summary(rows, key):
    columns = sorted(set().union(*(r.keys() for r in rows))) if rows else []
    fields = {}
    for col in columns:
        values = [r.get(col) for r in rows]
        present = [v for v in values if v is not None and str(v).strip() != '']
        numbers = [numeric(v) for v in present]
        numbers = [n for n in numbers if n is not None]
        kinds = Counter(type(v).__name__ for v in present)
        fields[col] = {'missing_or_blank': len(values)-len(present),
                       'absent_key': sum(col not in r for r in rows),
                       'json_or_reader_types': dict(kinds),
                       'distinct_nonblank': len({json.dumps(v, sort_keys=True) for v in present}),
                       'numeric_parseable': len(numbers),
                       'numeric_min': str(min(numbers)) if numbers else None,
                       'numeric_max': str(max(numbers)) if numbers else None,
                       'negative_value_frequencies': dict(Counter(str(v) for v in numbers if v < 0))}
        if col in {'year', 'YEAR', 'STATE', 'stateabbr', 'state', 'county', 'countyfips',
                   'COUNTYFP', 'datavaluetypeid', 'data_value_unit', 'measureid', 'NTEE_CD',
                   'data_value_footnote', 'data_value_footnote_symbol', 'WEATHER', 'LGT_COND',
                   'FUNC_SYS', 'HOUR', 'MINUTE', 'TAX_PERIOD', 'RULING'} or col.endswith(('EA', 'MA')):
            fields[col]['value_frequencies'] = dict(Counter(str(v) for v in present))
    keys = Counter(tuple(str(r.get(k, '')) for k in key) for r in rows)
    return {'records': len(rows), 'columns': fields, 'candidate_key': key,
            'duplicate_key_excess': sum(n-1 for n in keys.values()),
            'duplicate_keys': [list(k) for k, n in keys.items() if n > 1],
            'missing_key_records': sum(any(r.get(k) in (None, '') for k in key) for r in rows)}


def asset_bytes(asset):
    path = ROOT / asset['path']
    if not path.resolve().is_relative_to((ROOT / 'data/raw').resolve()):
        raise ValueError('Asset outside raw directory')
    data = path.read_bytes()
    if len(data) != asset['bytes'] or hashlib.sha256(data).hexdigest() != asset['sha256']:
        raise ValueError('Raw asset checksum mismatch')
    return data


def read_source(source, manifest):
    assets = [a for a in manifest['assets'] if a['status'] == 'acquired' and a['role'] == 'data']
    if source == 'cdc':
        rows = []
        for a in assets:
            rows.extend(json.loads(asset_bytes(a)))
        return rows, {'source_rows': len(rows), 'scope_excluded': 0}
    if source == 'acs':
        tables, geos = {}, []
        for a in assets:
            values = json.loads(asset_bytes(a))
            rows = [dict(zip(values[0], r)) for r in values[1:]]
            tables[a['name']] = summary(rows, SOURCES[source]['key'])
            geos.append({tuple(r[k] for k in SOURCES[source]['key']): r for r in rows})
        keys = set(geos[0])
        if any(set(g) != keys for g in geos):
            raise ValueError('ACS source geography mismatch')
        rows = [{k: v for g in geos for k, v in g[key].items()} for key in sorted(keys)]
        return rows, {'tables': tables, 'table_rows': sum(len(g) for g in geos),
                      'source_rows': len(rows), 'scope_excluded': 0,
                      'note': 'Tables combined for profiling only; no unpivoted production rows.'}
    data = asset_bytes(assets[0])
    if source == 'irs':
        rows = list(csv.DictReader(io.StringIO(data.decode('utf-8-sig'))))
        return rows, {'source_rows': len(rows), 'scope_excluded': 0}
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        if source == 'tiger':
            name = next(n for n in z.namelist() if n.lower().endswith('.dbf'))
            rows, extra = dbf_attributes(z.read(name))
            prj = next(n for n in z.namelist() if n.lower().endswith('.prj'))
            extra.update(projection_wkt=z.read(prj).decode('ascii'),
                         source_rows=len(rows), scope_excluded=0, archive_members=z.namelist())
            return rows, extra
        name = next(n for n in z.namelist() if Path(n).name.lower() == 'accident.csv')
        all_rows = list(csv.DictReader(io.StringIO(z.read(name).decode('utf-8-sig'))))
        rows = [r for r in all_rows if r['STATE'].strip().lstrip('0') == '18']
        target = ROOT / 'data/staging' / manifest['run_id'] / 'indiana-accident-unmodified-values.csv'
        target.parent.mkdir(parents=True, exist_ok=True)
        with target.open('w', newline='') as handle:
            writer = csv.DictWriter(handle, fieldnames=list(all_rows[0]))
            writer.writeheader()
            writer.writerows(rows)
        return rows, {'source_rows': len(all_rows), 'scope_excluded': len(all_rows)-len(rows),
                      'filtered_working_file': str(target.relative_to(ROOT)),
                      'filter': 'STATE numeric code 18; raw field strings preserved',
                      'archive_members': z.namelist(), 'national_accident_columns': list(all_rows[0])}


def quality(source, rows):
    result = {}
    if source == 'cdc':
        result['tracts'] = len({r['locationid'] for r in rows})
        measures = {r['measureid'] for r in rows}
        by_tract = {}
        for row in rows:
            by_tract.setdefault(row['locationid'], set()).add(row['measureid'])
        result['missing_tract_measure_pairs'] = [
            {'locationid': tract, 'measureid': measure}
            for tract in sorted(by_tract)
            for measure in sorted(measures - by_tract[tract])]
        result['coverage_warning'] = 'Missing pairs are absent source rows; no reason or value is inferred.'
        result['local_records'] = sum(r.get('countyfips') == '18141' for r in rows)
        result['percent_out_of_range'] = sum(
            numeric(r.get('data_value')) is not None and not 0 <= numeric(r['data_value']) <= 100
            for r in rows if r.get('data_value_unit') == '%')
        invalid_ci = 0
        for r in rows:
            ns = [numeric(r.get(k)) for k in ('low_confidence_limit', 'data_value', 'high_confidence_limit')]
            if all(n is not None for n in ns) and not ns[0] <= ns[1] <= ns[2]:
                invalid_ci += 1
        result['invalid_confidence_order'] = invalid_ci
    if source == 'tiger':
        result['local_tracts'] = sum(r['COUNTYFP'] == '141' for r in rows)
        result['geoid_composition_errors'] = sum(r['GEOID'] != r['STATEFP']+r['COUNTYFP']+r['TRACTCE'] for r in rows)
        result['non_indiana_records'] = sum(r['STATEFP'] != '18' for r in rows)
    if source == 'irs':
        result['invalid_ein_format'] = sum(not (r['EIN'].isdigit() and len(r['EIN']) == 9) for r in rows)
        result['date_token_checks'] = {
            field: {'blank': sum(not r.get(field, '').strip() for r in rows),
                    'zero_token': sum(r.get(field) == '000000' for r in rows),
                    'other_invalid_yyyymm': sum(
                        bool(value := r.get(field, '').strip()) and value != '000000'
                        and not (len(value) == 6 and value.isdigit()
                                 and int(value[:4]) > 0 and 1 <= int(value[4:]) <= 12)
                        for r in rows)}
            for field in ('RULING', 'TAX_PERIOD')}
        result['mailing_city_candidates_only'] = dict(Counter(r['CITY'] for r in rows if r['CITY'] in
            {'SOUTH BEND', 'MISHAWAKA', 'GRANGER', 'NOTRE DAME'}))
        result['service_area_status'] = 'not established by IRS mailing addresses'
    if source == 'fars':
        result['local_fatal_crashes'] = sum(r['COUNTY'].strip().lstrip('0') == '141' for r in rows)
        result['coordinate_in_broad_indiana_bbox'] = sum(
            numeric(r.get('LATITUDE')) is not None and numeric(r.get('LONGITUD')) is not None
            and Decimal('37.7') <= numeric(r['LATITUDE']) <= Decimal('41.9')
            and Decimal('-88.2') <= numeric(r['LONGITUD']) <= Decimal('-84.7') for r in rows)
        result['coordinate_warning'] = 'Bounding box is a screening check, not a county or tract assignment.'
        result['fatalities_sum'] = str(sum(numeric(r['FATALS']) or Decimal(0) for r in rows))
        result['non_2023_rows'] = sum(r['YEAR'] != '2023' for r in rows)
    return result


def main():
    manifests = [json.loads(p.read_text()) for p in sorted((ROOT/'data/manifests').glob('*.json'))]
    report = {'generated_at': now(), 'stage': 'acquisition/profiling only', 'sources': {},
              'database_loaded_rows': 0, 'curated_rows': 0}
    available = {}
    for source in SOURCES:
        successes = [m for m in manifests if m['source'] == source and m['status'] == 'acquired']
        attempts = [m for m in manifests if m['source'] == source]
        if not successes:
            report['sources'][source] = {'status': 'not_acquired', 'actual_records': None,
                'latest_attempt': attempts[-1]['run_id'] if attempts else None,
                'latest_attempt_status': attempts[-1]['status'] if attempts else 'not_attempted'}
            continue
        m = successes[-1]
        try:
            rows, extra = read_source(source, m)
            available[source] = rows
            report['sources'][source] = {'status': 'profiled', 'run_id': m['run_id'],
                'documentation_complete': m['documentation_complete'],
                **summary(rows, SOURCES[source]['key']), 'reconciliation': extra,
                'quality': quality(source, rows)}
        except Exception as exc:
            report['sources'][source] = {'status': 'profile_failed', 'run_id': m['run_id'],
                                         'error_class': type(exc).__name__}
    if {'cdc', 'tiger'} <= available.keys():
        c = {r['locationid'] for r in available['cdc']}
        t = {r['GEOID'] for r in available['tiger']}
        report['cdc_tiger_identifier_sets'] = {}
        for name, cs, ts in [('indiana', c, t),
                             ('st_joseph', {g for g in c if g.startswith('18141')},
                              {g for g in t if g.startswith('18141')})]:
            report['cdc_tiger_identifier_sets'][name] = {
                'matched': sorted(cs & ts), 'cdc_only': sorted(cs-ts), 'tiger_only': sorted(ts-cs)}
        report['join_warning'] = 'Identifier comparison only; boundary compatibility and geometry unverified.'
    else:
        report['cdc_tiger_identifier_sets'] = {'status': 'not_tested; both acquired sources required'}
    output = ROOT/'docs/data/profiles.json'
    output.write_text(json.dumps(report, indent=2, sort_keys=True)+'\n')
    print('Wrote docs/data/profiles.json; no curated or database records created.')


if __name__ == '__main__':
    main()
