# 第二轮页面：python3 gen3.py → public/_mock/武器重做/第二轮.html（数字从 tmp/p2 里读）
import json,os,re;from gen import tab,CSS,OUT,NM
import 武器切,长短;SUF=武器切.SUF;P='tmp/p2/'
K={'kat':('sword','太刀','katana','右手一把，左手空着','青白刀光','五下连着走，最后一下从怪身上冲过去'),'grt':('sword','巨剑','great','两手一把，扛在肩上','熔岩红','一记横扫，一记砸地'),'mac':('sword','钝器','mace','两手一把长柄锤','紫色','左抡、右抡，第三锤跳起来砸晕'),'lit':('sword','光剑','beam','右手一把，左手空着','青白','四下，每下闪两次，最后一刺'),
'glv':('fist','拳套','sword','一手一只，护在胸前','火红','四拳，最后一拳跳起来打飞'),'arm':('fist','臂铠','great','两条胳膊各一只','琥珀','一记重拳，一记跳起砸地'),'claw':('fist','手爪','claw','一手一只，伏得很低','紫色','三下抓，再扑过去撕一个叉'),'ton':('fist','旋棍','mace','一手一根，收着时贴小臂，打的时候甩出去','天蓝','左右甩，最后跳起来前后一起打'),
'rev':('gun','左轮','sword','一手一把','金色','左右轮着开；跳开以后补两发大子弹'),'can':('gun','手炮','mace','两手一门，夹在腰边','橙色','站稳轰一炮，被顶得后仰'),'xbo':('gun','弩','bow','两手一把','青色','一次两支，穿过去；跳开以后一支大的'),'rfl':('gun','步枪','great','两手一把，抵在肩上','蓝色','一枪一枪瞄着打；跳开以后单膝跪地打一枪重的')}
ex=lambda f:os.path.exists(OUT+f)
def rows(c): return json.load(open(P+f'量_{c}.json'))
MUL=json.load(open(P+'倍数.json'));TR=json.load(open(P+'触发.json'));FN={q['nm']+q['cls']+str(q['diff']):q for f in ('all','轮2枪','轮2剑','轮2光') if os.path.exists(P+f'细量_{f}.json') for q in json.load(open(P+f'细量_{f}.json')) if 'nm' in q};PR={q['proc']:q for q in (json.load(open(P+'细量_all.json')) if os.path.exists(P+'细量_all.json') else []) if 'proc' in q}
NOTE=json.load(open('备注.json')) if os.path.exists('备注.json') else {}
b='<h1>武器重做：十二种武器做好了</h1><p><a href="index.html">第一轮的总方案</a>　<a href="武器表.html">75 把武器一把一把看</a>　<a href="附录.html">第一轮的附录</a></p>'
b+='<p><b>十二种都画好了</b>，每种都放进真的副本里录了 4 秒。人和武器分开画，手的位置记成数字，同一种的几把可以直接换着拿。<b>还没有动游戏代码。</b></p><nav>'+''.join(f'<a href="#{k}">{K[k][1]}</a>' for k in K)+'<a href="#v">谁快谁重</a><a href="#n">数字</a><a href="#g">+20 的龙</a><a href="#w">图怎么画的</a><a href="#r">检查记录</a><a href="#c">接进游戏要改哪里</a></nav>'
b+='<h2 id="v">十二种武器，各有长短</h2><p>轻的打得勤，重的一下很疼，算下来打完一趟的时间差不多，王者难度过关率在 79% 到 88% 之间。</p>'+长短.表()+'<p class="s">“一下”的数字是攻击力的百分之几：100 就是和攻击力一样多。带子弹的把装子弹的时间也算进去了；砸地的余波、步枪越远越疼没算。过关率是电脑假人每种打 200 趟量的，会有 ±6% 的误差。</p>'
for c in ('sword','fist','gun'):
    b+=f'<h2>{NM[c]}</h2>'
    for k in K:
        if K[k][0]!=c: continue
        _,n,_,g,col,mv=K[k];b+=f'<h3 id="{k}">{n}</h3><p>{g}。{mv}。光是{col}的。</p>'
        if ex(f'图2/{k}.mp4'): b+=f'<video src="图2/{k}.mp4" poster="图2/{k}_封.webp" autoplay muted loop playsinline controls></video>'
        if ex(f'图2/{k}_六把.webp'): b+=f'<p class="s">同一种的换着拿（上：站着，下：打出去）</p><img src="图2/{k}_六把.webp" loading="lazy" alt="{n}六把">'
        b+=f'<details><summary>一格一格看、全部姿势、效果</summary>'+''.join(f'<p class="s">{t}</p><img src="图2/{k}_{f}.webp" loading="lazy" alt="{n}{t}">' for f,t in(('逐格','录像一格一格'),('姿势','全部姿势'),('效果','效果')) if ex(f'图2/{k}_{f}.webp'))+'</details>'
