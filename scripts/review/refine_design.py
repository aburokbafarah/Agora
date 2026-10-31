"""Explicit review annotation for conditional dependencies, after mechanical translation."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'docs/review/model'
def refine():
 p=OUT/'relational_schema.json';model=json.load(open(p))
 for r in model['relation_specs']:
  if r['relation']=='comment':
   r['conditional_dependencies']=[{'when':'parent_comment_id IS NOT NULL and same-issue reply rule holds','determinant':['parent_comment_id'],'dependent':['issue_id'],'is_superkey':False}]
   r['normal_form']='Conditional non-key parent→issue dependency retained intentionally; nonroot partition is not 3NF. Root/nonroot NULL semantics prevent a blanket BCNF claim.'
  elif r['relation']=='observation':r['normal_form']='Key-FD BCNF for source facts under stated contracts; derived values intentionally materialize cross-row arithmetic, checked against role inputs.'
  elif r['relation']=='contribution':r['normal_form']='Key-FD BCNF on direct/indirect support partitions; XOR and inferred indirect issue are nonlocal semantic constraints.'
  elif r['relation']=='geography':r['normal_form']='BCNF under scheme-qualified identity FDs; prefix parent derivation and namespace assumptions require review.'
 p.write_text(json.dumps(model,indent=2,sort_keys=True)+'\n')
 p=OUT/'FD_WORKSHEET.md';text=p.read_text();marker='\n## Per-relation normal-form conclusions\n';text=text.split(marker)[0]
 text+=marker+'\nA key-closure calculation alone is not a semantic proof. These conclusions assume the listed real-world determinants; non-FD assertions are separate.\n\n| Relation | Conclusion |\n|---|---|\n'
 for r in model['relation_specs']:text+='| '+r['relation']+' | '+r['normal_form']+' |\n'
 text+='\nComment has a conditional dependency parent_comment_id → issue_id among nonroot replies. The folded form intentionally keeps issue membership for independent root/comment browsing and avoids a one-row Reply projection. It is **not** labelled BCNF or 3NF on that partition; same-issue enforcement prevents divergence. The original separate CommentReply design avoided this repeated issue dependency at the cost of another relationship join.\n'
 p.write_text(text)
 p=ROOT/'docs/review/relation_audit.json';a=json.load(open(p))
 for r in a['relations']:
  if r['relation'] in {'comment','comment_reply'}:r['cost_and_tradeoff']+=' Conditional parent→issue redundancy is intentional; nonroot partition is not 3NF. Database same-issue enforcement is mandatory.'
 p.write_text(json.dumps(a,indent=2,sort_keys=True)+'\n')
 p=ROOT/'docs/review/RELATION_RATIONALIZATION.md';t=p.read_text();note='\n## Intentional Comment redundancy\n\nFolding CommentReply saves an optional one-row join but introduces conditional parent_comment_id → issue_id for nonroot comments. That partition is not 3NF. Retaining explicit issue membership supports roots and direct issue discussion queries; a mandatory same-issue database assertion prevents divergence. This is a pragmatic controlled redundancy, not a BCNF argument. The detailed FD worksheet records it explicitly.\n'
 if '## Intentional Comment redundancy' not in t:p.write_text(t+note)
if __name__=='__main__':refine()
