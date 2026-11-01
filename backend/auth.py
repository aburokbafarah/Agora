"""Supabase asymmetric JWT verification. No decoding-only or test bypass path."""
import json,re,time,threading,uuid
import httpx,jwt

class AuthError(Exception):
    def __init__(self,unavailable=False):self.unavailable=unavailable
class TokenVerifier:
    def __init__(self,settings,client=None,*,clock=time.monotonic):
        self.origin=settings.supabase_url;self.algorithm=settings.jwt_algorithm
        self.client=client or httpx.Client(timeout=3,follow_redirects=False,trust_env=False)
        self.clock=clock;self.keys={};self.expires=0;self.last_attempt=float('-inf')
        self.retry_at=0;self.failures=0;self.lock=threading.Lock()
    def _refresh(self):
        self.last_attempt=self.clock()
        try:
            # URL is derived ONLY from trusted server configuration, never token headers.
            with self.client.stream('GET',self.origin+'/auth/v1/.well-known/jwks.json') as r:
                if r.status_code!=200:raise ValueError('JWKS unavailable')
                body=b''
                for chunk in r.iter_bytes():
                    body+=chunk
                    if len(body)>65536:raise ValueError('JWKS too large')
            raw=json.loads(body)['keys']
            if not isinstance(raw,list) or not 1<=len(raw)<=10:raise ValueError('Invalid key set')
            keys={};seen=set()
            for k in raw:
                kid=k.get('kid','')
                if not re.fullmatch(r'[A-Za-z0-9_-]{1,128}',kid) or kid in seen:raise ValueError('Invalid/duplicate kid')
                seen.add(kid)
                if k.get('use','sig')!='sig' or k.get('alg')!=self.algorithm:continue
                if k.get('key_ops',['verify'])!=['verify']:raise ValueError('Invalid key operations')
                if self.algorithm=='ES256' and (k.get('kty')!='EC' or k.get('crv')!='P-256'):raise ValueError('Invalid EC key')
                if self.algorithm=='RS256' and k.get('kty')!='RSA':raise ValueError('Invalid RSA key')
                key=jwt.PyJWK.from_dict(k,algorithm=self.algorithm).key
                if self.algorithm=='RS256' and key.key_size<2048:raise ValueError('Weak RSA key')
                keys[kid]=key
            if not keys:raise ValueError('No permitted keys')
            self.keys=keys;self.expires=self.clock()+60
            self.failures=0;self.retry_at=self.clock()+5
        except Exception:
            # Do not extend cache expiry on failure. One flight under self.lock;
            # all waiters recheck this shared gate instead of refetching.
            self.failures=min(self.failures+1,5)
            self.retry_at=self.clock()+min(5*(2**(self.failures-1)),60)
            raise AuthError(unavailable=True) from None
    def verify(self,token):
        if not self.origin:raise AuthError(unavailable=True)
        if not token or len(token)>8192:raise AuthError()
        try:
            header=jwt.get_unverified_header(token)
            if header.get('alg')!=self.algorithm or header.get('typ','JWT')!='JWT' or any(k in header for k in ('jku','x5u','jwk','crit')):raise ValueError()
            kid=header.get('kid','')
            if not isinstance(kid,str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,128}',kid):raise ValueError()
            with self.lock:
                now=self.clock()
                if now>=self.expires or kid not in self.keys:
                    if now<self.retry_at:
                        if now>=self.expires or self.failures:raise AuthError(unavailable=True)
                    else:self._refresh()
                # Missing keys never fall back; expired keys are never served.
                if self.clock()>=self.expires:raise AuthError(unavailable=True)
                key=self.keys.get(kid)
            if key is None:raise ValueError()
            claims=jwt.decode(token,key,algorithms=[self.algorithm],issuer=self.origin+'/auth/v1',audience='authenticated',
                options={'require':['exp','iat','sub','iss','aud'],'strict_aud':True},leeway=0)
            if any(type(claims.get(k)) is not int for k in ('exp','iat')):raise ValueError()
            if claims.get('role')!='authenticated' or claims.get('is_anonymous') is True:raise ValueError()
            return uuid.UUID(claims['sub'])
        except AuthError:raise
        except Exception:raise AuthError() from None
