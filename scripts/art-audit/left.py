# 盘点里判了「重画 / 微调」、现在页面和游戏里还真的看得到的旧图：python3 scripts/art-audit/left.py
#   看得到 = mini-test/out/audit/ui（check-ui 走过的每一页）、out/audit/draw（各个游戏真的画出来的）里出现过；按出现在几页、画多大排先后
import json,glob,os,re,collections
R=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../..'); O=R+'/scripts/mini-test/out/audit/'; V=json.load(open(R+'/scripts/art-audit/verdicts.json')); N=collections.defaultdict(lambda:[set(),0])
def walk(o,page):
    if isinstance(o,dict):
        for k,v in o.items():
            if re.fullmatch(r'[\w/]+/[\w\-]+(\.webp|\.png)?',k): k2=re.sub(r'\.(webp|png)$','',k); w=v.get('w',0) if isinstance(v,dict) else 0; a=N[k2]; a[0].add(page); a[1]=max(a[1],w or 0)
            elif isinstance(v,(dict,list)): walk(v,page)
    elif isinstance(o,list):
        for x in o:
            if isinstance(x,str): walk({x:{}},page)
            else: walk(x,page)
for f in glob.glob(O+'ui/*.json')+glob.glob(O+'draw/*.json'):
    try: walk(json.load(open(f)),os.path.basename(f)[:-5])
    except Exception as e: print('读不了',f,e)
print('看得到的图',len(N)); L=[]
for k,(p,w) in N.items():
    v=V.get(k) or V.get(re.sub(r'^.*sprites/','',k))
    if v and v[0] in('重画','微调'): L.append((v[0],len(p),w,k,v[1][:50],sorted(p)[:5]))
L.sort(key=lambda x:(-x[1]*max(20,x[2]))); print('还看得到的旧图',len(L))
for x in L: print(*x[:3],x[3],x[4],' '.join(x[5]))
