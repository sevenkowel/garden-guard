# 六把弩：不让画图工具画。木托取自一次通过的 W_rfl，其余（弩身、弓臂、弦、箭）全部代码画。python3 画弩.py [地方…] → tmp/xb/<地方>.png
from PIL import Image,ImageDraw;import numpy as np,sys,os,math
from scipy import ndimage as nd
from scipy.spatial import cKDTree
S=float(os.environ.get('S','1.5'));W,H=1240,1380;CY=690;PW,PH=int(W*S),int(H*S);os.makedirs('tmp/xb',exist_ok=True)
INK=np.array([24,20,32.]);LT=np.array([-.38,-.925]);rng=np.random.default_rng(7);C=np.zeros((PH,PW,4))
def nz(a,b,seed=0):
    r=np.random.default_rng(seed).random((PH,PW));r=nd.gaussian_filter(r,(a*S,b*S));return np.clip((r-r.mean())/(r.std()*2.4),-1,1)
NF=nz(2.2,2.2,1);NB=nz(14,14,2);NX=nz(1.6,34,3)
def box(pts,pad):
    p=np.array(pts,float);x0,y0=np.floor((p.min(0)-pad)*S).astype(int);x1,y1=np.ceil((p.max(0)+pad)*S).astype(int);x0,y0=max(0,x0),max(0,y0);x1,y1=min(PW,x1),min(PH,y1);sl=(slice(y0,y1),slice(x0,x1));yy,xx=np.mgrid[y0:y1,x0:x1];return sl,xx/S,yy/S
def over(sl,rgb,a):
    c=C[sl];a=np.clip(a,0,1)[...,None];A=c[...,3:];o=a+A*(1-a);C[sl]=np.concatenate([np.where(o>0,(rgb*a+c[...,:3]*A*(1-a))/np.maximum(o,1e-6),0),o],-1)
def solid(sl,sd,rgb,ink=8):
    if ink: over(sl,np.broadcast_to(INK,rgb.shape),(sd+ink)*S+.5)
    over(sl,np.clip(rgb,0,255),sd*S+.5)
def ramp(v,st):
    x=np.linspace(-1,1,len(st));return np.stack([np.interp(v,x,[s[i] for s in st]) for i in range(3)],-1)
def bez(P,n=700):
    t=np.linspace(0,1,n)[:,None];a,b,c,d=map(np.array,P);return (1-t)**3*a+3*t*(1-t)**2*b+3*t*t*(1-t)*c+t**3*d
def tube(pts,wid,flat=(0,0),pad=24):
    """粗细会变的一条：返回 位置(切片)、沿着走了几成 u、横着 -1..1（-1 是朝光那面）k、离边多远 sd"""
    pts=np.array(pts,float);w=np.interp(np.linspace(0,1,len(pts)),*wid);sl,xx,yy=box(pts,max(w)+pad);q=np.stack([xx.ravel(),yy.ravel()],-1);d,i=cKDTree(pts).query(q)
    g=np.gradient(pts,axis=0);g/=np.linalg.norm(g,axis=1)[:,None]+1e-9;r=q-pts[i];s=g[i,0]*r[:,1]-g[i,1]*r[:,0];al=(r*g[i]).sum(1);sd=w[i]-d
    for e,f,sg in ((0,flat[0],1),(len(pts)-1,flat[1],-1)):
        if f: m=i==e;sd[m]=np.minimum(w[e]-abs(s[m]),sg*al[m])
    nv=np.stack([-g[i,1],g[i,0]],-1)*(s/np.maximum(w[i],1))[:,None];k=-(nv@LT);sh=xx.shape
    if flat[0] or flat[1]:  # 平头要量到端面
        for e,f,sg in ((0,flat[0],1),(len(pts)-1,flat[1],-1)):
            if f: t=((q-pts[e])@g[e])*sg;near=np.linalg.norm(q-pts[e],axis=1)<w[e]*2.2;sd[near]=np.minimum(sd[near],t[near])
    return sl,(i/(len(pts)-1)).reshape(sh),np.clip(k,-1,1).reshape(sh),sd.reshape(sh),(s/np.maximum(w[i],1)).reshape(sh)
def poly(pts,pad=20):
    sl,xx,yy=box(pts,pad);m=Image.new('L',(xx.shape[1],xx.shape[0]));o=np.array([sl[1].start,sl[0].start]);ImageDraw.Draw(m).polygon([tuple(p) for p in np.array(pts,float)*S-o],fill=255);m=np.array(m)>0
    return sl,xx,yy,np.where(m,nd.distance_transform_edt(m)-.5,.5-nd.distance_transform_edt(~m))/S
