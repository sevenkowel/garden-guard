# 素材盘点第 1 步：哪些图代码里找得到。python3 scripts/art-audit/scan.py → out/audit/files.json
import re,os,json,subprocess,sys
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));SP=R+'/public/sprites/';OUT=R+'/scripts/mini-test/out/audit/'
from PIL import Image
files=[]
for d,_,fs in os.walk(SP):
    if '/voice' in d or '/fonts' in d or '/_next' in d: continue
    files+= [os.path.join(d,f)[len(SP):] for f in fs if f.endswith(('.webp','.png','.jpg'))]
files.sort()
# 代码：网页全部脚本、样式、首页，小程序自己的界面，服务器
src={}
for base,ex in [('public/js',('.js','.mjs')),('miniprogram',('.js','.wxml','.wxss','.json')),('admin/public',('.js','.html','.css'))]:
    for d,_,fs in os.walk(R+'/'+base):
        if '/lib' in d or 'miniprogram/web' in d: continue
        for f in fs:
            if f.endswith(ex): p=os.path.join(d,f); src[p[len(R)+1:]]=open(p,errors='ignore').read()
for f in ['public/styles.css','public/door.css','public/door.js','public/index.html','public/sw.js','server.js']: src[f]=open(R+'/'+f).read()
blob='\n'.join(src.values())
lit=set(re.findall(r'[\w\-/]+',blob)); words=set(re.findall(r'\w+',blob))
pre=set(re.findall(r'(\w+)_\$\{',blob)); fulls=set(re.findall(r'[\w\-/]+\.(?:webp|png|jpg)',blob)); fulls|={x.split('sprites/')[-1] for x in fulls}
# 模板：`/sprites/a/${x}_b.webp` → 正则
tpl=[]
for m in re.finditer(r'[`"\'(]([^`"\'()\s]*sprites/[^`"\'()\s]*)',blob):
    s=m.group(1); s=s[s.index('sprites/')+8:]
    if '$' in s: tpl.append(s)
def used(f):
    b=re.sub(r'\.\w+$','',f); n=b.split('/')[-1]; 
    if b in lit or f in fulls: return 'full'
    if n in words: return 'name'
    # 去掉常见的尾巴再找
    m=n
    for _ in range(3):
        m2=re.sub(r'_(a|b|c|f\d+|idle|charge|breath|wide|s|x2|\d+|boy|girl|r|l|m|on|off|open|closed|v|h)$','',m)
        if m2==m: break
        m=m2
        if m in words or b[:len(b)-len(n)]+m in lit: return 'stem:'+m
    m=re.sub(r'\d+$','',n)
    if m!=n and m in words: return 'num:'+m
    # 拆成两半，两半都在代码里
    ps=n.split('_')
    for i in range(1,len(ps)):
        a,c='_'.join(ps[:i]),'_'.join(ps[i:])
        if a in pre and (c in words or re.sub(r'_(a|b|s|idle|breath|charge|f\d)$','',c) in words): return 'tpl:'+a
    return ''
dates={};cur=''
first={}
for l in subprocess.run(['git','-c','core.quotepath=off','log','--format=@%cs','--name-only','--relative','--','public/sprites'],cwd=R,capture_output=True,text=True).stdout.split('\n'):
    if l[:1]=='@': cur=l[1:]
    elif l: 
        k=l[len('public/sprites/'):]; dates.setdefault(k,cur); first[k]=cur
out=[]
_u={f:used(f) for f in files}
for f in files:
    im=Image.open(SP+f); out.append(dict(p=f,w=im.width,h=im.height,kb=round(os.path.getsize(SP+f)/1024,1),d=dates.get(f,''),d0=first.get(f,''),u=_u[f]))
json.dump(out,open(OUT+'files.json','w'),ensure_ascii=False)
from collections import Counter,defaultdict
g=defaultdict(lambda:[0,0]); 
for o in out: g[o['p'].split('/')[0]][0]+=1; g[o['p'].split('/')[0]][1]+= not o['u']
print({k:tuple(v) for k,v in g.items()})
for k in g: print(k,[o['p'].split('/',1)[1] for o in out if not o['u'] and o['p'].startswith(k+'/')][:60])
