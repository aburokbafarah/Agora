"""Checksum-locked explicit SQL migrations on the recognized isolated local cluster."""
import hashlib,json
from pathlib import Path
from psycopg import sql
from common import connect,ROOT,DB

def migrate():
 with connect(database='postgres',autocommit=True) as c:
  for name in ('agora_owner','agora_loader','agora_reader','agora_backend'):
   if not c.execute('SELECT 1 FROM pg_roles WHERE rolname=%s',(name,)).fetchone():c.execute(sql.SQL('CREATE ROLE {} NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS').format(sql.Identifier(name)))
  if not c.execute('SELECT 1 FROM pg_database WHERE datname=%s',(DB,)).fetchone():
   c.execute(sql.SQL('CREATE DATABASE {} OWNER agora_owner').format(sql.Identifier(DB)))
 with connect() as c:
  c.execute("SELECT pg_advisory_xact_lock(hashtextextended('agora-stage3-migrations',0))")
  for name in ('agora_owner','agora_loader','agora_reader','agora_backend'):
   if not c.execute('SELECT 1 FROM pg_roles WHERE rolname=%s',(name,)).fetchone():c.execute(sql.SQL('CREATE ROLE {} NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS').format(sql.Identifier(name)))
  c.execute('SET LOCAL ROLE agora_owner')
  c.execute('CREATE SCHEMA IF NOT EXISTS agora_meta AUTHORIZATION agora_owner')
  c.execute('REVOKE ALL ON SCHEMA agora_meta FROM PUBLIC')
  c.execute('CREATE TABLE IF NOT EXISTS agora_meta.schema_migration(version text PRIMARY KEY,sha256 text NOT NULL,applied_at timestamptz NOT NULL DEFAULT clock_timestamp())')
  c.execute('CREATE TABLE IF NOT EXISTS agora_meta.import_release(projection_id text PRIMARY KEY,manifest_sha256 text NOT NULL UNIQUE,counts jsonb NOT NULL,published_at timestamptz NOT NULL DEFAULT clock_timestamp())')
 for path in sorted((ROOT/'db/migrations').glob('*.sql')):
  digest=hashlib.sha256(path.read_bytes()).hexdigest()
  with connect() as c:
   c.execute("SELECT pg_advisory_xact_lock(hashtextextended('agora-stage3-migrations',0))")
   c.execute('SET LOCAL ROLE agora_owner')
   previous=c.execute('SELECT sha256 FROM agora_meta.schema_migration WHERE version=%s',(path.name,)).fetchone()
   if previous:
    if previous[0]!=digest:raise ValueError('Applied migration checksum mismatch: '+path.name)
    print(path.name+': verified already applied');continue
   c.execute(path.read_text())
   c.execute('INSERT INTO agora_meta.schema_migration(version,sha256) VALUES(%s,%s)',(path.name,digest))
  print(path.name+': applied atomically')
if __name__=='__main__':migrate()
