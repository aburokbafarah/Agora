"""CDC PLACES 2025 county release (swc5-untb) for Indiana: capture, then load.

  acquire                 fetch the six reviewed measures (CrdPrv, 2023) into
                          data/raw/<run>/ and write data/manifests/<run>.json
  load <run> [--env VAR]  verify the captured bytes and insert one new CDC
                          dataset_version in a single transaction (needs 0015)

The load connects with the operator URL in the environment variable given by
--env (default SUPABASE_SESSION_POOLER_URL); the URL is never printed. IDs follow
scripts/data/curate.py so county rows have the same shape as tract rows.
Rerunning load for an already loaded run only verifies it.
"""
import argparse, hashlib, json, os, re, sys, urllib.request
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[2]
DATASET = 'swc5-untb'
BASE = f'https://data.cdc.gov/resource/{DATASET}.json'
META = f'https://data.cdc.gov/api/views/{DATASET}.json'
MEASURES = ('ACCESS2', 'DIABETES', 'HOUSINSECU', 'LACKTRPT', 'MHLTH', 'OBESITY')
WHERE = "stateabbr='IN' AND year='2023' AND datavaluetypeid='CrdPrv' AND measureid in(" + ','.join(f"'{m}'" for m in MEASURES) + ')'
ORDER = 'locationid,measureid,year,datavaluetypeid'
KEY = ('locationid', 'measureid', 'year', 'datavaluetypeid')
EXPECTED_ROWS = 92 * len(MEASURES)
RELEASE_LABEL = f'PLACES 2025 county release, {DATASET}'
PROJECTION_ID = 'cdc-county-v1'


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=False, allow_nan=False)


def stable_id(namespace, *parts):
    return namespace + ':' + hashlib.sha256(canonical(parts).encode()).hexdigest()


def tls_context():
    # Full verification always. python.org builds may ship without a default CA
    # bundle, so prefer certifi, then the macOS/Linux system bundle.
    import ssl
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context(cafile='/etc/ssl/cert.pem') if Path('/etc/ssl/cert.pem').exists() else ssl.create_default_context()


def fetch(url):
    req = urllib.request.Request(url, headers={'Accept': 'application/json', 'User-Agent': 'agora-data-capture'})
    with urllib.request.urlopen(req, timeout=60, context=tls_context()) as r:
        if r.status != 200:
            raise ValueError(f'HTTP {r.status} for {url}')
        return r.read()


def validate(rows):
    """Return parsed observations; raise on anything outside the reviewed scope."""
    if not isinstance(rows, list) or len(rows) != EXPECTED_ROWS:
        raise ValueError(f'Expected {EXPECTED_ROWS} rows, got {len(rows) if isinstance(rows, list) else type(rows)}')
    out, previous = [], None
    for ordinal, row in enumerate(rows, 1):
        key = tuple(row.get(k) for k in KEY)
        if previous is not None and key <= previous:
            raise ValueError('Duplicate or unordered CDC key')
        previous = key
        geoid = row.get('locationid')
        if row.get('stateabbr') != 'IN' or not isinstance(geoid, str) or not re.fullmatch(r'18[0-9]{3}', geoid):
            raise ValueError(f'Unexpected CDC county geography: {geoid!r}')
        if row['measureid'] not in MEASURES or row['year'] != '2023' or row['datavaluetypeid'] != 'CrdPrv' or row.get('data_value_unit') != '%':
            raise ValueError('Unreviewed CDC measure/period/type/unit')
        nums = [Decimal(row[f]) for f in ('low_confidence_limit', 'data_value', 'high_confidence_limit')]
        if not all(n.is_finite() for n in nums) or not 0 <= nums[0] <= nums[1] <= nums[2] <= 100:
            raise ValueError(f'Invalid CDC estimate/interval at row {ordinal}')
        out.append({'ordinal': ordinal, 'key': {k: row[k] for k in KEY}, 'geoid': geoid, 'measure': row['measureid'],
                    'value': format(nums[1], 'f'), 'ci_low': format(nums[0], 'f'), 'ci_high': format(nums[2], 'f')})
    if len({r['geoid'] for r in out}) != 92:
        raise ValueError('Expected all 92 Indiana counties')
    return out


