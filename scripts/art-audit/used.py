# 找「代码里找不到谁在用」的图：python3 scripts/art-audit/used.py
# 名字整个出现在代码里 = 在用；能对上某个拼出来的名字（`${G}dg_${k}_arena.webp`）也算在用；剩下的列出来，再人工查一遍
import re,glob,sys,os
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);R=os.path.abspath(H+'/../..')
from groups import build
src=''
for p in glob.glob(R+'/public/js/**/*.*js',recursive=True)+glob.glob(R+'/public/*.*')+glob.glob(R+'/miniprogram/pages/**/*.*',recursive=True)+glob.glob(R+'/miniprogram/dig/**/*.*',recursive=True)+glob.glob(R+'/miniprogram/*.js'):
    if p.endswith(('.js','.mjs','.css','.html','.wxml','.wxss')): src+=re.sub(r'(^|\s)//[^\n]*',' ',open(p,errors='ignore').read())+'\n'
words=set(re.findall(r'[A-Za-z0-9_]+',src))
T=set()
for s in re.findall(r'[A-Za-z0-9_/]*(?:\$\{(?:[^{}]|\{[^{}]*\})*\}[A-Za-z0-9_/]*)+(?=\.webp|\.png|`|\'|")',src):
    lit=re.split(r'\$\{(?:[^{}]|\{[^{}]*\})*\}',s)
    j=max([k for k,x in enumerate(lit) if '/' in x],default=0); lit=lit[j:]; lit[0]=lit[0].split('/')[-1]   # 只看最后一个斜杠后面
    if sum(len(x.strip('_')) for x in lit)<2 or len(lit)<2: continue
    try: T.add('^'+'[a-z0-9A-Z_]+'.join(re.escape(x.split('/')[-1]) for x in lit)+'$')
    except re.error: pass
T=[re.compile(t) for t in T]; T=[t for t in T if '/' not in t.pattern]
# 'xx_' + k 这种接法
P=[x for x in set(re.findall(r"[`'\"/]([A-Za-z0-9]+(?:_[A-Za-z0-9]+)*_)['\"`]?\s*(?:\+|\$)",src)) if len(x)>=3]
n=0
for g in build():
    if g['id'] in('Z1','W9'): continue
    un=[]
    for i in g['items']:
        ok=False
        for f in i['files']:
            b=f.split('/')[-1].rsplit('.',1)[0]; s=re.sub(r'(_own)?(_b|_a|_l|_m|_r|_f\d+|_idle|_charge|_breath)?$','',b)
            if b in words or s in words or any(t.match(b) for t in T): ok=True;break
            t=s.split('_')   # 去掉前面一两段、剩下的是个名字，且前面那段在代码里出现过
            if any('_'.join(t[k:]) in words and any(p.endswith('_'.join(t[:k])+'_') for p in P) for k in range(1,len(t))): ok=True;break
        if not ok: un.append(i['id'])
    if un: n+=len(un); print(g['id'],len(un),'/',len(g['items']),' '.join(x.split('/')[-1] for x in un)[:1500])
print('一共',n)
if len(sys.argv)>1: print([t.pattern for t in T if any(t.match(a) for a in sys.argv[1:])],[p for p in P if any(p in a for a in sys.argv[1:])])
