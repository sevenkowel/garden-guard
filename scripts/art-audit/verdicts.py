# 逐件结论。每组写一个默认（多数是留用）和一张「例外」表；没写到的用默认。跑它会查编号对不对，写出 verdicts.json 给 sheet.py、report.py 用
#   python3 scripts/art-audit/verdicts.py
import json,os,sys,importlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from groups import build
R,W,K='重画','微调','留用'
V={}      # 组号 → (默认结论, 默认理由, 缺动作说明或空, {件: (结论, 理由)})
def g(id,d,why,ex=None,act=''): V[id]=(d,why,act,ex or {})
def many(c,why,s): return {x:(c,why) for x in s.split()}
for m in ('v_first','v_adv','v_raid','v_play','v_rest','v_ui','v_dun'):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),m+'.py')): importlib.import_module(m).fill(g,many,R,W,K)
if __name__=='__main__':
    o={}; bad=[]
    for G in build():
        if G['id'] not in V: print('还没写结论',G['id'],G['title'],len(G['items'])); continue
        d,why,act,ex=V[G['id']]; ids=[i['id'] for i in G['items']]; short={}
        for i in ids: short.setdefault(i.split('/')[-1],[]).append(i)
        m={}
        for k,v in ex.items():
            t=[k] if k in ids else short.get(k,[])
            if not t: bad.append((G['id'],k))
            for x in t: m[x]=v
        n={R:0,W:0,K:0}
        for i in ids: c,r=m.get(i,(d,why)); o[i]=[c,r,act]; n[c]+=1
        print(G['id'],G['title'],len(ids),*[f'{k}{n[k]}' for k in n],'补姿势' if act else '')
    json.dump(o,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'verdicts.json'),'w'),ensure_ascii=False,indent=0)
    if bad: print('编号对不上',bad); sys.exit(1)
