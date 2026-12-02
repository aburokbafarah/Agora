"""Indiana ZIP code -> county lookup for the homepage map (frontend static file).

Source: U.S. Census Bureau, 2020 ZCTA to County Relationship File
  https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt
  Layout: https://www2.census.gov/geo/pdfs/maps-data/data/rel2020/zcta520/explanation_tab20_zcta520_county20.pdf

Usage:  python3 scripts/data/build_zip_county.py [--source PATH]

Without --source the file is downloaded once into data/raw/<run>-zcta-county/ (git-ignored) and its
SHA-256 is recorded in the output. Writes src/data/indiana-zip-county.json:

  {"source": {...}, "zips": {"46601": [["18141", 1.0]], "46350": [["18091", 0.62], ["18127", 0.38]], ...}}

Rules:
- ZIP codes here are Census ZIP Code Tabulation Areas (ZCTAs). PO-box-only ZIPs have no ZCTA.
- A ZCTA is included when Indiana holds the largest share of its land area across all states,
  so a ZIP that is mostly in a neighboring state is not claimed for Indiana.
- Each included ZIP lists its Indiana counties (5-digit county FIPS, the backend's area key) by
  share of the ZCTA's total land area, largest first. Water-only parts are ignored.
"""
import argparse, csv, hashlib, io, json, sys, urllib.request
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
URL = 'https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt'
OUT = ROOT / 'src' / 'data' / 'indiana-zip-county.json'
STATE = '18'


def tls_context():
    # Same policy as load_cdc_county.py: full verification, prefer certifi, then the system bundle.
    import ssl
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context(cafile='/etc/ssl/cert.pem') if Path('/etc/ssl/cert.pem').exists() else ssl.create_default_context()


def download():
    run = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    folder = ROOT / 'data' / 'raw' / f'{run}-zcta-county'
    folder.mkdir(parents=True, exist_ok=False)
    req = urllib.request.Request(URL, headers={'User-Agent': 'agora-data-capture'})
    with urllib.request.urlopen(req, timeout=120, context=tls_context()) as r:
        if r.status != 200:
            raise ValueError(f'HTTP {r.status} for {URL}')
        data = r.read()
    path = folder / 'tab20_zcta520_county20_natl.txt'
    path.write_bytes(data)
    return path


def build(raw: bytes):
    rows = csv.DictReader(io.StringIO(raw.decode('utf-8-sig')), delimiter='|')
    land = defaultdict(lambda: defaultdict(int))  # zcta -> county -> land area (m²)
    for row in rows:
        zcta, county = row['GEOID_ZCTA5_20'], row['GEOID_COUNTY_20']
        part = int(row['AREALAND_PART'] or 0)
        if zcta and county and part > 0:
            land[zcta][county] += part
    zips = {}
    for zcta, counties in land.items():
        total = sum(counties.values())
        by_state = defaultdict(int)
        for county, area in counties.items():
            by_state[county[:2]] += area
        if max(by_state, key=lambda s: (by_state[s], s == STATE)) != STATE:
            continue
        ranked = sorted(((c, a) for c, a in counties.items() if c.startswith(STATE)), key=lambda x: (-x[1], x[0]))
        zips[zcta] = [[county, round(area / total, 3)] for county, area in ranked]
    return dict(sorted(zips.items()))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--source', type=Path, help='use an already downloaded relationship file')
    a = ap.parse_args()
    path = a.source or download()
    raw = path.read_bytes()
    zips = build(raw)
    if not 600 < len(zips) < 1100:
        sys.exit(f'Unexpected Indiana ZCTA count {len(zips)}; refusing to write.')
    counties = {c for entries in zips.values() for c, _ in entries}
    if len(counties) != 92:
        sys.exit(f'Expected all 92 Indiana counties, found {len(counties)}; refusing to write.')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    source = {'name': 'U.S. Census Bureau, 2020 ZCTA to County Relationship File', 'year': 2020, 'url': URL,
              'sha256': hashlib.sha256(raw).hexdigest(), 'generated_by': 'scripts/data/build_zip_county.py',
              'note': 'ZIP Code Tabulation Areas; shares are of each ZCTA\'s land area; included when Indiana holds the largest share.'}
    OUT.write_text(json.dumps({'source': source, 'zips': zips}, separators=(',', ':')) + '\n')
    print(f'Wrote {len(zips)} Indiana ZIP codes across {len(counties)} counties to {OUT.relative_to(ROOT)} ({OUT.stat().st_size:,} bytes)')
    print(f'Source sha256 {source["sha256"]}')


if __name__ == '__main__':
    main()
