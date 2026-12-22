import re,json,html,os,shutil,subprocess
from PIL import Image
O='/home/claude/study-planner/material/'
shutil.rmtree(O,ignore_errors=True);os.makedirs(O+'img')
IM=json.load(open('im.json'))
D=[ # slug, doc, course, color, kind, title
('calc-summary','L1uQStQ9DRMCdnwSz7AGNB','calc','#c2185b','סיכום','סיכום חדו"א 1'),
('calc-practice','9UrDWU4t9GdVkkKJE4pKU2','calc','#c2185b','תרגול','תרגול למבחן: חדו"א 1'),
('la-summary','4kQCtc1xjsQWqwiT2VDFxC','la','#1c5fd6','סיכום','סיכום אלגברה לינארית'),
('la-practice','QJ3fk8GhSXtzDjZJHk2Z59','la','#1c5fd6','תרגול','תרגול למבחן: אלגברה לינארית'),
('cs-summary','EXsr6bm5E5GsBWt7n2JRQi','cs','#087a6c','סיכום','סיכום פייתון'),
('mat-summary','WGHZSuxSt1aftH7WocRgei','mat','#b24f00','סיכום','סיכום הנדסת חומרים'),
('mat-practice','QC6wJNV8ocVRKRPhXWoWXi','mat','#b24f00','תרגול','תרגול למבחן: תורת החומרים'),
('chem-summary','QnK5Ybid23cXns18Jq8tyK','chem','#7b3fd1','סיכום','סיכום כימיה'),
('chem-practice','KDAKHMg7QMEZsJVR91ePwq','chem','#7b3fd1','תרגול','תרגול למבחן: מבוא לכימיה')]
SL={d[1]:d[0] for d in D}
# personal tabs never leave the private docs
SKIP={'הטעויות שלי','תוכנית עבודה','תרגיל 03 — חוקי אלגברה והטעויות שלי','Tab 1'}
FIX=[('כשסיימת לשונית, כתוב לי &quot;תביא עוד&quot;.',''),
('פותרים שאלה אחת מהלשונית ביחד איתי, צעד אחרי צעד.','פותרים שאלה אחת מהלשונית צעד אחרי צעד, עם הסיכום פתוח.'),
('פותרים שאלה מהלשונית ביחד איתי, צעד אחרי צעד.','פותרים שאלה מהלשונית צעד אחרי צעד, עם הסיכום פתוח.'),
('אם נתקעת, אפשר לפתור אותו איתי צעד אחרי צעד.',''),
('הטעות שעשיתי','הטעות הנפוצה'),('(עשיתי נכון)',''),('אורך המבחן והניקוד האמיתיים לא ידועים לי.','אורך המבחן והניקוד האמיתיים לא ידועים.'),
('המרצה אמר שיש רק כמה נוסחאות בסיסיות, אבל רשימה רשמית לא ראיתי.','אין רשימה רשמית של נוסחאות למבחן.'),
('שאלון Y של תשפ&quot;ג סמסטר א הוא היחיד שלא השתמשנו בו בכלל.',''),
('בכל מבחן שבדקתי','בכל מבחן שנבדק'),('226.2 תת מרחב','6.2 תת מרחב'),('(משמאל, מתחת לפרק)','(ברשימה, מתחת לפרק)')]
DROP=['מסמנים בלשונית','סדר העבודה בשבועות נמצא','בעמודת <strong>מצב</strong>','מקלידים מושג, והחיפוש']
def plain(x):return re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>',' ',x))).strip()
def blank(p):
    e=Image.open(p).convert('L').getextrema();return e[0]>235
def dropcols(t):
    rows=re.findall(r'<tr>(.*?)</tr>',t,re.S);C=[re.findall(r'<t[hd]>.*?</t[hd]>',r,re.S) for r in rows]
    if not C:return t
    kill={i for r in C for i,c in enumerate(r) if 'data-atom="enum"' in c}|{i for i,c in enumerate(C[0]) if plain(c)=='נלמד?'}
    if not kill:return t
    for r,c in zip(rows,C):t=t.replace('<tr>'+r+'</tr>','<tr>'+''.join(x for i,x in enumerate(c) if i not in kill)+'</tr>',1)
    return t
