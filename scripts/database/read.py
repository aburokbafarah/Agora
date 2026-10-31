"""Bounded developer read CLI, explicit parameterized SQL, fixed isolated local target."""
import argparse,json
from common import connect,normalized
QUERIES={
 'evidence':('SELECT * FROM agora.read_evidence(%s,%s,%s)',lambda a:(a.geography,a.indicator,a.limit)),
 'trace':('SELECT * FROM agora.trace_fact(%s)',lambda a:(a.evidence_id,)),
 'fars':('SELECT * FROM agora.county_fars(%s)',lambda a:(a.county,))}
def main():
 p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest='command',required=True)
 e=sub.add_parser('evidence');e.add_argument('--geography',required=True);e.add_argument('--indicator',required=True);e.add_argument('--limit',type=int,default=10)
 t=sub.add_parser('trace');t.add_argument('evidence_id')
 f=sub.add_parser('fars');f.add_argument('--county',default='18141')
 a=p.parse_args();query,params=QUERIES[a.command]
 with connect() as c:
  c.execute('SET LOCAL ROLE agora_reader')
  cursor=c.execute(query,params(a));names=[d.name for d in cursor.description]
  print(json.dumps([{k:normalized(v) for k,v in zip(names,row)} for row in cursor.fetchall()],indent=2,ensure_ascii=False))
if __name__=='__main__':main()
