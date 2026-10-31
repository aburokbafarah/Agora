"""Read-only local security inspection; developer/operator tooling, not runtime."""
import json,hashlib,zipfile
from pathlib import Path
from common import connect,ROOT
from psycopg.rows import dict_row
with connect() as c:
 c.execute('SET TRANSACTION READ ONLY');c.row_factory=dict_row
 role=c.execute("SELECT rolname,rolsuper,rolcreatedb,rolcreaterole,rolinherit,rolcanlogin,rolreplication,rolbypassrls,rolconnlimit FROM pg_roles WHERE rolname='agora_backend'").fetchone()
 memberships=c.execute("SELECT r.rolname AS member_of FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.roleid WHERE m.member='agora_backend'::regrole").fetchall()
 schema=c.execute("SELECT nspname,has_schema_privilege('agora_backend',oid,'CREATE') AS can_create,has_schema_privilege('agora_backend',oid,'USAGE') AS can_use FROM pg_namespace WHERE nspname IN('agora','agora_meta','public') ORDER BY nspname").fetchall()
 database=c.execute("SELECT has_database_privilege('agora_backend',current_database(),'CREATE') AS can_create,has_database_privilege('agora_backend',current_database(),'TEMP') AS can_temp").fetchone()
 functions=c.execute("""SELECT p.proname,pg_get_userbyid(p.proowner) AS owner,p.prosecdef AS security_definer,p.proconfig,
 has_function_privilege('agora_backend',p.oid,'EXECUTE') AS runtime_execute,
 EXISTS(SELECT FROM aclexplode(COALESCE(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee=0 AND a.privilege_type='EXECUTE') AS public_execute
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='agora' ORDER BY p.proname""").fetchall()
 defaults=c.execute("SELECT pg_get_userbyid(defaclrole) AS owner,defaclobjtype,defaclacl::text AS acl FROM pg_default_acl WHERE defaclnamespace='agora'::regnamespace").fetchall()
 table_permissions=c.execute("""SELECT relname,pg_get_userbyid(relowner) AS owner,has_table_privilege('agora_backend',c.oid,'SELECT') AS can_select,
 has_table_privilege('agora_backend',c.oid,'INSERT,UPDATE,DELETE,TRUNCATE') AS can_mutate
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN('agora','agora_meta') AND c.relkind IN('r','v') ORDER BY relname""").fetchall()
 ledger=c.execute('SELECT version,sha256 FROM agora_meta.schema_migration ORDER BY version').fetchall()
assert not memberships and not any(role[k] for k in ('rolsuper','rolcreatedb','rolcreaterole','rolinherit','rolreplication','rolbypassrls'))
assert not any(database.values()) and not any(r['can_create'] for r in schema)
assert not any(r['can_mutate'] for r in table_permissions)
assert not any(r['public_execute'] for r in functions)
assert all(r['owner']=='agora_owner' and 'search_path=pg_catalog, agora' in (r['proconfig'] or []) for r in functions if r['security_definer'])
with zipfile.ZipFile(ROOT/'docs/implementation/packages/agora-backend-review-v1.zip') as z:
 unchanged={p.name:hashlib.sha256(p.read_bytes()).hexdigest()==hashlib.sha256(z.read(str(p.relative_to(ROOT)))).hexdigest() for p in sorted((ROOT/'db/migrations').glob('*.sql')) if p.name<'0012'}
assert all(unchanged.values())
assert all(hashlib.sha256((ROOT/'db/migrations'/r['version']).read_bytes()).hexdigest()==r['sha256'] for r in ledger)
result={'role':role,'memberships':memberships,'schemas':schema,'database':database,'functions':functions,'default_privileges':defaults,'table_permissions':table_permissions,'old_applied_migrations_unchanged_from_backend_v1':unchanged,'all_live_migration_hashes_match_files':True,'scope':'Read-only actual local catalogs; no passwords/secret values selected; hosted Supabase not inspected'}
(ROOT/'docs/implementation/backend_security_inspection.json').write_text(json.dumps(result,indent=2,sort_keys=True)+'\n');print('Backend security inspection passed; no credentials selected or printed.')