def acquire():
    started = datetime.now(timezone.utc)
    run = started.strftime('%Y%m%dT%H%M%S%fZ') + '-cdc-county'
    raw = ROOT / 'data' / 'raw' / run
    raw.mkdir(parents=True)
    count_url = BASE + '?' + urlencode({'$select': 'count(*) as n', '$where': WHERE})
    page_url = BASE + '?' + urlencode({'$where': WHERE, '$order': ORDER, '$limit': 1000, '$offset': 0})
    plan = [('metadata-before.json', META, 'dictionary'), ('count-before.json', count_url, 'control'),
            ('page-00000000.json', page_url, 'data'), ('count-after.json', count_url, 'control'),
            ('metadata-after.json', META, 'dictionary')]
    assets = []
    for name, url, role in plan:
        body = fetch(url)
        (raw / name).write_bytes(body)
        assets.append({'name': name, 'path': f'data/raw/{run}/{name}', 'request_url_redacted': url, 'role': role,
                       'format': 'json', 'bytes': len(body), 'sha256': hashlib.sha256(body).hexdigest(), 'status': 'acquired'})
    load_json = lambda n: json.loads((raw / n).read_bytes())
    before, after = load_json('metadata-before.json'), load_json('metadata-after.json')
    if before.get('id') != DATASET or '2025' not in before.get('name', '') or 'County' not in before.get('name', ''):
        raise ValueError('Unexpected CDC release metadata')
    versions = ('rowsUpdatedAt', 'viewLastModified', 'publicationDate')
    counts = (int(load_json('count-before.json')[0]['n']), int(load_json('count-after.json')[0]['n']))
    rows = validate(load_json('page-00000000.json'))
    if counts != (EXPECTED_ROWS, EXPECTED_ROWS) or any(before.get(k) != after.get(k) for k in versions):
        raise ValueError('CDC changed during extraction')
    manifest = {'run_id': run, 'source': 'cdc', 'dataset': DATASET, 'release': RELEASE_LABEL, 'name': before['name'],
                'started_at': started.isoformat(), 'completed_at': datetime.now(timezone.utc).isoformat(),
                'filter': WHERE, 'assets': assets,
                'reconciliation': {'count_before': counts[0], 'count_after': counts[1], 'accepted': len(rows),
                                   'counties': 92, 'measures': list(MEASURES), 'order': ORDER,
                                   'version_fields': {k: before.get(k) for k in versions}}}
    path = ROOT / 'data' / 'manifests' / f'{run}.json'
    path.write_text(json.dumps(manifest, indent=1) + '\n')
    print(json.dumps({'run_id': run, 'manifest': str(path.relative_to(ROOT)), 'accepted': len(rows)}))


def plan_rows(manifest):
    run = manifest['run_id']
    assets = {}
    for a in manifest['assets']:
        body = (ROOT / a['path']).read_bytes()
        if len(body) != a['bytes'] or hashlib.sha256(body).hexdigest() != a['sha256']:
            raise ValueError('Captured file changed: ' + a['path'])
        assets[a['name']] = (stable_id('asset', run, a['name']), a, body)
    data_id, _, body = assets['page-00000000.json']
    rows = validate(json.loads(body))
    series = {m: stable_id('series', run, 'cdc:2025:' + m, 'CrdPrv') for m in MEASURES}
    for r in rows:
        r['record_id'] = stable_id('row', data_id, canonical(r['key']))
        r['geography_id'] = 'geo:2020:county:' + r['geoid']
        r['series_id'] = series[r['measure']]
        r['evidence_id'] = stable_id('obs', r['series_id'], r['geography_id'])
    return assets, data_id, series, rows


