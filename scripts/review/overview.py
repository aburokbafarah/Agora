"""Readable conceptual overview, with editable JSON/SVG and textbook diamonds."""
import json,hashlib
from pathlib import Path
from html import escape
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'docs/review/model'
def render():
 model=json.load(open(OUT/'conceptual_model.json'))
 edges=[('User','Posts','Issue','0,N','1,1'),('LocalIssue','DeclaresScope','Geography','1,N','0,N'),('Issue','Cites','Evidence','0,N','0,N'),('Observation','InSeries','ObservationSeries','1,1','0,N'),('ObservationSeries','Measures','Indicator','1,1','0,N'),('SourceObservation','ObservedFrom','SourceRecord','1,1','0,N'),('SourceRecord','ContainsRecord','SourceAsset','1,1','0,N'),('Opportunity','Offers','Issue','1,1','0,N'),('Opportunity','Covers','Geography','0,N','0,N'),('Contribution','Logs','User','1,1','0,N'),('Contribution','Through','Opportunity','0,1','0,N'),('Contribution','DirectSupport','Issue','0,1','0,N')]
 source={'model_version':model.get('model_version','preclosure40'),'notation':'entity boxes, semantic keys, relationship diamonds, endpoint participation per instance; overview projections of detailed ternary relationships','edges':edges,
 'notes':['Contribution DirectSupport XOR Through: exactly one; no copied indirect issue.','Issue ISA LocalIssue / WorldIssue; inherited issue_id shown in panels.','Evidence ISA Observation / CrashRecord, total disjoint.','Cites, DeclaresScope, Covers include actual author/reviewer User in detailed panels.','Cites attributes rationale, linked_at attach to Cites diamond.','DerivationInput weak under DerivedObservation + role; component reused in multiple roles permitted.','Opportunity has optional verified Organization; city Location does not define reporting coverage.']}
 (OUT/'overview.json').write_text(json.dumps(source,indent=2)+'\n')
 parts=['<svg xmlns="http://www.w3.org/2000/svg" width="1700" height="2350" viewBox="0 0 1700 2350"><rect width="100%" height="100%" fill="#fbfcfe"/>']
 parts.append('<metadata>model_version='+escape(model.get('model_version','preclosure40'))+'; conceptual_sha256='+hashlib.sha256((OUT/'conceptual_model.json').read_bytes()).hexdigest()+'; relational_sha256='+hashlib.sha256((OUT/'relational_schema.json').read_bytes()).hexdigest()+'</metadata>')
 def text(x,y,t,size=19):parts.append(f'<text x="{x}" y="{y}" text-anchor="middle" font-family="Arial" font-size="{size}" fill="#243b5a">{escape(t)}</text>')
 text(850,45,'AGORA · '+model.get('model_version','review')+' · Conceptual overview',32)
 text(850,82,'Discover issue → inspect traceable evidence → find reviewed action → record real participation',22)
 text(850,112,'Endpoint ranges = participation per instance; overview omits some roles. Detailed panels are authoritative.',17)
 for i,(left,rel,right,lr,rr) in enumerate(edges):
  y=160+i*140;cy=y+42
  for x,name in [(60,left),(1200,right)]:
   parts.append(f'<rect x="{x}" y="{y}" width="440" height="95" fill="#fff7d4" stroke="#52647b" stroke-width="2"/>');text(x+220,y+32,name,22)
   if model['entities'].get(name,{}).get('weak'):parts.append(f'<rect x="{x+5}" y="{y+5}" width="430" height="85" fill="none" stroke="#52647b"/>')
   entity=model['entities'].get(name,{})
   inherited=[a for a in entity.get('attributes',[]) if '(inherited key)' in a]
   keys=inherited[:1] or entity.get('semantic_keys',['optional support target'])
   text(x+220,y+66,keys[0],16)
   # The overview key text is explicitly underlined; detailed panels show partial/inherited keys.
   parts.append(f'<line x1="{x+90}" y1="{y+70}" x2="{x+350}" y2="{y+70}" stroke="#52647b"/>')
  parts.append(f'<polygon points="850,{cy-37} 1080,{cy} 850,{cy+37} 620,{cy}" fill="#e9eff9" stroke="#52647b"/>')
  parts.append(f'<path d="M500,{cy} H620 M1080,{cy} H1200" stroke="#52647b" fill="none"/>');text(850,cy+6,rel,18);text(555,cy-13,lr,16);text(1140,cy-13,rr,16)
  if rel=='Cites':
   parts.append(f'<line x1="850" y1="{cy+37}" x2="850" y2="{cy+75}" stroke="#52647b"/><ellipse cx="850" cy="{cy+85}" rx="190" ry="17" fill="#eef6f3" stroke="#52647b"/>');text(850,cy+90,'rationale, linked_at',14)
 y=1950
 for note in source['notes']:text(850,y,note,18);y+=38
 parts.append('</svg>');(OUT/'overview.svg').write_text('\n'.join(parts)+'\n')
 gallery=OUT/'conceptual_ER.html'
 if gallery.exists():
  html=gallery.read_text()
  if 'src="overview.svg"' not in html:html=html.replace('<h2>','<h2>Overview</h2><a href="overview.svg">Editable overview SVG</a><img src="overview.svg" alt="Conceptual overview"><h2>',1)
  gallery.write_text(html)
if __name__=='__main__':render()