b+='<h2 id="n">数字</h2><p>假人会看招躲开、会走位、会喝药。五个地方各一处副本，每个数是 70 趟的平均。括号里是打小怪、打大王各用几秒。</p>'
D=['普通','勇士','王者'];spread=[]
for c in ('sword','fist','gun'):
    J=rows(c);R={r['name']+str(r['diff']):r for r in J['rows']};t=[]
    ks=[k for k in K if K[k][0]==c]
    for d in range(3):
        v=[R['新 '+K[k][2]+str(d)]['time'] for k in ks];spread.append((max(v)/min(v)-1)*100)
    def cell(r): return f"{r['time']:.0f} 秒（{r['mob']:.0f} / {r['boss']:.0f}）"
    o=[[f'现在四种的平均']+[f"{J['base'][d]:.0f} 秒" for d in range(3)]]
    b+=f'<h3>{NM[c]}</h3>'+tab(['']+D+['普攻占几成'],[[K[k][1]]+[cell(R['新 '+K[k][2]+str(d)]) for d in range(3)]+[f"{sum(R['新 '+K[k][2]+str(d)]['wps']/(R['新 '+K[k][2]+str(d)]['wps']+R['新 '+K[k][2]+str(d)]['kps']) for d in range(3))/3*100:.0f}%"] for k in ks]+[o[0]+['']])
b+=f'<p><b>同一个职业的四种，整趟时间最多差 {max(spread):.0f}%</b>（要求是 10% 以内）。</p>'
b+='<h3>技能的伤害，和今天的平均比</h3><p>“臂铠、巨剑、步枪让技能多疼 16%”去掉了，技能不看武器。下面是每秒的技能伤害，单位是攻击力的几倍。</p>'
t=[]
for c in ('sword','fist','gun'):
    J=rows(c);R={r['name']+str(r['diff']):r for r in J['rows']};ks=[k for k in K if K[k][0]==c]
    nw=[sum(R['新 '+K[k][2]+str(d)]['kps'] for k in ks)/4 for d in range(3)];t.append([NM[c]]+[f"{J['oldSkill'][d]:.2f} → {nw[d]:.2f}（{(nw[d]/J['oldSkill'][d]-1)*100:+.0f}%）" for d in range(3)])
b+=tab(['现在 → 以后']+D,t)
if FN:
    b+='<h3>王者难度的胜率</h3><p>每样 200 趟，误差大约 ±6%。</p>'
    b+=tab(['','现在的武器','以后的武器'],[[NM[c],'、'.join(f"{ {'katana':'快的','great':'重的','mace':'钝的'}[q['nm'][2:]]} {q['win']*100:.0f}%" for q in FN.values() if q['cls']==c and q['nm'][0]=='旧'),'、'.join(f"{K[q['nm'][2:]][1]} {q['win']*100:.0f}%" for q in FN.values() if q['cls']==c and q['nm'][0]=='新')] for c in ('sword','fist','gun')])+NOTE.get('win','')
b+='<h3>“每打中一下有几成机会……”怎么对齐</h3><p>打得快的武器一分钟触发得多。每种乘一个数，让一分钟触发的次数和今天差不多。</p>'
b+=tab(['','不调的话，是今天的几倍','机会乘几','调完以后'],[[K[k][1],f"{TR[k]['mean']:.2f}",f"×{PR[k]['pk']:.2f}" if k in PR else f"×{1/TR[k]['mean']:.2f}（算的）",f"{PR[k]['avg']:.2f}" if k in PR else '—'] for k in K if k in TR])
b+='<h3>第三处副本多一把，原来三把难不难出</h3>'+tab(['','一趟平均出几把（原来的每一把）'],[['今天','0.396'],['加了新的，什么都不改','0.309'],['加了新的，机会一起往上调','0.396']])+'<p>调法：第三处的大王多三分之一的机会再出一件这里的；别的来源从 12% 调到 12.9%，宝箱从 20% 调到 21.4%。</p>'
b+='<h2 id="g">光剑加上 +20 的光龙，乱不乱</h2>'+NOTE.get('glow','<p>还没看。</p>')
b+='<h2 id="w">图是怎么画的</h2><p>人物和多数武器是用出图工具画的。<b>弩是在电脑上用程序一笔一笔画的，因为出图工具不肯画弩。</b>左轮也被它拦过，所以是拿画好的枪在电脑上改出来的。</p>'
b+='<h2 id="r">检查记录</h2>'+NOTE.get('check','')
b+='<h2 id="c">接进游戏要改哪里</h2>'+NOTE.get('code','')
css=CSS+'video,main img{max-width:100%;border-radius:8px;display:block}video{width:844px}details{margin:6px 0 18px}summary{cursor:pointer;color:#1c6b57;font-weight:600}table.cmp{min-width:0!important;width:100%;max-width:760px;border-collapse:collapse;table-layout:fixed;font-size:15px}.cmp th,.cmp td{padding:7px 5px;border:0;text-align:left;white-space:normal}.cmp th{font-size:13px}.cmp tr.g td{background:#1c6b57;color:#fff;font-weight:700}.cmp tr.say td{padding:0 5px 10px;font-size:14px;border-bottom:1px solid #d8d2c0}.up,.dn{font-size:12px;border-radius:4px;padding:1px 5px;margin-right:4px;color:#fff;background:#2c7a4b}.dn{background:#a5522c}.bar{display:block;height:6px;background:#e4dfd0;border-radius:3px;margin-top:3px}.bar b{display:block;height:6px;background:#d9952b;border-radius:3px}@media(max-width:700px){table{min-width:0}th,td{font-size:13px;padding:5px 4px}}nav a{display:inline-block;padding:8px 10px}'
open(OUT+'第二轮.html','w').write(f'<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>武器重做 第二轮</title><style>{css}</style><main>{b}</main></html>\n');print('好',max(spread))
