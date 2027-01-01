#!/usr/bin/env python3
# 旧地下城、爬塔重画的图（2027-01-01）：python3 -W ignore scripts/ship-olddun.py [名字开头…]（不写 = 全部；加 看 = 只报不存）
#   从 art-inbox/2027-01-01-olddun/out/ 切到 public/sprites/od/，只切写进 过关.txt 的；每格多大、脚底在哪写进 public/sprites/od/map.json
#   主角补的三张（跑着打 runatk、转圈 spin、套装转身 turn）和 scripts/ship-gd.py 切的那批同一个大小、同一条脚线，那边的文件不动
#   怪：m_<怪>（重画的，9 格）、t_<怪>（留用的怪补一张正面）、b_<大王>（13 格）；脚底中间对齐，左右按身子
#   横幅：cut_<boy|girl>_<武器或套装>；战场 arena_*；小图 ui_*
import importlib.util,json,sys
from pathlib import Path
import numpy as np
from PIL import Image
R=Path(__file__).resolve().parent.parent;IN=R/'art-inbox/2027-01-01-olddun';OUT=R/'public/sprites/od';GD=R/'public/sprites/gd'
sp=importlib.util.spec_from_file_location('gd',R/'scripts/ship-gd.py');gd=importlib.util.module_from_spec(sp);sp.loader.exec_module(gd);gd.OUT=OUT;gd.IN=IN
GM=json.loads((GD/'map.json').read_text());ACT={'跑打':'runatk','转圈':'spin','转身':'turn'};K=gd.K
def pack(name,F,meta):
    '''同 ship-gd.py 的 pack，多一条：一行超过 4000 像素就排成几行（有的手机单张图最宽 4096），c 是一行几格'''
    s0=gd.pack(name,F,meta);n,w,h=meta['n'],meta['w'],meta['h'];c=n
    if n*w>4000:
        c=min(4000//w,-(-n//2));q=Image.new('RGBA',(c*w,-(-n//c)*h))
        for i in range(n): q.paste(s0.crop((i*w,0,(i+1)*w,h)),(i%c*w,i//c*h))
        q.save(OUT/f'{name}.webp',quality=88,method=6,alpha_quality=95)
    meta['c']=c
bb=lambda m,t=60:m.getchannel('A').point(lambda v:255*(v>t)).getbbox()
def gcell(n,i):
    m=GM[n];return Image.open(GD/f'{n}.webp').convert('RGBA').crop((i*m['w'],0,(i+1)*m['w'],m['h']))
FIX={} # 图名 → 再乘几倍（量不准的手写）
def hero(f,dry,M):
    '''大小照 gd 里同一个人同一格比：跑着打比跑步，转身比没穿套装的转身，转圈比男孩的转圈（男孩的比脸）'''
    _,w,act=f.split('_');who,st=w[0],w[1:];base=f'{gd.WHO[who]}{"_"+gd.SET[st] if st else ""}';C=gd.cells(IN/f'out/{f}.png',3,2,120);r=[]
    if act=='转圈':
        if w=='男': T=gd.face(who,st);hs=[gd.headsize(C[i][0],T) for i in(0,1,5)];hs=[h for h in hs if h];k=K/float(np.median(hs))*FIX.get(f,1);print(' 脸',hs)
        else:
            m0=M['boy_spin'];S=Image.open(OUT/'boy_spin.webp').convert('RGBA')
            for i,(m,b) in enumerate(C): a=bb(S.crop((i%m0['c']*m0['w'],i//m0['c']*m0['h'],(i%m0['c']+1)*m0['w'],(i//m0['c']+1)*m0['h'])));r+=[(a[2]-a[0])/(b[2]-b[0]),(a[3]-a[1])/(b[3]-b[1])]
            k=float(np.median(r))*FIX.get(f,1)
    else:
        n0=f'{base}_run' if act=='跑打' else f'{gd.WHO[who]}_turn'
        for i,(m,b) in enumerate(C): a=bb(gcell(n0,i));r.append((a[3]-a[1])/(b[3]-b[1]))
        k=float(np.median(r))*(1.01 if act=='转身' else 1)*FIX.get(f,1)
    F=[]
    for q in(0,1):
        row=C[q*3:q*3+3];foot=max(b[3] for m,b in row)
        for m,b in row: F.append((m.resize((round(m.width*k),round(m.height*k)),3),(gd.top(m) if act=='跑打' else hip(m))*k,foot*k))
    n=f'{base}_{ACT[act]}';meta={}
    if not dry: pack(n,F,meta);M[n]=meta
    print(n,f'缩 {k:.3f}',' '.join(f'{v:.2f}' for v in r),meta.get('w'),meta.get('h'))
def hip(m):
    '''身子正中：腰那一带（从脚往上三成到四成半）的中间，胳膊、辫子不算'''
    a=np.asarray(m)[:,:,3]>60;ys=np.where(a.any(1))[0];h=ys[-1]-ys[0];b=a[int(ys[-1]-h*.45):int(ys[-1]-h*.28)];xs=np.where(b.any(0))[0];return float((xs[0]+xs[-1])/2)
def feet(m):
    a=np.asarray(m)[:,:,3]>60;ys=np.where(a.any(1))[0];h=ys[-1]-ys[0];xs=np.where(a[int(ys[-1]-h*.6):].any(0))[0];return float((xs[0]+xs[-1])/2)
# 打架的整张画（连人带家伙，9 格）：主角_<谁>_打<家伙> → <人>_f_<武器>；后脚的鞋尖每格钉在同一个地方，只有前脚往前迈
FG={'小铲子':'shovel','水壶':'can','骑士剑':'knight','法杖':'staff','弓':'bow','木剑':'sword','太阳法杖':'sun_staff','冰霜锄':'frost_hoe','弹弓':'slingshot','彗星水壶':'comet_can','藤鞭':'vine_whip','大木锤':'hammer','雷霆耙':'thunder_rake','坚果棒':'nut','冰霜剑':'frost','火把':'flame','叉子':'scare'}
NEWN={'boy_f_sword':'boy_f_sword2'} # 格子大小变了、线上又有同名图的，换个文件名（后面加 2，od-man.js 先找带 2 的），不盖线上的
# 画出来的脚距比标准宽几个点、个子高几个点：{图名: {第几格: (两脚收拢百分之几, 身子降百分之几)}}。髋以下顺着腿连续地收，鞋整只平移、不剪开；髋以上原样往下坐
TUCK={f:{int(i):tuple(v) for i,v in t.items()} for f,t in json.loads((R/'scripts/od-tuck.json').read_text()).items()} # 量出来的，一套一行（art-inbox/2027-01-01-olddun/量版.py 存）
SIZE=json.loads((R/'scripts/od-size.json').read_text()) # 每格缩几倍：九格的头要一样大（scripts/od-head.py 量）
def tuck(m,sh,foot,H,near,down):
    from scipy.ndimage import map_coordinates as mc
    a=np.asarray(m).astype(float);h,w=a.shape[:2];a[...,:3]*=a[...,3:]/255;hip,ank=foot-.33*H,foot-.12*H;D=down/100*H;N=near/200*H;y=np.arange(h,dtype=float)
    ys=np.interp(y,[0,hip+D,ank,h],[-D,hip,ank,h]) # 每一行从原图哪一行取
    s=np.interp(ys,[hip,ank],[0,1]);l,r=sh[0],sh[-1];x=np.arange(w,dtype=float);X=np.empty((h,w))
    for i in range(h): n=N*s[i];X[i]=np.interp(x,[l[0]+n-900,l[1]+n,r[0]-n,r[1]-n+900],[l[0]-900,l[1],r[0],r[1]+900])
    q=np.stack([mc(a[...,c],[np.repeat(ys[:,None],w,1),X],order=3,mode='constant',prefilter=True) for c in range(4)],-1).clip(0,255);A=q[...,3:];q[...,:3]=np.where(A>0,q[...,:3]*255/np.maximum(A,1),0);return Image.fromarray(q.clip(0,255).astype('uint8'))
def boots(m,foot,z,B=55):
    '''两只鞋的左右边（z = 原图一个点等于几个成品点的倒数）：脚边会垂着锤头、剑尖，所以宽窄像鞋的才算，多出来的留离身子近的两个；认不出两只就只返回连在一起的那一块'''
    a=np.asarray(m)[:,:,3]>128;lab,n=gd.N.label(a[round(foot-24*z):round(foot+3*z)],np.ones((3,3)));L=[]
    for q in range(1,n+1):
        ys,xs=np.where(lab==q)
        if len(xs)>150*z*z: L.append((int(xs.min()),int(xs.max())))
    H=207*z;xs=np.where(a[round(foot-H*.95):round(foot-H*.45)])[1];X=float(np.median(xs));d=lambda q:abs((q[0]+q[1])/2-X);C=sorted((q for q in L if .38*B*z<q[1]-q[0]<1.75*B*z and d(q)<.6*H),key=d)[:2]
    return sorted(C) if len(C)==2 else sorted(L,key=d)[:1]
def fight(f,dry,M):
    _,w,act=f.split('_');who,st=w[0],w[1:];base=f'{gd.WHO[who]}{"_"+gd.SET[st] if st else ""}';C=gd.cells(IN/f'out/{f}.png',3,3,120);ks=SIZE[f];F=[];S=[]
    for i,(m,b) in enumerate(C):
        k=ks[i]
        if i in TUCK.get(f,{}): fo=max(C[j][1][3] for j in range(i//3*3,i//3*3+3));m=tuck(m,boots(m,fo,1/k),fo,207/k,*TUCK[f][i])
        m=m.resize((round(m.width*k),round(m.height*k)),3);foot=round(max(C[j][1][3] for j in range(i//3*3,i//3*3+3))*k);L=boots(m,foot,1);S.append(L);len(L)<2 and print('   第',i+1,'格没认出两只鞋，站位可能偏',L);F.append([m,L[0][1] if len(L)>1 else L[0][0]+52,foot])
    toe=S[0][0][1];mid=(S[0][0][0]+S[0][-1][1])/2 # 第 1 格两脚正中 = 游戏里站的地方
    F=[(m,x+mid-toe,y) for m,x,y in F];n=f'{base}_f_{FG[act[1:]]}';n=NEWN.get(n,n);meta={}
    if not dry: pack(n,F,meta);M[n]=meta
    print(n,f'缩 {ks[0]:.3f}',meta.get('w'),meta.get('h'))
# ---- 怪 ----
MK=.6 # 512 一格里站着约 370 高 → 222：手机上 70 点，三倍屏正好
def mob(f,dry,M):
    '''九格：0 站 1～4 走 5 攒劲 6 打 7 转身正面 8 倒下。站着的大小当 1；画大画小的按「走」那几格的个子校回来'''
    n='m_'+f[2:];C=gd.cells(IN/f'out/{f}.png',3,3,150);k=MK*FIX.get(f,1);F=[]
    for i,(m,b) in enumerate(C):
        foot=max(C[j][1][3] for j in range(i//3*3,i//3*3+3) if j!=8) if i!=8 else b[3];cx=feet(m) if i in(0,1,2,3,4,7) else m.width/2;F.append((m.resize((round(m.width*k),round(m.height*k)),3),cx*k,foot*k))
    meta={'sz':round((C[0][1][3]-C[0][1][1])*k)}
    if not dry: pack(n,F,meta);M[n]=meta
    print(n,meta,'高',[b[3]-b[1] for m,b in C])
def turnmob(f,dry,M):
    L=json.loads((IN/'转身名单.json').read_text());i0=(int(f.split('_')[1])-1)*6;C=gd.cells(IN/f'out/{f}.png',3,2,150)
    for j,k in enumerate(L[i0:i0+6]):
        m,b=C[j];o=Image.open(R/f'public/sprites/dungeon/mob_{k}.webp').convert('RGBA');a=bb(o);h=(a[3]-a[1])*TH.get(k,1);z=h/(b[3]-b[1]);cx=(b[0]+b[2])/2;fy=b[3]+(o.height*.85-a[3])/z;meta={'q':o.width}
        if not dry: pack('t_'+k,[(m.resize((round(m.width*z),round(m.height*z)),3),cx*z,fy*z)],meta);M['t_'+k]=meta # q：老图一格多宽，画的时候按它算大小
        print('t_'+k,f'缩 {z:.3f}',meta)
TH={'cellar_worm':1.0,'ice_penguin':1.15,'lava_lizard':1.1,'lava_slime':1,'castle_hound':1.0,'snow_husky':1.0} # 正面比侧面高（低）多少
BO=['cellar','mush','ice','lava','castle']
V2={'ice':'_v2'} # 走路第 4 格重画过（原来那条腿像根横着的管子），线上有同名的，换了文件名；原稿是 2027-01-01-skin/ice4.py 拼的 ref/姿势A_ice.png
def boss(k,dry,M):
    '''十三格：0 站 1～4 走 5 挨打 6 攒劲 7 砸下 8 收回 9 发怒 10 发怒吼 11 倒下 12 正面。两张原稿按站着的个子对齐（姿势B 用「发怒」那格比）'''
    A=gd.cells(IN/f'ref/姿势A_{k}.png',3,2,150);B=gd.cells(IN/f'ref/姿势B_{k}.png',3,2,150);T=gd.cells(IN/'out/转身大王.png',3,2,150)[BO.index(k)] if '转身大王' in OK else None;ha=A[0][1][3]-A[0][1][1];k0=330/ha;kb=k0*BB.get(k,1);F=[]
    for j,(m,b) in enumerate(A+B+([T] if T else [])):
        z=k0 if j<6 else kb if j<12 else 330/(b[3]-b[1]);L=A if j<6 else B;foot=b[3] if j in(11,12) else max(L[t%6][1][3] for t in range(j//3*3,j//3*3+3) if t!=11);cx=feet(m) if j<5 or j in(9,12) else m.width/2;F.append((m.resize((round(m.width*z),round(m.height*z)),3),cx*z,foot*z))
    meta={'sz':330}
    if not dry:
        fn='b_'+k+V2.get(k,'');pack(fn,F,meta);M['b_'+k]=meta;c=Image.open(OUT/f'{fn}.webp').convert('RGBA').crop((0,0,meta['w'],meta['h']));c=c.crop(bb(c));z=196/max(c.size);c=c.resize((round(c.width*z),round(c.height*z)),3);q=Image.new('RGBA',(200,200));q.paste(c,((200-c.width)//2,198-c.height));q.save(OUT/f'bs_{k}.webp',quality=90,method=6) # 选关页上的小像
    print('b_'+k,meta)
BB={'cellar':.87,'mush':.9,'lava':.93,'castle':.83}
# ---- 横幅、战场、小图 ----
def cut(f,dry,M):
    k=f.split('_',1)[1];n={'铲子':'shovel',**{a:'set_'+b for a,b in zip(['坚果','冰霜','烈焰','稻草'],['nut','frost','flame','scarecrow'])}}.get(k,k);C=gd.cells(IN/f'out/{f}.png',2,1,150)
    for w,(m,b) in zip(['boy','girl'],C):
        z=420/(b[3]-b[1]);m=m.crop(b).resize((round((b[2]-b[0])*z),420),3)
        if not dry: OUT.mkdir(exist_ok=True,parents=True);m.save(OUT/f'cut_{w}_{n}.webp',quality=88,method=6);M[f'cut_{w}_{n}']={'w':m.width,'h':m.height}
        print(f'cut_{w}_{n}',m.size)
# ---- 武器 ----  每件：握把正中在原稿（1536×1024）的哪里；切成一张 arms.webp，缩到 0.48（画的时候再缩一半，正好是手机三倍屏）
GRIPS={'甲':{'shovel':(165,269),'sword':(637,267),'knight':(1125,267),'frost':(131,747),'hammer':(640,747),'nut':(1136,746)},'乙':{'staff':(152,262),'sun_staff':(648,266),'flame':(1176,272),'frost_hoe':(168,758),'thunder_rake':(640,762),'scare':(1160,758)},'丙':{'vine_whip':(141,283),'can':(731,102),'comet_can':(1181,112),'slingshot':(397,835),'bow':(816,734),'arrow':(1040,723)}}
def arms(M):
    L=[];q=.48
    for k,G in GRIPS.items():
        C=gd.cells(IN/f'out/武器_{k}.png',3,2,150)
        for i,((n,(gx,gy)),(m,b)) in enumerate(zip(G.items(),C)):
            px,py=gx-i%3*512+60,gy-i//3*512+60
            if n=='bow': # 弓弦由代码画（能拉开）：弦在弓梢左边那一条，从上梢到下梢之间抠掉
                a=np.asarray(m).copy();a[int(py-150):int(py+128),:int(px-80)]=0;m=Image.fromarray(a);lab,cnt=gd.N.label(a[:,:,3]>40);z=gd.N.sum(a[:,:,3]>0,lab,range(1,cnt+1));a[(lab!=1+int(np.argmax(z)))]=0;m=Image.fromarray(a)
            b=bb(m);m=m.crop(b);m=m.resize((round(m.width*q),round(m.height*q)),3);L.append((n,m,(px-b[0])*q,(py-b[1])*q))
    W=1000;x=y=h=0;S=Image.new('RGBA',(W,1000));A={}
    for n,m,px,py in sorted(L,key=lambda v:-v[1].height):
        if x+m.width>W: x=0;y+=h+4;h=0
        S.paste(m,(x,y));A[n]=[x,y,m.width,m.height,round(px,1),round(py,1)];x+=m.width+4;h=max(h,m.height)
    S.crop((0,0,W,y+h)).save(OUT/'arms.webp',quality=90,method=6,alpha_quality=96);M['arms']={'p':A};print('arms',W,y+h)
def bag():
    '''背包的木板：中间粘着一片叶子两个钩子，平铺起来满屏都是；用上面同一列的木板盖掉'''
    from PIL import ImageFilter,ImageDraw
    a=Image.open(R/'public/sprites/dungeon/bag_bg.webp').convert('RGB');m=Image.new('L',a.size,0);ImageDraw.Draw(m).rounded_rectangle([212,220,332,312],24,fill=255);m=m.filter(ImageFilter.GaussianBlur(5));b=a.copy();b.paste(a.crop((0,110,540,214)),(0,216));Image.composite(b,a,m).save(OUT/'bag_bg.webp',quality=90,method=6)
OK=set((IN/'过关.txt').read_text().split()) if (IN/'过关.txt').exists() else set()
if __name__=='__main__':
    A=[x for x in sys.argv[1:] if x!='看'];dry='看' in sys.argv;OUT.mkdir(parents=True,exist_ok=True);mp=OUT/'map.json';M=json.loads(mp.read_text()) if mp.exists() else {};want=lambda f:f in OK and (IN/f'out/{f}.png').exists() and (not A or any(f.startswith(x) for x in A))
    T=list(json.loads((IN/'任务.json').read_text()))
    for f in T:
        if not want(f): continue
        if f.startswith('主角_') and f.split('_')[2][1:] in FG and f.split('_')[2][0]=='打': fight(f,dry,M)
        elif f.startswith('主角_'): hero(f,dry,M)
        elif f.startswith('怪_'): mob(f,dry,M)
        elif f.startswith('转身怪_'): turnmob(f,dry,M)
        elif f.startswith('横幅_'): cut(f,dry,M)
        elif f=='横幅光':
            C=gd.cells(IN/'out/横幅光.png',2,2,0);pack('cut_burst',[(m.resize((round(m.width*.6),round(m.height*.6)),3),m.width*.3,m.height*.3) for m,b in C],M.setdefault('cut_burst',{}))
        elif f.startswith('塔_'): Image.open(IN/f'out/{f}.png').convert('RGB').resize((720,1280),3).save(OUT/f'arena_tower{"一二三四五".index(f[2])+1}.webp',quality=86,method=6)
        elif f=='小图':
            C=gd.cells(IN/'out/小图.png',2,2,50)
            for n,(m,b) in zip(['badge_plus','bag_all','mark_sel','tag_wear'],C):
                o=Image.open(R/f'public/sprites/dungeon/{n}.webp');q=m.crop(b);S=(o.width*2,o.height*2);z=min(S[0]/q.width,S[1]/q.height);q=q.resize((round(q.width*z),round(q.height*z)),3);W=Image.new('RGBA',S);W.paste(q,((S[0]-q.width)//2,(S[1]-q.height)//2));W.save(OUT/f'ui_{n}.webp',quality=90,method=6)
    if '背包' in A: bag()
    if {'武器_甲','武器_乙','武器_丙'}<=OK and (not A or any(x.startswith('武器') for x in A)) and not dry: arms(M)
    if not A or any(x.startswith('大王') for x in A):
        for k in BO: boss(k,dry,M)
        for n in('castle','castle2'):
            if (IN/f'out/海报_{n}.png').exists() and not dry: Image.open(IN/f'out/海报_{n}.png').convert('RGB').resize((720,1280),3).save(OUT/f'arena_{n}.webp',quality=86,method=6)
    if not dry: mp.write_text(json.dumps(M,ensure_ascii=False,separators=(',',':'),sort_keys=True))