def load(run, env):
    import psycopg
    url = os.environ.get(env)
    if not url:
        sys.exit(f'{env} is not set')
    mpath = ROOT / 'data' / 'manifests' / f'{run}.json'
    manifest_bytes = mpath.read_bytes()
    manifest = json.loads(manifest_bytes)
    assets, data_id, series, rows = plan_rows(manifest)
    expected = {'dataset_version': 1, 'source_asset': len(assets), 'source_record': len(rows),
                'observation_series': len(series), 'evidence': len(rows), 'observation': len(rows)}
    with psycopg.connect(url, prepare_threshold=None) as c, c.transaction():
        c.execute("SET LOCAL statement_timeout='60s'")
        ledger = c.execute("SELECT 1 FROM agora_meta.schema_migration WHERE version='0015_cdc_county_observations.sql'").fetchone()
        if not ledger:
            raise RuntimeError('Apply migration 0015 first')
        if c.execute('SELECT 1 FROM agora.dataset_version WHERE version_id=%s', (run,)).fetchone():
            print('already loaded; verifying only')
        else:
            missing = c.execute("""SELECT g FROM unnest(%s::text[]) g WHERE NOT EXISTS
                (SELECT FROM agora.geography WHERE geography_id=g)""", (sorted({r['geography_id'] for r in rows}),)).fetchall()
            if missing:
                raise RuntimeError(f'{len(missing)} county geographies missing')
            c.execute("""INSERT INTO agora.dataset_version(version_id,dataset_id,captured_at,geographic_basis,release_label,declared_crs)
                VALUES(%s,'cdc',%s,'2020 Census counties; BRFSS reference retained',%s,NULL)""",
                      (run, manifest['completed_at'], RELEASE_LABEL))
            for asset_id, a, _ in assets.values():
                c.execute("""INSERT INTO agora.source_asset(asset_id,version_id,asset_name,byte_count,format,raw_path,role,sha256,url)
                    VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
                          (asset_id, run, a['name'], a['bytes'], a['format'], a['path'], a['role'], a['sha256'], a['request_url_redacted']))
            for m, sid in series.items():
                c.execute("""INSERT INTO agora.observation_series(series_id,version_id,indicator_id,period_id,estimate_type,method_id)
                    VALUES(%s,%s,%s,'survey:2023','CrdPrv','cdc_simulation_95')""", (sid, run, 'cdc:2025:' + m))
            with c.cursor() as cur:
                cur.executemany("""INSERT INTO agora.source_record(record_id,asset_id,disposition,reason,row_ordinal,source_key)
                    VALUES(%s,%s,'accepted',NULL,%s,%s)""", [(r['record_id'], data_id, r['ordinal'], canonical(r['key'])) for r in rows])
                cur.executemany("INSERT INTO agora.evidence(evidence_id,evidence_kind) VALUES(%s,'observation')",
                                [(r['evidence_id'],) for r in rows])
                cur.executemany("""INSERT INTO agora.observation(evidence_id,geography_id,series_id,value,quality_status,censor_threshold,
                    source_record_id,moe,moe_status,ci_low,ci_high) VALUES(%s,%s,%s,%s,'exact',NULL,%s,NULL,'not_provided',%s,%s)""",
                                [(r['evidence_id'], r['geography_id'], r['series_id'], r['value'], r['record_id'], r['ci_low'], r['ci_high']) for r in rows])
            c.execute('SET CONSTRAINTS ALL IMMEDIATE')
            c.execute('INSERT INTO agora_meta.import_release(projection_id,manifest_sha256,counts) VALUES(%s,%s,%s)',
                      (PROJECTION_ID, hashlib.sha256(manifest_bytes).hexdigest(), json.dumps(expected)))
        actual = c.execute("""SELECT
            (SELECT count(*) FROM agora.dataset_version WHERE version_id=%(v)s) dataset_version,
            (SELECT count(*) FROM agora.source_asset WHERE version_id=%(v)s) source_asset,
            (SELECT count(*) FROM agora.source_record r JOIN agora.source_asset a USING(asset_id) WHERE a.version_id=%(v)s) source_record,
            (SELECT count(*) FROM agora.observation_series WHERE version_id=%(v)s) observation_series,
            (SELECT count(*) FROM agora.evidence WHERE evidence_id=ANY(%(e)s)) evidence,
            (SELECT count(*) FROM agora.observation o JOIN agora.observation_series s USING(series_id) WHERE s.version_id=%(v)s) observation""",
                           {'v': run, 'e': [r['evidence_id'] for r in rows]}).fetchone()
        actual = dict(zip(expected, actual))
        if actual != expected:
            raise RuntimeError(f'Count mismatch: {actual} != {expected}')
        mismatched = c.execute("""SELECT count(*) FROM agora.observation o JOIN unnest(%s::text[],%s::numeric[],%s::numeric[],%s::numeric[]) AS x(e,v,l,h)
            ON o.evidence_id=x.e WHERE o.value<>x.v OR o.ci_low<>x.l OR o.ci_high<>x.h""",
                               ([r['evidence_id'] for r in rows], [r['value'] for r in rows], [r['ci_low'] for r in rows], [r['ci_high'] for r in rows])).fetchone()[0]
        if mismatched:
            raise RuntimeError(f'{mismatched} stored values differ from the capture')
    print(json.dumps({'run_id': run, 'verified': actual}))


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest='command', required=True)
    sub.add_parser('acquire')
    lp = sub.add_parser('load')
    lp.add_argument('run')
    lp.add_argument('--env', default='SUPABASE_SESSION_POOLER_URL')
    a = p.parse_args()
    acquire() if a.command == 'acquire' else load(a.run, a.env)
