"""Operator-only: provision the dedicated local DB login; never import in runtime."""
import json,os,secrets,stat
from pathlib import Path
from psycopg import sql
from common import ROOT,DB,PORT,connect
p=ROOT/'.local/backend-runtime.json'
if p.exists():
 if stat.S_IMODE(p.stat().st_mode)!=0o600:raise RuntimeError('Runtime config requires mode 0600')
 config=json.loads(p.read_text())
 if config.get('user')!='agora_backend' or config.get('dbname')!=DB or config.get('host')!='127.0.0.1' or config.get('port')!=PORT:raise RuntimeError('Unrecognized existing runtime target')
else:
 config={'host':'127.0.0.1','port':PORT,'dbname':DB,'user':'agora_backend','password':secrets.token_urlsafe(48)}
 fd=os.open(p,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
 with os.fdopen(fd,'w') as f:json.dump(config,f,indent=2);f.write('\n')
with connect() as c:
 flags=c.execute("SELECT rolsuper,rolcreatedb,rolcreaterole,rolbypassrls FROM pg_roles WHERE rolname='agora_backend'").fetchone()
 if flags is None or any(flags):raise RuntimeError('Runtime role missing or privileged')
 if c.execute("SELECT EXISTS(SELECT FROM pg_auth_members WHERE member='agora_backend'::regrole)").fetchone()[0]:raise RuntimeError('Runtime role must have no memberships')
 c.execute(sql.SQL('ALTER ROLE agora_backend LOGIN NOINHERIT CONNECTION LIMIT 6 PASSWORD {}').format(sql.Literal(config['password'])))
 c.execute("ALTER ROLE agora_backend SET statement_timeout='2000ms'")
 c.execute("ALTER ROLE agora_backend SET lock_timeout='1000ms'")
 c.execute("ALTER ROLE agora_backend SET idle_in_transaction_session_timeout='5000ms'")
 c.execute("ALTER ROLE agora_backend SET search_path='pg_catalog'")
print('Dedicated runtime login configured; credential file remains private/ignored; no credential values printed.')
