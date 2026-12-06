"""Isolated SQL execution adapter. No environment DB URLs or real data are read."""
import json
import os
from pathlib import Path
import subprocess
from datetime import date
from decimal import Decimal

ROOT=Path(__file__).resolve().parents[2]

class Cursor:
    def __init__(self,rows):self.rows=rows
    def fetchall(self):return self.rows
    def fetchone(self):return self.rows[0] if self.rows else None

class EmbeddedDatabase:
    def __init__(self):
        if not os.environ.get('AGORA_TEST_PGLITE_MODULE'):
            raise RuntimeError('Install test-only @electric-sql/pglite@0.3.14 and set AGORA_TEST_PGLITE_MODULE; no SQL test is silently skipped.')
        self.p=subprocess.Popen(['node',str(Path(__file__).with_name('sql_bridge.mjs'))],
            stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
        self.calls=[]
    def send(self,value):
        self.p.stdin.write(json.dumps(value,default=str)+'\n');self.p.stdin.flush()
        line=self.p.stdout.readline()
        if not line:raise RuntimeError('Embedded SQL process terminated')
        result=json.loads(line)
        if not result['ok']:raise RuntimeError(str(result))
        return result['rows']
    def script(self,sql):self.send({'script':sql})
    def execute(self,sql,params=()):
        self.calls.append((sql,params))
        index=iter(range(1,len(params)+1))
        import re
        sql=re.sub(r'%s',lambda m:'$'+str(next(index)),sql)
        rows=self.send({'sql':sql,'params':params})
        for row in rows:
            for k,v in row.items():
                if v is not None and k in ('start_date','end_date'):row[k]=date.fromisoformat(v[:10])
                elif v is not None and k=='peer_median' and not isinstance(v,str):row[k]=float(v)
                elif v is not None and k in ('value','minimum','median','peer_median','descriptive_peer_median','descriptive_gap','gap','midrank_percentile','maximum','population_sum','x','y','moe','ci_low','ci_high','confidence_level','x_ci_low','x_ci_high','y_ci_low','y_ci_high'):row[k]=Decimal(str(v))
                elif k in ('input_rows','reported_areas','expected_areas','duplicate_areas','usable_areas','usable_records','total_records','below','tied','interval_peers','clearly_lower_peers'):row[k]=int(v)
        return Cursor(rows)
    def close(self):
        self.p.stdin.close();self.p.wait(timeout=15);self.p.stdout.close()

SCHEMA="""
DROP SCHEMA IF EXISTS agora CASCADE;
CREATE SCHEMA agora;
CREATE TABLE agora.api_geography(geography_id text PRIMARY KEY,geo_type text,
 definition_vintage text,geoid text,parent_geography_id text);
CREATE TABLE agora.api_indicator(indicator_id text PRIMARY KEY,namespace text,code text,
 definition_url text,interpretation_limit text);
CREATE TABLE agora.api_observation(evidence_id text PRIMARY KEY,geography_id text,geoid text,
 parent_geography_id text,series_id text,indicator_id text,code text,label text,
 value numeric,quality_status text,censor_threshold numeric,unit text,universe text,
 period_id text,start_date date,end_date date,estimate_type text,version_id text,
 moe numeric,moe_status text,ci_low numeric,ci_high numeric,confidence_level numeric);
CREATE TABLE agora.api_issue(issue_id text PRIMARY KEY,title text,description text,
 created_at timestamptz,published_at timestamptz);
CREATE TABLE agora.api_issue_category(issue_id text,category_id text);
CREATE TABLE agora.api_issue_scope(issue_id text,geography_id text);
CREATE TABLE agora.api_citation(issue_id text,evidence_id text,rationale text);
CREATE TABLE agora.api_crash_record(evidence_id text PRIMARY KEY,county_geography_id text,
 occurred_on date,fatalities smallint);
CREATE FUNCTION agora.trace_fact(text) RETURNS TABLE(evidence_id text,source_url text)
 LANGUAGE SQL AS 'SELECT $1, ''https://example.invalid/synthetic-test-only''::text';
"""

def insert(db,table,**values):
    # Fixed internal test fixtures, not user input / production setup.
    cols=','.join(values)
    return db.execute(f'INSERT INTO agora.{table}({cols}) VALUES ({",".join(["%s"]*len(values))})',tuple(values.values()))

def observation(db,code,geoid,value,**changes):
    acs=code.startswith('B')
    record=dict(evidence_id=f'{code}:{geoid}',geography_id=f'geo:2020:{"tract" if len(geoid)==11 else "county"}:{geoid}',
        geoid=geoid,parent_geography_id='geo:2020:county:18001' if len(geoid)==11 else 'geo:2020:state:18',
        series_id=code,indicator_id=code,code=code,label=code,value=value,quality_status='exact',
        unit='persons' if code=='B01003_001' else ('USD_2024' if acs else 'percent'),
        universe='Residents' if code=='B01003_001' else ('Households' if acs else 'Adults aged 18 or older'),
        period_id='2020-2024' if acs else '2023',start_date='2020-01-01' if acs else '2023-01-01',
        end_date='2024-12-31' if acs else '2023-12-31',estimate_type='acs5_estimate' if acs else 'CrdPrv',
        version_id='acs-fixture' if acs else 'cdc-fixture',moe=10 if acs else None,
        moe_status='exact' if acs else 'not_provided',ci_low=None if acs or value is None else max(0,value-1),
        ci_high=None if acs or value is None else min(100,value+1),confidence_level='.90' if acs else '.95')
    record.update(changes)
    insert(db,'api_observation',**record)

def fixture(db):
    db.script(SCHEMA)
    for n in range(1,9):
        g=f'18{2*n-1:03}'
        insert(db,'api_geography',geography_id=f'geo:2020:county:{g}',geo_type='county',
            definition_vintage='2020',geoid=g,parent_geography_id='geo:2020:state:18')
    for n in range(1,7):
        g=f'18001{n:04}00'
        insert(db,'api_geography',geography_id=f'geo:2020:tract:{g}',geo_type='tract',
            definition_vintage='2020',geoid=g,parent_geography_id='geo:2020:county:18001')
    for code in ('HOUSINSECU','MHLTH','B01003_001','B19013_001'):
        insert(db,'api_indicator',indicator_id=code,namespace='ACS' if code.startswith('B') else 'CDC_PLACES',
            code=code,definition_url='https://example.invalid/fixture',interpretation_limit='Synthetic estimates only.')
    for n,value in enumerate((10,20,20,40,50),1):
        g=f'18{2*n-1:03}'
        observation(db,'HOUSINSECU',g,value)
        observation(db,'MHLTH',g,2*value)
    observation(db,'HOUSINSECU','18011',None,quality_status='suppressed')
    observation(db,'HOUSINSECU','18013',60)
    observation(db,'HOUSINSECU','18013',61,evidence_id='duplicate')
    for n,value in enumerate((100,200,300),1):observation(db,'B01003_001',f'18001{n:04}00',value)
    observation(db,'B19013_001','18001000100',50000)
    db.calls.clear()
