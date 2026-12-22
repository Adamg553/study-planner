import json,glob,base64,re,collections
D='/tmp/claude-tool-results/736d22ba-a467-5d10-94d3-ffbc4282feeb/'
for f in glob.glob(D+'*'):
    try:a=json.load(open(f))
    except Exception as e: print(f,e);continue
    for t in a:
        x=t.get('text','')
        i=x.find('{"verdict"')
        if i<0:continue
        j=json.JSONDecoder().raw_decode(x[i:])[0];s=j['frame']['artifactUrl'].split('/')[-1]
        d=j['data'];h=base64.b64decode(d['bytes_b64']).decode()
        open(s+'.html','w').write(h)
        print('\n##',s,d['name'],d['bytes'],len(h),'\nNOTES',json.dumps(d['notes'],ensure_ascii=False),'\nH1',len(re.findall('<h1',h)),'tabs',len(d['tabNames']),'<hr',h.count('<hr'))
        print(collections.Counter(re.findall(r'<([a-z][a-z0-9]*)',h)).most_common(40))
        print(collections.Counter(re.findall(r'class="([^"]*)"',h)).most_common(12), set(re.findall(r'style="([^"]*)"',h)).__repr__()[:300])
        print('claude links',len(re.findall('claude.ai',h)), re.findall(r'href="[^"]{0,90}',h)[:6])
        open(s+'.json','w').write(json.dumps(d['tabNames'],ensure_ascii=False))
