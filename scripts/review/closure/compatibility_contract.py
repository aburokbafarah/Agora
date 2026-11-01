"""Executable FILE-LEVEL policy contract, not an application planner or SQL enforcement."""
import hashlib,json
from datetime import datetime,timedelta
OPS={'identifier_link','display','compare','aggregate'}
KEY=('source_version_id','geography_id','target_version_id','operation')
def revision(entries):
    payload=sorted(({k:v for k,v in e.items() if k!='policy_revision'} for e in entries),key=lambda e:json.dumps(e,sort_keys=True,separators=(',',':')))
    return hashlib.sha256(json.dumps(payload,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()
def seal(entries):
    result=[dict(e) for e in entries];digest=revision(result)
    for e in result:e['policy_revision']=digest
    return {'format':'agora-compatibility-v1','entries':result},digest
class Denied(ValueError):pass

def authorize(registry,pin,request,now):
    """Read canonical proposed table export each call; trusted pin is not user input."""
    if not pin or len(pin)!=64 or any(c not in '0123456789abcdef' for c in pin):raise Denied('missing/invalid trusted deployment pin')
    if registry.get('format')!='agora-compatibility-v1':raise Denied('unknown policy format')
    if request.get('operation')=='aggregate':raise Denied('no reviewed aggregate recipe in current contract')
    entries=registry.get('entries')
    required=set(KEY)|{'compatibility_id','policy_revision','decision','valid_from','valid_until','reviewer_id','rationale'}
    if not isinstance(entries,list) or any(not isinstance(e,dict) or not required<=set(e) for e in entries):raise Denied('malformed policy entry')
    try: digest=revision(entries)
    except (TypeError,ValueError) as exc:raise Denied('noncanonical policy entry') from exc
    if digest!=pin:raise Denied('policy integrity/revision mismatch')
    if request.get('operation') not in OPS:raise Denied('unknown operation')
    seen=set();ids=set()
    for e in entries:
        key=tuple(e[k] for k in KEY)
        if key in seen or e['compatibility_id'] in ids or e['policy_revision']!=pin:raise Denied('duplicate entry or mixed revision')
        seen.add(key);ids.add(e['compatibility_id'])
    matches=[e for e in entries if all(e[k]==request.get(k) for k in KEY)]
    if len(matches)!=1:raise Denied('no exact operation/capture/area approval')
    e=matches[0]
    if e['decision']!='approved' or not e['reviewer_id']:raise Denied('not approved by a real reviewer')
    try:
        start=datetime.fromisoformat(e['valid_from']);end=datetime.fromisoformat(e['valid_until'])
        if start.tzinfo is None or end.tzinfo is None or now.tzinfo is None:raise ValueError('timezone required')
    except (ValueError,TypeError) as exc:raise Denied('invalid validity window') from exc
    if end-start>timedelta(days=90):raise Denied('review exceeds 90-day validity limit')
    if not start<=now<end:raise Denied('not yet valid or expired')
    return e

def plan_comparison(registry,pin,left,right,now):
    # A same-series comparison needs explicit area approvals AND matching meanings.
    for k in ('series_id','indicator_id','period_id','unit','universe','estimate_type'):
        if left[k]!=right[k]:raise Denied('incompatible '+k)
    for item in (left,right):
        authorize(registry,pin,{'source_version_id':item['version_id'],'target_version_id':item['version_id'],'geography_id':item['geography_id'],'operation':'compare'},now)
    return {'kind':'descriptive_same_series_comparison','aggregate_authorized':False}

def select_map(registry,pin,source_version_id,geography_id,boundary_version_id,now):
    authorize(registry,pin,{'source_version_id':source_version_id,'geography_id':geography_id,'target_version_id':boundary_version_id,'operation':'display'},now)
    return {'boundary_version_id':boundary_version_id,'geography_id':geography_id}
