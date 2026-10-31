"""In-memory synthetic test fixtures only; never production dataset records."""
import io
import json
from pathlib import Path
import tempfile
import ssl
import unittest
from unittest.mock import patch
import zipfile

import acquire
from profile import numeric, summary, dbf_attributes, quality


class ContentTests(unittest.TestCase):
    def test_tls_verification_enabled(self):
        context = acquire.tls_context()
        self.assertTrue(context.check_hostname)
        self.assertEqual(context.verify_mode, ssl.CERT_REQUIRED)

    def test_html_rejected_as_data(self):
        for kind in ('json', 'csv', 'zip'):
            with self.assertRaises(ValueError):
                acquire.validate(b'<!DOCTYPE html><html>Missing Key</html>', kind)

    def test_ragged_csv_rejected(self):
        with self.assertRaises(ValueError):
            acquire.validate(b'EIN,NAME\n001,A,extra\n', 'csv')

    def test_json_error_not_valid_zip(self):
        with self.assertRaises(zipfile.BadZipFile):
            acquire.validate(b'{"error":"not found"}', 'zip')

    def test_real_zip_structure(self):
        b = io.BytesIO()
        with zipfile.ZipFile(b, 'w') as z:
            z.writestr('accident.csv', 'STATE,ST_CASE\n18,180001\n')
        self.assertEqual(acquire.validate(b.getvalue(), 'zip'), ['accident.csv'])

    def test_no_key_in_redacted_url(self):
        value = acquire.redact('https://example.test/data?get=NAME&key=fixtureSECRET')
        self.assertNotIn('fixtureSECRET', value)
        self.assertIn('REDACTED', value)

    def test_raw_bytes_and_hash(self):
        class Response:
            status = 200
            headers = {'Content-Type': 'application/json', 'Content-Length': '3'}
            url = 'https://example.test?key=fixtureSECRET'
            def __enter__(self): return self
            def __exit__(self, *args): pass
            def read(self): return b'[]\n'
        with tempfile.TemporaryDirectory() as t, patch.object(acquire, 'ROOT', Path(t)):
            (Path(t)/'data').mkdir()
            (Path(t)/'data/sources.json').write_text('{}')
            run = acquire.Run('cdc')
            with patch.object(acquire, 'urlopen', return_value=Response()):
                self.assertEqual(run.fetch('test.json', Response.url, 'json'), [])
            a = run.manifest['assets'][0]
            self.assertEqual((Path(t)/a['path']).read_bytes(), b'[]\n')
            self.assertEqual(a['bytes'], 3)
            self.assertNotIn('fixtureSECRET', json.dumps(run.manifest))

    def test_exception_url_not_logged(self):
        with tempfile.TemporaryDirectory() as t, patch.object(acquire, 'ROOT', Path(t)):
            (Path(t)/'data').mkdir()
            (Path(t)/'data/sources.json').write_text('{}')
            run = acquire.Run('acs')
            with patch.object(acquire, 'urlopen', side_effect=ValueError('URL?key=fixtureSECRET')):
                with self.assertRaises(ValueError):
                    run.fetch('test.json', 'https://example.test?key=fixtureSECRET', 'json')
            self.assertNotIn('fixtureSECRET', json.dumps(run.manifest))

    def test_duplicate_and_missing_keys_are_reported(self):
        result = summary([{'id': '01', 'n': '0'}, {'id': '01', 'n': ''}, {'n': None}], ['id'])
        self.assertEqual(result['duplicate_key_excess'], 1)
        self.assertEqual(result['missing_key_records'], 1)
        self.assertEqual(result['columns']['n']['missing_or_blank'], 2)
        self.assertEqual(result['columns']['n']['numeric_min'], '0')

    def test_special_numeric_values_not_cleaned(self):
        result = summary([{'id': '01', 'estimate': '-666666666'}], ['id'])
        self.assertEqual(result['columns']['estimate']['negative_value_frequencies'], {'-666666666': 1})
        self.assertIsNone(numeric('NaN'))

    def test_truncated_dbf_rejected(self):
        with self.assertRaises((ValueError, IndexError)):
            dbf_attributes(bytes(40))

    def test_missing_measure_pairs_are_not_filled(self):
        rows = [{'locationid': tract, 'measureid': measure}
                for tract, measure in [('18001', 'A'), ('18001', 'B'), ('18003', 'A')]]
        self.assertEqual(quality('cdc', rows)['missing_tract_measure_pairs'],
                         [{'locationid': '18003', 'measureid': 'B'}])
        self.assertEqual(len(rows), 3)

    def test_irs_date_tokens_distinguish_blanks_zero_and_invalid(self):
        rows = [{'EIN': '000000001', 'CITY': 'X', 'RULING': ruling, 'TAX_PERIOD': tax}
                for ruling, tax in [('000000', ''), ('202613', '202612'), ('202601', '202600')]]
        checks = quality('irs', rows)['date_token_checks']
        self.assertEqual(checks['RULING'], {'blank': 0, 'zero_token': 1, 'other_invalid_yyyymm': 1})
        self.assertEqual(checks['TAX_PERIOD'], {'blank': 1, 'zero_token': 0, 'other_invalid_yyyymm': 1})


class PaginationTests(unittest.TestCase):
    def fake_run(self, rows, after_count=2):
        class Fake:
            spec = acquire.SOURCES['cdc']
            manifest = {}
            def fetch(self, name, *args):
                if 'metadata' in name:
                    return {'id': 'cwsq-ngmh', 'name': 'PLACES 2025',
                            'rowsUpdatedAt': 1, 'viewLastModified': 1}
                if name == 'count-before.json': return [{'n': '2'}]
                if name == 'count-after.json': return [{'n': str(after_count)}]
                return rows
        return Fake()

    def rows(self):
        return [{'stateabbr': 'IN', 'locationid': g, 'measureid': 'TEST',
                 'year': '2023', 'datavaluetypeid': 'CrdPrv'} for g in ('18001000100', '18001000200')]

    def test_reconciliation(self):
        run = self.fake_run(self.rows())
        acquire.cdc(run)
        self.assertEqual(run.manifest['reconciliation']['unique_records'], 2)

    def test_changing_source_rejected(self):
        with self.assertRaises(ValueError): acquire.cdc(self.fake_run(self.rows(), 3))

    def test_duplicate_page_rejected(self):
        row = self.rows()[0]
        with self.assertRaises(ValueError): acquire.cdc(self.fake_run([row, row]))

    def test_incomplete_page_rejected(self):
        with self.assertRaises(ValueError): acquire.cdc(self.fake_run(self.rows()[:1]))


if __name__ == '__main__':
    unittest.main()
