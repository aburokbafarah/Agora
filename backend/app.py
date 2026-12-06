"""Small HTTP layer. Normal runtime always constructs a real token verifier."""
from contextlib import asynccontextmanager
from decimal import Decimal
import re,uuid
from typing import Literal
import psycopg
from fastapi import FastAPI,HTTPException,Request,Header,Query
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel,ConfigDict,Field,field_validator
from backend.config import Settings
from backend.db import Database
from backend.auth import TokenVerifier,AuthError
from backend import queries as Q
from backend import personalization as P

class Body(BaseModel):model_config=ConfigDict(extra='forbid',strict=True)
class CommentBody(Body):
    body:str=Field(min_length=1,max_length=2000)
    @field_validator('body')
    @classmethod
    def nonblank(cls,v):
        if not v.strip() or '\x00' in v:raise ValueError('Nonblank text required')
        return v
class ProfileBody(Body):
    username:str=Field(min_length=3,max_length=128)
    display_name:str=Field(min_length=1,max_length=80)
    @field_validator('username')
    @classmethod
    def canonical(cls,v):
        v=v.strip(' \t\r\n\f\v')
        if not v.isascii():raise ValueError('ASCII username required')
        v=v.lower()
        if not re.fullmatch(r'[a-z0-9_]{3,32}',v):raise ValueError('ASCII username required')
        return v
    @field_validator('display_name')
    @classmethod
    def display(cls,v):
        if not v.strip() or any(ord(c)<32 for c in v):raise ValueError('Printable display name required')
        return v.strip()
class PreferencesBody(Body):
    area:str|None=Field(pattern=r'^18[0-9]{3}([0-9]{6})?$')
    topics:list[Literal['housing','health','road_safety']]=Field(max_length=3)

class AnalyticsBody(Body):
    question:str=Field(min_length=1,max_length=500)
    area:str|None=Field(default=None,pattern=r'^18[0-9]{3}([0-9]{6})?$')
    @field_validator('question')
    @classmethod
    def printable(cls,v):
        if not v.strip() or any(ord(ch)<32 for ch in v):raise ValueError('Printable question required')
        return v

class CitationBody(Body):
    evidence_id:str=Field(min_length=1,max_length=250)
    rationale:str=Field(min_length=1,max_length=500)
class IssueBody(Body):
    title:str=Field(min_length=1,max_length=200)
    description:str=Field(min_length=1,max_length=4000)
    category_id:str=Field(pattern=r'^[a-z0-9_]{2,40}$')
    category_name:str=Field(min_length=1,max_length=80)
    geoid:str=Field(pattern=r'^18[0-9]{3}([0-9]{6})?$')
    citations:list[CitationBody]=Field(min_length=1,max_length=5)
    @field_validator('title','description','category_name')
    @classmethod
    def nonblank(cls,v):
        if not v.strip() or '\x00' in v:raise ValueError('Nonblank text required')
        return v
def no_store(reply):
    reply.headers['Cache-Control']='no-store'
    reply.headers['Pragma']='no-cache'
    vary={v.strip().lower() for v in reply.headers.get('Vary','').split(',') if v.strip()}
    vary.update(('authorization','origin'))
    reply.headers['Vary']=', '.join(sorted(vary))
    return reply

def response(value,status=200,headers=None):
    return no_store(JSONResponse(jsonable_encoder(value,custom_encoder={Decimal:str}),status_code=status,headers=headers))
def not_found():raise HTTPException(404,'not_found')
def precondition(value):
    if value is None:raise HTTPException(428,'if_match_required')
    if not re.fullmatch(r'"[1-9][0-9]{0,17}"',value):raise HTTPException(422,'invalid_if_match')
    return int(value[1:-1])

