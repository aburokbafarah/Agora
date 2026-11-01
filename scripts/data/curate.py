"""Pinned, deterministic Phase 2 curation. No SQL, network, credentials or database access."""
import argparse
from collections import Counter, defaultdict
import csv
from datetime import date
from decimal import Decimal, InvalidOperation, ROUND_HALF_EVEN
import hashlib
import importlib.metadata
import io
import json
from pathlib import Path
import platform
import re
import sys
import zipfile

import pyproj
import shapefile
import shapely
from shapely.geometry import shape
from shapely.ops import transform
from shapely.validation import explain_validity

from acquire import ROOT
from profile import asset_bytes

RULES_PATH = ROOT/'data/phase2_rules.json'
CDC_REVIEW = ROOT/'docs/data/cdc_measure_acceptance.json'


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=False, allow_nan=False)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def stable_id(namespace, *parts):
    return namespace + ':' + digest(canonical(parts).encode())


def decimal_text(value):
    value = Decimal(value)
    if not value.is_finite():
        raise ValueError('Non-finite number')
    return format(value, 'f')


def identifier(value, width):
    # Never pad malformed source identifiers or convert them through float/int.
    if not isinstance(value, str) or not re.fullmatch(r'[0-9]{'+str(width)+'}', value):
        raise ValueError('Malformed identifier')
    return value


def parse_acs(token, annotation, role='estimate'):
    """Return safe numeric value/status/censor threshold; raw fields live in SourceValue."""
    result = {'value': None, 'status': 'missing', 'censor_threshold': None}
    if token is None or str(token).strip() == '':
        return result
    raw = str(token).strip()
    special = {
        '-666666666': 'unavailable', '-999999999': 'suppressed',
        '-888888888': 'not_applicable', '-222222222': 'moe_unavailable',
        '-333333333': 'moe_unavailable_censored_median', '-555555555': 'controlled_moe'}
    if raw in special:
        status = special[raw]
        if role == 'estimate' and status.startswith(('moe_', 'controlled_')):
            result['status'] = 'invalid_sentinel_for_estimate'
        else:
            result['status'] = status
            if role == 'moe' and status == 'controlled_moe':
                result['value'] = '0'
        return result
    ann = '' if annotation is None else str(annotation).strip()
    if ann in {'-', 'N', '(X)', '**', '***', '*****'}:
        result['status'] = 'annotation_token_conflict'
        return result
    censor = re.fullmatch(r'([0-9][0-9,]*(?:\.[0-9]+)?)([+-])', ann)
    if censor:
        result.update(status='top_coded' if censor[2] == '+' else 'bottom_coded',
                      censor_threshold=decimal_text(censor[1].replace(',', '')))
        return result
    if ann:
        result['status'] = 'unreviewed_annotation'
        return result
    try:
        n = Decimal(raw)
        if not n.is_finite() or n < 0:
            raise ValueError()
        result.update(value=decimal_text(n), status='exact')
    except (ValueError, InvalidOperation):
        result['status'] = 'invalid_numeric'
    return result


def parse_yyyymm(token):
    if token is None or token == '':
        return None, 'missing'
    if token == '000000':
        return None, 'zero_token'
    if not re.fullmatch(r'[0-9]{6}', token) or int(token[:4]) == 0 or not 1 <= int(token[4:]) <= 12:
        return None, 'invalid'
    return token[:4]+'-'+token[4:], 'valid'


def parse_money(token):
    if token is None or token == '':
        return None
    if not re.fullmatch(r'-?[0-9]+', token):
        raise ValueError('Malformed financial amount')
    return decimal_text(token)


def burden(components, severe=False, places=6):
    required = [1, 11, 10] if severe else [1, 11, 7, 8, 9, 10]
    result = {'value': None, 'status': 'invalid_component', 'numerator': None, 'denominator': None}
    if any(components[i]['status'] != 'exact' for i in required):
        return result
    values = {i: Decimal(components[i]['value']) for i in required}
    denominator = values[1]-values[11]
    numerator = values[10] if severe else sum((values[i] for i in (7, 8, 9, 10)), Decimal(0))
    result.update(numerator=decimal_text(numerator), denominator=decimal_text(denominator))
    if denominator <= 0:
        result['status'] = 'nonpositive_denominator'
    elif numerator < 0 or numerator > denominator:
        result['status'] = 'inconsistent_components'
    else:
        result.update(value=decimal_text((100*numerator/denominator).quantize(
            Decimal(1).scaleb(-places), rounding=ROUND_HALF_EVEN)), status='exact')
    return result


def unique(rows, fields):
    keys = [tuple(r.get(f) for f in fields) for r in rows]
    if any(any(v is None or v == '' for v in key) for key in keys):
        raise ValueError('Missing candidate key: '+','.join(fields))
    if len(keys) != len(set(keys)):
        raise ValueError('Duplicate candidate key: '+','.join(fields))
    return set(keys)


def join_sets(left, right):
    return {'matched': sorted(left & right), 'left_only': sorted(left-right), 'right_only': sorted(right-left)}


def many_to_one_join(children, parents, child_field, parent_field):
    unique(parents, [parent_field])
    lookup = {r[parent_field]: r for r in parents}
    result = []
    for child in children:
        if child[child_field] not in lookup:
            raise ValueError('Unmatched many-to-one join')
        result.append((child, lookup[child[child_field]]))
    return result


def valid_polygon(geometry):
    original_reason = explain_validity(geometry)
    repaired = False
    if not geometry.is_valid:
        geometry = shapely.make_valid(geometry)
        repaired = True
    if geometry.is_empty or geometry.geom_type not in ('Polygon', 'MultiPolygon') or not geometry.is_valid:
        raise ValueError('Polygon cannot be safely retained')
    return geometry, repaired, original_reason


def read_layer(data):
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        get = lambda ext: next(n for n in z.namelist() if n.lower().endswith(ext))
        crs = pyproj.CRS.from_wkt(z.read(get('.prj')).decode('ascii'))
        if not crs.equals(pyproj.CRS.from_epsg(4269), ignore_axis_order=True):
            raise ValueError('Unexpected declared CRS')
        with shapefile.Reader(shp=io.BytesIO(z.read(get('.shp'))),
                              shx=io.BytesIO(z.read(get('.shx'))),
                              dbf=io.BytesIO(z.read(get('.dbf'))), encoding='utf-8') as reader:
            names = [f[0] for f in reader.fields[1:]]
            rows = []
            for ordinal, item in enumerate(reader.iterShapeRecords(), 1):
                attributes = dict(zip(names, item.record))
                geometry, repaired, reason = valid_polygon(shape(item.shape.__geo_interface__))
                rows.append((ordinal, attributes, geometry, repaired, reason))
        return rows, crs