IRON=[(226,232,238),(150,162,176),(92,102,120),(58,64,82),(74,82,104)]
GOLD=[(255,240,178),(236,186,88),(182,122,46),(112,66,30),(150,96,50)]
def mat(k,st,sl,rough=.10,rim=1,streak=0):
    c=ramp(k,st)*(1+rough*NF[sl]+.10*NB[sl])[...,None]
    if streak: c=c*(1+streak*NX[sl])[...,None]
    if rim: c=c+(np.exp(-((k+.62)/.10)**2)*46*rim)[...,None]
    return c
def part(p,a,b): n=len(p);return p[int(a*(n-1)):int(b*(n-1))+1]
def band(p,a,b,w,st=GOLD,rivet=1):
    q=part(p,a,b);sl,u,k,sd,v=tube(q,([0,1],[w,w]),(1,1));c=mat(k,st,sl,.08);e=np.minimum(u,1-u);c=np.where((e<.16)[...,None],c*.72,c);c=np.where((abs(e-.21)<.04)[...,None],c*1.28+14,c);solid(sl,sd,c,7)
    if rivet:
        m=q[len(q)//2];ball(m,min(6.5,w*.2),st)
def ball(p,r,st=GOLD,ink=3):
    sl,xx,yy=box([p],r+10);dx,dy=(xx-p[0])/r,(yy-p[1])/r;k=np.clip((dx*-LT[0]+dy*-LT[1])*1.0,-1,1);solid(sl,r-np.hypot(xx-p[0],yy-p[1]),ramp(k,st)+(np.exp(-((dx+.35)**2+(dy+.4)**2)/.06)*90)[...,None],ink)
def rope(a,b,col,w=8,bend=0):
    a,b=np.array(a,float),np.array(b,float);t=np.linspace(0,1,500)[:,None];p=a+(b-a)*t+np.array([bend,0])*np.sin(math.pi*t);sl,u,k,sd,v=tube(p,([0,1],[w,w]));L=np.linalg.norm(b-a);tw=np.sin((u*L/13+v*.9)*2*math.pi*.5);c=ramp(k,col)*(1+.13*tw)[...,None];solid(sl,sd,c,6)
def feather(a,b,w,st,ink=6,rib=None):
    """一根羽毛：a 根、b 尖"""
    a,b=np.array(a,float),np.array(b,float);d=b-a;L=np.linalg.norm(d);n=np.array([-d[1],d[0]])/L;t=np.linspace(0,1,300)[:,None];p=a+d*t+n*np.sin(math.pi*t)*L*.05
    sl,u,k,sd,v=tube(p,([0,.12,.55,.86,1],[w*.35,w*.8,w,w*.72,w*.08]));bar=np.sin((u*L/7-abs(v)*1.6)*2*math.pi*.5);c=ramp(np.clip(k*.75+.25*(u*2-1)*-1,-1,1),st)*(1+.07*bar)[...,None];c=np.where(((abs(v)<.09)&(u<.93))[...,None],np.array(rib if rib is not None else st[0],float)*.9,c);solid(sl,sd,c,ink)
def flat(pts,st,ink=7,dirv=(0,1),streak=.1,rim=1):
    sl,xx,yy,sd=poly(pts);p=np.array(pts,float);q=xx*dirv[0]+yy*dirv[1];r=p@np.array(dirv,float);k=np.clip((q-r.min())/(r.max()-r.min())*2-1,-1,1);c=ramp(k,st)*(1+.08*NF[sl]+streak*NX[sl])[...,None]
    c=c+(np.clip(1-abs(sd-3)/3,0,1)*38*rim)[...,None]*(k<.2)[...,None];solid(sl,sd,c,ink);return sl,xx,yy,sd
# ---------- 木托（真画的，一次通过） ----------
def stock(tint=None,brass_=None):
    a=np.array(Image.open('out/W_rfl.png').convert('RGBA')).astype(float);al=a[...,3];a[...,3]=np.clip((al-70)*255/185,0,255);m=a[...,3]>60;l,n=nd.label(nd.binary_dilation(m,iterations=3));h=a.shape[0]
    a[~np.isin(l,[i for i in range(1,n+1) if nd.center_of_mass(l==i)[0]<h*.5 and (l==i).sum()>300])]=0;m=a[...,3]>60;y,x=np.nonzero(m);b=a[y.min():y.max()+1,x.min():x.max()+1];b=b[:,:int(b.shape[1]*.375)];b[:68,int(b.shape[1]*.58):,3]=0
    hv=np.array(Image.fromarray(b[...,:3].astype(np.uint8)).convert('HSV')).astype(int);brass=(hv[...,0]>=17)&(hv[...,0]<42)&(hv[...,2]>95)&(hv[...,1]>90);w=nd.gaussian_filter(brass.astype(float),1)[...,None];v=(b[...,:3].max(-1)/255.)
    wood=np.clip(((b[...,:3]/255)**.78)*255*np.array([1.16,1.02,.92]),0,255) if tint is None else ramp(np.clip(1-2*(v*1.55),-1,1),tint)
    br=np.clip(((b[...,:3]/255)**.80)*255*1.12,0,255) if brass_ is None else ramp(np.clip(1.05-2*v*1.05,-1,1),brass_);b[...,:3]=wood*(1-w)+br*w
    t=Image.fromarray(b.clip(0,255).astype(np.uint8));k=640/t.width;t=t.resize((round(640*S),round(t.height*k*1.18*S)),Image.LANCZOS);t=np.array(t).astype(float);A=t[...,3]>110;A=nd.binary_opening(A,iterations=1);d=nd.distance_transform_edt(np.pad(A,1))[1:-1,1:-1]/S;al=np.clip(nd.gaussian_filter(A.astype(float),1.0)*2-.5,0,1)*255
    e=np.clip((5.5-d)/1.6,0,1)[...,None];e[:,int(t.shape[1]*.94):]=0;t[...,:3]=t[...,:3]*(1-e)+INK*e;t[...,3]=al;return t  # 边上一圈和别处一样粗的黑线，里面全是实的
def body(T):
    y=CY+26;hh=46;x0,x1=440,1000
    # 弩身前半：木头，前头收一点；上下包金属边，中间一道刻出来的藤纹
    P=[(x0,y-hh),(x1,y-hh+4),(x1+22,y-10),(x1+10,y+hh-14),(x0+250,y+hh),(x0,y+hh)]
    sl,xx,yy,sd=poly(P);k=np.clip((yy-y)/hh,-1,1);g=np.sin((yy*.55+NB[sl]*9+np.sin(xx/70)*5)*.62);c=ramp(k,T['wood'])*(1+.16*NX[sl]+.09*g+.05*NF[sl])[...,None]
    for off,ph in ((0,0),(6,.5)):  # 刻纹：两条绕着走的弯线，一道暗、一道亮
        for s in (1,-1):
            q=y+s*17*np.sin((xx-690)/46*math.pi*.5);d=yy-q;c=np.where((abs(d)<3.6)[...,None]&(xx>690)[...,None]&(xx<900)[...,None],c*.52,c);c=np.where((abs(d-4.8)<1.5)[...,None]&(xx>690)[...,None]&(xx<900)[...,None],c*1.35+10,c)
    solid(sl,sd,c,9)
    for a,b,w in (((640,y-hh+3),(x1+4,y-hh+7),9),((640,y+hh-3),(x1+4,y+hh-15),8)):
        t=np.linspace(0,1,300)[:,None];p=np.array(a)+(np.array(b)-np.array(a))*t;s2,u,k2,sd2,v=tube(p,([0,1],[w,w]));solid(s2,sd2,mat(k2,T['trim'],s2,.07),4)
        for q in np.linspace(.08,.92,6): ball(p[int(q*299)],3.6,T['trim'],1.5)
    f=stock(T.get('stock'),T.get('sbr'));oy=round((CY-138)*S);ox=round(24*S);sl=(slice(oy,oy+f.shape[0]),slice(ox,ox+f.shape[1]));over(sl,f[...,:3],f[...,3]/255)
    # 接口：一块包过去的铜板，把木托和弩身扣在一起
    p=np.stack([np.full(200,664.),np.linspace(y-hh-9,y+hh+7,200)],-1);P=[(634,y-hh-10),(690,y-hh-10),(704,y-20),(692,y+4),(704,y+24),(688,y+hh+7),(634,y+hh+7)]
    sl,xx,yy,sd=poly(P);k=np.clip((yy-y)/(hh+8),-1,1);c=mat(k,T['trim'],sl,.08);c=np.where((abs(sd-8)<1.8)[...,None],c*.6,c);solid(sl,sd,c,7)
    for q in (-34,0,34): ball((661,y+q),6,T['trim'],2)
def bolt(T,y=None):
    y=CY-54 if y is None else y;sl,u,k,sd,v=tube(np.stack([np.linspace(452,1064,600),np.full(600,float(y))],-1),([0,1],[12.5,12.5]));solid(sl,sd,mat(k,T['shaft'],sl,.05,1,.16),7)
    for q in (.17,.215,.94): p=np.stack([np.linspace(452+612*q-6,452+612*q+6,60),np.full(60,float(y))],-1);s2,u,k2,sd2,v=tube(p,([0,1],[14.5,14.5]),(1,1));solid(s2,sd2,mat(k2,T['trim'],s2),3)
    for s in(-1,1):
        P=[(438,y+s*6),(408,y+s*48),(508,y+s*47),(566,y+s*9)];sl,xx,yy,sd=poly(P);h=abs(yy-y)/48;bar=((xx+h*46)%13);c=ramp(np.clip((h*1.5-.6)*(1 if s<0 else -1)*-1+(xx-487)/220,-1,1),T['fea'])*(1-.17*(bar<2.2)-.05*(bar>10))[...,None];c=np.where((abs(h-.82)<.07)[...,None],c*.55+np.array(T['lt'][1])*.45,c);solid(sl,sd,c,6)
    tip=(1206,y);R=(1040,y)
    for s in(-1,1): # 箭头：上下两个斜面，每面再分亮、暗，刃口一条白
        P=[(1064,y),(1036,y+s*38),(1100,y+s*26),tip];sl,xx,yy,sd=poly(P);h=abs(yy-y)/38;t=(xx-1036)/170;base=ramp(np.clip((-.75 if s<0 else .35)+h*(.5 if s<0 else .6)-t*.25,-1,1),T['tip']);edge=np.clip(1-abs(sd-2.5)/2.8,0,1)*(h>.1);c=base*(1+.05*NF[sl])[...,None]+edge[...,None]*(70 if s<0 else 48);solid(sl,sd,c,7)
    for s in(-1,1): P=[(1064,y),(1036,y+s*38),(1100,y+s*26),tip];sl,xx,yy,sd=poly(P);h=abs(yy-y)/38;t=(xx-1036)/170;c=ramp(np.clip((-.75 if s<0 else .35)+h*(.5 if s<0 else .6)-t*.25,-1,1),T['tip'])+(np.clip(1-abs(sd-2.5)/2.8,0,1)*(h>.1))[...,None]*(70 if s<0 else 48);c=np.where((h<.055)[...,None],c*.5+np.array([255,255,255.])*.5,c);over(sl,np.clip(c,0,255),sd*S+.5)
def hub(T):
    c0=(948,CY+4);sl,xx,yy=box([c0],110);r=np.hypot((xx-c0[0])*1.08,yy-c0[1]);k=np.clip(((xx-c0[0])*.38+(yy-c0[1])*.92)/76,-1,1);c=mat(k,T['trim'],sl,.07);c=np.where((abs(r-60)<2.2)[...,None],c*.5,c);c=np.where((abs(r-56)<1.8)[...,None],c*1.3+12,c);solid(sl,78-r,c,8)
    for a in range(0,360,45): ball((c0[0]+63*.93*math.cos(math.radians(a+22)),c0[1]+68*math.sin(math.radians(a+22))),4.6,T['trim'],1.5)
    q=np.hypot(xx-c0[0]+9,yy-c0[1]+12);g=ramp(np.clip(q/24-1,-1,1),T['lt'])+(np.exp(-((xx-c0[0]+14)**2+(yy-c0[1]+17)**2)/70)*120)[...,None]+(np.exp(-((xx-c0[0]-12)**2+(yy-c0[1]-18)**2)/160)*50)[...,None];solid(sl,42-np.hypot(xx-c0[0],yy-c0[1]),g,6)
F=lambda s:(lambda x,y:(x,CY+s*y))
def knot(p,T,w=13): ball(p,w,T['trim'],6)
粗=lambda a,b:(a,[v*1.3 for v in b])  # 弓臂加粗三成，手机上才看得清
# ---------- 六种弓臂 ----------
def l_w(s,T): # 飞鱼：青鳞长臂，外侧一排鳍
    f=F(s);p=bez([f(944,18),f(1130,190),f(1010,450),f(650,572)]);n=len(p);g=np.gradient(p,axis=0);g/=np.linalg.norm(g,axis=1)[:,None];o=np.stack([g[:,1],-g[:,0]],-1)*(1 if s<0 else -1)*-1
    if (o[n//2]@np.array([1,s*.6]))<0: o=-o
    for a in np.linspace(.26,.80,6): # 鳍：一片一片尖尖的，半透明，中间有骨
        i=int(a*n);L=78*math.sin(math.pi*(a-.05))+12;w=.055*n;A=p[int(i-w)]+o[i]*24;B=p[int(i+w)]+o[i]*24;tip=p[i]+o[i]*(34+L)+g[i]*46;P=[A,A+(tip-A)*.55+o[i]*9,tip,B+(tip-B)*.3-o[i]*2,B];sl,xx,yy,sd=poly(P);t=np.clip(((xx-p[i][0])*o[i][0]+(yy-p[i][1])*o[i][1]-24)/(L+10),0,1);c=ramp(t*2-1,[(8,66,88),(24,136,146),(126,240,224),(240,255,250)]);c=c+(np.clip(1-abs(sd-3)/3.5,0,1)*70)[...,None];
        for q in (.3,.62): a0=A+(B-A)*q;d=tip-a0;d/=np.linalg.norm(d);e=abs((xx-a0[0])*d[1]-(yy-a0[1])*d[0]);c=np.where((e<2)[...,None],c*.55,c)
        solid(sl,sd,c,6)
    sl,u,k,sd,v=tube(p,粗([0,.12,.5,.85,1],[44,54,44,26,13]));c=mat(k,[(110,214,200),(34,138,142),(12,86,102),(5,42,62),(12,64,86)],sl,.12)
    L=900;row=(u*L/30);  # 鳞：一排错一排
    for j,off in enumerate((0,.5)):
        pass
    vv=v*2.6;ro=np.floor(vv);fr=vv-ro-.5;ph=(row+ro%2*.5)%1;arc=ph-(.78-.55*(fr*1.9)**2*.9);c=np.where((abs(arc)<.075)[...,None],c*.50,c);c=np.where(((arc<-.075)&(arc>-.20))[...,None],c*1.20+10,c);solid(sl,sd,c,8);return p
def l_b(s,T): # 木连弩：短短的铁臂，直直往后收
    f=F(s);p=bez([f(944,16),f(1060,120),f(1020,300),f(760,430)]);sl,u,k,sd,v=tube(p,粗([0,.15,.6,1],[38,40,30,18]));c=mat(k,IRON,sl,.14,1);c=np.where(((abs(abs(v)-.34)<.06)&(u<.9))[...,None],c*.6,c)
    for q,(du,dv) in enumerate(((.33,.4),(.52,-.3),(.7,.2))): c=c*(1-.28*np.exp(-(((u-du)*18)**2+((v-dv)*3)**2)))[...,None]
    solid(sl,sd,c,8);band(p,.30,.36,42,IRON);return p
def l_f(s,T): # 荆枝：弯弯曲曲的活树枝，有节、有刺、有叶子
    f=F(s);p=bez([f(944,16),f(1200,150),f(960,430),f(700,560)]);n=len(p);t=np.linspace(0,1,n);g=np.gradient(p,axis=0);g/=np.linalg.norm(g,axis=1)[:,None];o=np.stack([-g[:,1],g[:,0]],-1);p=p+o*(np.sin(t*19+(1.2 if s>0 else 0))*13*np.sin(math.pi*t))[:,None]
    LEAF=[(214,240,130),(142,190,74),(78,132,52),(42,82,42)]
    def leaf(q,ang,L):
        d=np.array([math.cos(ang),math.sin(ang)]);feather(q,q+d*L,L*.27,LEAF,6,(228,250,160))
    for a,sg,L in ((.24,1,92),(.40,-1,74),(.62,1,96),(.66,-1,70),(.90,1,84)):
        i=int(a*n);d=o[i]*sg*(.9)+g[i]*.8;leaf(p[i]+o[i]*sg*14,math.atan2(d[1],d[0]),L)
    for a,sg in ((.16,-1),(.32,1),(.33,-1),(.50,1),(.54,-1),(.74,1),(.80,-1)): # 刺
        i=int(a*n);b=p[i]+o[i]*sg*18;flat([b-g[i]*15,b+o[i]*sg*40+g[i]*20,b+g[i]*15],[(246,226,178),(196,150,92),(120,78,48)],6)
    sl,u,k,sd,v=tube(p,粗([0,.1,.2,.3,.45,.52,.6,.8,1],[40,46,38,44,33,39,29,24,12]));bk=np.sin((v*3.2+NB[sl]*.9+u*7)*math.pi*1.6);c=mat(k,[(214,176,120),(158,116,72),(108,74,50),(66,44,40),(84,60,52)],sl,.16,.7)*(1+.17*bk)[...,None];cr=abs(v+.25*np.sin(u*26)+.1*NB[sl]);gl=(cr<.09)&(u>.12)&(u<.88);c=np.where(((cr<.17)&(u>.10)&(u<.9))[...,None],c*.45,c);c=np.where(gl[...,None],np.array([150,255,120.]),c);solid(sl,sd,c,8);return p
def l_s(s,T): # 飞鸟：张开的白翅膀，铜骨在前，长羽往后铺
    f=F(s);p=bez([f(944,16),f(1090,130),f(1090,330),f(860,520)]);n=len(p);WH=[(255,255,252),(238,238,236),(200,206,218),(150,160,184)]
    e0=np.array(f(650,585));
    for lay,(a0,a1,m,L0,L1,w) in enumerate(((.30,1,8,150,300,25),(.18,.92,9,96,168,22))):
        for j in range(m)[::1]:
            a=a0+(a1-a0)*j/(m-1);i=int(a*(n-1));q=a**1.2;ang=math.radians(176-8*q-(26 if lay==0 else 22)*(1-a));L=L0+(L1-L0)*q;d=np.array([math.cos(ang),s*(.10+.30*q)*1.0]);d/=np.linalg.norm(d);feather(p[i],p[i]+d*L,w,WH if lay==0 else [(255,255,255),(246,244,238),(218,220,226),(170,178,198)],5,(214,180,110))
    sl,u,k,sd,v=tube(p,粗([0,.12,.5,1],[34,38,27,13]));c=mat(k,GOLD,sl,.08);c=np.where((abs((u*13)%1-.5)<.035)[...,None],c*.55,c);solid(sl,sd,c,8)
    for a in (.36,.68): ball(p[int(a*n)],21*(1-.25*a),GOLD,6)
    i=n-1;feather(p[i]-np.array([-6,s*6]),e0,24,WH,6,(214,180,110));return np.vstack([p,e0])
def l_i(s,T): # 冰锥：上面一臂是冰棱，下面一臂是带火的石头
    f=F(s);p=bez([f(944,16),f(1120,170),f(1040,420),f(690,572)]);n=len(p);g=np.gradient(p,axis=0);g/=np.linalg.norm(g,axis=1)[:,None];o=np.stack([-g[:,1],g[:,0]],-1);ice=s<0;r=np.random.default_rng(5 if ice else 9);m=7;ks=np.linspace(0.02,1,m+1)
    if o[n//2][0]<0: o=-o
    for j in range(m): # 往外戳的棱
        i=int((ks[j]+ks[j+1])/2*(n-1));w=np.interp(i/n,[0,.5,1],[44,40,22]);L=w*(1.9 if j%2==0 else 1.35);b=p[i]+o[i]*w*.4;d=o[i]*L+g[i]*L*.75;A,B,Tn=b-g[i]*w*.62,b+g[i]*w*.62,b+d
        for P,sh in (([A,Tn,b],-.7),([b,Tn,B],.25)):
            flat(P,[(250,255,255),(170,226,250),(92,164,214),(52,106,168)] if ice else [(150,116,112),(104,74,78),(68,48,58),(44,32,44)],5,(o[i][1]*0+.3,1))
    for j in range(m):
        i0,i1=int(ks[j]*(n-1)),min(n-1,int(ks[j+1]*(n-1)+n*.02));w0,w1=[np.interp(i/n,[0,.14,.5,.9,1],[40,50,40,24,12]) for i in (i0,i1)];a,b=p[i0],p[i1];A0,A1=a+o[i0]*w0,a-o[i0]*w0;B0,B1=b+o[i1]*w1*.86,b-o[i1]*w1*.86;c0=(a+b)/2+o[i0]*(r.random()-.5)*w0*.7
        P=[A0,(A0+B0)/2+o[i0]*w0*.22,B0,B1,(A1+B1)/2-o[i0]*w0*.18,A1];sl,xx,yy,sd=poly(P);solid(sl,sd,np.broadcast_to(INK,xx.shape+(3,)),8)
        for q in range(len(P)): # 一块分成几个斜面
            x,y=P[q],P[(q+1)%len(P)];nn=np.array([(y-x)[1],-(y-x)[0]]);nn/=np.linalg.norm(nn)+1e-9
            if nn@((x+y)/2-c0)<0: nn=-nn
            li=float(nn@LT);col=ramp(np.array(-li*.9+(r.random()-.5)*.25).clip(-1,1),[(244,254,255),(176,230,252),(96,172,222),(48,104,170),(70,128,190)] if ice else [(168,132,122),(116,84,86),(76,54,62),(48,34,46),(60,40,48)]);sl,xx,yy,sd=poly([x,y,c0],6);cc=np.broadcast_to(col,xx.shape+(3,))*(1+.10*NF[sl]+.12*NB[sl])[...,None];over(sl,np.clip(cc,0,255),(sd+.8)*S+.5)
        if ice: q0=c0-o[i0]*w0*.25;ball(q0,4,[(255,255,255)]*3,0)
    t=np.linspace(.08,.94,500);z=p[(t*(n-1)).astype(int)]+o[(t*(n-1)).astype(int)]*(np.sign(np.sin(t*41))*abs(np.sin(t*41))**.4*11*(1-t*.5))[:,None]
    if not ice: # 裂缝里的火
        sl,u,k,sd,v=tube(z,([0,.5,1],[9,7,3]));solid(sl,sd,np.broadcast_to(np.array([150,30,14.]),u.shape+(3,)),0);over(sl,ramp(np.clip(1-sd/3,-1,1),[(255,244,170),(255,170,60),(240,86,30)]),(sd-2)*S+.5)
    else:
        sl,u,k,sd,v=tube(z,([0,.5,1],[3.2,2.6,1.4]));over(sl,np.broadcast_to(np.array([255,255,255.]),u.shape+(3,)),(sd*S+.5)*.8)
    return p
def l_z(s,T): # 蝙蝠：金指骨撑开紫黑的膜，边上一弯一弯
    f=F(s);p=bez([f(944,16),f(1100,110),f(1130,270),f(1010,450)]);n=len(p);wr=p[-1];tips=[np.array(f(*q)) for q in ((660,592),(590,452),(640,318),(760,206))];rt=np.array(f(900,70));edge=[]
    for a,b in zip(tips,tips[1:]+[rt]): # 膜边：每两根骨头之间往里凹
        m=(a+b)/2;c=m+(wr-m)*.34;t=np.linspace(0,1,40)[:,None];edge.append((1-t)**2*a+2*t*(1-t)*c+t*t*b)
    P=np.vstack([wr[None],*edge,p[::12]]);sl,xx,yy,sd=poly(P);dw=np.hypot(xx-wr[0],yy-wr[1])/470;c=ramp(np.clip(dw*2-1,-1,1),[(60,40,84),(86,58,122),(116,82,158),(154,120,196)])*(1+.10*NB[sl]+.05*NF[sl])[...,None]
    for a,b in zip(tips,tips[1:]+[rt]): # 骨头两边的褶子
        for q,dk in ((.18,.72),(.5,1.16),(.82,.78)): e=a+(b-a)*q;d=e-wr;L=np.linalg.norm(d);d/=L;al=(xx-wr[0])*d[0]+(yy-wr[1])*d[1];pr=abs((xx-wr[0])*d[1]-(yy-wr[1])*d[0]);wd=5+al*.055;c=np.where(((al>30)&(pr<wd))[...,None],c*(1+(dk-1)*np.clip(1-pr/np.maximum(wd,1),0,1))[...,None],c)
    c=c+(np.clip(1-abs(sd-4)/4,0,1)*30)[...,None];solid(sl,sd,c,8)
    for q,t in enumerate(tips):
        d=t-wr;m=(wr+t)/2+np.array([d[1],-d[0]])*.06*(1 if s<0 else -1);tt=np.linspace(0,1,300)[:,None];b=(1-tt)**2*wr+2*tt*(1-tt)*m+tt*tt*t;s2,u,k,sd2,v=tube(b,粗([0,.5,1],[12,8,4]));solid(s2,sd2,mat(k,GOLD,s2,.06),5);ball(b[150],10,GOLD,4)
    s2,u,k,sd2,v=tube(p,粗([0,.15,.6,1],[36,38,26,19]));c=mat(k,[(150,126,178),(92,72,118),(56,42,76),(34,26,50),(56,42,82)],s2,.10);c=np.where((abs(abs(v)-.45)<.06)[...,None],np.array([214,166,74.]),c);solid(s2,sd2,c,8)
    flat([wr+np.array([-12,-s*-10]),wr+np.array([44,s*58]),wr+np.array([18,s*2])],GOLD,6);ball(wr,24,GOLD,7);return np.vstack([p,tips[0]])
WOOD=[(206,142,88),(158,98,60),(116,68,46),(76,44,38)]
TH={
 'w':dict(limb=l_w,wood=[(98,150,176),(58,106,138),(36,72,104),(24,46,74)],stock=[(214,240,240),(110,164,184),(52,98,130),(26,54,84),(14,24,40)],trim=GOLD,lt=[(240,255,250),(128,242,214),(40,166,158),(14,92,104)],shaft=[(255,238,196),(214,166,108),(150,102,62),(96,60,42)],fea=[(246,255,250),(196,244,232),(126,212,204),(76,160,164)],tip=[(244,255,252),(160,236,220),(76,180,176),(34,112,124)]),
 'b':dict(limb=l_b,sbr=[(214,170,118),(160,108,68),(112,70,48),(60,38,34)],wood=WOOD,trim=IRON,lt=[(236,240,244),(166,176,188),(100,110,126),(58,64,80)],shaft=[(240,214,166),(200,154,102),(146,100,64),(92,60,44)],fea=[(250,246,236),(226,216,198),(188,174,152),(140,124,108)],tip=IRON[:4],str=[(244,230,200),(206,182,142),(144,118,88)]),
 'f':dict(limb=l_f,wood=[(186,158,104),(134,106,66),(94,70,48),(58,44,38)],stock=[(226,206,146),(164,132,84),(110,82,54),(66,48,38),(26,20,20)],trim=[(236,214,140),(190,152,78),(136,98,46),(82,56,32),(104,76,42)],lt=[(244,255,220),(170,250,120),(74,176,62),(26,96,42)],shaft=[(226,200,146),(176,138,88),(120,86,56),(78,54,42)],fea=[(232,248,170),(168,208,98),(104,156,66),(62,106,52)],tip=[(240,255,222),(178,240,136),(98,180,82),(44,112,56)]),
 's':dict(limb=l_s,wood=[(250,246,236),(222,214,200),(184,174,162),(138,128,126)],stock=[(255,250,236),(232,216,188),(186,160,128),(120,94,76),(34,26,30)],trim=GOLD,lt=[(255,255,236),(255,226,140),(226,160,54),(140,84,26)],shaft=[(255,250,238),(230,216,190),(186,166,140),(134,114,100)],fea=[(255,255,255),(232,236,242),(190,200,216),(140,152,178)],tip=[(255,252,230),(250,218,132),(206,150,58),(132,86,36)]),
 'i':dict(limb=l_i,wood=[(150,152,166),(98,100,116),(64,64,82),(40,38,54)],stock=[(186,190,204),(116,118,136),(74,74,94),(44,42,58),(18,16,26)],trim=[(236,244,250),(168,196,214),(104,134,160),(60,80,108),(84,108,136)],lt=[(255,246,206),(255,170,74),(222,76,28),(116,26,18)],shaft=[(220,226,236),(160,168,186),(104,110,132),(66,68,90)],fea=[(255,255,255),(226,238,248),(176,204,228),(120,158,196)],tip=[(248,255,255),(168,228,252),(92,168,220),(44,102,166)],fur=1),
 'z':dict(limb=l_z,wood=[(116,92,146),(74,56,100),(46,34,66),(28,20,42)],stock=[(178,150,214),(108,82,142),(66,48,92),(38,28,56),(14,10,22)],trim=GOLD,lt=[(250,238,255),(198,140,255),(124,62,214),(58,24,120)],shaft=[(206,186,232),(144,118,178),(94,72,126),(58,42,84)],fea=[(214,190,246),(156,120,206),(102,72,152),(62,42,100)],tip=[(252,240,255),(208,164,252),(142,90,214),(80,44,140)])}
def 毛圈():
    # 肩托上裹的一圈毛：毛取自一次画成的冰火拳套（WP_glv），顺着木托的斜度转，上下包过边；上面亮、下面和两边暗
    o=Image.open('tmp/xb/毛.png');a=np.array(o).astype(float);yy,xx=np.mgrid[:a.shape[0],:a.shape[1]];a[(yy>262)&(xx<37),3]=0;a[(yy<52)&(xx<33+abs(yy-22)*.0+np.where(yy<22,(22-yy)*.75,0)),3]=0
    t=yy/a.shape[0];k=np.clip((xx-32)/76,0,1)*2-1;v=(1.10-.50*np.clip(t-.45,0,1)-.34*np.clip(.10-t,0,1)/.1*.4-.26*np.clip(k,0,1)**2);a[...,:3]=np.clip(a[...,:3]*np.array([1.08,1.13,1.20])*v[...,None],0,255);P=12;a=np.pad(a,((P,P),(P,P),(0,0)))
    im=Image.fromarray(a.astype('uint8')).resize((round(122*S),round(276*S)),Image.LANCZOS).rotate(3,resample=Image.BICUBIC,expand=True);b=np.array(im).astype(float);m=nd.gaussian_filter((b[...,3]>120).astype(float),1.1)
    d=nd.distance_transform_edt(m<.5)/S;y0=round((CY-52)*S);x0=round(0*S);sl=(slice(y0,y0+b.shape[0]),slice(x0,x0+b.shape[1]));over(sl,np.broadcast_to(INK,b[...,:3].shape),np.clip(7.5-d,0,1)*1.);over(sl,b[...,:3],np.clip(m*2-.5,0,1))
def make(k):
    global C;C=np.zeros((PH,PW,4));T=TH[k];st=T.get('str',[T['lt'][0],T['lt'][1],T['lt'][2]]);nut=(470,CY-52)
    ends={}
    keep=C;C=np.zeros((PH,PW,4))
    for s in(-1,1): ends[s]=T['limb'](s,T)
    limbs=C;C=keep
    for s in(-1,1): e=ends[s][-1];rope(e,(nut[0],nut[1]+(0 if s<0 else 20)),st,8.5)
    body(T);over((slice(0,PH),slice(0,PW)),limbs[...,:3],limbs[...,3])
    for s in(-1,1): # 弓梢：弦绕上去，再扣一个铜头
        p=ends[s];e=p[-1]
        if k in 'wbfi': band(p,.90 if k!='b' else .88,.955,1.25*{'w':25,'b':25,'f':20,'i':27}[k],T['trim'],0)
        ball(e,15,T['trim'],7);ball(e,6.5,[st[0],st[1],st[2]],2.5)
        if k in 'wbif': band(p,.045,.125,1.2*{'w':58,'b':48,'i':56,'f':52}[k],T['trim'])
        else: band(p,.09,.17,56,T['trim'])
    if T.get('fur'): 毛圈()
    hub(T);bolt(T)
    al=C[...,3];d=nd.distance_transform_edt(al<.5)/S;m=np.clip(6.5-d,0,1)[...,None];A=al[...,None];o=A+m*(1-A);C=np.concatenate([np.where(o>0,(C[...,:3]*A+INK*m*(1-A))/np.maximum(o,1e-6),0),o],-1)  # 最外面再描一圈深色
    im=Image.fromarray(np.dstack([C[...,:3],C[...,3]*255]).clip(0,255).astype(np.uint8));bb=im.getchannel('A').point(lambda v:255*(v>40)).getbbox();im=im.crop((max(0,bb[0]-4),max(0,bb[1]-4),bb[2]+4,bb[3]+4));im.save(f'tmp/xb/{k}.png');return im
if __name__=='__main__':
    ks=sys.argv[1:] or list('bfswiz');I=Image.new('RGB',(3*620,((len(ks)+2)//3)*640),(150,138,118))
    for i,k in enumerate(ks): t=make(k);t.thumbnail((590,600),Image.LANCZOS);I.paste(t,(i%3*620+15,i//3*640+20),t)
    I.save('tmp/w.jpg',quality=92)