tex=[];pages=[];warn=[]
for slug,s,course,color,kind,title in D:
    h=open(s+'.html').read();names=json.load(open(s+'.json'));parts=h.split('<h1')[1:];assert len(names)<=len(parts)
    if len(names)!=len(parts):print(slug,'h1',len(parts),'tabs',len(names),[plain('<h1'+p.split('</h1>')[0]) for p in parts][-3:])
    ids={}
    for i,t in re.findall(r'<a data-atom="ref" data-ref="file/([0-9a-f-]+)">(.*?)</a>',h):ids[html.unescape(re.sub('<[^>]+>','',t))]=i
    tid=[ids.get(n) or ('toc' if n=='תוכן עניינים' else 't%d'%k) for k,n in enumerate(names)]
    assert len(set(tid))==len(tid),slug
    keep={i for i,n in zip(tid,names) if n not in SKIP};tabs=[];parent=None
    for k,(i,n,p) in enumerate(zip(tid,names,parts)):
        if n in SKIP:continue
        sub=bool(re.match(r'(\d+\.\d+|\d+ |שאלה \d|דף עזר – )',n)) and slug!='mat-practice'
        b='<h1'+p
        for a,c in FIX:b=b.replace(a,c)
        b=re.sub(r'<p><time data-atom.*?</p>\n?','',b)
        b=re.sub(r'<table>.*?</table>',lambda m:dropcols(m.group()),b,flags=re.S)
        for d in DROP:
            b=re.sub(r'<li>(?:(?!<li>).)*?'+re.escape(d)+r'.*?</li>','',b,flags=re.S);b=re.sub(r'<p>(?:(?!</p>).)*?'+re.escape(d)+r'.*?</p>','',b,flags=re.S)
        b=re.sub(r'<h2[^>]*>חיפוש מושגי?ם?</h2>\s*','',b)
        for i2 in set(re.findall(r'data-ref="file/([^"]+)"',b))-keep:
            b=re.sub(r'<tr>(?:(?!<tr>).)*?data-ref="file/'+i2+r'".*?</tr>','',b,flags=re.S)
            for m in re.findall(r'<(?:li|p)>(?:(?!<li>|<p>).)*?data-ref="file/'+i2+r'".*?</(?:li|p)>',b,re.S):warn.append((slug,n,plain(m)[:140]))
            b=re.sub(r'<a data-atom="ref" data-ref="file/'+i2+r'">(.*?)</a>',r'\1',b)
        b=re.sub(r'<a data-atom="ref" data-ref="file/([^"]+)">',r'<a href="#\1">',b)
        def ext(m):
            u,t=m.group(1),m.group(2);q=re.match(r'https://claude\.ai/artifact/(\w+)(#.*)?',u)
            if q:return f'<a href="{SL[q.group(1)]}.html{q.group(2) or ""}">{t}</a>' if q.group(1) in SL else t
            return f'<a href="{u}" target="_blank" rel="noopener">{t}</a>' if u.startswith('http') else m.group()
        b=re.sub(r'<a href="([^"]+)">(.*?)</a>',ext,b,flags=re.S)
        def pic(key,cap,alt):
            n=IM[key];
            if key.startswith('node/') and blank('im/'+n):return ''
            w,hh=Image.open('im/'+n).size;shutil.copy('im/'+n,O+'img/'+n)
            return f'<figure><img src="img/{n}" width="{w}" height="{hh}" loading="lazy" alt="{alt}">'+(f'<figcaption>{cap}</figcaption>' if cap else '')+'</figure>'
        def fig(m):
            c=re.search('<figcaption>(.*?)</figcaption>',m.group(),re.S);c=c.group(1) if c else '';return pic(m.group(1),c,html.escape(plain(c),True))
        b=re.sub(r'<figure data-embed="([^"]+)">.*?</figure>',fig,b,flags=re.S)
        b=re.sub(r'<img src="(blob/[^"]+)"(?: alt="([^"]*)")?[^>]*>',lambda m:pic(m.group(1),'',m.group(2) or ''),b)
        b=re.sub(r'<p>(<figure>.*?</figure>)</p>',r'\1',b,flags=re.S)
        b=re.sub(r'<p>[^<]*@Adam</p>\n?','',b)
        b=''.join(x if x.startswith('<') else re.sub(r'%[A-Z]{2}\b',lambda m:'<bdi dir="ltr">'+m.group()+'</bdi>',x) for x in re.split(r'(<pre>.*?</pre>|<[^>]+>)',b,flags=re.S))
        def tx(m):tex.append(html.unescape(m.group(1)).strip());return f'\x01{len(tex)-1}\x02'
        b=re.sub(r'<pre><code class="language-latex">(.*?)</code></pre>',tx,b,flags=re.S)
        b=b.replace('<details open>','<details>').replace('<table>','<div class="tb"><table>').replace('</table>','</table></div>')
        b=re.sub(r'<thead><tr>(<th></th>)+</tr></thead>','',b)
        b=re.sub(r'<span data-atom="mention".*?</span>','',b)
        tabs.append(dict(id=i,n=n,sub=sub,b=b.strip()))
    pages.append((slug,course,color,kind,title,tabs))
