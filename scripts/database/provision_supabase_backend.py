"""Operator-only: apply db/hosting/supabase_access.sql to the hosted Supabase
database and give agora_backend a fresh random password. Reads the operator
SUPABASE_SESSION_POOLER_URL from .env and writes AGORA_DATABASE_URL (the
restricted runtime login) back to .env. Rerunning rotates the password.
Never import in runtime; no credential values are printed."""
import os,re,secrets
from pathlib import Path
from urllib.parse import urlsplit
import psycopg
from psycopg import sql
ROOT=Path(__file__).resolve().parents[2];ENV=ROOT/'.env'
lines=ENV.read_text().splitlines()
values=dict(l.split('=',1) for l in lines if re.match(r'^[A-Z_]+=',l))
operator=values.get('SUPABASE_SESSION_POOLER_URL') or ''
u=urlsplit(operator)
if u.scheme not in ('postgresql','postgres') or not u.hostname or not u.hostname.endswith('.pooler.supabase.com') or u.port!=5432 or u.path!='/postgres':raise RuntimeError('Session pooler URL required in .env')
user,_,ref=(u.username or '').partition('.')
if user!='postgres' or not re.fullmatch(r'[a-z0-9]{20}',ref):raise RuntimeError('Operator login postgres.<project-ref> required')
password=secrets.token_urlsafe(48)  # URL-safe alphabet: no percent-encoding needed
with psycopg.connect(operator,sslmode='require',connect_timeout=10) as c:
 c.execute((ROOT/'db/hosting/supabase_access.sql').read_text())
 flags=c.execute("SELECT rolsuper,rolcreatedb,rolcreaterole,rolbypassrls,rolreplication FROM pg_roles WHERE rolname='agora_backend'").fetchone()
 if flags is None or any(flags):raise RuntimeError('Runtime role missing or privileged')
 if c.execute("SELECT EXISTS(SELECT FROM pg_auth_members WHERE member='agora_backend'::regrole)").fetchone()[0]:raise RuntimeError('Runtime role must have no memberships')
 c.execute(sql.SQL('ALTER ROLE agora_backend LOGIN NOINHERIT CONNECTION LIMIT 12 PASSWORD {}').format(sql.Literal(password)))
 # Role defaults replace the startup options the local runtime passes, which poolers may not forward.
 c.execute("ALTER ROLE agora_backend SET statement_timeout='2000ms'")
 c.execute("ALTER ROLE agora_backend SET lock_timeout='1000ms'")
 c.execute("ALTER ROLE agora_backend SET idle_in_transaction_session_timeout='5000ms'")
 c.execute("ALTER ROLE agora_backend SET search_path='pg_catalog'")
 c.execute("ALTER ROLE agora_backend SET timezone='UTC'")
runtime=f'postgresql://agora_backend.{ref}:{password}@{u.hostname}:5432/postgres'
lines=[l for l in lines if not l.startswith('AGORA_DATABASE_URL=')]+['AGORA_DATABASE_URL='+runtime]
tmp=ENV.with_name('.env.tmp');fd=os.open(tmp,os.O_WRONLY|os.O_CREAT|os.O_TRUNC,0o600)
with os.fdopen(fd,'w') as f:f.write('\n'.join(lines)+'\n')
os.replace(tmp,ENV)
print('Hosted access applied; agora_backend login configured; AGORA_DATABASE_URL written to .env; no credential values printed.')
