"""Bounded runtime TCP-login pool; no bootstrap imports, SET ROLE or fallback."""
from contextlib import contextmanager
from queue import Queue,Empty
import psycopg
from psycopg.rows import dict_row

class Database:
    def __init__(self,settings):
        self.settings=settings;self.slots=Queue(settings.pool_size)
        for _ in range(settings.pool_size):self.slots.put(None)
    def _connect(self):
        config=self.settings.connection()
        # DISCARD ALL removes server-side prepared statements; disable the client
        # auto-prepare cache so reused sessions cannot reference deallocated names.
        c=psycopg.connect(**config,prepare_threshold=None,hostaddr='127.0.0.1',sslmode='disable',gssencmode='disable',
            passfile='/nonexistent/agora-no-passfile',connect_timeout=3,row_factory=dict_row,
            application_name='agora_backend',options='-c timezone=UTC -c search_path=pg_catalog -c statement_timeout=2000 -c lock_timeout=1000')
        with c.transaction():
            r=c.execute('SELECT session_user,current_user,current_database(),inet_server_addr()::text AS address').fetchone()
            if r!={'session_user':'agora_backend','current_user':'agora_backend','current_database':'agora_stage3_dev','address':'127.0.0.1/32'}:
                # inet text may omit the /32 suffix on server versions.
                if r!={'session_user':'agora_backend','current_user':'agora_backend','current_database':'agora_stage3_dev','address':'127.0.0.1'}:c.close();raise RuntimeError('Unexpected runtime identity/target')
        return c
    @contextmanager
    def transaction(self,subject=None):
        try:c=self.slots.get(timeout=2)
        except Empty:raise RuntimeError('Runtime connection pool busy') from None
        try:
            if c is None or c.closed:c=self._connect()
            with c.transaction():
                c.execute("SELECT set_config('agora.auth_subject',%s,true)",(str(subject) if subject else '',))
                yield c
            # Commit happens only if SQL AND route logic succeeded.
        finally:
            if c is not None:
                try:
                    c.rollback();c.autocommit=True;c.execute('DISCARD ALL');c.autocommit=False
                except Exception:c.close();c=None
            self.slots.put(c)
    def close(self):
        while not self.slots.empty():
            c=self.slots.get_nowait()
            if c is not None:c.close()
