# 素材盘点：怎么分组。一组 = 一个模块里的一类；一件 = 同一样东西的几张（平时 / 出招、分格的几格算一件）
import json,os,re
from collections import OrderedDict
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));A=R+'/scripts/mini-test/out/audit/'
SUF=[r'_f\d+$',r'_(a|b)$',r'_(idle|charge|breath)$',r'_(l|m|r)$']
def stem(p,suf=SUF):
    b=re.sub(r'\.\w+$','',p)
    for s in suf: b=re.sub(s,'',b)
    return b
def build():
    F=json.load(open(A+'files.json')); NM=json.load(open(A+'names.json'))['N']; have={f['p'] for f in F}
    DEAD=[re.compile(x) for x,_ in dead()]
    alive=[f for f in F if not any(r.search(f['p']) for r in DEAD)]
    G=[]; seen=set()
    def add(id,title,pat,mod,no=None,suf=SUF,**kw):
        r=re.compile(pat); n=re.compile(no) if no else None; g=OrderedDict()
        for f in alive:
            if f['p'] in seen or not r.search(f['p']) or (n and n.search(f['p'])): continue
            seen.add(f['p']); g.setdefault(stem(f['p'],suf).replace('_own',''),[]).append(f)
        its=[]
        for k,v in g.items():
            v.sort(key=lambda f:(len(f['p']),f['p'])); f=v[0]; key=k
            its.append(dict(id=re.sub(r'\.\w+$','',f['p']) if len(v)==1 else k,name=NM.get(key) or NM.get(re.sub(r'\.\w+$','',f['p'])) or k.split('/')[-1],files=[x['p'] for x in v],d=max(x['d'] for x in v),d0=min(x['d0'] for x in v),w=f['w'],h=f['h'],kb=sum(x['kb'] for x in v),mod=mod,**({'size':kw['size']} if 'size' in kw else {})))
        G.append(dict(id=id,title=title,mod=mod,items=its,**{k:v for k,v in kw.items() if k!='size'}))
    from rules import rules; from cn import cn
    rules(add)
    left=[f['p'] for f in alive if f['p'] not in seen]
    json.dump(left,open(A+'left.json','w'),ensure_ascii=False,indent=0)
    for g in G:
        for i in g['items']: i['name']=cn(i['name'],i['id'])
    return [g for g in G if g['items']]
def dead():
    from rules import DEAD
    return DEAD