json.dump(tex,open('tex.json','w'));print(subprocess.run(['node','katex.cjs'],capture_output=True,text=True).stdout)
R=json.load(open('texo.json'));print('WARN');[print(' ',w) for w in warn]
def math(b):
    return re.sub('\x01(\\d+)\x02',lambda m:'<div class="mx" dir="ltr">'+(R[int(m.group(1))] or '<code>'+html.escape(tex[int(m.group(1))])+'</code>')+'</div>',b)
e=lambda s:html.escape(s,True)
for slug,course,color,kind,title,tabs in pages:
    other=[p for p in pages if p[1]==course and p[0]!=slug]
    sib=f'<a class="btn" href="{other[0][0]}.html">ל{other[0][3]}</a>' if other else ('<a class="btn" href="https://adamg553.github.io/python-exam-prep/">לתרגול</a>' if course=='cs' else '')
    nav=''.join(f'<a href="#{t["id"]}"{" class=sub" if t["sub"] else ""}>{e(t["n"])}</a>' for t in tabs)
    sec=''.join(f'<section class="tab" id="{t["id"]}" data-n="{e(t["n"])}" hidden>{math(t["b"])}</section>\n' for t in tabs)
    out=f'''<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title><meta name="robots" content="noindex">
<link rel="stylesheet" href="katex/katex.min.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700&display=swap"><link rel="stylesheet" href="material.css">
</head><body style="--c:{color}">
<header><button id="menu" aria-expanded="false" aria-controls="nav">נושאים</button><strong>{e(title)}</strong>{sib}<a class="btn" href="../">לתכנית</a></header>
<div id="lay"><main>{sec}<div id="pn"><a id="prev" class="btn"></a><a id="next" class="btn"></a></div></main><nav id="nav" aria-label="נושאים">{nav}</nav></div>
<button id="find">חיפוש מושג</button>
<dialog id="dlg" aria-label="חיפוש מושג"><div class="q"><input id="q" type="search" placeholder="מה מחפשים?" aria-label="חיפוש מושג" autocomplete="off"><button id="x">סגור</button></div><div id="res"></div></dialog>
<script src="material.js"></script></body></html>'''
    open(O+slug+'.html','w').write(out);print(slug,len(tabs),'tabs',len(out)//1024,'KB','claude' in out.lower() and re.findall('.{30}claude.{30}',out,re.I)[:3])
shutil.copytree('node_modules/katex/dist/fonts',O+'katex/fonts',ignore=shutil.ignore_patterns('*.ttf','*.woff'))
shutil.copy('node_modules/katex/dist/katex.min.css',O+'katex/');shutil.copy('node_modules/katex/LICENSE',O+'katex/')
open(O+'material.css','w').write('''/* always light, same look as the planner */
:root{color-scheme:only light;--bg:#fff;--ink:#141a26;--soft:#f1f3f7;--soft2:#e3e7ee;--mute:#596273;--line:#e3e7ee}
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.65 Rubik,Arial,sans-serif;overflow-x:clip}
button,.btn,input{font:inherit;color:inherit;min-height:40px;border:0;border-radius:10px;background:var(--soft);padding:6px 14px}
button,.btn{cursor:pointer;font-size:15px;font-weight:500;display:inline-flex;align-items:center;text-decoration:none;white-space:nowrap}
button:hover,.btn:hover{background:var(--soft2)}:focus-visible{outline:3px solid #2d7ff9;outline-offset:2px}
header{position:sticky;top:0;z-index:4;display:flex;gap:8px;align-items:center;height:56px;padding-inline:16px;background:var(--bg);border-bottom:1px solid var(--line)}
header strong{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}#menu{display:none}
#lay{display:grid;grid-template-columns:minmax(0,1fr) 290px;max-width:1240px;margin:auto}
#nav{position:sticky;top:56px;height:calc(100dvh - 56px);overflow:auto;padding:12px 8px 90px;border-inline-start:1px solid var(--line);font-size:15px;line-height:1.35}
#nav a{display:block;padding:8px 12px;border-radius:8px;color:inherit;text-decoration:none;font-weight:500}#nav a.sub{padding-inline-start:26px;font-weight:400;color:var(--mute)}
#nav a:hover{background:var(--soft)}#nav a[aria-current]{background:var(--c);color:#fff}
main{padding:20px 28px 110px;min-width:0}.tab{max-width:760px;margin:auto;scroll-margin-top:120px}
h1{font-size:28px;line-height:1.2;margin:4px 0 16px}h2{font-size:21px;line-height:1.3;margin:34px 0 8px;color:var(--c)}h3{font-size:18px;margin:26px 0 6px}h4{margin:20px 0 4px}
h2,h3,h4{scroll-margin-top:70px}p{margin:10px 0}ul,ol{padding-inline-start:26px;margin:10px 0}li{margin:5px 0}li>p{margin:4px 0}
main a:not(.btn){color:var(--c)}
.mx{overflow-x:auto;overflow-y:hidden;padding:4px 0;margin:10px 0}.mx .katex-display{margin:.3em 0}.katex{font-size:1.15em}.katex .cjk_fallback,.katex .hebrew_fallback{font-family:Rubik,Arial,sans-serif}
pre{direction:ltr;text-align:left;overflow-x:auto;background:var(--soft);border-radius:10px;padding:12px 14px;font-size:14.5px;line-height:1.55}
code{font-family:ui-monospace,Consolas,Menlo,monospace;font-size:.92em}:not(pre)>code{direction:ltr;unicode-bidi:isolate;background:var(--soft);border-radius:5px;padding:1px 5px}pre code{font-size:1em}
.tb{overflow-x:auto;margin:14px 0}table{border-collapse:collapse;min-width:min(100%,420px);font-size:15.5px;line-height:1.45}th,td{border:1px solid var(--line);padding:7px 10px;text-align:start;vertical-align:top}th{background:var(--soft);font-weight:500}
figure{margin:16px 0}figure img{display:block;max-width:100%;height:auto;max-height:560px;width:auto;margin:auto;border-radius:8px}figcaption{color:var(--mute);font-size:14px;text-align:center;margin-top:6px}
blockquote{margin:14px 0;padding-inline-start:14px;border-inline-start:3px solid var(--c)}
details{background:var(--soft);border-radius:10px;padding:0 14px;margin:8px 0 20px}li:has(>details){margin-inline-start:-26px}summary{cursor:pointer;padding:9px 0;font-weight:500}details .tb{background:#fff}
#pn{max-width:760px;margin:40px auto 0;display:flex;justify-content:space-between;gap:8px}#pn a{white-space:normal}#pn a:empty{visibility:hidden}
#find{position:fixed;bottom:18px;left:18px;z-index:5;background:var(--ink);color:#fff;border-radius:99px;padding:10px 20px;box-shadow:0 4px 14px #0003}
dialog{border:0;border-radius:14px;padding:14px;width:min(560px,94vw);max-height:80dvh;margin-top:9vh;color:inherit}dialog::backdrop{background:#0006}.q{display:flex;gap:8px}.q input{flex:1;min-width:0;font-size:16px}
#res{overflow:auto;max-height:62dvh;margin-top:8px}#res button{display:block;width:100%;text-align:start;background:none;white-space:normal;padding:9px 10px;border-radius:8px}#res button:hover{background:var(--soft)}#res small{display:block;color:var(--mute);font-weight:400}mark{background:#ffe58a;color:inherit;border-radius:3px}
@media(max-width:860px){#menu{display:inline-flex}#lay{display:block}#nav{display:none;position:fixed;inset:56px 0 0;z-index:3;height:auto;background:var(--bg);border:0}body.nav #nav{display:block}main{padding:14px 16px 110px}header{padding-inline:10px;gap:6px}header .btn,#menu{padding-inline:10px;font-size:14px}header strong{font-size:14px}h1{font-size:24px}}
@media print{header,#nav,#find,#pn{display:none}#lay{display:block}}
''')
open(O+'material.js','w').write('''(()=>{
const $=s=>document.querySelector(s),T=[...document.querySelectorAll('.tab')],N=[...document.querySelectorAll('#nav a')];
function show(first){
 let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch{}
 const el=id&&document.getElementById(id),t=el&&el.closest('.tab')||T[0],i=T.indexOf(t);
 T.forEach(x=>x.hidden=x!==t);
 N.forEach((a,j)=>{if(j===i){a.setAttribute('aria-current','page');if(a.offsetParent)a.parentNode.scrollTop=a.offsetTop-160}else a.removeAttribute('aria-current')});
 for(const [s,j,p] of [['#prev',i-1,'הקודם: '],['#next',i+1,'הבא: ']]){const a=$(s),x=T[j];if(x){a.href='#'+x.id;a.textContent=p+x.dataset.n}else{a.removeAttribute('href');a.textContent=''}}
 menu(false);
 if(el&&el!==t)el.scrollIntoView();else if(!first||id)scrollTo(0,0);
}
function menu(o){document.body.classList.toggle('nav',o);$('#menu').setAttribute('aria-expanded',o);if(o){const a=$('#nav [aria-current]');if(a)a.parentNode.scrollTop=a.offsetTop-160}}
$('#menu').onclick=()=>menu(!document.body.classList.contains('nav'));
N.forEach(a=>a.addEventListener('click',()=>menu(false)));
addEventListener('hashchange',()=>show());
// search: every heading, paragraph and table row, no server
let I;const norm=s=>s.replace(/[\\u0591-\\u05c7]/g,'').replace(/[־–—-]/g,' ').replace(/["'׳״]/g,'').replace(/\\s+/g,' ').toLowerCase();
function index(){I=[];for(const t of T){let h=t.dataset.n;for(const e of t.querySelectorAll('h1,h2,h3,h4,p,li,tr,summary,figcaption')){
 if(e.matches('li')&&e.querySelector('p,li'))continue;if(e.matches('p')&&e.closest('tr'))continue;
 const c=e.cloneNode(true);c.querySelectorAll('.mx').forEach(x=>x.remove());const s=(e.matches('tr')?[...c.children].map(x=>x.textContent).join(' · '):c.textContent).trim();
 const H=/^H/.test(e.tagName);if(H)h=s;if(s)I.push({t,e,s,n:norm(s),h,w:H?2:e.querySelector('strong')?1:0})}}}
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function find(){if(!I)index();const q=norm($('#q').value).trim(),r=$('#res');r.textContent='';if(q.length<2)return;
 const hit=I.filter(x=>x.n.includes(q)).sort((a,b)=>b.w-a.w||a.n.length-b.n.length).slice(0,40);
 if(!hit.length){r.innerHTML='<p>לא נמצא. נסה מילה קצרה יותר.</p>';return}
 for(const x of hit){const b=document.createElement('button'),i=x.s.toLowerCase().indexOf(q),a=Math.max(0,i-50),s=i<0?esc(x.s.slice(0,120)):(a?'…':'')+esc(x.s.slice(a,i))+'<mark>'+esc(x.s.slice(i,i+q.length))+'</mark>'+esc(x.s.slice(i+q.length,i+90));
  b.innerHTML=s+'<small>'+esc(x.t.dataset.n)+(x.h!==x.t.dataset.n&&x.h!==x.s?' · '+esc(x.h):'')+'</small>';
  b.onclick=()=>{$('#dlg').close();history.pushState(null,'','#'+x.t.id);show();for(let d=x.e.closest('details');d;d=d.parentElement.closest('details'))d.open=true;x.e.scrollIntoView({block:'center'})};r.append(b)}}
$('#find').onclick=()=>{$('#dlg').showModal();$('#q').select()};$('#x').onclick=()=>$('#dlg').close();$('#q').oninput=find;
$('#dlg').onclick=e=>{if(e.target===$('#dlg'))$('#dlg').close()};
addEventListener('popstate',()=>show());show(true);
})();
''')