# Explicit relation boundaries; schema details are in docs/model/relational_schema.json.
KEYS = {
    'dataset': [('dataset_id',), ('namespace',)],
    'dataset_version': [('version_id',)],
    'source_asset': [('asset_id',), ('version_id', 'asset_name'), ('raw_path',)],
    'source_record': [('record_id',), ('asset_id', 'source_key'), ('asset_id', 'row_ordinal')],
    'source_value': [('record_id', 'field_name')],
    'quality_warning': [('record_id', 'field_name', 'code')],
    'transformation': [('transformation_id',)],
    'curation_release': [('curation_id',), ('transformation_id', 'input_fingerprint')],
    'scope': [('scope_code',)],
    'geography_scheme': [('scheme_id',), ('namespace', 'geo_type', 'definition_vintage')],
    'geography': [('geography_id',), ('scheme_id', 'geoid')],
    'geography_scope': [('geography_id', 'scope_code')],
    'crs': [('crs_id',)],
    'geometry_layer': [('version_id',)],
    'geography_boundary': [('geography_id', 'version_id'), ('source_record_id',)],
    'geography_alignment': [('source_version_id', 'geography_id', 'boundary_version_id')],
    'indicator': [('indicator_id',), ('namespace', 'code', 'definition_version')],
    'indicator_source': [('indicator_id', 'asset_id')],
    'period': [('period_id',), ('period_kind', 'start_date')],
    'evidence': [('evidence_id',)],
    'observation_series': [('series_id',), ('version_id', 'indicator_id', 'estimate_type')],
    'observation': [('evidence_id',), ('series_id', 'geography_id')],
    'source_observation': [('evidence_id',)],
    'observation_uncertainty': [('evidence_id',)],
    'uncertainty_method': [('method_id',)],
    'derived_observation': [('evidence_id',)],
    'derivation_input': [('derived_evidence_id', 'input_role')],
    'crash': [('crash_id',), ('year', 'st_case')],
    'crash_record': [('evidence_id',), ('crash_id', 'version_id'), ('source_record_id',)],
    'organization': [('organization_id',), ('ein',)],
    'organization_snapshot': [('organization_id', 'version_id'), ('source_record_id',)],
}
FKS = {
    'dataset_version': [('dataset_id', 'dataset', 'dataset_id')],
    'source_asset': [('version_id', 'dataset_version', 'version_id')],
    'source_record': [('asset_id', 'source_asset', 'asset_id')],
    'source_value': [('record_id', 'source_record', 'record_id')],
    'quality_warning': [('record_id', 'source_record', 'record_id')],
    'curation_release': [('transformation_id', 'transformation', 'transformation_id')],
    'geography': [('parent_geography_id', 'geography', 'geography_id'), ('scheme_id', 'geography_scheme', 'scheme_id')],
    'geography_scope': [('geography_id', 'geography', 'geography_id'), ('scope_code', 'scope', 'scope_code')],
    'geometry_layer': [('version_id', 'dataset_version', 'version_id'), ('crs_id', 'crs', 'crs_id')],
    'geography_boundary': [('geography_id', 'geography', 'geography_id'),
                           ('version_id', 'geometry_layer', 'version_id'), ('source_record_id', 'source_record', 'record_id')],
    'geography_alignment': [('source_version_id', 'dataset_version', 'version_id'),
                            ('geography_id', 'geography', 'geography_id'), ('boundary_version_id', 'geometry_layer', 'version_id')],
    'indicator_source': [('indicator_id', 'indicator', 'indicator_id'), ('asset_id', 'source_asset', 'asset_id')],
    'observation_series': [('version_id', 'dataset_version', 'version_id'),
                           ('indicator_id', 'indicator', 'indicator_id'), ('period_id', 'period', 'period_id')],
    'observation': [('evidence_id', 'evidence', 'evidence_id'), ('series_id', 'observation_series', 'series_id'),
                    ('geography_id', 'geography', 'geography_id')],
    'source_observation': [('evidence_id', 'observation', 'evidence_id'), ('source_record_id', 'source_record', 'record_id')],
    'observation_uncertainty': [('evidence_id', 'observation', 'evidence_id'), ('method_id', 'uncertainty_method', 'method_id')],
    'derived_observation': [('evidence_id', 'observation', 'evidence_id'), ('transformation_id', 'transformation', 'transformation_id')],
    'derivation_input': [('derived_evidence_id', 'derived_observation', 'evidence_id'),
                         ('component_evidence_id', 'source_observation', 'evidence_id')],
    'crash_record': [('evidence_id', 'evidence', 'evidence_id'), ('crash_id', 'crash', 'crash_id'),
                     ('version_id', 'dataset_version', 'version_id'),
                     ('county_geography_id', 'geography', 'geography_id'), ('source_record_id', 'source_record', 'record_id')],
    'organization_snapshot': [('organization_id', 'organization', 'organization_id'),
                              ('version_id', 'dataset_version', 'version_id'), ('source_record_id', 'source_record', 'record_id')],
}


