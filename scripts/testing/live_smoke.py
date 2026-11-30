"""Read-only smoke test of the deployed Agora site (public pages and API only).

  python3 scripts/testing/live_smoke.py [--base URL] [--ranking old|new]

--ranking new expects the 2026-11-29 ranking (county-wide issues reach tract
users and cited crash records count as local evidence); old expects the
ranking deployed before that change. Sends no credentials and writes nothing.
Exit code 0 only when every check passes.
"""
import argparse, json, ssl, sys, urllib.error, urllib.request
from pathlib import Path

EXPECTED_ISSUES = {
    'housing-tract-18141000100',
    'frequent-mental-distress-in-census-tract-2-00-st-joseph-coun-c7f8c103',
    'adults-without-health-insurance-in-census-tract-22-00-st-jos-3636741d',
    'fatal-crashes-in-st-joseph-county-in-2023-d98a52e3',
    'housing-insecurity-in-marion-county-1638ca23',
}
ROAD = 'fatal-crashes-in-st-joseph-county-in-2023-d98a52e3'


def context():
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context(cafile='/etc/ssl/cert.pem') if Path('/etc/ssl/cert.pem').exists() else ssl.create_default_context()


CTX = context()


def get(url, method='GET', body=None):
    req = urllib.request.Request(url, method=method, data=body, headers={'Accept': 'application/json', 'User-Agent': 'agora-smoke',
                                 **({'Content-Type': 'application/json'} if body else {})})
    try:
        with urllib.request.urlopen(req, timeout=40, context=CTX) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--base', default='https://agora-seven-livid.vercel.app')
    ap.add_argument('--ranking', choices=['old', 'new'], default='new')
    a = ap.parse_args()
    api = a.base.rstrip('/') + '/api/v1'
    results = []

    def check(name, fn):
        try:
            detail = fn()
            results.append((True, name, detail or ''))
        except Exception as e:  # report every failure, keep going
            results.append((False, name, f'{type(e).__name__}: {e}'))

    def j(path, status=200):
        code, headers, body = get(api + path)
        assert code == status, f'HTTP {code} {body[:120]!r}'
        return json.loads(body), headers

    def expect(cond, msg):
        if not cond:
            raise AssertionError(msg)

    check('health', lambda: expect(j('/health')[0] == {'status': 'ok'}, 'not ok'))
    def ready():
        d, h = j('/ready')
        expect(d == {'database': 'ready', 'authentication': 'configured'}, d)
        expect('no-store' in h.get('Cache-Control', h.get('cache-control', '')), 'API response not no-store')
        return 'database ready, auth configured, no-store'
    check('ready + cache headers', ready)
    check('20 indicators', lambda: expect(len(j('/indicators?limit=100')[0]['items']) == 20, 'indicator count'))
    check('92 counties', lambda: expect(len(j('/geographies?kind=county&limit=100')[0]['items']) == 92, 'county count'))

    def tract_evidence():
        items = j('/evidence?geography=18141000100&indicator=HOUSINSECU')[0]['items']
        row = next(i for i in items if i['geoid'] == '18141000100')
        expect(row['value'] == '24.7' and row['ci_low'] == '21.6' and row['ci_high'] == '28.2', row)
        p, _ = j('/evidence/' + row['evidence_id'] + '/provenance')
        expect(p['source_url'].startswith('https://data.cdc.gov/'), p)
        return 'tract 18141000100 housing insecurity 24.7% (21.6–28.2), provenance traced'
    check('tract evidence + provenance', tract_evidence)

    def county_evidence():
        items = j('/evidence?geography=18141&indicator=HOUSINSECU&limit=100')[0]['items']
        row = next(i for i in items if i['geoid'] == '18141')
        expect(row['value'] == '12.0', row)
        return 'county 18141 housing insecurity 12.0% (CDC county release)'
    check('county evidence', county_evidence)

    def fars():
        rows = j('/fars?county=18141')[0]['items']
        expect(rows and rows[0]['crashes'] == 28 and rows[0]['fatalities'] == 31, rows)
        return '28 crashes, 31 deaths (2023)'
    check('FARS St. Joseph', fars)

    def issues():
        ids = {i['issue_id'] for i in j('/issues?limit=100')[0]['items']}
        expect(ids == EXPECTED_ISSUES, f'got {sorted(ids)}')
        for i in sorted(ids):
            d, _ = j('/issues/' + i)
            expect(d['citations'] and d['categories'] and d['scope'], f'{i} incomplete')
            j('/issues/' + i + '/comments')
        return f'{len(ids)} published issues, each with category, scope, citations; comments readable'
    check('published issues', issues)
    check('archived test issue hidden', lambda: j('/issues/test-0-5ecb34f8', 404) and 'returns 404')
    check('issue search', lambda: expect([i['issue_id'] for i in j('/issues?q=marion')[0]['items']] == ['housing-insecurity-in-marion-county-1638ca23'], 'search "marion"'))

    def insights():
        items = {i['topic']: i for i in j('/insights?area=18141&topic=housing&topic=health')[0]['items']}
        expect(items['housing'].get('score') == 58.1 and items['health'].get('score') == 54.4, items)
        t = {i['topic']: i for i in j('/insights?area=18141000100&topic=housing&topic=health')[0]['items']}
        expect(t['housing'].get('score') == 80.7 and t['health'].get('score') == 71.7, t)
        return 'county 18141: 58.1 / 54.4; tract 18141000100: 80.7 / 71.7'
    check('priority score (county + tract)', insights)

    def ranking():
        items = j('/for-you?topic=road_safety&area=18141000100')[0]['items']
        top = items[0]
        want = (ROAD, 11, True, True) if a.ranking == 'new' else (ROAD, 6, False, False)
        got = (top['issue_id'], top['score'], top['area_match'], top['evidence_match'])
        expect(got == want, f'top {got}, expected {want}')
        if a.ranking == 'new':
            expect(top['support'] and top['support'][0]['evidence_id'].startswith('crash_record:'), 'crash record not first witness')
        h = j('/for-you?topic=health&area=18141000200')[0]['items'][0]
        expect(h['issue_id'].startswith('frequent-mental-distress') and h['score'] == 11, h['issue_id'])
        return f'road safety @ tract 18141000100 → score {top["score"]}; health @ 18141000200 → mental-distress issue 11'
    check(f'For You ranking ({a.ranking})', ranking)

    def auth_required():
        for path, method, body in [('/me', 'GET', None), ('/me/preferences', 'GET', None), ('/me/insights', 'GET', None),
                                   ('/issues', 'POST', b'{}'), ('/issues/housing-tract-18141000100/comments', 'POST', b'{"body":"x"}')]:
            code, _, raw = get(api + path, method, body)
            expect(code in (401, 422), f'{method} {path} → {code}')
            if code == 401:
                expect(json.loads(raw)['error']['code'] == 'bearer_required', raw)
        return 'private and write routes refuse anonymous requests'
    check('auth required', auth_required)

    def pages():
        for path in ['/', '/issues', '/evidence', '/for-you', '/account', '/issues/' + ROAD]:
            code, h, body = get(a.base.rstrip('/') + path)
            expect(code == 200 and b'<div id="root">' in body, f'{path} → {code}')
        return 'home, issues, evidence, for-you, account, issue detail serve the app'
    check('pages', pages)

    width = max(len(n) for _, n, _ in results)
    for ok, name, detail in results:
        print(f'{"PASS" if ok else "FAIL"}  {name:<{width}}  {detail}')
    failed = sum(not ok for ok, _, _ in results)
    print(f'\n{len(results) - failed}/{len(results)} checks passed against {a.base}')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
