# 素材盘点最后一步：出报告页 public/_mock/素材盘点/index.html 和文字总表 docs/design/2026-12-31-素材盘点.md
#   python3 scripts/art-audit/report.py（先跑 verdicts.py、sheet.py）
import json,os,sys,glob,html,re
from collections import OrderedDict
H=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(H+'/../..');sys.path.insert(0,H);OUT=R+'/public/_mock/素材盘点/'
from groups import build
from rules import DEAD
import info
V=json.load(open(H+'/verdicts.json'));ST=['重画','微调','留用'];e=html.escape
F=json.load(open(R+'/scripts/mini-test/out/audit/files.json'))
G=build();mods=OrderedDict()
for g in G:
    if g['mod'] in info.SKIP or g['id'] in info.SKIP: continue
    mods.setdefault(g['mod'],[]).append(g)
def cnt(g):
    n=dict.fromkeys(ST,0)
    for i in g['items']:
        v=V.get(i['id'])
        if v: n[v[0]]+=1
    return n
def act(g): return next((V[i['id']][2] for i in g['items'] if i['id'] in V and V[i['id']][2]),'')
done=[g for m in mods.values() for g in m if all(i['id'] in V for i in g['items'])]
todo=[g for m in mods.values() for g in m if g not in done]
T=dict.fromkeys(ST,0)
for g in done:
    for k,v in cnt(g).items(): T[k]+=v
tot=sum(T.values());files=sum(len(i['files']) for g in done for i in g['items'])
# 没人用的
dead=[(r,w,[f for f in F if re.search(r,f['p'])]) for r,w in DEAD];dead=[d for d in dead if d[2]]
nd=sum(len(d[2]) for d in dead);kb=lambda fs:sum(f.get('kb',0) for f in fs)
# ── 页面
p=[];w=p.append
w('''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>旧素材盘点</title><style>
body{margin:0;background:#f6f2e6;color:#33291a;font:16px/1.65 -apple-system,"PingFang SC",sans-serif}main{max-width:1240px;margin:auto;padding:20px 16px 80px}
h1{font-size:28px;margin:8px 0}h2{font-size:23px;margin:44px 0 8px;border-top:2px solid #d9cfb4;padding-top:20px}h3{font-size:18px;margin:26px 0 6px}
table{border-collapse:collapse;width:100%;background:#fffdf6;font-size:15px}td,th{border:1px solid #e0d7bf;padding:6px 9px;text-align:left;vertical-align:top}th{background:#efe7d0}
.n{text-align:right;white-space:nowrap}.r{color:#b03224;font-weight:700}.w{color:#a86508;font-weight:700}.k{color:#2f7638;font-weight:700}
.dir{background:#e6efe2;border-left:5px solid #4b8371;padding:10px 14px;margin:10px 0}.act{color:#7a4a10}img{max-width:100%;display:block;margin:10px 0;border:1px solid #d9cfb4}
.sh{display:flex;gap:10px;overflow-x:auto}.sh img{max-height:560px;max-width:92%;height:auto;width:auto;flex:none;align-self:flex-start}nav{line-height:2.1}nav a{margin-right:14px;white-space:nowrap}details{margin:8px 0}summary{cursor:pointer;font-weight:600}
.wrap{overflow-x:auto}small{color:#74553a}</style><main>''')
w(f'<h1>旧素材盘点</h1><p>一共看了 <b>{tot}</b> 件（{files} 张图）：<span class=r>重画 {T["重画"]}</span>、<span class=w>微调 {T["微调"]}</span>、<span class=k>留用 {T["留用"]}</span>。另有 {nd} 张图代码里已经没人用。</p>')
if todo: w(f'<p><b>还没盘完</b>：剩 {len(todo)} 组、{sum(len(g["items"]) for g in todo)} 件，正在接着看。</p>')
for x in info.TOP: w(f'<p>{x}</p>')
w('<p><small>一件 = 同一样东西的几张图（平时和出招、特效的几格算一件）。总览图里左边是放大看细节的，右边绿底上是手机里真的大小；写「约」的是照这一类的一般大小估的，没写「约」的是在真游戏里量的。</small></p>')
w('<nav>'+''.join(f'<a href="#m{i}">{e(m)}</a>' for i,m in enumerate(mods))+'<a href="#turn">转身和凑动作</a><a href="#dead">没人用的图</a><a href="#batch">先做哪批</a></nav>')
w('<h2>总表</h2><div class=wrap><table><tr><th>组<th>件数<th>重画<th>微调<th>留用<th>还缺姿势')
for m,gs in mods.items():
    for g in gs:
        n=cnt(g)
        if g in todo: w(f'<tr><td>{e(g["title"])}<td class=n>{len(g["items"])}<td colspan=4>还没看'); continue
        w(f'<tr><td><a href="#{g["id"]}">{e(g["title"])}</a><td class=n>{len(g["items"])}<td class="n r">{n["重画"] or ""}<td class="n w">{n["微调"] or ""}<td class="n k">{n["留用"] or ""}<td class=act>{"要补" if act(g) else ""}')
