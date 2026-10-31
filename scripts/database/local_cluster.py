"""Manage only Agora's explicitly approved private local cluster. No remote DSNs."""
import argparse,getpass,json,os,shlex,socket,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];BASE=ROOT/'.local/postgres-stage3';DATA=BASE/'data';SOCKET=BASE/'socket';PORT=55437;DB='agora_stage3_dev';BIN=Path('/opt/homebrew/opt/postgresql@18/bin')
def run(args,**kwargs):return subprocess.run([str(a) for a in args],check=True,**kwargs)
def start():
 if not (BIN/'postgres').exists():raise RuntimeError('PostgreSQL installation required; obtain permission first')
 if BASE.exists() and not (BASE/'AGORA_TARGET.json').exists():raise RuntimeError('Unrecognized existing directory; refusing to alter')
 BASE.mkdir(mode=0o700,parents=True,exist_ok=True)
 marker={'database':DB,'port':PORT,'data_directory':str(DATA),'socket_directory':str(SOCKET),'purpose':'isolated Agora local foundation; no remote target'}
 file=BASE/'AGORA_TARGET.json'
 if file.exists() and json.loads(file.read_text())!=marker:raise RuntimeError('Target marker mismatch')
 if not file.exists():file.write_text(json.dumps(marker,indent=2)+'\n');file.chmod(0o600)
 SOCKET.mkdir(mode=0o700,exist_ok=True)
 if (DATA/'PG_VERSION').exists():
  status=subprocess.run([str(BIN/'pg_ctl'),'-D',str(DATA),'status'],capture_output=True)
  if status.returncode==0:print('Dedicated Agora cluster already running');return
 probe=socket.socket();probe.settimeout(.2)
 try:
  if probe.connect_ex(('127.0.0.1',PORT))==0:raise RuntimeError('Chosen port is already used; refusing to touch any service')
 finally:probe.close()
 if not DATA.exists():
  run([BIN/'initdb','-D',DATA,'--no-locale','-E','UTF8','--auth-local=trust','--auth-host=scram-sha-256','-U',getpass.getuser()])
 elif not (DATA/'PG_VERSION').exists():raise RuntimeError('Unrecognized data directory')
 log=BASE/'server.log';log.touch(mode=0o600,exist_ok=True)
 options=shlex.join(['-c','listen_addresses=127.0.0.1','-c',f'port={PORT}','-c',f'unix_socket_directories={SOCKET}','-c','unix_socket_permissions=0700','-c','timezone=UTC','-c','max_connections=20','-c','shared_buffers=64MB','-c','log_min_error_statement=panic'])
 run([BIN/'pg_ctl','-D',DATA,'-l',log,'-o',options,'-w','-t','30','start'])
 print('Isolated cluster ready; TCP SCRAM has no configured password; developer tools use the owner-only Unix socket.')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['start','status','stop']);a=p.parse_args()
 if a.action=='start':start()
 else:
  if not (BASE/'AGORA_TARGET.json').exists():raise RuntimeError('No recognized isolated target')
  if a.action=='status':run([BIN/'pg_ctl','-D',DATA,'status'])
  else:run([BIN/'pg_ctl','-D',DATA,'-m','fast','-w','stop'])
