from dataclasses import dataclass
from pathlib import Path
import json,os,re,stat
from urllib.parse import urlsplit

@dataclass(frozen=True)
class Settings:
    db_config: Path|None=None
    supabase_url: str=''
    jwt_algorithm: str='ES256'
    origins: tuple[str,...]=('http://localhost:5173','http://127.0.0.1:5173')
    pool_size: int=2
    database_url: str=''
    @classmethod
    def environment(cls):
        return cls(Path(os.environ['AGORA_DB_CONFIG']) if os.environ.get('AGORA_DB_CONFIG') else None,
                   os.environ.get('SUPABASE_URL','').rstrip('/'),os.environ.get('SUPABASE_JWT_ALGORITHM','ES256'),
                   tuple(filter(None,os.environ.get('AGORA_CORS_ORIGINS','http://localhost:5173,http://127.0.0.1:5173').split(','))),
                   database_url=os.environ.get('AGORA_DATABASE_URL',''))
    def __post_init__(self):
        if self.jwt_algorithm not in ('ES256','RS256'):raise ValueError('Only reviewed asymmetric algorithms supported')
        if self.supabase_url:
            u=urlsplit(self.supabase_url)
            if u.scheme!='https' or not u.hostname or u.username or u.password or u.path not in ('','/') or u.query or u.fragment or u.port not in (None,443):raise ValueError('Configure a trusted HTTPS Supabase origin')
        for origin in self.origins:
            u=urlsplit(origin)
            if origin=='*' or not u.hostname or u.scheme not in ('http','https') or u.path or u.username or u.password:raise ValueError('Explicit CORS origins required')
        if not 1<=self.pool_size<=4:raise ValueError('Pool must be bounded 1..4')
        if self.database_url:
            # Hosted target: Supabase session pooler (DISCARD ALL needs session mode) as agora_backend only.
            if self.db_config:raise ValueError('Configure either the local or the hosted runtime target, not both')
            u=urlsplit(self.database_url)
            if u.scheme not in ('postgresql','postgres') or not (u.hostname or '').endswith('.pooler.supabase.com') or u.port!=5432 or u.path!='/postgres' or u.query or u.fragment:raise ValueError('Supabase session pooler URL required')
            if not re.fullmatch(r'agora_backend\.[a-z0-9]{20}',u.username or '') or not u.password:raise ValueError('Hosted runtime must log in as agora_backend')
    def connection(self):
        if not self.db_config:raise RuntimeError('Runtime DB configuration absent')
        p=self.db_config
        if p.is_symlink() or stat.S_IMODE(p.stat().st_mode)!=0o600 or p.stat().st_uid!=os.getuid():raise RuntimeError('Private owned runtime config required')
        c=json.loads(p.read_text())
        if set(c)!={'host','port','dbname','user','password'} or c['host']!='127.0.0.1' or c['port']!=55437 or c['dbname']!='agora_stage3_dev' or c['user']!='agora_backend' or not c['password']:raise RuntimeError('Only isolated local runtime target enabled')
        return c