w(f'<tr><th>合计<th class=n>{tot}<th class=n>{T["重画"]}<th class=n>{T["微调"]}<th class=n>{T["留用"]}<th></table></div>')
w('<h2 id=batch>先做哪批</h2>'+info.batch_html(e)+f'<p>{e(info.PACK)}</p>')
for i,(m,gs) in enumerate(mods.items()):
    w(f'<h2 id=m{i}>{e(m)}</h2>')
    if info.DIR.get(m): w(f'<div class=dir><b>重新设计的方向：</b>{e(info.DIR[m])}</div>')
    for t,fs in info.SHOTS.get(m,[]):
        fs=[f for f in fs if os.path.exists(OUT+'shots/'+f)]
        if fs: w(f'<h3>真游戏里的样子</h3><p>{e(t)}</p><div class=sh>'+''.join(f'<img loading=lazy src="shots/{f}">' for f in fs)+'</div>')
    for g in gs:
        n=cnt(g);w(f'<h3 id={g["id"]}>{e(g["title"])}（{len(g["items"])} 件：重画 {n["重画"]}、微调 {n["微调"]}、留用 {n["留用"]}）</h3>')
        if g in todo: w('<p>还没看。</p>'); continue
        if act(g): w(f'<p class=act><b>还缺的姿势：</b>{e(act(g))}。</p>')
        for k,c in (('重画','r'),('微调','w'),('留用','k')):
            its=[x for x in g['items'] if V[x['id']][0]==k]
            if not its: continue
            by=OrderedDict()
            for x in its: by.setdefault(V[x['id']][1],[]).append(x)
            w(f'<details{" open" if k!="留用" else ""}><summary class={c}>{k} {len(its)} 件</summary><div class=wrap><table><tr><th>哪几件<th>为什么')
            for why,xs in by.items(): w('<tr><td>'+'、'.join(f'{e(x["name"])}' + (f' <small>{e(x["id"])}</small>' if len(xs)<5 else '') for x in xs)+f'<td>{e(why)}')
            w('</table></div></details>')
        for f in sorted(glob.glob(OUT+f'sheets/{g["id"]}-*.webp'),key=lambda f:int(re.search(r'-(\d+)\.webp',f)[1])): w(f'<a href="sheets/{os.path.basename(f)}"><img loading=lazy src="sheets/{os.path.basename(f)}"></a>')
w('<h2 id=turn>转身和凑动作</h2>'+info.turn_html(e))
w(f'<h2 id=dead>没人用的图（{nd} 张）</h2><p>代码里查不到谁在用，没有评。删之前要先确认线上的旧版本也不用。</p><div class=wrap><table><tr><th>哪些<th>张数<th>大小<th>为什么没人用')
for r,why,fs in dead: w(f'<tr><td><small>{e("、".join(f["p"] for f in fs[:40]))}{" 等" if len(fs)>40 else ""}</small><td class=n>{len(fs)}<td class=n>{kb(fs):.0f} KB<td>{e(why)}')
w('</table></div></main></html>');open(OUT+'index.html','w').write('\n'.join(p))
# ── 文字总表（进仓库）
m=[f'# 旧素材盘点（2026-12-31）','',f'看了 {tot} 件（{files} 张图）：重画 {T["重画"]}、微调 {T["微调"]}、留用 {T["留用"]}；另有 {nd} 张没人用。'+(f'**还剩 {len(todo)} 组没看。**' if todo else ''),'',
 '带图的报告在 `public/_mock/素材盘点/index.html`（不进仓库，重新出：`scripts/art-audit/` 里依次跑 `verdicts.py`、`sheet.py`、`shots.py`、`report.py`；加了新图才先跑 `scan.py`，它会把旧仓库查来的进库日期冲掉）。每一件的结论和理由在 `scripts/art-audit/verdicts.json`。','']
m+=['- '+re.sub('<[^>]+>','',x) for x in info.TOP]+['','## 总表','','| 组 | 件数 | 重画 | 微调 | 留用 | 缺姿势 |','|---|--:|--:|--:|--:|---|']
for g in done: n=cnt(g);m.append(f'| {g["title"]} | {len(g["items"])} | {n["重画"]} | {n["微调"]} | {n["留用"]} | {act(g)} |')
m+=['','## 先做哪批','']+info.batch_md()+['',info.PACK]+['','## 每个模块的方向','']+[f'- **{k}**：{v}' for k,v in info.DIR.items() if k in mods]+['','## 重画和微调的理由','']
for g in done:
    by=OrderedDict()
    for x in g['items']:
        v=V[x['id']]
        if v[0]!='留用': by.setdefault((v[0],v[1]),[]).append(x['name'])
    if by: m+=[f'### {g["title"]}','']+[f'- {k}：{"、".join(xs)}。{why}' for (k,why),xs in sorted(by.items(),key=lambda t:ST.index(t[0][0]))]+['']
m+=['## 转身和凑动作','']+info.turn_md()+['','## 没人用的图','','| 哪些（正则） | 张数 | 为什么 |','|---|--:|---|']+[f'| `{r.replace("|","¦")}` | {len(fs)} | {why} |' for r,why,fs in dead]
open(R+'/docs/design/2026-12-31-素材盘点.md','w').write('\n'.join(m)+'\n')
print(f'{tot} 件：重画 {T["重画"]} 微调 {T["微调"]} 留用 {T["留用"]}；没看 {len(todo)} 组；没人用 {nd} 张')
