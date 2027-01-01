#!/usr/bin/env python3
# 主角（己）和小游戏新怪切图：python3 -W ignore scripts/ship-gd.py [名字开头…]（不写 = 全部；加 看 = 只报不存）
#   从 art-inbox/2027-01-01-hero/out/ 切到 public/sprites/gd/<名字>.webp：一张几格排成一行，位置写进 public/sprites/gd/map.json（接进游戏时再搬进代码）
#   按整块归格，不按直线切，所以没有直边；主角每张按「脸有多大」统一大小（定型图 390 高 = 1），脚踩在同一条线上；走、跑、爬按帽顶对齐左右，原地不晃
#   map.json 每条：n 几格、w h 一格多大、ax ay 脚底中间在格子里的位置、k 图比定型缩了多少
import json,sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as N
from scipy.signal import fftconvolve as fc
R=Path(__file__).resolve().parent.parent;IN=R/'art-inbox/2027-01-01-hero';OUT=R/'public/sprites/gd'
WHO={'男':'boy','女':'girl'};SET={'':'','坚果':'nut','冰霜':'frost','烈焰':'flame','稻草':'scare'}
ACT={'转身':'turn','走':'walk','跑':'run','正走':'down','背走':'up','跳':'jump','推':'push','砍':'cut','砸':'smash','射':'shoot','倒':'hurt','乐':'joy','爬':'climb','站':'idle','拿跑':'runh'}
LOOP={'走':6,'跑':6,'拿跑':6,'推':4,'正走':6,'背走':6,'爬':4} # 前几格是循环的，按帽顶对齐
FIX={'男_跑':1.05,'男_拿跑':1.05,'男_背走':1.07,'女_背走':1.07,'男_正走':1.03,'女_正走':1.03,'男_转身':.95,'女_转身':.95,'女_乐':.96} # 量脸会偏的几张（跑步低着头、背影没有脸）：再缩这么多，和走路一样高
K=.6 # 定型 390 高 → 234 高：手机上最大约 78 点，三倍屏正好
def clean(a):
    '''从外面往里，把贴着透明的「浅灰、半透明」毛边清掉（白边、没抠干净的格子底）；不透明的烟、铁皮不动'''
    al=a[:,:,3];v=a[:,:,:3].astype(int);mx=v.max(2);mn=v.min(2);out=al==0;c=(al>0)&(al<215)&(mn>105)&(mx-mn<46);al[N.binary_propagation(N.binary_dilation(out)&(c|out),mask=c|out)&c]=0
TONE={'主角_女冰霜_跑':(135,165,.83)} # 这一张的蓝色比同一套别的动作浓：这段色相的鲜艳度乘一下，换动作时不变色
def tone(a,lo,hi,k):
    q=np.asarray(Image.fromarray(a[:,:,:3]).convert('HSV')).astype(float).copy();h,s=q[:,:,0],q[:,:,1];w=np.clip((h-lo+6)/6,0,1)*np.clip((hi+6-h)/6,0,1)*np.clip((s-40)/50,0,1);q[:,:,1]=s*(1-w*(1-k));a[:,:,:3]=np.asarray(Image.fromarray(q.astype('uint8'),'HSV').convert('RGB'))