class Builder:
    def __init__(self, output):
        self.output = Path(output)
        self.output.mkdir(parents=True, exist_ok=True)
        self.rules = json.loads(RULES_PATH.read_text())
        self.relations = {name: [] for name in KEYS}
        self.warnings = set()
        self.source_columns = defaultdict(set)
        self.policy_inputs = [RULES_PATH, CDC_REVIEW, Path(__file__), ROOT/'scripts/data/profile.py',
                              ROOT/'scripts/data/requirements-phase2.txt']
        self.input_hashes = {str(p.relative_to(ROOT)): digest(p.read_bytes()) for p in self.policy_inputs}
        self.environment = {'python': platform.python_version(), 'shapely': shapely.__version__,
                            'geos': shapely.geos_version_string, 'pyproj': pyproj.__version__,
                            'proj': pyproj.proj_version_str, 'pyshp': shapefile.__version__}
        locked = dict(line.strip().split('==',1) for line in
                      (ROOT/'scripts/data/requirements-phase2.txt').read_text().splitlines()
                      if line.strip() and not line.startswith('#'))
        installed = {package: importlib.metadata.version(package) for package in locked}
        if installed != locked:
            raise ValueError('Phase 2 dependency lock differs from environment')
        self.environment['packages'] = installed
        self.transform_id = stable_id('transform', self.rules['policy_version'], self.input_hashes, self.environment)
        self.add('transformation', transformation_id=self.transform_id,
                 policy_version=self.rules['policy_version'], implementation_sha256=digest(Path(__file__).read_bytes()),
                 rules_sha256=digest(RULES_PATH.read_bytes()))
        self.manifests = {}
        self.assets = {}
        self.raw_cache = {}
        for source, run_id in self.rules['snapshots'].items():
            self.register_source(source, run_id)
        self.register_source('tiger2020_reference', self.rules['geometry_reference_manifest'])
        self.values_handle = (self.output/'source_value.jsonl').open('w')
        self.values_count = 0
        self.values_keys = set()
        self.reconciliation = {}
        self.geometries = {}
        self.geo_ids = {}
        self.gis_report = {}
        self.series = {}

    def add(self, relation, **row):
        self.relations[relation].append(row)
        return row

    def register_source(self, source, run_id):
        path = ROOT/'data/manifests'/(run_id+'.json')
        manifest = json.loads(path.read_text())
        if source != 'tiger2020_reference' and manifest['status'] != 'acquired':
            raise ValueError('Pinned input is not an acquired snapshot')
        self.input_hashes[str(path.relative_to(ROOT))] = digest(path.read_bytes())
        self.manifests[source] = manifest
        product = 'tiger' if source == 'tiger2020_reference' else source
        if not any(d['dataset_id'] == product for d in self.relations['dataset']):
            self.add('dataset', dataset_id=product, namespace=product,
                     name=product.upper(), publisher=manifest['publisher'])
        self.add('dataset_version', version_id=run_id, dataset_id=product,
                 release_label='TIGER/Line 2020 Indiana reference' if source == 'tiger2020_reference' else manifest['release'],
                 captured_at=manifest['finished_at'],
                 geographic_basis={'cdc': '2020 Census reporting areas; BRFSS reference retained',
                                   'acs': '2020 statistical tracts, 2024 ACS reporting geography',
                                   'tiger': '2024 TIGER representation of statistical tracts',
                                   'fars': '2023 source county codes; no point assignment',
                                   'irs': 'Mailing state/city only',
                                   'tiger2020_reference': '2020 Census tract polygons; validation reference'}[source])
        for asset in manifest['assets']:
            if asset['status'] != 'acquired':
                continue
            data = asset_bytes(asset)  # Validate every retained input, including dictionaries.
            asset_id = stable_id('asset', run_id, asset['name'])
            self.assets[(source, asset['name'])] = (asset_id, asset)
            self.raw_cache[asset_id] = data
            self.input_hashes[asset['path']] = asset['sha256']
            self.add('source_asset', asset_id=asset_id, version_id=run_id, asset_name=asset['name'],
                     url=asset['request_url_redacted'], sha256=asset['sha256'], byte_count=asset['bytes'],
                     format=asset['format'], role=asset['role'], raw_path=asset['path'])

    def asset(self, source, name):
        asset_id, _ = self.assets[(source, name)]
        return asset_id, self.raw_cache[asset_id]

    def record(self, asset_id, row_key, ordinal, disposition, reason=None, raw=None):
        key = canonical(row_key)
        record_id = stable_id('row', asset_id, key)
        self.add('source_record', record_id=record_id, asset_id=asset_id, source_key=key,
                 row_ordinal=ordinal, disposition=disposition, reason=reason)
        if raw:
            for field, value in sorted(raw.items()):
                value_key = (record_id, field)
                if value_key in self.values_keys:
                    raise ValueError('Duplicate raw source field')
                self.values_keys.add(value_key)
                self.values_handle.write(canonical({'record_id': record_id, 'field_name': field,
                                                     'raw_json': canonical(value)})+'\n')
                self.values_count += 1
        return record_id

    def warning(self, record_id, field, code):
        self.warnings.add((record_id, field, code))

    def geography_id(self, geo_type, geoid):
        return 'geo:2020:'+geo_type+':'+geoid

    def geography(self):
        pyproj.network.set_network_enabled(False)
        asset_id, data = self.asset('tiger', 'source.zip')
        rows, crs = read_layer(data)
        version = self.rules['snapshots']['tiger']
        self.add('crs', crs_id='EPSG:4269', definition_wkt=crs.to_wkt())
        self.add('geometry_layer', version_id=version, crs_id='EPSG:4269',
                 geometry_storage='WKB hex, original NAD83 coordinates')
        self.add('scope', scope_code='indiana_comparison', label='Indiana comparison context')
        self.add('scope', scope_code='st_joseph_pilot', label='St. Joseph County local pilot')
        for geo_type in ('state','county','tract'):
            self.add('geography_scheme', scheme_id='US_CENSUS:'+geo_type+':2020', namespace='US_CENSUS',
                     geo_type=geo_type, definition_vintage='2020')
        self.add('geography', geography_id=self.geography_id('state', '18'), scheme_id='US_CENSUS:state:2020',
                 geoid='18', parent_geography_id=None)
        counties = sorted({identifier(str(r[1]['STATEFP']), 2)+identifier(str(r[1]['COUNTYFP']), 3) for r in rows})
        for county in counties:
            self.add('geography', geography_id=self.geography_id('county', county), scheme_id='US_CENSUS:county:2020',
                     geoid=county,
                     parent_geography_id=self.geography_id('state', '18'))
        repairs = []
        for ordinal, row, geom, repaired, reason in rows:
            self.source_columns['tiger'].update(row)
            geoid = identifier(row['GEOID'], 11)
            if geoid != row['STATEFP']+row['COUNTYFP']+row['TRACTCE'] or not geoid.startswith('18'):
                raise ValueError('GEOID composition/scope failure')
            geography_id = self.geography_id('tract', geoid)
            self.geo_ids[geoid] = geography_id
            self.geometries[geoid] = geom
            record_id = self.record(asset_id, {'GEOID': geoid}, ordinal, 'accepted', raw=row)
            self.add('geography', geography_id=geography_id, scheme_id='US_CENSUS:tract:2020', geoid=geoid, parent_geography_id=self.geography_id('county', geoid[:5]))
            self.add('geography_boundary', geography_id=geography_id, version_id=version,
                     label=row['NAMELSAD'], land_area_m2=int(row['ALAND']), water_area_m2=int(row['AWATER']),
                     internal_latitude=decimal_text(row['INTPTLAT']), internal_longitude=decimal_text(row['INTPTLON']),
                     geometry_wkb_hex=shapely.to_wkb(geom, hex=True, byte_order=1),
                     geometry_status='repaired_make_valid' if repaired else 'valid_original', source_record_id=record_id)
            if repaired:
                self.warning(record_id, 'geometry', 'repaired_make_valid')
                repairs.append({'geoid': geoid, 'original_validity': reason})
        for row in self.relations['geography']:
            self.add('geography_scope', geography_id=row['geography_id'], scope_code='indiana_comparison')
            if row['geoid'] == '18141' or row['scheme_id'] == 'US_CENSUS:tract:2020' and row['geoid'].startswith('18141'):
                self.add('geography_scope', geography_id=row['geography_id'], scope_code='st_joseph_pilot')
        projection = pyproj.Transformer.from_crs(crs, 5070, always_xy=True, allow_ballpark=False)
        projected = {key: transform(projection.transform, geometry) for key, geometry in self.geometries.items()}
        tree_keys = sorted(projected)
        shapes = [projected[key] for key in tree_keys]
        tree = shapely.STRtree(shapes)
        overlaps = []
        for i, geometry in enumerate(shapes):
            for j in tree.query(geometry, predicate='intersects'):
                j = int(j)
                if j <= i:
                    continue
                area = geometry.intersection(shapes[j]).area
                if area > float(self.rules['positive_overlap_tolerance_m2']):
                    overlaps.append({'left': tree_keys[i], 'right': tree_keys[j], 'overlap_m2': f'{area:.6f}'})
        reference_id, reference = self.asset('tiger2020_reference', 'tl_2020_18_tract.zip')
        reference_rows, reference_crs = read_layer(reference)
        old = {r['GEOID']: (geom, repaired) for _, r, geom, repaired, _ in reference_rows}
        reference_version = self.rules['geometry_reference_manifest']
        self.add('geometry_layer', version_id=reference_version, crs_id='EPSG:4269',
                 geometry_storage='WKB hex, original NAD83 coordinates')
        for ordinal, row, geometry, repaired, reason in reference_rows:
            self.source_columns['tiger2020_reference'].update(row)
            geoid = identifier(row['GEOID'], 11)
            rid = self.record(reference_id, {'GEOID': geoid}, ordinal, 'accepted_reference_geometry', raw=row)
            self.add('geography_boundary', geography_id=self.geo_ids[geoid], version_id=reference_version,
                     label=row['NAMELSAD'], land_area_m2=int(row['ALAND']), water_area_m2=int(row['AWATER']),
                     internal_latitude=decimal_text(row['INTPTLAT']), internal_longitude=decimal_text(row['INTPTLON']),
                     geometry_wkb_hex=shapely.to_wkb(geometry, hex=True, byte_order=1),
                     geometry_status='repaired_make_valid' if repaired else 'valid_original', source_record_id=rid)
            if repaired:
                self.warning(rid, 'geometry', 'repaired_reference_make_valid')
        self.reconciliation['tiger2020_reference'] = {'source_rows': len(reference_rows),
                                                     'accepted': len(reference_rows), 'excluded': 0, 'rejected': 0}
        comparison = []
        reference_overlaps = []
        reference_projection = pyproj.Transformer.from_crs(reference_crs, 5070, always_xy=True, allow_ballpark=False)
        for geoid in sorted(self.geometries):
            if geoid not in old:
                comparison.append({'geoid': geoid, 'status': 'no_2020_reference', 'intersection_over_union': None})
                continue
            original, _ = old[geoid]
            reference_projected = transform(reference_projection.transform, original)
            current = projected[geoid]
            iou = current.intersection(reference_projected).area/current.union(reference_projected).area
            comparison.append({'geoid': geoid, 'status': 'topologically_equal' if self.geometries[geoid].equals(original)
                               else 'changed_representation', 'intersection_over_union': f'{iou:.9f}'})
        old_projected = [transform(reference_projection.transform, old[key][0]) for key in sorted(old)]
        old_keys = sorted(old)
        old_tree = shapely.STRtree(old_projected)
        for i, geometry in enumerate(old_projected):
            for j in old_tree.query(geometry, predicate='intersects'):
                j = int(j)
                if j > i:
                    area = geometry.intersection(old_projected[j]).area
                    if area > float(self.rules['positive_overlap_tolerance_m2']):
                        reference_overlaps.append({'left': old_keys[i], 'right': old_keys[j], 'overlap_m2': f'{area:.6f}'})
        self.gis_report = {'crs_authority': crs.to_authority(), 'raw_stored_crs': 'EPSG:4269',
                           'metric_validation_crs': 'EPSG:5070', 'proj_network_enabled': False,
                           'transformation': projection.description, 'transformation_accuracy_m': projection.accuracy,
                           'valid_retained_polygons': len(rows), 'repairs': repairs,
                           'overlap_threshold_m2': self.rules['positive_overlap_tolerance_m2'], 'overlaps': overlaps,
                           'reference_asset_id': reference_id, 'reference_polygons': len(old),
                           'reference_repairs': sum(v[1] for v in old.values()), 'reference_overlaps': reference_overlaps,
                           'identifier_sets_2024_vs_2020': join_sets(set(self.geometries), set(old)),
                           'vintage_comparison': comparison, 'point_assignment': 'not_attempted_county_only',
                           'warning': '2020 statistical identities do not imply identical 2024 polygon representations. No areal interpolation or CDC population redistribution.'}
        self.reconciliation['tiger'] = {'source_rows': len(rows), 'accepted': len(rows), 'excluded': 0, 'rejected': 0}

    def setup_observations(self):
        self.add('period', period_id='survey:2023', period_kind='survey_reference_year',
                 start_date='2023-01-01', end_date='2023-12-31', label='2023 BRFSS reference year')
        self.add('period', period_id='acs:2020-2024', period_kind='acs_five_year',
                 start_date='2020-01-01', end_date='2024-12-31', label='2020–2024 ACS five-year')
        for method_id, confidence, description in [
            ('cdc_simulation_95', '0.95', 'Publisher simulation confidence interval'),
            ('acs_moe_90', '0.90', 'Publisher ACS margin of error'),
            ('derived_moe_not_computed', None, 'Derived uncertainty intentionally unavailable')]:
            self.add('uncertainty_method', method_id=method_id, confidence_level=confidence, description=description)

    def observation(self, version, geoid, indicator_id, period_id, estimate_type, parsed):
        self.geo_ids[geoid]  # Never create an orphan/fabricated geography.
        key = (version, indicator_id, estimate_type)
        if key in self.series and self.series[key]['period_id'] != period_id:
            raise ValueError('A released measure/type series has more than one reference period')
        if key not in self.series:
            self.series[key] = self.add('observation_series', series_id=stable_id('series', *key),
                                       version_id=version, indicator_id=indicator_id,
                                       period_id=period_id, estimate_type=estimate_type)
        series_id = self.series[key]['series_id']
        evidence_id = stable_id('obs', series_id, self.geo_ids[geoid])
        self.add('evidence', evidence_id=evidence_id, evidence_kind='observation')
        self.add('observation', evidence_id=evidence_id, series_id=series_id, geography_id=self.geo_ids[geoid],
                 value=parsed['value'], quality_status=parsed['status'], censor_threshold=parsed.get('censor_threshold'))
        return evidence_id

    def cdc(self):
        review = json.loads(CDC_REVIEW.read_text())
        approved = {m['code']: m for m in review['measures'] if m['initial_use_status'] == 'documentation_approved_descriptive_only'}
        if set(approved) != set(self.rules['initial_cdc']):
            raise ValueError('Approval/config mismatch')
        version = self.rules['snapshots']['cdc']
        metadata_id, _ = self.asset('cdc', 'metadata-before.json')
        for code, definition in sorted(approved.items()):
            iid = 'cdc:2025:'+code
            self.add('indicator', indicator_id=iid, namespace='CDC_PLACES', code=code, definition_version='2025',
                     label=definition['source_labels'][0], definition=definition['definition'],
                     universe=definition['population_universe'], unit='percent',
                     case_definition_period=definition['case_definition_period'], definition_url=definition['definition_url'],
                     interpretation_limit=definition['interpretation_limit'], value_kind='modeled_prevalence')
            self.add('indicator_source', indicator_id=iid, asset_id=metadata_id)
        all_keys = set()
        accepted, excluded = 0, 0
        self.cdc_geos = set()
        for (source, name), (asset_id, asset) in sorted(self.assets.items()):
            if source != 'cdc' or asset['role'] != 'data':
                continue
            for ordinal, row in enumerate(json.loads(self.raw_cache[asset_id]), 1):
                key = {f: row[f] for f in ('locationid', 'measureid', 'year', 'datavaluetypeid')}
                natural = canonical(key)
                if natural in all_keys:
                    raise ValueError('Duplicate statewide CDC source key')
                all_keys.add(natural)
                geoid = identifier(row['locationid'], 11)
                self.cdc_geos.add(geoid)
                if row['stateabbr'] != 'IN' or row['countyfips'] != geoid[:5]:
                    raise ValueError('CDC geography mismatch')
                selected = row['measureid'] in approved
                self.source_columns['cdc'].update(row)
                rid = self.record(asset_id, key, ordinal, 'accepted' if selected else 'excluded_measure',
                                  None if selected else 'not_in_initial_six', raw={k: row.get(k) for k in
                                  ('data_value', 'low_confidence_limit', 'high_confidence_limit', 'year',
                                   'datavaluetypeid', 'data_value_unit', 'locationid', 'measureid', 'countyfips',
                                   'data_value_footnote', 'data_value_footnote_symbol') if k in row} if selected else None)
                if not selected:
                    excluded += 1
                    continue
                if row['year'] != '2023' or row['datavaluetypeid'] != 'CrdPrv' or row['data_value_unit'] != '%':
                    raise ValueError('Unreviewed CDC period/type/unit')
                numbers = [Decimal(row[f]) for f in ('low_confidence_limit', 'data_value', 'high_confidence_limit')]
                if not all(n.is_finite() for n in numbers) or not 0 <= numbers[0] <= numbers[1] <= numbers[2] <= 100:
                    raise ValueError('Invalid CDC estimate/interval')
                eid = self.observation(version, geoid, 'cdc:2025:'+row['measureid'], 'survey:2023', 'CrdPrv',
                                       {'value': decimal_text(numbers[1]), 'status': 'exact'})
                self.add('source_observation', evidence_id=eid, source_record_id=rid)
                self.add('observation_uncertainty', evidence_id=eid, method_id='cdc_simulation_95',
                         moe=None, moe_status='not_provided', ci_low=decimal_text(numbers[0]), ci_high=decimal_text(numbers[2]))
                accepted += 1
        self.reconciliation['cdc'] = {'source_rows': len(all_keys), 'accepted': accepted, 'excluded': excluded, 'rejected': 0}

    def acs(self):
        version = self.rules['snapshots']['acs']
        self.acs_geos = set()
        component_map = defaultdict(dict)
        component_ids = defaultdict(dict)
        accepted = 0
        for group in ('B01003', 'B19013', 'B25064', 'B25070'):
            metadata_id, dictionary = self.asset('acs', group+'-dictionary.json')
            variables = json.loads(dictionary)['variables']
            codes = [f'{group}_{i:03d}' for i in range(1, 12 if group == 'B25070' else 2)]
            for code in codes:
                self.add('indicator', indicator_id='acs:2024:'+code, namespace='ACS', code=code,
                         definition_version='2024_acs5', label=variables[code+'E']['label'],
                         definition=variables[code+'E']['concept'], universe=self.rules['acs_universes'][group],
                         unit='persons' if group == 'B01003' else 'USD_2024' if group == 'B19013'
                         else 'USD_per_month' if group == 'B25064' else 'renter_occupied_housing_units',
                         case_definition_period='2020–2024 five-year estimate',
                         definition_url=self.rules['acs_universe_sources'][group],
                         interpretation_limit='Retain special values, annotations and MOE; do not average medians.',
                         value_kind='source_estimate')
                self.add('indicator_source', indicator_id='acs:2024:'+code, asset_id=metadata_id)
            asset_id, data = self.asset('acs', group+'.json')
            table = json.loads(data)
            table_geos = set()
            for ordinal, values in enumerate(table[1:], 1):
                row = dict(zip(table[0], values))
                self.source_columns['acs:'+group].update(row)
                geoid = identifier(row['state'], 2)+identifier(row['county'], 3)+identifier(row['tract'], 6)
                if geoid in table_geos or not geoid.startswith('18'):
                    raise ValueError('ACS key violation')
                table_geos.add(geoid)
                rid = self.record(asset_id, {f: row[f] for f in ('state', 'county', 'tract')}, ordinal,
                                  'accepted', raw=row)
                for code in codes:
                    estimate = parse_acs(row.get(code+'E'), row.get(code+'EA'))
                    moe = parse_acs(row.get(code+'M'), row.get(code+'MA'), 'moe')
                    eid = self.observation(version, geoid, 'acs:2024:'+code, 'acs:2020-2024', 'acs5_estimate', estimate)
                    self.add('source_observation', evidence_id=eid, source_record_id=rid)
                    self.add('observation_uncertainty', evidence_id=eid, method_id='acs_moe_90',
                             moe=moe['value'], moe_status=moe['status'], ci_low=None, ci_high=None)
                    for suffix, parsed in [('E', estimate), ('M', moe)]:
                        if parsed['status'] != 'exact':
                            self.warning(rid, code+suffix, parsed['status'])
                    if group == 'B25070':
                        component_map[geoid][int(code[-3:])] = estimate
                        component_ids[geoid][int(code[-3:])] = eid
                accepted += 1
            if self.acs_geos and self.acs_geos != table_geos:
                raise ValueError('ACS table sets differ')
            self.acs_geos = table_geos
        for severe, code, label in [(False, 'RENT_BURDEN_GE30', 'Rent burden at least 30%'),
                                    (True, 'RENT_BURDEN_GE50', 'Rent burden at least 50%')]:
            iid = 'agora:1:'+code
            self.add('indicator', indicator_id=iid, namespace='AGORA_DERIVED', code=code, definition_version='1.0.0',
                     label=label, definition='100 * B25070_010 / (B25070_001 - B25070_011)' if severe else
                     '100 * (B25070_007+008+009+010) / (B25070_001 - B25070_011)',
                     universe='Renter-occupied housing units with a computed rent-to-income percentage', unit='percent',
                     case_definition_period='2020–2024 five-year source components', definition_url=self.rules['acs_universe_sources']['B25070'],
                     interpretation_limit='Agora derivation; no derived MOE; zero/nonvalid denominators yield unavailable rate.',
                     value_kind='derived_rate')
            self.add('indicator_source', indicator_id=iid, asset_id=self.assets[('acs', 'B25070-dictionary.json')][0])
            for geoid, components in sorted(component_map.items()):
                calculated = burden(components, severe, self.rules['derived_rate_decimal_places'])
                eid = self.observation(version, geoid, iid, 'acs:2020-2024', 'derived_ratio', calculated)
                self.add('derived_observation', evidence_id=eid, transformation_id=self.transform_id,
                         numerator=calculated['numerator'], denominator=calculated['denominator'])
                self.add('observation_uncertainty', evidence_id=eid, method_id='derived_moe_not_computed',
                         moe=None, moe_status='not_computed', ci_low=None, ci_high=None)
                required = [1, 11, 10] if severe else [1, 11, 7, 8, 9, 10]
                for component in required:
                    self.add('derivation_input', derived_evidence_id=eid, input_role=f'B25070_{component:03d}',
                             component_evidence_id=component_ids[geoid][component])
        self.reconciliation['acs'] = {'source_rows': accepted, 'accepted': accepted, 'excluded': 0, 'rejected': 0,
                                      'source_observations': accepted//4*14, 'derived_observations': len(component_map)*2}

    def irs(self):
        asset_id, data = self.asset('irs', 'source.csv')
        rows = list(csv.DictReader(io.StringIO(data.decode('utf-8-sig'))))
        unique(rows, ['EIN'])
        version = self.rules['snapshots']['irs']
        for ordinal, row in enumerate(rows, 1):
            self.source_columns['irs'].update(row)
            ein = identifier(row['EIN'], 9)
            oid = 'ein:'+ein
            retained = {k: row[k] for k in ['EIN']+self.rules['irs_snapshot_fields']}
            rid = self.record(asset_id, {'EIN': ein}, ordinal, 'accepted', raw=retained)
            self.add('organization', organization_id=oid, ein=ein)
            ruling, ruling_status = parse_yyyymm(row['RULING'])
            period, period_status = parse_yyyymm(row['TAX_PERIOD'])
            self.add('organization_snapshot', organization_id=oid, version_id=version, source_record_id=rid,
                     name=row['NAME'], mailing_city=row['CITY'] or None, mailing_state=row['STATE'] or None,
                     ntee_code=row['NTEE_CD'] or None, status_code=row['STATUS'] or None,
                     subsection_code=row['SUBSECTION'] or None, ruling_period=ruling, ruling_status=ruling_status,
                     tax_period=period, tax_period_status=period_status, asset_amount=parse_money(row['ASSET_AMT']),
                     income_amount=parse_money(row['INCOME_AMT']), revenue_amount=parse_money(row['REVENUE_AMT']))
            for field, value in retained.items():
                if value == '':
                    self.warning(rid, field, 'missing')
            for field, status in [('RULING', ruling_status), ('TAX_PERIOD', period_status)]:
                if status not in ('valid', 'missing'):
                    self.warning(rid, field, status)
        self.reconciliation['irs'] = {'source_rows': len(rows), 'accepted': len(rows), 'excluded': 0, 'rejected': 0,
                                      'service_area_rows': 0, 'verified_civic_relevance_rows': 0}

    def fars(self):
        asset_id, data = self.asset('fars', 'source.zip')
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            name = next(n for n in z.namelist() if Path(n).name.lower() == 'accident.csv')
            rows = list(csv.DictReader(io.StringIO(z.read(name).decode('utf-8-sig'))))
        unique(rows, ['YEAR', 'ST_CASE'])
        accepted = 0
        version = self.rules['snapshots']['fars']
        for ordinal, row in enumerate(rows, 1):
            self.source_columns['fars:accident'].update(row)
            selected = row['STATE'].strip().lstrip('0') == '18'
            rid = self.record(asset_id, {'member': name, 'YEAR': row['YEAR'], 'ST_CASE': row['ST_CASE']}, ordinal,
                              'accepted' if selected else 'excluded_scope', None if selected else 'outside_Indiana',
                              raw={f: row[f] for f in self.rules['fars_retained_fields']} if selected else None)
            if not selected:
                continue
            case = identifier(row['ST_CASE'], 6)
            year = int(row['YEAR'])
            if year != 2023 or not case.startswith('18'):
                raise ValueError('FARS year/case scope mismatch')
            occurred_on = date(year, int(row['MONTH']), int(row['DAY'])).isoformat()
            county = row['COUNTY'].strip()
            county_code = county.zfill(3) if county.isdigit() and 1 <= int(county) <= 996 else None
            county_id = self.geography_id('county', '18'+county_code) if county_code else None
            hour, minute = int(row['HOUR']), int(row['MINUTE'])
            hour_value = hour if 0 <= hour <= 23 else None
            minute_value = minute if 0 <= minute <= 59 else None
            if hour not in range(24) and hour != 99 or minute not in range(60) and minute != 99:
                raise ValueError('Unreviewed FARS time code')
            crash_id = stable_id('crash', year, case)
            self.add('crash', crash_id=crash_id, year=year, st_case=case)
            eid = stable_id('crash_record', crash_id, version)
            self.add('evidence', evidence_id=eid, evidence_kind='crash_record')
            self.add('crash_record', evidence_id=eid, version_id=version, crash_id=crash_id,
                     occurred_on=occurred_on, county_geography_id=county_id,
                     hour=hour_value, minute=minute_value,
                     fatalities=int(row['FATALS']), source_record_id=rid)
            if hour_value is None or minute_value is None:
                self.warning(rid, 'HOUR_MINUTE', 'unknown_time_no_timestamp')
            if int(row['FATALS']) <= 0:
                raise ValueError('Invalid fatality count')
            accepted += 1
        self.reconciliation['fars'] = {'source_rows': len(rows), 'accepted': accepted,
                                       'excluded': len(rows)-accepted, 'rejected': 0}

    def validate(self):
        for relation, keys in KEYS.items():
            if relation == 'source_value':
                continue
            for key in keys:
                unique(self.relations[relation], key)
        indexes = {(relation, field): {r[field] for r in self.relations[relation]}
                   for links in FKS.values() for _, relation, field in links}
        checked = 0
        for relation, links in FKS.items():
            if relation == 'source_value':
                continue
            for row in self.relations[relation]:
                for field, parent, target in links:
                    value = row[field]
                    if value is not None and value not in indexes[(parent, target)]:
                        raise ValueError('Orphan: '+relation+'.'+field)
                    checked += 1
        if any(v['source_rows'] != v['accepted']+v['excluded']+v['rejected'] for v in self.reconciliation.values()):
            raise ValueError('Disposition reconciliation failure')
        observations = {r['evidence_id']: r for r in self.relations['observation']}
        source_ids = {r['evidence_id'] for r in self.relations['source_observation']}
        derived_ids = {r['evidence_id'] for r in self.relations['derived_observation']}
        if source_ids & derived_ids or source_ids | derived_ids != set(observations):
            raise ValueError('Source/derived partition failure')
        for row in self.relations['derivation_input']:
            result, component = observations[row['derived_evidence_id']], observations[row['component_evidence_id']]
            series = {r['series_id']: r for r in self.relations['observation_series']}
            rs, cs = series[result['series_id']], series[component['series_id']]
            if result['geography_id'] != component['geography_id'] or any(rs[k] != cs[k] for k in ('period_id', 'version_id')):
                raise ValueError('Cross-geography/period derivation')
        for row in observations.values():
            if row['quality_status'] != 'exact' and row['value'] is not None:
                raise ValueError('Unavailable/censored observation exposed as ordinary number')
        snapshots = self.relations['organization_snapshot']
        if any(any(f.lower() in row for f in self.rules['irs_private_fields_not_exposed']) for row in snapshots):
            raise ValueError('Unnecessary address exposure')
        record_ids = {r['record_id'] for r in self.relations['source_record']}
        if any(rid not in record_ids for rid, _ in self.values_keys):
            raise ValueError('Orphan SourceValue')
        crash_records = {r['evidence_id'] for r in self.relations['crash_record']}
        evidence_ids = {r['evidence_id'] for r in self.relations['evidence']}
        if set(observations) & crash_records or set(observations) | crash_records != evidence_ids:
            raise ValueError('Evidence subtype partition failure')
        accepted_records = {r['record_id'] for r in self.relations['source_record'] if r['disposition'] == 'accepted'}
        if any(r['source_record_id'] not in accepted_records for name in ('source_observation','crash_record','organization_snapshot')
               for r in self.relations[name]):
            raise ValueError('Curated evidence traces to an excluded/rejected record')
        crashes = {r['crash_id']: r for r in self.relations['crash']}
        for row in self.relations['crash_record']:
            if date.fromisoformat(row['occurred_on']).year != crashes[row['crash_id']]['year']:
                raise ValueError('Crash date differs from crash identity year')
        return {'candidate_key_checks': sum(len(keys) for keys in KEYS.values()),
                'orphan_relationship_checks': checked, 'duplicate_candidate_keys': 0,
                'unintended_orphans': 0, 'source_derived_partition': 'passed',
                'derivation_geography_period_version_integrity': 'passed',
                'synthetic_production_records': 0, 'database_loaded_rows_created': 0,
                'crash_point_assignment': 'not_attempted',
                'lineage': 'SourceValue fields reference SourceRecord; retained source facts have typed source links; derivations reference original component observations.'}

    def run(self):
        self.geography()
        self.setup_observations()
        self.cdc()
        self.acs()
        self.irs()
        self.fars()
        for record_id, field, code in sorted(self.warnings):
            self.add('quality_warning', record_id=record_id, field_name=field, code=code)
        self.values_handle.close()
        for source, geos in [('cdc', self.cdc_geos), ('acs', self.acs_geos)]:
            comparisons = {r['geoid']: r for r in self.gis_report['vintage_comparison']}
            for geoid in sorted(geos):
                self.add('geography_alignment', source_version_id=self.rules['snapshots'][source],
                         geography_id=self.geo_ids[geoid], boundary_version_id=self.rules['snapshots']['tiger'],
                         alignment_status='identifier_join_only_'+comparisons[geoid]['status'])
                if source == 'cdc':
                    self.add('geography_alignment', source_version_id=self.rules['snapshots'][source],
                             geography_id=self.geo_ids[geoid], boundary_version_id=self.rules['geometry_reference_manifest'],
                             alignment_status='publisher_documented_2020_basis_reference_polygon')
        self.add('curation_release', curation_id=stable_id('curation', self.input_hashes, self.transform_id),
                 transformation_id=self.transform_id, input_fingerprint=digest(canonical(self.input_hashes).encode()),
                 actor_kind='automated_reproducible_processing', actor_user_id=None)
        validation = self.validate()
        joined = many_to_one_join(self.relations['observation'], self.relations['observation_series'],
                                  'series_id', 'series_id')
        joined_geo = many_to_one_join(self.relations['observation'], self.relations['geography'],
                                      'geography_id', 'geography_id')
        county_crashes = defaultdict(lambda: {'crashes': 0, 'fatalities': 0})
        crashes = {r['crash_id']: r for r in self.relations['crash']}
        for row in self.relations['crash_record']:
            key = (row['version_id'], crashes[row['crash_id']]['year'], row['county_geography_id'])
            county_crashes[key]['crashes'] += 1
            county_crashes[key]['fatalities'] += row['fatalities']
        self.write_json('county_crash_summary.json', [dict(version_id=k[0], year=k[1], county_geography_id=k[2], **v)
                                                    for k, v in sorted(county_crashes.items())])
        validation['observation_series_join_rows'] = len(joined)
        validation['observation_geography_join_rows'] = len(joined_geo)
        validation['join_preserved_observation_count'] = len(joined) == len(joined_geo) == len(self.relations['observation'])
        validation['county_crash_summary_total'] = sum(r['crashes'] for r in county_crashes.values())
        validation['county_crash_summary_fatalities'] = sum(r['fatalities'] for r in county_crashes.values())
        sets = {'cdc_vs_tiger': join_sets(self.cdc_geos, set(self.geo_ids)),
                'acs_vs_tiger': join_sets(self.acs_geos, set(self.geo_ids))}
        sets['st_joseph_cdc_vs_tiger'] = join_sets({g for g in self.cdc_geos if g.startswith('18141')},
                                                       {g for g in self.geo_ids if g.startswith('18141')})
        counts = {name: len(rows) for name, rows in self.relations.items()}
        counts['source_value'] = self.values_count
        source_observation_ids = {r['evidence_id'] for r in self.relations['source_observation']}
        exact_sources = sum(r['evidence_id'] in source_observation_ids and r['quality_status'] == 'exact'
                            for r in self.relations['observation'])
        substantive = {'geography': counts['geography'], 'indicator': counts['indicator'],
                       'exact_source_observation': exact_sources, 'crash': counts['crash'],
                       'organization': counts['organization']}
        status_counts = Counter(r['quality_status'] for r in self.relations['observation'])
        for name, rows in self.relations.items():
            if name == 'source_value':
                continue
            rows.sort(key=canonical)
            with (self.output/(name+'.jsonl')).open('w') as handle:
                for row in rows:
                    handle.write(canonical(row)+'\n')
        # SourceValue was streamed in deterministic source/row/field order.
        self.write_json('geography_validation.json', self.gis_report)
        self.write_json('geographic_identifier_sets.json', sets)
        self.write_json('reconciliation.json', self.reconciliation)
        (self.output/'rejected_records.jsonl').write_text('')
        self.write_json('validation.json', validation)
        self.write_json('source_columns.json', {k: sorted(v) for k, v in self.source_columns.items()})
        self.write_json('quality_summary.json', {'observation_status_counts': dict(sorted(status_counts.items())),
                         'warning_code_counts': dict(sorted(Counter(code for _, _, code in self.warnings).items())),
                         'source_rejected_records': 0,
                         'derived_unavailable': sum(r['quality_status'] != 'exact' for r in self.relations['observation']
                                                    if r['evidence_id'] in {d['evidence_id'] for d in self.relations['derived_observation']})})
        artifact_files = sorted(p for p in self.output.iterdir() if p.is_file())
        self.write_json('manifest.json', {
            'format': 'agora-phase2-jsonl-v1', 'policy_version': self.rules['policy_version'],
            'environment': self.environment, 'transformation_id': self.transform_id,
            'input_checksums': dict(sorted(self.input_hashes.items())),
            'input_fingerprint': digest(canonical(self.input_hashes).encode()),
            'relation_counts': counts, 'substantive_count_basis': substantive,
            'substantive_total': sum(substantive.values()), 'database_loaded_rows_created': 0,
            'files': {p.name: {'bytes': p.stat().st_size, 'sha256': digest(p.read_bytes())} for p in artifact_files},
            'validation': validation,
            'limitations': ['No user/issue/opportunity/participation rows produced.',
                            'IRS registrations do not establish service areas or civic eligibility.',
                            'No point-to-tract assignment or causal/ecological aggregate analysis.',
                            'No derived MOEs; geometry vintage differences are explicitly reported.']})
        return json.loads((self.output/'manifest.json').read_text())

    def write_json(self, name, value):
        (self.output/name).write_text(json.dumps(value, indent=2, sort_keys=True, ensure_ascii=False, allow_nan=False)+'\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True,
                        help='New ignored curated bundle directory; existing directories are never overwritten')
    args = parser.parse_args()
    target = args.output.resolve()
    if not target.is_relative_to((ROOT/'data/curated').resolve()):
        raise ValueError('Production curation must be under ignored data/curated')
    if target.exists():
        raise ValueError('Output exists: choose a new directory; never overwrite a release')
    builder = Builder(target)
    manifest = builder.run()
    print(canonical({'output': str(target.relative_to(ROOT)), 'relation_counts': manifest['relation_counts'],
                     'substantive_total': manifest['substantive_total'], 'database_loaded_rows_created': 0}))


if __name__ == '__main__':
    main()