def create_app(settings=None,database=None,verifier=None):
    settings=settings or Settings.environment();database=database or Database(settings);verifier=verifier or TokenVerifier(settings)
    @asynccontextmanager
    async def lifespan(app):
        yield
        database.close();verifier.client.close()
    app=FastAPI(title='Agora evidence and civic API',version='backend-v2',lifespan=lifespan,docs_url=None,redoc_url=None,openapi_url=None)
    app.state.database=database;app.state.verifier=verifier
    app.add_middleware(CORSMiddleware,allow_origins=list(settings.origins),allow_credentials=False,
                       allow_methods=['GET','PUT','POST','PATCH','DELETE'],allow_headers=['Authorization','Content-Type','If-Match','Idempotency-Key'],expose_headers=['ETag'])
    @app.middleware('http')
    async def bound_body(request,call_next):
        if len(request.scope.get('query_string',b''))>4096:return response({'error':{'code':'query_too_large'}},414)
        if '\x00' in request.url.path or any('\x00' in v for _,v in request.query_params.multi_items()):return response({'error':{'code':'invalid_request'}},422)
        if request.method in ('POST','PUT','PATCH'):
            length=request.headers.get('content-length')
            if length and (not length.isdecimal() or int(length)>16384):return response({'error':{'code':'body_too_large'}},413)
            body=b''
            async for chunk in request.stream():
                body+=chunk
                if len(body)>16384:return response({'error':{'code':'body_too_large'}},413)
            request._body=body
            if request.headers.get('content-type','').split(';')[0]!='application/json':return response({'error':{'code':'json_required'}},415)
        return no_store(await call_next(request))
    @app.exception_handler(HTTPException)
    async def http_error(request,e):return response({'error':{'code':str(e.detail)}},e.status_code)
    @app.exception_handler(RequestValidationError)
    async def invalid(request,e):return response({'error':{'code':'invalid_request'}},422)
    @app.exception_handler(psycopg.Error)
    async def sql_error(request,e):
        code=e.sqlstate
        status,label,retry={
            '42501':(403,'forbidden',False),'P0002':(404,'not_found',False),
            '40001':(412,'stale_revision',False),'23505':(409,'conflict',False),
            '55P03':(409,'civic_write_busy',True),'23514':(422,'constraint_rejected',False),
            '23503':(409,'referenced_content',False),'57014':(503,'query_timeout',True)
        }.get(code,(503,'database_unavailable',False))
        return response({'error':{'code':label,'retryable':retry}},status)
    @app.exception_handler(RuntimeError)
    async def unavailable(request,e):return response({'error':{'code':'service_unavailable'}},503)
    @app.exception_handler(Exception)
    async def unexpected(request,e):return response({'error':{'code':'internal_error'}},500)
    def subject(request):
        value=request.headers.get('authorization','')
        if not value.startswith('Bearer ') or not value[7:]:raise HTTPException(401,'bearer_required')
        try:return verifier.verify(value[7:])
        except AuthError as e:raise HTTPException(503 if e.unavailable else 401,'auth_unavailable' if e.unavailable else 'invalid_token') from None

    @app.get('/api/v1/analytics/capabilities')
    def analytics_capabilities():
        return response(P.question_capabilities())

    @app.post('/api/v1/analytics/interpret')
    def analytics_interpret(body:AnalyticsBody):
        return response(P.interpret_question(body.question,body.area))

    @app.post('/api/v1/analytics/query')
    def analytics_query(body:AnalyticsBody):
        parsed=P.interpret_question(body.question,body.area)
        if parsed['status']!='ready':return response({**parsed,'result':None})
        with database.transaction(read_only=True) as c:
            return response(P.answer_question(c,body.question,body.area))

    @app.get('/api/v1/for-you')
    def for_you(topic:str=Query('',pattern='^([a-z0-9_]{2,40})?$'),area:str=Query('',pattern='^(18[0-9]{3}([0-9]{6})?)?$')):
        with database.transaction() as c:return response(P.ranking(c,topic,area))
    @app.get('/api/v1/relates')
    def relates(area:str=Query(...,pattern='^18[0-9]{3}([0-9]{6})?$'),measure:str=Query('HOUSINSECU'),issue:str|None=Query(None,max_length=250)):
        if measure not in P.MEASURES:raise HTTPException(422,'unsupported_measure')
        with database.transaction() as c:return response(P.comparison(c,area,measure,issue))
    @app.get('/api/v1/insights')
    def preview_insights(area:str=Query(pattern=r'^18[0-9]{3}([0-9]{6})?$'),
                         topic:list[Literal['housing','health','road_safety']]=Query(max_length=3)):
        with database.transaction() as c:
            return response(P.insights(c,area,topic))

    @app.get('/api/v1/me/insights')
    def my_insights(request:Request):
        with database.transaction(subject(request)) as c:
            saved=P.preferences(c)
            return response(P.insights(c,saved['area'] or '',saved['topics']))

    @app.get('/api/v1/me/preferences')
    def preferences(request:Request):
        with database.transaction(subject(request)) as c:
            return response(P.preferences(c))

    @app.put('/api/v1/me/preferences')
    def save_preferences(body:PreferencesBody,request:Request):
        with database.transaction(subject(request)) as c:
            return response(P.save_preferences(c,body.area,body.topics))

    @app.get('/api/v1/me/recommendations')
    def recommendations(request:Request):
        with database.transaction(subject(request)) as c:
            preferences=P.preferences(c)
            return response(P.rank_topics(c,preferences['topics'],preferences['area'] or ''))

    @app.get('/api/v1/me/comparison')
    def my_comparison(request:Request,measure:str=Query('HOUSINSECU'),issue:str|None=Query(None,max_length=250),
                      scenario:str|None=Query(None,pattern=r'^18[0-9]{3}([0-9]{6})?$')):
        if measure not in P.MEASURES:raise HTTPException(422,'unsupported_measure')
        with database.transaction(subject(request)) as c:
            saved=P.preferences(c)
            area=scenario or saved['area']
            if not area:return response({'result':None,'reason':'Save an area to compare it with nearby areas.'})
            return response(P.comparison(c,area,measure,issue))

    @app.get('/api/v1/me/road-safety')
    def my_road_safety(request:Request):
        with database.transaction(subject(request)) as c:
            area=P.preferences(c)['area']
            return response({'items':Q.crashes(c,area[:5]) if area else []})

    @app.get('/api/v1/health')
    def health():return response({'status':'ok'})
    @app.get('/api/v1/ready')
    def ready():
        with database.transaction() as c:c.execute('SELECT 1').fetchone()
        return response({'database':'ready','authentication':'configured' if settings.supabase_url else 'unconfigured'})
    @app.get('/api/v1/indicators')
    def indicators(after:str=Query('',max_length=250),limit:int=Query(20,ge=1,le=100)):
        with database.transaction() as c:return response(Q.indicators(c,after,limit))
    @app.get('/api/v1/geographies')
    def geographies(after:str=Query('',max_length=250),kind:str|None=Query(None,pattern='^(state|county|tract)$'),parent:str|None=Query(None,max_length=120),limit:int=Query(50,ge=1,le=100)):
        with database.transaction() as c:return response(Q.geographies(c,after,kind,parent,limit))
    @app.get('/api/v1/evidence')
    def evidence(geography:str=Query(...,min_length=2,max_length=120),indicator:str=Query(...,min_length=1,max_length=120),after:str=Query('',max_length=250),limit:int=Query(20,ge=1,le=100)):
        with database.transaction() as c:return response(Q.evidence(c,after,geography,indicator,limit))
    @app.get('/api/v1/evidence/{evidence_id:path}/provenance')
    def provenance(evidence_id:str):
        if len(evidence_id)>250:raise HTTPException(422,'invalid_id')
        with database.transaction() as c:
            r=Q.provenance(c,evidence_id)
            if r is None:not_found()
            return response(r)
    @app.get('/api/v1/fars')
    def fars(county:str=Query(...,pattern='^18[0-9]{3}$')):
        with database.transaction() as c:return response({'items':Q.crashes(c,county)})
    @app.get('/api/v1/issues')
    def issues(after:str=Query('',max_length=250),q:str=Query('',max_length=120),category:str|None=Query(None,max_length=120),geography:str|None=Query(None,max_length=120),limit:int=Query(20,ge=1,le=100)):
        with database.transaction() as c:return response(Q.issues(c,after,q,category,geography,limit))
    @app.get('/api/v1/issues/{issue_id}')
    def issue_detail(issue_id:str):
        if len(issue_id)>250:raise HTTPException(422,'invalid_id')
        with database.transaction() as c:
            r=Q.issue_detail(c,issue_id)
            if r is None:not_found()
            return response(r)
    @app.get('/api/v1/issues/{issue_id}/citations')
    def citations(issue_id:str,after:str=Query('',max_length=250),limit:int=Query(20,ge=1,le=100)):
        if len(issue_id)>250:raise HTTPException(422,'invalid_id')
        with database.transaction() as c:
            r=Q.issue_citations(c,issue_id,after,limit)
            if r is None:not_found()
            return response(r)
    @app.get('/api/v1/issues/{issue_id}/comments')
    def comments(issue_id:str,request:Request,after:str=Query('',max_length=250),limit:int=Query(20,ge=1,le=100)):
        if len(issue_id)>250:raise HTTPException(422,'invalid_id')
        # Supplied credentials must validate; never silently downgrade a bad
        # token/inactive profile to anonymous ownership semantics.
        viewer=subject(request) if 'authorization' in request.headers else None
        with database.transaction(viewer) as c:
            r=Q.comments(c,issue_id,after,limit,personalized=viewer is not None)
            if r is None:not_found()
            return response(r)
    @app.get('/api/v1/me')
    def me(request:Request):
        with database.transaction(subject(request)) as c:return response(Q.me(c))
    @app.put('/api/v1/me')
    def provision(body:ProfileBody,request:Request):
        with database.transaction(subject(request)) as c:return response(Q.provision(c,body.username,body.display_name))
    @app.post('/api/v1/issues/{issue_id}/comments')
    def create_comment(issue_id:str,body:CommentBody,request:Request,idempotency_key:str|None=Header(None)):
        if len(issue_id)>250:raise HTTPException(422,'invalid_id')
        try:key=uuid.UUID(idempotency_key or '')
        except ValueError:raise HTTPException(422,'uuid_idempotency_key_required') from None
        with database.transaction(subject(request)) as c:
            r=Q.create_comment(c,issue_id,body.body,key)
            return response(r,200 if r['replayed'] else 201,{'ETag':f'"{r["revision"]}"'})
    @app.post('/api/v1/issues')
    def publish_issue(body:IssueBody,request:Request):
        # The database function enforces active administrator status and the 0009 publication protocol.
        try:
            with database.transaction(subject(request)) as c:
                return response(Q.publish_issue(c,body.title,body.description,body.category_id,body.category_name,body.geoid,
                    [x.model_dump() for x in body.citations]),201)
        except psycopg.Error as e:
            # Say which reference was missing; the generic 404 hides whether it was the area or a fact.
            if e.sqlstate=='P0002':raise HTTPException(404,{'County or tract not found':'area_not_found',
                'Cited evidence not found':'evidence_not_found'}.get(e.diag.message_primary,'not_found')) from None
            raise
    @app.patch('/api/v1/comments/{comment_id}')
    def edit_comment(comment_id:str,body:CommentBody,request:Request,if_match:str|None=Header(None)):
        if len(comment_id)>250:raise HTTPException(422,'invalid_id')
        revision=precondition(if_match)
        with database.transaction(subject(request)) as c:
            r=Q.change_comment(c,comment_id,revision,body.body)
            return response(r,headers={'ETag':f'"{r["revision"]}"'})
    @app.delete('/api/v1/comments/{comment_id}')
    def delete_comment(comment_id:str,request:Request,if_match:str|None=Header(None)):
        if len(comment_id)>250:raise HTTPException(422,'invalid_id')
        revision=precondition(if_match)
        with database.transaction(subject(request)) as c:return response(Q.change_comment(c,comment_id,revision,delete=True))
    return app

app=create_app()
