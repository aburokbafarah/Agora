"""DEVELOPER-ONLY bootstrap connection; never import this module in backend runtime.

Fixed local-only connection contract; never accepts a URL, env DSN or remote host."""
import getpass,json,os
from pathlib import Path
from datetime import date,datetime,timezone
from decimal import Decimal
import psycopg
from psycopg import sql
ROOT=Path(__file__).resolve().parents[2];BASE=ROOT/'.local/postgres-stage3';DATA=BASE/'data';SOCKET=BASE/'socket';PORT=55437;DB='agora_stage3_dev'
PHYSICAL={'user':'app_user'}
def connect(*,database=DB,autocommit=False):
 if database not in (DB,'postgres'):raise ValueError('Only dedicated local database names allowed')
 marker=json.loads((BASE/'AGORA_TARGET.json').read_text())
 if marker['database']!=DB or marker['data_directory']!=str(DATA) or marker['port']!=PORT:raise ValueError('Invalid local target marker')
 # Do not inherit PGHOSTADDR/PGSERVICE/PGOPTIONS or other remote/default libpq settings.
 saved={k:v for k,v in os.environ.items() if k.startswith('PG')}
 for k in saved:os.environ.pop(k,None)
 try:
  conn=psycopg.connect(passfile=str(BASE/'no-passwords'),sslmode='disable',gssencmode='disable',host=str(SOCKET),port=PORT,dbname=database,user=getpass.getuser(),connect_timeout=5,autocommit=autocommit,options='-c timezone=UTC -c search_path=pg_catalog -c application_name=agora_stage3_local')
 finally:os.environ.update(saved)
 row=conn.execute('SELECT current_database(),current_setting(\'data_directory\'),inet_server_addr()').fetchone()
 if row!=(database,str(DATA),None):conn.close();raise ValueError('Connected target is not the dedicated Unix-socket cluster')
 if not autocommit:conn.commit()
 return conn
NUMBERS={'value','censor_threshold','moe','ci_low','ci_high','confidence_level','internal_latitude','internal_longitude','latitude','longitude'}
DATES={'start_date','end_date','occurred_on'}
TIMES={'captured_at','joined_on','created_at','published_at','reviewed_at','linked_at','valid_from','valid_until'}
def typed(key,value):
 if value is None:return None
 if key in NUMBERS:return Decimal(str(value))
 if key in DATES:return date.fromisoformat(value)
 if key in TIMES:return datetime.fromisoformat(value).astimezone(timezone.utc)
 if key=='geometry_wkb_hex':return bytes.fromhex(value)
 return value
def normalized(value):
 if isinstance(value,Decimal):return str(value.normalize()) if value else '0'
 if isinstance(value,(date,datetime)):return value.isoformat()
 if isinstance(value,(bytes,memoryview)):return bytes(value).hex()
 return str(value) if not isinstance(value,(str,int,float,bool,type(None))) else value
