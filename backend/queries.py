"""Demo-facing parameterized SQL. One result per fact/citation/comment, no fanout."""
from psycopg.types.json import Jsonb

def page(c,query,params,limit,*,key):
    rows=c.execute(query,params+(limit+1,)).fetchall()
    return {'items':rows[:limit],'next':rows[limit-1][key] if len(rows)>limit else None}

def indicators(c,after,limit):
    return page(c,'SELECT * FROM agora.api_indicator WHERE indicator_id>%s ORDER BY indicator_id LIMIT %s',(after,),limit,key='indicator_id')
def geographies(c,after,kind,parent,limit):
    return page(c,'''SELECT * FROM agora.api_geography WHERE geography_id>%s
        AND (%s::text IS NULL OR geo_type=%s) AND (%s::text IS NULL OR parent_geography_id=%s)
        ORDER BY geography_id LIMIT %s''',(after,kind,kind,parent,parent),limit,key='geography_id')
def evidence(c,after,geo,indicator,limit):
    return page(c,'''SELECT * FROM agora.api_observation WHERE evidence_id>%s
        AND (geography_id=%s OR geoid=%s OR parent_geography_id=%s
          OR parent_geography_id IN(SELECT geography_id FROM agora.api_geography WHERE geoid=%s AND geo_type='county'))
        AND (indicator_id=%s OR code=%s)
        ORDER BY evidence_id LIMIT %s''',(after,geo,geo,geo,geo,indicator,indicator),limit,key='evidence_id')
def provenance(c,evidence_id):
    return c.execute('SELECT * FROM agora.trace_fact(%s)',(evidence_id,)).fetchone()
def crashes(c,county):
    return c.execute('SELECT * FROM agora.county_fars(%s)',(county,)).fetchall()
def issues(c,after,q,category,geo,limit):
    # EXISTS avoids multiplying each issue by its categories, scopes and citations.
    return page(c,'''SELECT i.* FROM agora.api_issue i WHERE i.issue_id>%s
        AND (%s='' OR strpos(lower(i.title||' '||i.description),lower(%s))>0)
        AND (%s::text IS NULL OR EXISTS(SELECT FROM agora.api_issue_category b WHERE b.issue_id=i.issue_id AND b.category_id=%s))
        AND (%s::text IS NULL OR EXISTS(SELECT FROM agora.api_issue_scope s JOIN agora.api_geography g USING(geography_id)
             WHERE s.issue_id=i.issue_id AND (g.geography_id=%s OR g.geoid=%s)))
        ORDER BY i.issue_id LIMIT %s''',(after,q,q,category,category,geo,geo,geo),limit,key='issue_id')
def issue_detail(c,issue_id):
    issue=c.execute('SELECT * FROM agora.api_issue WHERE issue_id=%s',(issue_id,)).fetchone()
    if issue is None:return None
    issue['categories']=c.execute('SELECT category_id,name FROM agora.api_issue_category WHERE issue_id=%s ORDER BY category_id',(issue_id,)).fetchall()
    issue['scope']=c.execute('SELECT geography_id FROM agora.api_issue_scope WHERE issue_id=%s ORDER BY geography_id',(issue_id,)).fetchall()
    # Citations cannot fan out: the issue/evidence pair is unique; trace_fact is
    # one witness for each implemented Evidence subtype.
    citations=issue_citations(c,issue_id,'',100)
    issue['citations']=citations['items'];issue['citations_next']=citations['next']
    return issue

def issue_citations(c,issue_id,after,limit):
    if not c.execute('SELECT 1 FROM agora.api_issue WHERE issue_id=%s',(issue_id,)).fetchone():return None
    return page(c,'''SELECT c.evidence_id,c.rationale,c.linked_at,p.fact_kind,p.version_id,p.source_url,p.asset_sha256,p.source_key,p.row_ordinal
       FROM agora.api_citation c CROSS JOIN LATERAL agora.trace_fact(c.evidence_id) p
       WHERE c.issue_id=%s AND c.evidence_id>%s ORDER BY c.evidence_id LIMIT %s''',(issue_id,after),limit,key='evidence_id')

def comments(c,issue_id,after,limit,*,personalized=False):
    if not c.execute('SELECT 1 FROM agora.api_issue WHERE issue_id=%s',(issue_id,)).fetchone():return None
    if personalized:
        return page(c,'SELECT * FROM agora.backend_comments(%s,%s,%s)',(issue_id,after),limit,key='comment_id')
    return page(c,'SELECT * FROM agora.api_comment WHERE issue_id=%s AND comment_id>%s ORDER BY comment_id LIMIT %s',(issue_id,after),limit,key='comment_id')
def me(c):return c.execute('SELECT agora.backend_me() AS result').fetchone()['result']
def provision(c,username,display_name):
    return c.execute('SELECT agora.backend_provision(%s,%s) AS result',(username,display_name)).fetchone()['result']
def create_comment(c,issue_id,body,key):
    return c.execute('SELECT agora.backend_create_comment(%s,%s,%s) AS result',(issue_id,body,key)).fetchone()['result']
def change_comment(c,comment_id,revision,body=None,delete=False):
    return c.execute('SELECT agora.backend_change_comment(%s,%s,%s,%s) AS result',(comment_id,revision,body,delete)).fetchone()['result']
def publish_issue(c,title,description,category_id,category_name,geoid,citations):
    return c.execute('SELECT agora.backend_publish_issue(%s,%s,%s,%s,%s,%s) AS result',
        (title,description,category_id,category_name,geoid,Jsonb(citations))).fetchone()['result']
