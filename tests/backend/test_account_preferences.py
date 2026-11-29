"""Signed test sessions against the existing disposable PostgreSQL integration database."""
from contextlib import contextmanager
import json
import time
import unittest
import uuid

import httpx
import jwt
from psycopg.errors import InsufficientPrivilege
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

from backend.app import create_app
from backend.auth import TokenVerifier
from backend.config import Settings
from scripts.testing.final_demo_local import connection


class AccountPreferences(unittest.TestCase):
    def test_two_accounts_preferences_ranking_comparison_and_retirement(self):
        settings = Settings(supabase_url='https://fixture-agora.supabase.co')
        key = ec.generate_private_key(ec.SECP256R1())
        public = json.loads(jwt.algorithms.ECAlgorithm.to_jwk(key.public_key()))
        public.update(kid='preferences-test', alg='ES256', use='sig')
        jwks = httpx.Client(transport=httpx.MockTransport(lambda request: httpx.Response(200, json={'keys': [public]})))
        subject_a, subject_b = uuid.uuid4(), uuid.uuid4()
        account_a = {'area': '18141000100', 'topics': ['housing', 'road_safety']}
        account_b = {'area': '18141000200', 'topics': ['health']}
        blank = {'area': None, 'topics': []}

        def auth(subject):
            now = int(time.time())
            claims = {'iss': settings.supabase_url + '/auth/v1', 'aud': 'authenticated', 'sub': str(subject),
                      'iat': now, 'exp': now + 300, 'role': 'authenticated'}
            token = jwt.encode(claims, key, algorithm='ES256', headers={'kid': public['kid']})
            return {'Authorization': 'Bearer ' + token}

        con = connection()
        self.addCleanup(con.close)
        con.execute('SELECT 1')  # Hold an outer transaction; all test identities are temporary.
        self.addCleanup(con.rollback)

        class RestrictedDatabase:
            @contextmanager
            def transaction(self, subject=None):
                with con.transaction():
                    con.execute('SET LOCAL ROLE agora_backend')
                    con.execute("SELECT set_config('agora.auth_subject', %s, true)", (str(subject or ''),))
                    yield con
                    con.execute('RESET ROLE')

            def close(self):
                pass

        base = '/api/v1/me'
        headers_a, headers_b = auth(subject_a), auth(subject_b)
        with TestClient(create_app(settings, RestrictedDatabase(), TokenVerifier(settings, jwks))) as client:
            self.assertEqual(client.get(base + '/preferences').status_code, 401)
            self.assertEqual(client.get(base + '/preferences', headers={'Authorization': 'Bearer invalid'}).status_code, 401)
            self.assertEqual(client.get(base + '/preferences', headers=headers_a).status_code, 403)
            for subject, headers in [(subject_a, headers_a), (subject_b, headers_b)]:
                profile = client.put(base, headers=headers, json={'username': 'prefs_' + subject.hex[:16], 'display_name': 'Local test profile'})
                self.assertEqual(profile.status_code, 200, profile.text)
                self.assertEqual(client.get(base + '/preferences', headers=headers).json(), blank)
            saved = client.put(base + '/preferences', headers=headers_a, json=account_a)
            self.assertEqual(saved.status_code, 200, saved.text)
            self.assertEqual(saved.json(), account_a)
            self.assertEqual(saved.headers['Cache-Control'], 'no-store')
            self.assertEqual(client.get(base + '/preferences', headers=headers_b).json(), blank)
            self.assertEqual(client.put(base + '/preferences', headers=headers_b, json=account_b).json(), account_b)
            self.assertEqual(client.get(base + '/preferences', headers=headers_a).json(), account_a)

            for invalid in ({'area': '18999', 'topics': []}, {'area': None, 'topics': ['housing', 'housing']},
                            {'area': None, 'topics': ['medical_history']}, {**account_a, 'user_id': str(subject_b)}):
                self.assertEqual(client.put(base + '/preferences', headers=headers_a, json=invalid).status_code, 422)
            ranked_a = client.get(base + '/recommendations', headers=headers_a).json()['items']
            ranked_b = client.get(base + '/recommendations', headers=headers_b).json()['items']
            self.assertIn('housing', ranked_a[0]['title'].lower())
            self.assertIn('health', ranked_b[0]['title'].lower())
            self.assertEqual(ranked_a[0]['score'], 11)

            a = client.get(base + '/comparison', headers=headers_a).json()['result']
            b = client.get(base + '/comparison?scenario=18141000200', headers=headers_a).json()['result']
            self.assertEqual((a['value'], b['value']), ('24.7', '20.7'))
            self.assertAlmostEqual(float(a['midrank_percentile']), 83.5366, places=4)
            self.assertEqual(a['peer_median'], b['peer_median'])
            self.assertEqual(client.get(base + '/preferences', headers=headers_a).json(), account_a)
            self.assertEqual(client.get(base + '/road-safety', headers=headers_a).status_code, 200)
            self.assertEqual(client.get(base + '/insights').status_code, 401)
            insight_a, road = client.get(base + '/insights', headers=headers_a).json()['items']
            self.assertEqual(insight_a['topic'], 'housing')
            self.assertEqual(road['topic'], 'road_safety')
            self.assertNotIn('score', road)
            self.assertEqual(insight_a['comparison_count'], 82)
            self.assertEqual(insight_a['interval_peers'], 81)
            self.assertEqual(insight_a['median_gap'], round(insight_a['value'] - insight_a['median'], 1))
            self.assertLessEqual(insight_a['area_rank_first'], insight_a['area_rank_last'])
            self.assertLessEqual(insight_a['area_rank_last'], insight_a['comparison_count'])
            self.assertEqual(insight_a['score'], round(.7 * insight_a['percentile'] + 30 * insight_a['clearly_lower_peers'] / 81, 1))
            insight_b, = client.get(base + '/insights', headers=headers_b).json()['items']
            self.assertEqual(insight_b['topic'], 'health')
            preview = client.get('/api/v1/insights?area=18141000100&topic=housing&topic=road_safety')
            self.assertEqual(preview.status_code, 200)
            self.assertEqual(preview.json()['items'], [insight_a, road])

            # Editing A must recompute the score for its new area and leave B unchanged.
            edited_a = {'area': '18141000200', 'topics': ['housing', 'health']}
            self.assertEqual(client.put(base + '/preferences', headers=headers_a, json=edited_a).json(), edited_a)
            self.assertEqual(client.get(base + '/preferences', headers=headers_a).json(), edited_a)
            edited_items = client.get(base + '/insights', headers=headers_a).json()['items']
            self.assertEqual([(item['topic'], item['score']) for item in edited_items],
                             [('housing', 73.5), ('health', 51.5)])
            self.assertEqual(client.get(base + '/preferences', headers=headers_b).json(), account_b)
            self.assertEqual(client.get(base + '/insights', headers=headers_b).json()['items'], [insight_b])


            with self.assertRaises(InsufficientPrivilege) as denied:
                with RestrictedDatabase().transaction(subject_a):
                    con.execute('SELECT * FROM agora.personalization_preference')
            self.assertEqual(denied.exception.sqlstate, '42501')
            con.execute("UPDATE agora.app_user SET account_state='closing' WHERE auth_subject=%s", (subject_a,))
            self.assertEqual(client.get(base + '/preferences', headers=headers_a).status_code, 403)
            self.assertFalse(con.execute('SELECT EXISTS(SELECT FROM agora.personalization_preference p JOIN agora.app_user u USING(user_id) WHERE u.auth_subject=%s) AS present', (subject_a,)).fetchone()['present'])
            self.assertEqual(client.put(base + '/preferences', headers=headers_b, json=blank).json(), blank)
            self.assertEqual(client.get(base + '/preferences', headers=headers_b).json(), blank)


if __name__ == '__main__':
    unittest.main(verbosity=2)
