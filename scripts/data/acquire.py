"""Immutable public-source acquisition. No database access or data cleaning."""
import argparse
import csv
from datetime import datetime, timezone
import hashlib
import io
import json
from pathlib import Path
import sys
import ssl
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from urllib.request import Request, urlopen
import zipfile

ROOT = Path(__file__).resolve().parents[2]
SOURCES = json.loads((ROOT / 'data/sources.json').read_text())['sources']


def tls_context():
    # Keep certificate-chain and hostname verification enabled. Never use an
    # unverified context, even when a local Python trust store is broken.
    try:
        import certifi
    except ImportError:
        return ssl.create_default_context()
    return ssl.create_default_context(cafile=certifi.where())


def now():
    return datetime.now(timezone.utc).isoformat()


def redact(url):
    p = urlsplit(url)
    return urlunsplit((p.scheme, p.netloc, p.path, urlencode([
        (k, 'REDACTED' if k.lower() in {'key', 'token', 'api_key'} else v)
        for k, v in parse_qsl(p.query, keep_blank_values=True)]), ''))


def validate(data, kind):
    if not data:
        raise ValueError('Empty response')
    if kind != 'html' and data.lstrip().lower().startswith((b'<!doctype html', b'<html')):
        raise ValueError('HTML is not a data asset')
    if kind == 'json':
        return json.loads(data)
    if kind == 'zip':
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            if z.testzip() is not None:
                raise ValueError('ZIP integrity failure')
            return z.namelist()
    if kind == 'csv':
        rows = csv.DictReader(io.StringIO(data.decode('utf-8-sig')))
        if not rows.fieldnames or len(rows.fieldnames) < 2 or None in rows.fieldnames:
            raise ValueError('Invalid CSV header')
        for row in rows:
            if None in row or any(v is None for v in row.values()):
                raise ValueError('Ragged CSV')
        return rows.fieldnames
    if kind == 'pdf' and not data.startswith(b'%PDF-'):
        raise ValueError('Not a PDF')


class Run:
    def __init__(self, source):
        self.source = source
        self.spec = SOURCES[source]
        self.id = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ') + '-' + source
        self.raw = ROOT / 'data/raw' / self.id
        self.raw.mkdir(parents=True, exist_ok=False)
        self.manifest = {'run_id': self.id, 'source': source, 'publisher': self.spec['publisher'],
                         'release': self.spec['release'], 'started_at': now(),
                         'status': 'in_progress', 'assets': [], 'dictionary_url': self.spec['dictionary'],
                         'reuse_url': self.spec['terms'], 'reuse_review': 'pending; see source inventory'}
        self.manifest['python_version'] = sys.version.split()[0]
        self.manifest['acquisition_script_sha256'] = hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
        self.manifest['source_catalog_sha256'] = hashlib.sha256((ROOT/'data/sources.json').read_bytes()).hexdigest()
        self.save()

    def save(self):
        target = ROOT / 'data/manifests' / (self.id + '.json')
        target.parent.mkdir(parents=True, exist_ok=True)
        temp = target.with_suffix('.tmp')
        temp.write_text(json.dumps(self.manifest, indent=2) + '\n')
        temp.replace(target)

    def fetch(self, name, url, kind, role='data'):
        asset = {'name': name, 'request_url_redacted': redact(url), 'format': kind,
                 'role': role, 'retrieval_started_at': now(), 'status': 'pending'}
        self.manifest['assets'].append(asset)
        self.save()
        try:
            request = Request(url, headers={'User-Agent': 'Agora-CSE30246-data-research/1.0',
                                            'Accept-Encoding': 'identity'})
            with urlopen(request, timeout=60, context=tls_context()) as response:
                asset.update(http_status=response.status, content_type=response.headers.get('Content-Type'),
                             final_url_redacted=redact(response.url), etag=response.headers.get('ETag'),
                             last_modified=response.headers.get('Last-Modified'))
                if response.status != 200:
                    raise ValueError('Expected HTTP 200')
                data = response.read()
                length = response.headers.get('Content-Length')
                if length and len(data) != int(length):
                    raise ValueError('Incomplete HTTP response')
            # Preserve received bytes even when later content validation fails.
            path = self.raw / name
            with path.open('xb') as handle:
                handle.write(data)
            path.chmod(0o444)
            asset.update(path=str(path.relative_to(ROOT)), bytes=len(data),
                         sha256=hashlib.sha256(data).hexdigest(), retrieved_at=now())
            parsed = validate(data, kind)
            asset['status'] = 'acquired'
            self.save()
            return parsed
        except Exception as exc:
            # Exception strings can contain a keyed request URL; do not persist them.
            asset.update(status='failed', error_class=type(exc).__name__, failed_at=now())
            code = getattr(exc, 'code', None)
            if isinstance(code, int):
                asset['http_status'] = code
            self.save()
            raise

    def documentation(self):
        urls = {'landing': self.spec['landing'], 'dictionary': self.spec['dictionary'],
                'terms': self.spec['terms']}
        for field in ('methodology', 'definitions', 'annotations', 'release_notes'):
            if field in self.spec:
                urls[field] = self.spec[field]
        for name, url in urls.items():
            kind = 'pdf' if url.lower().endswith('.pdf') or 'ViewPublication' in url else (
                'json' if url.endswith('.json') else 'text' if url.endswith('.txt') else 'html')
            try:
                self.fetch(name + '.' + kind, url, kind, 'documentation')
            except Exception:
                pass  # Recorded individually; missing dictionaries prevent semantic readiness.


