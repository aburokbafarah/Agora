"""Refresh the offline reading guide from authoritative Markdown; docs only.

No database, acquisition, tests, exports, archives or installation are performed.
"""
from html import escape
from pathlib import Path
import re
from urllib.parse import quote,unquote,urlsplit

HANDOFF=Path(__file__).resolve().parents[1]
def section_id(path):return 'doc-'+re.sub('[^a-zA-Z0-9_-]','-',path.relative_to(HANDOFF).as_posix())
def inline(text,source):
    # Escape all source HTML, then replace only ordinary Markdown links/code.
    result=[];last=0
    for m in re.finditer(r'\[([^\]]+)\]\(([^)]+)\)',text):
        result.append(escape(text[last:m.start()]));label,target=m.groups()
        parts=urlsplit(target)
        if not parts.scheme and not target.startswith('#'):
            dest=(source.parent/unquote(parts.path)).resolve()
            if dest.is_relative_to(HANDOFF) and dest.suffix=='.md':target='#'+section_id(dest)
            else:
                import os
                target=quote(os.path.relpath(dest,HANDOFF),safe='/')+('#'+parts.fragment if parts.fragment else '')
        result.append('<a href="'+escape(target,quote=True)+'">'+escape(label)+'</a>');last=m.end()
    result.append(escape(text[last:]));value=''.join(result)
    value=re.sub(r'`([^`]+)`',r'<code>\1</code>',value)
    value=re.sub(r'\*\*([^*]+)\*\*',r'<strong>\1</strong>',value)
    return value

def render(source):
    lines=source.read_text().splitlines();out=[];i=0
    while i<len(lines):
        line=lines[i]
        if line.startswith('```'):
            block=[];i+=1
            while i<len(lines) and not lines[i].startswith('```'):block.append(lines[i]);i+=1
            out.append('<pre><code>'+escape('\n'.join(block))+'</code></pre>')
        elif line.startswith('|'):
            table=[]
            while i<len(lines) and lines[i].startswith('|'):table.append(lines[i]);i+=1
            out.append('<div class="table-scroll"><table>')
            for j,row in enumerate(table):
                if re.fullmatch(r'[| :\-]+',row):continue
                tag='th' if j==0 else 'td'
                out.append('<tr>'+''.join('<'+tag+'>'+inline(c.strip(),source)+'</'+tag+'>' for c in row.strip('|').split('|'))+'</tr>')
            out.append('</table></div>');continue
        elif line.startswith('#'):
            m=re.match(r'(#{1,6})\s+(.+)',line)
            if m:out.append(f'<h{len(m[1])}>'+inline(m[2],source)+f'</h{len(m[1])}>')
            else:out.append('<p>'+inline(line,source)+'</p>')
        elif line.startswith('- '):out.append('<p class="bullet">• '+inline(line[2:],source)+'</p>')
        elif line.strip():out.append('<p>'+inline(line,source)+'</p>')
        i+=1
    return '\n'.join(out)

def main():
    docs=sorted(HANDOFF.rglob('*.md'),key=lambda p:(p.name!='README.md' or p.parent!=HANDOFF,p.relative_to(HANDOFF).as_posix()))
    nav=''.join('<a href="#'+section_id(p)+'">'+escape(p.relative_to(HANDOFF).as_posix())+'</a>' for p in docs)
    body=''.join('<article id="'+section_id(p)+'"><div class="path">'+escape(p.relative_to(HANDOFF).as_posix())+'</div>'+render(p)+'</article>' for p in docs)
    page='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Agora living team handoff</title><style>
body{font:16px/1.55 system-ui,sans-serif;color:#182b39;margin:0;background:#f5f7fa}nav{position:fixed;inset:0 auto 0 0;width:260px;padding:24px;overflow:auto;background:#142d3a;color:white}nav a{display:block;color:#d1eaff;padding:6px 0;font-size:13px;overflow-wrap:anywhere}main{margin-left:310px;max-width:1060px;padding:24px}article{background:white;border:1px solid #dce4ea;border-radius:8px;padding:30px;margin:0 0 24px;scroll-margin-top:20px}.path{font:12px monospace;color:#667785}h1{font-size:27px}h2{font-size:21px}h3{font-size:18px}a{color:#006b93}code{background:#f0f3f7;font-size:.9em;padding:1px 3px;overflow-wrap:anywhere}pre{white-space:pre-wrap}table{border-collapse:collapse;font-size:14px;min-width:600px}td,th{border:1px solid #dce4ea;text-align:left;vertical-align:top;padding:8px}.table-scroll{overflow:auto}.bullet{margin:.4em 0}.notice{padding:12px;background:#e9f4fa}@media(max-width:850px){nav{position:static;width:auto}main{margin:0;padding:12px}article{padding:18px}}@media print{nav{display:none}main{margin:0}article{break-before:page}}
</style><nav><strong>Agora handoff</strong>'''+nav+'''</nav><main><p class="notice">Offline guide generated from authoritative Markdown. No network scripts, account or database required. Repository code/data links remain in place; this is not a portable dataset export.</p>'''+body+'</main></html>'
    (HANDOFF/'READING_GUIDE.html').write_text(page)
    print(f'Offline guide refreshed from {len(docs)} Markdown pages; no database/tests/archives touched.')
if __name__=='__main__':main()
