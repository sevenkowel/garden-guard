# 十二种武器的快慢、一下多疼、过关率：从试算规则和量好的数里算 → 长短.表()
import json,subprocess,os
P='tmp/p2/'
K=['kat','grt','mac','lit','glv','arm','claw','ton','rev','can','xbo','rfl']
TY={'kat':('sword','katana'),'grt':('sword','great'),'mac':('sword','mace'),'lit':('sword','beam'),'glv':('fist','sword'),'arm':('fist','great'),'claw':('fist','claw'),'ton':('fist','mace'),'rev':('gun','sword'),'can':('gun','mace'),'xbo':('gun','bow'),'rfl':('gun','great')}
NM=dict(kat='太刀',grt='巨剑',mac='钝器',lit='光剑',glv='拳套',arm='臂铠',claw='手爪',ton='旋棍',rev='左轮',can='手炮',xbo='弩',rfl='步枪')
SAY={'kat':('走得快，刀刀相连，最后冲过去','单刀不重'),'grt':('一刀最疼，扫一大片，抡起来不容易被打断','剑客里最慢，走路也慢'),'mac':('第三锤能砸晕','要贴近，起手偏慢'),'lit':('打得最勤，够得远','十二种里每下最轻，挨打更疼一点'),
'glv':('四拳很快，最后一拳打飞','够得最近'),'arm':('一拳很重，砸地能打一片，不容易被打断','慢，走路也慢'),'claw':('很快，抓中了会一直流血','每下轻，格斗家里最轻'),'ton':('前后的怪一起打','样样中等，没有特别突出的'),
'rev':('能边走边打，跳开后补两发大的','子弹轻，一次打一只'),'can':('炸一片，还能打飞','十二种里最慢，开炮时不能走'),'xbo':('一次两支，能穿过三只怪','每支轻'),'rfl':('打得最远，越远越疼','贴脸时变弱，瞄准时不能走')}
js="import('./tmp/p2/public/js/dun/wk.js').then(m=>console.log(JSON.stringify(m.KIND)))"
def 数():
    D=json.loads(subprocess.check_output(['node','-e',js]));M=json.load(open(P+'倍数.json'));win={}
    for f in ('all','轮2枪','轮2剑','轮2光'):
        if os.path.exists(P+f'细量_{f}.json'): win.update({q['nm'][2:]:q['win'] for q in json.load(open(P+f'细量_{f}.json')) if q.get('nm','')[:1]=='新' and q['diff']==2})
    R={}
    for k in K:
        c,t=TY[k];w=D[c][t];h=[a[1]['dmg']*M[k] for act in w['acts'] for a in act[3] if a[1]['t']!='area'];T=sum(a[1] for a in w['acts'])/1000
        if w.get('ammo'): T+=w['re']*sum(len(a[3]) if k!='xbo' else 1 for a in w['acts'])/w['ammo']
        R[k]={'cls':c,'快':len(h)/T,'疼':sum(h)/len(h),'最疼':max(h),'赢':win.get(k)}
    return R
def 表():
    R=数();N={'sword':'剑客','fist':'格斗家','gun':'枪手'};mx={q:max(r[q] for r in R.values()) for q in('快','疼','最疼')};bar=lambda v,m:f'<i class="bar"><b style="width:{max(4,v/m*100):.0f}%"></b></i>'
    o='<table class="cmp"><tr><th></th><th>一秒几下</th><th>平均一下</th><th>最重一下</th><th>王者过关</th></tr>';last=''
    for k in K:
        r=R[k]
        if r['cls']!=last: last=r['cls'];o+=f'<tr class="g"><td colspan="5">{N[last]}</td></tr>'
        o+=f"<tr><td><b>{NM[k]}</b></td><td>{r['快']:.1f}{bar(r['快'],mx['快'])}</td><td>{r['疼']*100:.0f}{bar(r['疼'],mx['疼'])}</td><td>{r['最疼']*100:.0f}{bar(r['最疼'],mx['最疼'])}</td><td>{r['赢']*100:.0f}%</td></tr><tr class='say'><td colspan='5'><span class='up'>长处</span>{SAY[k][0]}　<span class='dn'>短处</span>{SAY[k][1]}</td></tr>"
    return o+'</table>'
if __name__=='__main__':
    for k,r in 数().items(): print(NM[k],{a:(round(b,2) if isinstance(b,float) else b) for a,b in r.items()})
