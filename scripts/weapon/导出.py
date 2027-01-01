# 全部做完以后跑：把十二种的人、手、效果和数据收成一份，正式接入时直接用 → public/_mock/武器重做/成品/
import json,os,re,subprocess,sys;from PIL import Image
O='../../public/_mock/武器重做/成品/';KS=['kat','grt','mac','lit','glv','arm','claw','ton','rev','can','xbo','rfl']
NM=dict(kat='太刀',grt='巨剑',mac='钝器',lit='光剑',glv='拳套',arm='臂铠',claw='手爪',ton='旋棍',rev='左轮',can='手炮',xbo='弩',rfl='步枪');CL={k:('sword','fist','gun')[i//4] for i,k in enumerate(KS)}
for d in('人','手','效果'): os.makedirs(O+d,exist_ok=True)
s=open('hd2.js').read();i=s.index('const M = {')+10;j=s.index('}[K]; const X',i)+1;M=json.loads(subprocess.check_output(['node','-e',f'console.log(JSON.stringify({s[i:j]}))']))
mul=json.load(open('tmp/p2/倍数.json'));pk={};f='tmp/p2/细量_all.json'
if os.path.exists(f):
    for q in json.load(open(f)):
        if 'proc' in q: pk[q['proc']]=q['pk']
R={'说明':{'k':'图里 1 个像素 = 118/400 个游戏单位','手':'n 近手、f 远手：[x, y, 角度]，角度是武器朝哪边','节奏':'每一下：[到第几毫秒, 用哪张, {u 抬多高}]','专属':'职业专属（TAI-79）还没定，这里先空着；第几下、是不是最后一下已经写好，定了以后填进来就行'},'种类':{}}
def 存(t): Image.open(t[0]).save(t[1],quality=88,method=3)
JOB=[]
for k in KS:
    J=json.load(open(f'tmp/b/{k}.json'));P={}
    for n,p in J.items():
        for d,a in(('人',f'{k}_{n}'),('手',f'H_{k}_{n}')):
            JOB.append((f'tmp/b/{a}.png',f'{O}{d}/{k}_{n}.webp'))
        P[n]={'w':p['w'],'h':p['h'],'脚':round(p['fx'],1),**{q:[round(v,1) for v in p[q][:3]] for q in 'nf' if q in p},**({'z':p['z']} if 'z' in p else {})}
    for c in range(6):
        if os.path.exists(f'tmp/b/F_{k}_{c}.png'): JOB.append((f'tmp/b/F_{k}_{c}.png',f'{O}效果/{k}_{c}.webp'))
    acts=[a for a in M[k]];R['种类'][k]={'名字':NM[k],'职业':CL[k],'普攻倍数':mul[k],'每次打中的机会乘几':pk.get(k),'节奏':M[k],'普攻':[{'动作':a,'第几下':i+1,'最后一下':i==len(acts)-1,'专属':None} for i,a in enumerate(acts)],'姿势':P}
from multiprocessing.pool import ThreadPool
ThreadPool(4).map(存,JOB)
json.dump(R,open(O+'数据.json','w'),ensure_ascii=False,separators=(',',':'));n=sum(os.path.getsize(os.path.join(a,b)) for a,_,l in os.walk(O) for b in l);print('好',len(R['种类']),'种',round(n/1e6,1),'MB')
