import zipfile,glob,re,os,json,hashlib
from dx import M,D
os.makedirs('im',exist_ok=True);out={}
for f in glob.glob(D+'*.docx'):
    s=M[f.split('-')[-2]];z=zipfile.ZipFile(f);x=z.read('word/document.xml').decode()
    rel=dict(re.findall(r'<Relationship Id="([^"]+)"[^>]*Target="([^"]+)"',z.read('word/_rels/document.xml.rels').decode()))
    if not rel: rel={re.search(r'Id="([^"]+)"',r).group(1):re.search(r'Target="([^"]+)"',r).group(1) for r in re.findall('<Relationship [^>]+>',z.read('word/_rels/document.xml.rels').decode())}
    dr=[rel[re.search(r'r:embed="([^"]+)"',d).group(1)] for d in re.findall(r'<w:drawing.*?</w:drawing>',x,re.S)]
    al=[(re.search(r'descr="([^"]*)"',d) or [0,''])[1] for d in re.findall(r'<w:drawing.*?</w:drawing>',x,re.S)]
    h=open(s+'.html').read()
    fg=re.findall(r'<figure data-embed="([^"]+)">|<img src="([^"]+)"',h);fg=[a or b for a,b in fg]
    m={}
    for k,t,a in zip(fg,dr,al):
        m.setdefault(k,set()).add(t)
    bad={k:v for k,v in m.items() if len(v)>1};inv={}
    for k,v in m.items():inv.setdefault(tuple(v),[]).append(k)
    print(s[:4],len(fg),len(dr),'uniq',len(m),'CONFLICT',bad,'shared',[v for v in inv.values() if len(v)>1])
    for k,v in m.items():
        t=list(v)[0];n=s[:4]+'-'+k.split('/')[1]+'.png';open('im/'+n,'wb').write(z.read('word/'+t.replace('/word/','')));out[k]=n
json.dump(out,open('im.json','w'))
