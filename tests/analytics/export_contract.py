"""Generate test-only HTTP contracts from the engine's real SQL/API responses.

Only the synthetic in-memory fixture is used. No configured DB or live URL.
The two-period example tests future logic, not approved current ACS imports.
"""
import argparse
import json
from pathlib import Path
import sys
from types import SimpleNamespace
from fastapi.testclient import TestClient
from backend.app import create_app
from backend.config import Settings
from support import EmbeddedDatabase,fixture,observation
from test_api import SqlFacade

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,help='Optional JSON contract output; otherwise stdout.')
    args=parser.parse_args()
    db=EmbeddedDatabase()
    try:
        fixture(db)
        verifier=SimpleNamespace(client=SimpleNamespace(close=lambda:None))
        with TestClient(create_app(Settings(),SqlFacade(db),verifier)) as client:
            def post(path,question,area=None):
                body={'question':question}
                if area is not None:body['area']=area
                r=client.post('/api/v1/analytics/'+path,json=body)
                if r.status_code!=200:raise RuntimeError('Contract request failed: '+str(r.status_code))
                return r.json()
            examples={
                'summary':'Summarize housing across Indiana counties',
                'ranking':'Top 2 Indiana counties by housing',
                'comparison':'Compare housing in Adams County',
                'total':'Total population across tracts in Adams County',
                'correlation':'Correlate housing and mental health across Indiana counties',
            }
            analyses={kind:post('query',q) for kind,q in examples.items()}
            analyses['unavailable']=post('query','Show the trend in income in tract 18001000100')
            analyses['clarification']=post('query','Top 5 Indiana counties by health insurance')
            observation(db,'B19013_001','18001000100',40000,evidence_id='previous-income',series_id='previous-income',
                period_id='previous',start_date='2010-01-01',end_date='2014-12-31',version_id='previous-fixture')
            analyses['trend']=post('query','Show the trend in income in tract 18001000100')
            capabilities=client.get('/api/v1/analytics/capabilities')
            if capabilities.status_code!=200:raise RuntimeError('Capabilities unavailable')
            payload={
                'fixture_only':True,
                'note':'Synthetic in-memory HTTP/SQL contracts; two-period trend is hypothetical future input, not current approved data.',
                'capabilities':capabilities.json(),
                'interpretations':{
                    'ready':post('interpret',examples['summary']),
                    'clarification':post('interpret','Top 5 Indiana counties by health insurance'),
                },
                'analyses':analyses,
            }
        rendered=json.dumps(payload,indent=2)+'\n'
        if args.output:
            args.output.parent.mkdir(parents=True,exist_ok=True)
            if args.output.exists():raise RuntimeError('Refusing to overwrite previous test evidence')
            args.output.write_text(rendered)
            print('Synthetic HTTP contract saved:',args.output)
        else:sys.stdout.write(rendered)
    finally:db.close()

if __name__=='__main__':main()
