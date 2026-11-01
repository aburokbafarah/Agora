"""Virtual-clock JWT/JWKS contracts: no sleeps, real signatures, mocked transport."""
import sys,json,time,uuid,unittest,threading
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT))
import jwt,httpx
from cryptography.hazmat.primitives.asymmetric import ec
from backend.auth import TokenVerifier,AuthError
from backend.config import Settings
from support import FakeClock

class JwksRetryTests(unittest.TestCase):
 def setUp(self):
  self.clock=FakeClock();self.settings=Settings(supabase_url='https://fixture-agora.supabase.co')
  self.key=ec.generate_private_key(ec.SECP256R1());self.key2=ec.generate_private_key(ec.SECP256R1())
  self.keys=[self.public(self.key,'one')];self.status=200;self.calls=[];self.hook=None
  def transport(request):
   self.calls.append(str(request.url))
   if self.hook:self.hook()
   return httpx.Response(self.status,json={'keys':self.keys})
  self.client=httpx.Client(transport=httpx.MockTransport(transport),follow_redirects=False)
  self.v=TokenVerifier(self.settings,self.client,clock=self.clock)
 def tearDown(self):self.client.close()
 def public(self,key,kid):
  d=json.loads(jwt.algorithms.ECAlgorithm.to_jwk(key.public_key()));d.update(kid=kid,alg='ES256',use='sig');return d
 def token(self,key=None,kid='one'):
  return jwt.encode({'iss':self.settings.supabase_url+'/auth/v1','aud':'authenticated','exp':int(time.time())+300,'iat':int(time.time())-1,'sub':'00000000-0000-4000-8000-000000000001','role':'authenticated'},key or self.key,algorithm='ES256',headers={'kid':kid})
 def unavailable(self,token=None):
  with self.assertRaises(AuthError) as e:self.v.verify(token or self.token())
  self.assertTrue(e.exception.unavailable)
 def test_initial_failures_are_globally_throttled_and_backoff_is_capped(self):
  self.status=503;self.unavailable();self.assertEqual(len(self.calls),1)
  for n in range(100):self.unavailable()
  self.assertEqual(len(self.calls),1)
  for expected_delay in (5,10,20,40,60,60):
   self.assertEqual(self.v.retry_at-self.clock(),expected_delay)
   self.clock.advance(expected_delay-0.5);self.unavailable();before=len(self.calls)
   self.clock.advance(0.5);self.unavailable();self.assertEqual(len(self.calls),before+1)
 def test_expired_keys_never_served_during_failure_or_recovery_before_backoff(self):
  self.v.verify(self.token());self.clock.advance(60);self.status=503
  self.unavailable();self.assertEqual(len(self.calls),2)
  for n in range(30):self.unavailable()
  self.assertEqual(len(self.calls),2)
  self.status=200;self.clock.advance(4.5);self.unavailable();self.assertEqual(len(self.calls),2)
  self.clock.advance(.5);self.assertIsInstance(self.v.verify(self.token()),uuid.UUID)
  self.assertEqual(len(self.calls),3);self.assertEqual(self.v.failures,0)
 def test_unknown_kid_refresh_and_successful_rotation_are_rate_limited(self):
  self.v.verify(self.token());rotated=self.token(self.key2,'two');self.keys=[self.public(self.key2,'two')]
  for n in range(20):
   with self.assertRaises(AuthError) as e:self.v.verify(rotated)
   self.assertFalse(e.exception.unavailable)
  self.assertEqual(len(self.calls),1)
  self.clock.advance(5);self.v.verify(rotated);self.assertEqual(len(self.calls),2)
  with self.assertRaises(AuthError):self.v.verify(self.token())
  self.assertEqual(len(self.calls),2)
  self.assertTrue(all(u==self.settings.supabase_url+'/auth/v1/.well-known/jwks.json' for u in self.calls))
 def test_failed_unknown_kid_refresh_cannot_storm_upstream(self):
  self.v.verify(self.token());self.clock.advance(5);self.status=503;unknown=self.token(self.key2,'two')
  self.unavailable(unknown)
  for n in range(40):self.unavailable(unknown)
  self.assertEqual(len(self.calls),2)
  # Existing UNEXPIRED authority is still usable; expiry is never extended.
  self.v.verify(self.token());self.assertEqual(self.v.expires,1060)
  self.keys=[self.public(self.key2,'two')];self.status=200;self.clock.advance(5)
  self.v.verify(unknown);self.assertEqual(len(self.calls),3)
 def single_flight(self,status):
  self.v.verify(self.token());self.clock.advance(60);self.status=status
  entered=threading.Event();release=threading.Event();ready=threading.Barrier(8)
  def hook():
   entered.set()
   if not release.wait(5):raise AssertionError('Test gate timed out')
  self.hook=hook
  def verify(wait=False):
   if wait:ready.wait(timeout=5)
   try:self.v.verify(self.token());return 'valid'
   except AuthError as e:return 'unavailable' if e.unavailable else 'invalid'
  with ThreadPoolExecutor(max_workers=8) as pool:
   first=pool.submit(verify)
   try:
    self.assertTrue(entered.wait(5))
    rest=[pool.submit(verify,True) for _ in range(7)]
    ready.wait(timeout=5)
   finally:release.set()
   outcomes=[first.result(timeout=5)]+[r.result(timeout=5) for r in rest]
  self.assertEqual(len(self.calls),2)
  self.assertEqual(outcomes,['valid' if status==200 else 'unavailable']*8)
 def test_concurrent_expired_success_is_single_flight(self):self.single_flight(200)
 def test_concurrent_expired_failure_is_single_flight(self):self.single_flight(503)