def cells(p,c,r,drop=0):
    '''按整块归格：每块看中心在哪一格；比 drop 小的零碎块不要'''
    a=np.asarray(Image.open(p).convert('RGBA')).copy();al=a[:,:,3];al[al<16]=0;clean(a)
    if Path(p).stem in TONE: tone(a,*TONE[Path(p).stem])
    H,W=al.shape;w,h=W/c,H/r
    lab,n=N.label(al>40,np.ones((3,3)));own=np.full(n+1,-1);ids=np.arange(1,n+1);cy=N.center_of_mass(np.ones_like(al),lab,ids);sz=N.sum(al>0,lab,ids)
    for i,(y,x) in zip(ids,cy):
        if sz[i-1]>=max(30,drop): own[i]=min(c-1,int(x//w))+min(r-1,int(y//h))*c
    dist,(iy,ix)=N.distance_transform_edt(lab==0,return_indices=True);near=lab[iy,ix];out=[]
    for k in range(c*r):
        m=(own[near]==k)&((lab>0)|(dist<4));b=a.copy();b[~m]=0;ys,xs=np.where(b[:,:,3]>40)
        if not len(ys): out.append((None,None));continue
        x0,y0=round(k%c*w),round(k//c*h);P=60;g=Image.new('RGBA',(round(w)+P*2,round(h)+P*2));g.paste(Image.fromarray(b).crop((x0-P,y0-P,x0+round(w)+P,y0+round(h)+P)));out.append((g,(xs.min()-x0+P,ys.min()-y0+P,xs.max()+1-x0+P,ys.max()+1-y0+P)))
    return out
def face(who,st):
    im=Image.open(IN/f'ref/定型_{who}{"_"+st if st else ""}.png').convert('L');a=np.asarray(im);ys,xs=np.where(a<230);im=im.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1));im=im.resize((round(im.width*390/im.height),390),3)
    return np.asarray(im)[70:178,int(im.width*.18):int(im.width*.86)]
def headsize(m,T):
    '''定型图的脸在这一格里是几倍大；认不准（侧脸、背面、闭眼）返回 None'''
    b=Image.new('RGBA',m.size,'#fff');b.alpha_composite(m);b=b.convert('L');g=np.asarray(b.resize((b.width//3,b.height//3),4)).astype(float);best=(0,1)
    for rot in(0,-15,15):
        q=N.rotate(g,rot,reshape=False,cval=255,order=1) if rot else g
        for s in np.arange(.82,1.36,.03):
            t=np.asarray(Image.fromarray(T).resize((int(T.shape[1]*s/3),int(T.shape[0]*s/3)),4)).astype(float);t=t-t.mean();o=np.ones_like(t);s1=fc(q,o,'valid');v=np.maximum(fc(q*q,o,'valid')-s1*s1/t.size,t.size*30);v=(fc(q,t[::-1,::-1],'valid')/np.sqrt(v*(t*t).sum())).max()
            if v>best[0]: best=(float(v),float(s))
    return best[1] if best[0]>.58 else None
def top(m):
    a=np.asarray(m)[:,:,3]>60;ys=np.where(a.any(1))[0];t=a[ys[0]:ys[0]+max(6,int(len(ys)*.08))];return float(np.where(t.any(0))[0].mean())
def pack(name,F,meta):
    '''F：每格 (图, 中心 x, 脚线 y)，已经缩好；裁到都放得下的最小格'''
    L=T=Rr=B=0
    for m,cx,fy in F:
        x0,y0,x1,y1=m.getchannel('A').point(lambda v:255*(v>8)).getbbox();L=max(L,cx-x0);Rr=max(Rr,x1-cx);T=max(T,fy-y0);B=max(B,y1-fy)
    L,Rr,T,B=(int(np.ceil(v))+3 for v in(L,Rr,T,B));w,h=L+Rr,T+B;S=Image.new('RGBA',(w*len(F),h))
    for i,(m,cx,fy) in enumerate(F):
        q=m.crop((round(cx)-L,round(fy)-T,round(cx)-L+w,round(fy)-T+h));S.paste(q,(i*w,0))
    a=np.asarray(S).copy();a[a[:,:,3]==0]=0;S=Image.fromarray(a);meta.update(n=len(F),w=w,h=h,ax=L,ay=T);OUT.mkdir(parents=True,exist_ok=True);S.save(OUT/f'{name}.webp',quality=88,method=6,alpha_quality=95);return S
SC={}
def hero(f,dry):
    _,w,act=f.split('_');who,st=w[0],w[1:];C=cells(IN/f'out/{f}.png',3,2,120);T=face(who,st);hs=[headsize(m,T) if m else None for m,b in C];ok=[h for h in hs if h];s=float(np.median(ok)) if len(ok)>1 else None
    if s is None and w!='男' and f'主角_男_{act}' in SC: # 认不出脸（背面、使劲的表情）：和男孩同一套动作比个子
        s0,h0=SC[f'主角_男_{act}'];s=s0*float(np.median([(b[3]-b[1])/q for (m,b),q in zip(C,h0)]))
    s=s or 1.08;SC[f]=(s,[b[3]-b[1] for m,b in C]);s*=FIX.get(f'{w[0]}_{act}',1);k=K/s;F=[]
    if st and (OUT/f'{WHO[who]}_{ACT[act]}.webp').exists(): # 穿套装的：和没穿的同一格比个子、比宽，取中间数
        n0=f'{WHO[who]}_{ACT[act]}';m0=json.loads((OUT/'map.json').read_text())[n0];S0=Image.open(OUT/f'{n0}.webp').convert('RGBA').getchannel('A').point(lambda v:255*(v>60));r=[]
        for i,(m,b) in enumerate(C):
            x0,y0,x1,y1=S0.crop((i*m0['w'],0,(i+1)*m0['w'],m0['h'])).getbbox();r+=[(x1-x0)/(b[2]-b[0]),(y1-y0)/(b[3]-b[1])]
        k=float(np.median(r))*1.01
    for r in(0,1):
        row=C[r*3:r*3+3];foot=max(b[3] for m,b in row if m)
        for j,(m,b) in enumerate(row):
            i=r*3+j;cx=top(m) if i<LOOP.get(act,0) else m.width/2;F.append((m.resize((round(m.width*k),round(m.height*k)),3),cx*k,foot*k))
    n=f'{WHO[who]}{"_"+SET[st] if st else ""}_{ACT[act]}';meta={'k':round(K,3)}
    if not dry: pack(n,F,meta)
    print(n,f'头 {s:.2f}',' '.join(f'{h:.2f}' if h else '-' for h in hs),meta.get('w'),meta.get('h'));return n,meta
# 小游戏的怪和小角色：图名 → (几列, 几行, 怎么对齐, 缩几倍, 小于多少像素的零碎不要, {切出来的名字: 哪几格})
#   foot：每一行共用一条脚线，左右按格子正中；run：同 foot，左右按头顶对齐；mid：上下左右都按格子正中（会飞的）；top：从上往下看的车，按图案和第一格叠齐，宽度统一（有几格画大了画小了）；名字带 _king 的也按图案叠齐
FX=2500 # 动作线、小水滴、小石子比这小；晕眩的星星也不要（游戏里有自己的）
TANK={'大坦克':'stove','铁角车':'horn','火箭车':'rocket','指挥车':'chief','冰霜炮':'frost','幽灵车':'ghost'}
MOB={}
for i,(k,v) in enumerate(TANK.items()): MOB[f'坦克_{i+1}{k}']=(3,2,'top',.6,FX,{f'tk_{v}_u':range(6)});MOB[f'坦克向_{i+1}{k}']=(3,2,'top',.6,FX,{f'tk_{v}_d':range(3),f'tk_{v}_l':range(3,6)})
MOB['坦克_小怪']=(4,2,'top',.5,FX,{'tk_crate_u':range(4),'tk_skate_u':range(4,8)});MOB['坦克向_小怪']=(4,2,'top',.5,FX,{'tk_crate_d':(0,1),'tk_crate_l':(2,3),'tk_skate_d':(4,5),'tk_skate_l':(6,7)})
MOB['坦克_小怪2']=(4,2,'top',.5,FX,{'tk_safe_u':range(4),'tk_broom_u':range(4,8)});MOB['坦克向_小怪2']=(4,2,'top',.5,FX,{'tk_safe_d':(0,1),'tk_safe_l':(2,3),'tk_broom_d':(4,5),'tk_broom_l':(6,7)}) # 保险柜车、扫把车
for i,v in enumerate(['wood','kite','kettle','balloon','teapot']): MOB[f'飞机_{i+1}']=(3,2,'mid',.62,0,{f'pl_{v}':range(3),f'pl_{v}_king':range(3,6)})
MOB['大飞艇']=(2,2,'mid',.7,0,{'pl_picnic':range(4)})
MOB['摩托怪_12']=(4,2,'foot',.8,700,{'mt_boot':range(4),'mt_bucket':range(4,8)});MOB['摩托怪_34']=(4,2,'foot',.8,700,{'mt_cone':range(4),'mt_salt':range(4,8)});MOB['摩托怪_5']=(2,2,'foot',.75,700,{'mt_paint':range(4)})
MOB['南瓜压路机']=(2,2,'foot',.8,0,{'mt_pumpkin':range(4)})
for n,v in {'1毛线帽':'hat','2飞手套':'glove','3刷子刺猬':'brush','4小火炉':'oven'}.items(): MOB['雪地_'+n]=(3,2,'mid' if v=='glove' else 'foot',.5,FX,{'sn_'+v:range(6)})
MOB['大雪怪_A']=(3,2,'foot',.8,0,{'sn_yeti_a':range(6)});MOB['大雪怪_B']=(3,2,'foot',.8,0,{'sn_yeti_b':range(6)})
MOB['割草战车_A']=(2,2,'foot',.7,0,{'rn_mower_a':range(4)});MOB['割草战车_B']=(2,2,'foot',.7,0,{'rn_mower_b':range(4)})
for n,v in {'1背桶虫':'barrel','2核桃':'walnut','3茄子':'eggplant','4仙人掌':'cactus'}.items(): MOB['蘑菇怪_'+n]=(3,2,'foot',.45,FX,{'ms_'+v:range(6)})
for n,v in {'1瓢虫':'lady','2粉蛾':'moth','3独角仙':'beetle','4毛虫':'worm'}.items(): MOB['豆园怪_'+n]=(3,2,'foot',.4,FX,{'pc_'+v:range(6)})
MOB['豆园怪_5怕和吃']=(4,2,'foot',.5,0,{'pc_scare':range(4),'pc_eaten':range(4,8)})
MOB['赛车怪_A']=(4,2,'foot',.8,0,{'rc_foe_a':range(8)});MOB['赛车怪_B']=(4,2,'foot',.8,0,{'rc_foe_b':range(8)});MOB['自己坦克']=(4,2,'mid',.5,0,{'tk_me':range(8)})
MOB['矿工_动']=(3,2,'foot',.7,0,{'gm_mole':range(6)});MOB['木乃伊_补']=(3,2,'foot',.5,700,{'dg_mummy':range(6)});MOB['过马路车_左']=(3,2,'foot',.5,0,{'rd_car_l':range(6)})
MOB['飞机道具']=(3,2,'mid',.36,0,{'pl_item':range(6)});MOB['贪吃蛇身子']=(3,2,'mid',.36,0,{'sk_set':range(6)})
MOB['仓鼠_A']=(3,2,'foot',.42,0,{'pc_ham_r':range(6)});MOB['仓鼠_B']=(4,2,'foot',.48,700,{'pc_ham_d':range(4),'pc_ham_u':range(4,8)})
MOB['泡泡炮手']=(3,2,'foot',.6,700,{'bb_pod':range(6)})
for n,v in {'坚果':'nut','小鸡':'chick','雪球绿':'pea_g','雪球蓝':'pea_b','火娃':'chili','冰娃':'ice','突击队员':'troop'}.items():
    for a,(b,m) in {'跑':('run','run'),'正背走':('walk','run'),'推':('push','foot'),'挖爬':('dig','foot'),'心情':('mood','foot'),'跳飞':('fly','foot'),'跳扔':('jump','foot'),'动作':('act','foot'),'跳':('jump','foot'),'蹲打':('shoot','foot')}.items(): MOB[f'{n}_{a}']=(3,2,m,.55,700,{f'{v}_{b}':range(6)})
PUP={'坚果','小鸡','雪球绿','雪球蓝','火娃','冰娃','突击队员'};PSC={}
def same(f):
    '''小角色每张画得有大有小：拿「跑」第一格的头当尺子，量这一张是几倍大，切的时候除掉'''
    who=f.split('_')[0]
    if who not in PUP or f.endswith('_跑') or not (IN/f'out/{who}_跑.png').exists(): return 1
    if who not in PSC:
        m,b=cells(IN/f'out/{who}_跑.png',3,2,700)[0];q=Image.new('RGBA',m.size,'#fff');q.alpha_composite(m);x0,y0,x1,y1=b;PSC[who]=np.asarray(q.convert('L').crop((x0,y0,x1,y0+int((y1-y0)*.5))))
    T=PSC[who];r=[]
    for m,b in cells(IN/f'out/{f}.png',3,2,700):
        q=Image.new('RGBA',m.size,'#fff');q.alpha_composite(m);q=q.convert('L');g=np.asarray(q.resize((q.width//3,q.height//3),4)).astype(float);best=(0,1)
        for rot in(0,-14,14):
            u=N.rotate(g,rot,reshape=False,cval=255,order=1) if rot else g
            for z in np.arange(.7,1.6,.04):
                t=np.asarray(Image.fromarray(T).resize((int(T.shape[1]*z/3),int(T.shape[0]*z/3)),4)).astype(float)
                if t.shape[0]>=u.shape[0] or t.shape[1]>=u.shape[1]: continue
                t=t-t.mean();o=np.ones_like(t);s1=fc(u,o,'valid');v=np.maximum(fc(u*u,o,'valid')-s1*s1/t.size,t.size*30);v=(fc(u,t[::-1,::-1],'valid')/np.sqrt(v*(t*t).sum())).max()
                if v>best[0]: best=(float(v),float(z))
        r.append(best)
    ok=[z for v,z in r if v>.6];print(f,'头',' '.join(f'{z:.2f}({v:.2f})' for v,z in r));return PFIX.get(f) or (float(np.median(ok)) if ok else 1)
PFIX={'坚果_心情':1.04,'坚果_正背走':.9,'雪球绿_心情':1.12} # 量不准的手写在这里：图名 → 比「跑」大几倍
def shift(A,B):
    '''B 要挪多少才和 A 叠得最齐（缩小四倍后找，两张一样大的格）'''
    g=[]
    for m in(A,B):
        w=Image.new('RGBA',m.size,'#808080');w.alpha_composite(m);v=np.asarray(w.convert('L').resize((m.width//4,m.height//4),4)).astype(float)-128;g.append(v)
    c=fc(g[0],g[1][::-1,::-1],'same');h,w=c.shape;q=c[h//2-22:h//2+23,w//2-22:w//2+23];y,x=np.unravel_index(q.argmax(),q.shape);return (x-22)*4,(y-22)*4
def wide(m,ax):
    '''车身多宽（炮管、小旗子不算）：每一行（ax=0 时每一列）有多少，取大的四分之一处'''
    q=(np.asarray(m)[:,:,3]>60).sum(ax);return float(np.percentile(q[q>0],75))
def mob(f,dry,M):
    c,r,how,k,drop,parts=MOB[f];p=IN/f'out/{f}.png';C=cells(p,c,r,drop);k/=same(f);k0=k;U={}
    if f.startswith('坦克向_'): # 朝下、朝左的：履带一样宽，照朝上那张
        fu=f.replace('坦克向_','坦克_');cu,ru,_,ku,_,pu=MOB[fu];CU=cells(IN/f'out/{fu}.png',cu,ru,drop)
        for a,b in pu.items(): U[a[:-2]]=ku*float(np.median([wide(CU[i][0],1) for i in list(b)[:3]]))
    for n,ix in parts.items():
        F=[];wd=[];k=k0
        if n[:-2] in U:
            ax=1 if n.endswith('_d') else 0;k=U[n[:-2]]/float(np.median([wide(C[i][0],ax) for i in ix]))
        for i in ix:
            m,b=C[i];a=np.asarray(m)[:,:,3]>60;ws=np.sort(a.sum(1))[::-1][:40].mean();wd.append(ws)
        std=float(np.median(wd))
        for j,i in enumerate(ix):
            m,b=C[i];q=(k*.8 if f=='贪吃蛇身子' and i==5 else k)*(std/wd[j] if how=='top' and abs(std/wd[j]-1)<.12 else 1);a=np.asarray(m)[:,:,3]>60
            if how=='mid' and not n.endswith('_king'): cx,fy=m.width/2,m.height/2
            elif how in('top','mid'):
                q0=k*(std/wd[0] if how=='top' and abs(std/wd[0]-1)<.12 else 1);m0,b0=C[ix[0]];one=lambda g,z:g.resize((round(g.width*z/k),round(g.height*z/k)),3)
                X,Y=(b0[0]+b0[2])/2*q0/k,(b0[1]+b0[3])/2*q0/k # 第一格的正中
                S=(1000,1000);p0=Image.new('RGBA',S);p0.paste(one(m0,q0),(round(500-X),round(500-Y)));p1=Image.new('RGBA',S);x1,y1=(b[0]+b[2])/2*q/k,(b[1]+b[3])/2*q/k;p1.paste(one(m,q),(round(500-x1),round(500-y1)));dx,dy=shift(p0,p1);dx,dy=(dx,dy) if max(abs(dx),abs(dy))<40 else (0,0);cx,fy=(x1-dx)/(q/k),(y1-dy)/(q/k)
            else: fy=max(C[t][1][3] for t in ix if t//c==i//c);cx=top(m) if how=='run' else m.width/2
            F.append((m.resize((round(m.width*q),round(m.height*q)),3),cx*q,fy*q))
        meta={}
        if not dry: pack(n,F,meta)
        M[n]=meta;print(n,meta.get('w'),meta.get('h'))
if __name__=='__main__':
    A=[x for x in sys.argv[1:] if x!='看'];dry='看' in sys.argv;mp=OUT/'map.json';M=json.loads(mp.read_text()) if mp.exists() else {}
    OKS=set((IN/'过关.txt').read_text().split())
    for p in sorted((IN/'out').glob('主角_*.png'),key=lambda p:(not p.stem.startswith('主角_男_'),p.stem)):
        f=p.stem
        if f not in OKS or (A and not any(f.startswith(x) for x in A) and not f.startswith('主角_男_')): continue
        if A and not any(f.startswith(x) for x in A):
            if any(x.startswith('主角') for x in A): hero(f,True)
            continue
        n,m=hero(f,dry);M[n]=m
        if not dry: mp.write_text(json.dumps(M,ensure_ascii=False,separators=(',',':'),sort_keys=True)) # 套装要照没穿的那张比大小，边切边存
    for f in MOB:
        if (IN/f'out/{f}.png').exists() and f in OKS and not (A and not any(f.startswith(x) for x in A)): mob(f,dry,M)
    for zh,en in {'坦克':'tank','突击队':'run','闯塔':'tower','雪球':'snow','摩托':'moto','飞机':'plane'}.items(): # 小游戏屋的海报，和 sprites/play/<游戏>.webp 一样大
        f=f'海报_{zh}'
        if f in OKS and (IN/f'out/{f}.png').exists() and not dry and not (A and not any(f.startswith(x) for x in A)): Image.open(IN/f'out/{f}.png').convert('RGB').resize((640,533),3).save(OUT/f'poster_{en}.webp',quality=84,method=6);print(f)
    if not dry: mp.write_text(json.dumps(M,ensure_ascii=False,separators=(',',':'),sort_keys=True))