def cdc(run):
    base = run.spec['url']
    def query(name, params, role='data'):
        return run.fetch(name, base + '?' + urlencode(params), 'json', role)
    meta_url = run.spec['dictionary']
    before = run.fetch('metadata-before.json', meta_url, 'json', 'dictionary')
    if before.get('id') != 'cwsq-ngmh' or '2025' not in before.get('name', ''):
        raise ValueError('Unexpected CDC release metadata')
    if before.get('rowsUpdatedAt') is None:
        raise ValueError('CDC data version timestamp unavailable')
    count_args = {'$select': 'count(*) as n', '$where': run.spec['filter']}
    count = int(query('count-before.json', count_args, 'control')[0]['n'])
    order = 'locationid,measureid,year,datavaluetypeid'
    keys, previous = set(), None
    for offset in range(0, count, 10000):
        rows = query(f'page-{offset:08d}.json', {'$where': run.spec['filter'],
                     '$order': order, '$limit': 10000, '$offset': offset})
        if not isinstance(rows, list) or len(rows) != min(10000, count-offset):
            raise ValueError('Incomplete CDC page')
        for row in rows:
            if row.get('stateabbr') != 'IN':
                raise ValueError('Unexpected CDC geography')
            key = tuple(row[k] for k in run.spec['key'])
            if key in keys or (previous is not None and key <= previous):
                raise ValueError('Duplicate or unordered CDC key')
            keys.add(key)
            previous = key
    after_count = int(query('count-after.json', count_args, 'control')[0]['n'])
    after = run.fetch('metadata-after.json', meta_url, 'json', 'dictionary')
    versions = ('rowsUpdatedAt', 'viewLastModified', 'publicationDate')
    if count != after_count or len(keys) != count or any(before.get(k) != after.get(k) for k in versions):
        raise ValueError('CDC changed during extraction')
    run.manifest['reconciliation'] = {'count_before': count, 'count_after': after_count,
                                      'unique_records': len(keys), 'order': order,
                                      'version_fields': {k: before.get(k) for k in versions}}


def acs(run):
    from configure_census import TARGET, check_private_path
    check_private_path()
    if not TARGET.exists():
        run.manifest['status'] = 'blocked_credentials'
        return
    if TARGET.stat().st_mode & 0o077:
        raise ValueError('Census configuration permissions must be 0600')
    key = json.loads(TARGET.read_text()).get('CENSUS_API_KEY')
    if not isinstance(key, str) or not key.isalnum():
        raise ValueError('Invalid private Census configuration')
    geography = None
    for group in run.spec['groups']:
        meta = run.fetch(group + '-dictionary.json', run.spec['url'] + '/groups/' + group + '.json',
                         'json', 'dictionary')
        variables = meta['variables']
        fields = ['NAME']
        for i in range(1, 12 if group == 'B25070' else 2):
            prefix = f'{group}_{i:03d}'
            for suffix in ('E', 'M'):
                if prefix + suffix not in variables:
                    raise ValueError('Missing requested ACS estimate or MOE')
            fields += [prefix + s for s in ('E', 'M', 'EA', 'MA') if prefix + s in variables]
        if len(fields) > 49:
            raise ValueError('ACS variable limit exceeded')
        url = run.spec['url'] + '?' + urlencode({'get': ','.join(fields), 'for': 'tract:*',
                                                'in': 'state:18 county:*', 'key': key})
        table = run.fetch(group + '.json', url, 'json')
        if not isinstance(table, list) or len(table) < 2 or not isinstance(table[0], list):
            raise ValueError('Invalid ACS data response')
        header = table[0]
        if len(set(header)) != len(header) or not set(fields + run.spec['key']) <= set(header):
            raise ValueError('Unexpected ACS columns')
        keys = set()
        for row in table[1:]:
            if len(row) != len(header):
                raise ValueError('Ragged ACS response')
            record = dict(zip(header, row))
            natural = tuple(record[k] for k in run.spec['key'])
            if natural in keys or natural[0] != '18':
                raise ValueError('Duplicate or unexpected ACS geography')
            keys.add(natural)
        if geography is not None and keys != geography:
            raise ValueError('ACS table geography sets differ')
        geography = keys
    run.manifest['reconciliation'] = {'tracts_per_table': len(geography),
                                      'groups': run.spec['groups'], 'geography_sets_equal': True}


def acquire(source):
    run = Run(source)
    try:
        if source == 'acs':
            acs(run)
        elif source == 'cdc':
            cdc(run)
        else:
            kind = 'csv' if source == 'irs' else 'zip'
            result = run.fetch('source.' + kind, run.spec['url'], kind)
            if source == 'irs' and not {'EIN', 'NAME', 'CITY', 'STATE', 'NTEE_CD'} <= set(result):
                raise ValueError('Unexpected IRS columns')
            if source == 'fars' and len([n for n in result if Path(n).name.lower() == 'accident.csv']) != 1:
                raise ValueError('Missing or ambiguous accident.csv')
            if source == 'tiger' and not all(any(n.lower().endswith(e) for n in result)
                                             for e in ('.dbf', '.shp', '.shx', '.prj')):
                raise ValueError('Missing shapefile components')
        if run.manifest['status'] == 'in_progress':
            run.manifest['status'] = 'acquired'
    except Exception as exc:
        run.manifest.update(status='failed', error_class=type(exc).__name__)
    run.documentation()
    run.manifest['finished_at'] = now()
    run.manifest['documentation_complete'] = all(a['status'] == 'acquired' for a in
        run.manifest['assets'] if a['role'] in ('documentation', 'dictionary'))
    run.save()
    print(source + ': ' + run.manifest['status'] + ' (' + run.id + ')')
    return run.manifest['status'] == 'acquired'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources', nargs='+', choices=list(SOURCES) + ['all'])
    args = parser.parse_args()
    selected = list(SOURCES) if 'all' in args.sources else args.sources
    results = [acquire(s) for s in selected]
    sys.exit(0 if all(results) else 1)
