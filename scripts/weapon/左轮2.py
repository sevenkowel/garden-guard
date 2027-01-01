# 左轮第二版：装饰刻进、嵌进枪身，只留一处长出来的；枪管整根重做，边是直的。python3 -W ignore 左轮2.py [f z …] → tmp/rv/<地方>.png
import sys,math,numpy as np;_a=sys.argv[1:];sys.argv=['x']
import 左轮拼 as G
from PIL import Image,ImageDraw,ImageFilter;from scipy import ndimage as nd
Q=2;PX,PY=40,150;INK=np.array([16,14,22.]);W,H=752*Q+90,400*Q+190
GOLD=[(70,44,20),(150,102,40),(214,164,74),(255,234,164)]
ramp=G.ramp
def mask(fn,ss=3):
    m=Image.new('L',(W*ss,H*ss));fn(ImageDraw.Draw(m),lambda P:[((x+PX)*ss,(y+PY)*ss) for x,y in P],ss);return np.array(m.resize((W,H),Image.LANCZOS)).astype(float)/255
def lerp(a,m,c): m=m[...,None];a[...,:3]=a[...,:3]*(1-m)+c*m
sh=lambda m,x,y:nd.shift(m,(y,x),order=1)
def inlay(a,m,st,gain=1.0,lit=None,glow=0,d=2.2):
    """嵌进去：颜色换成 st，明暗用枪身自己的（所以跟着形状走）；左上边一道槽影、右下边一道亮边"""
    v=nd.gaussian_filter(a[...,:3].max(2)/255.,2.2);lv=np.clip(.40+gain*(v-.22)*1.05,0,1);c=ramp(lv,st)
    if glow: g=nd.gaussian_filter(m,9)*glow*(a[...,3]>200);a[...,:3]+=(g[...,None]*np.array(st[2],float)*.55)
    lerp(a,m,c);inn=np.clip(m-sh(m,d,d),0,1);out=np.clip(sh(m,d,d)-m,0,1);rim=np.clip(sh(m,-d,-d)-m,0,1)
    lerp(a,rim*.80,INK);lerp(a,out*.62,ramp(np.clip(v*1.5+.35,0,1),[INK,(120,120,126),(236,236,232)]));lerp(a,inn*.55,np.array(st[3],float));e=np.clip(m-sh(m,-d,-d),0,1);lerp(a,e*.38,np.array(st[0],float)*.6)
def groove(a,m,d=1.8,deep=.62):
    v=nd.gaussian_filter(a[...,:3],1.5);lerp(a,m*deep,INK);out=np.clip(sh(m,d,d)-m,0,1);lerp(a,out*.55,np.clip(v*1.7+40,0,255))
def line(P,w): 
    def f(d,t,s):
        q=t(P);d.line(q,fill=255,width=round(w*s),joint='curve')
        for x,y in (q[0],q[-1]): r=w*s/2;d.ellipse((x-r,y-r,x+r,y+r),fill=255)
    return mask(f)
def taper(P,w0,w1):
    P=np.array(P,float);g=np.gradient(P,axis=0);g/=np.linalg.norm(g,axis=1)[:,None]+1e-9;n=np.stack([-g[:,1],g[:,0]],-1);w=np.interp(np.linspace(0,1,len(P)),*zip(*w0)) if w1 is None else np.linspace(w0,w1,len(P));return poly(np.vstack([P+n*w[:,None]/2,(P-n*w[:,None]/2)[::-1]]))
poly=lambda P:mask(lambda d,t,s:d.polygon(t(P),fill=255))
bez=lambda *P,n=80:(lambda t,a,b,c,d:(1-t)**3*a+3*t*(1-t)**2*b+3*t*t*(1-t)*c+t**3*d)(np.linspace(0,1,n)[:,None],*map(lambda p:np.array(p,float),P))
def leafP(a,b,w,n=60,bend=0):
    a,b=np.array(a,float),np.array(b,float);d=b-a;L=np.hypot(*d);d/=L;n_=np.array([-d[1],d[0]]);t=np.linspace(0,1,n)[:,None];ax=a+d*L*t+n_*bend*np.sin(np.pi*t);h=w*np.sin(np.pi*t**.78)**1.05
    return np.vstack([ax+n_*h,(ax-n_*h)[::-1]]),ax,n_
def raised(a,P,st,ink=7,seed=1,axis=(-.4,-.9),k0=0.,tex=.05):
    """长出来的那一处：和枪身一样粗的黑边、一样的打光"""
    m=poly(P);dk=nd.gaussian_filter((nd.distance_transform_edt(m<.5)<ink).astype(float),.7);lay(a,dk,INK)
    dist=nd.distance_transform_edt(m>.5);h=np.minimum(dist,26);gy,gx=np.gradient(nd.gaussian_filter(h,3));li=-(gx*axis[0]*-1*-1+gy*axis[1]*-1*-1);v=np.clip(.46+k0+li*.42,0,1);r=nd.gaussian_filter(np.random.default_rng(seed).random((H,W)),1.4)-.5;c=ramp(v,st)*(1+tex*r[...,None]*6);lay(a,m,c);return m
def lay(a,m,c):
    A=a[...,3:]/255.;m=m[...,None];o=m+A*(1-m);a[...,:3]=np.where(o>0,(np.broadcast_to(c,a[...,:3].shape)*m+a[...,:3]*A*(1-m))/np.maximum(o,1e-6),0);a[...,3:]=o*255
# ---- 底：枪身用 W_rev 那把，枪管用铁左轮那根原画（有棱、有磨损），从中间截短，不拉粗 ----
SX=948  # 接口那条缝（放大一倍后的横坐标）
KX,KY=1.43*Q,1.51*Q;Y0=45*Q
def 截短(a,x,n,f=26): w=np.linspace(0,1,f)[None,:,None];L=a[:,:x].copy();R=a[:,x+n-f:];L[:,-f:]=L[:,-f:]*(1-w)+R[:,:f]*w;return np.concatenate([L,R[:,f:]],1)
def 管(cut=66):
    b=np.array(G.Pn_长).astype(float);b=截短(b,455,cut);b=b[:90,340:];b[76:]=0;m=b[...,3]>60;l,c=nd.label(m);z=nd.sum(m,l,range(1,c+1));b[l!=1+int(np.argmax(z))]=0
    # 只留管子、顶上的棱和准星；下面的护木不要（用枪身自己的）
    im=Image.fromarray(b.clip(0,255).astype('uint8'));im=im.resize((round(im.width*KX),round(im.height*KY)),Image.LANCZOS);return np.array(im).astype(float)
def 去点(v,al):  # 白底子上会冒出来的小黑点：孤零零的小块暗色，用旁边的颜色盖掉
    d=(v<.20)&(al>200);l,c=nd.label(d);z=nd.sum(d,l,range(1,c+1));sm=np.isin(l,[i+1 for i in range(c) if z[i]<260]);sm=nd.binary_dilation(sm,iterations=2);md=nd.percentile_filter(v,72,size=15);return np.where(sm,md,v)
def 上色(a,st,g): v=a[...,:3].max(2)/255.;v=去点(v,a[...,3]);o=a.copy();o[...,:3]=ramp(np.clip(v*g,0,1),st);return o
def base(k,st,g=1.0):
    """返回 (枪管层, 枪身层)，都是同一张大画布"""
    B=np.zeros((H,W,4));F=np.zeros((H,W,4));R=G.R长[k].resize((G.R长[k].width*Q,400*Q),Image.LANCZOS);F[PY:PY+800,PX:PX+1504]=np.array(R).astype(float)[:,:1504]
    b=上色(管(),st,g);y=round(Y0-39*KY)+PY;x=PX+SX-2;h=b.shape[0];y0=max(0,-y);w=min(b.shape[1],W-x);B[y+y0:y+h,x:x+w]=b[y0:,:w]
    xx=np.arange(W)-PX;yy=np.arange(H)-PY;XX,YY=np.meshgrid(xx,yy);bot=Y0+(74-39)*KY
    F[(XX>SX+2)&(YY<bot-3)]=0;F[(XX>SX+225)]=0  # 护木、铜钩留枪身自己的
    e=np.clip((SX+225-XX)/3,0,1)*np.where(XX>SX+2,1,1);F[...,3]*=e
    dk=np.exp(-((XX-SX-9)/7.)**2)*(B[...,3]>99);lerp(B,dk*.5,INK)
    return B,F
def 合(B,F,orn=None):
    a=np.zeros((H,W,4))
    if orn is not None: lay(a,orn[...,3]/255,orn[...,:3])
    lay(a,B[...,3]/255,B[...,:3]);lay(a,F[...,3]/255,F[...,:3]);return a
TINT=dict(f=[G.K,(58,62,58),(120,128,116),(214,218,200)],s=[G.K,(92,104,122),(168,180,196),(246,248,252)],w=[G.K,(26,64,76),(56,118,128),(176,224,220)],i=[G.K,(58,56,64),(112,110,122),(214,216,226)],z=[G.K,(46,36,62),(86,70,112),(190,170,216)])
NEW=lambda:np.zeros((H,W,4))
BT,BB=Y0+6,Y0+(74-39)*KY-6;BC=(BT+BB)/2+4;BX0,BX1=SX+40,SX+470   # 枪管上能刻花的地方
def back(root,tip,w,bend=0,n=60):  # 往击锤那边倒的一片：根在前、尖在后
    return leafP(root,tip,w,n,bend)
def 青藤():
    B,F=base('f',TINT['f'],1.02);LG=[(20,70,22),(62,146,48),(140,214,88),(232,255,190)]
    x=np.linspace(BX0,BX1-60,220);p=np.stack([x,BC+17*np.sin((x-BX0)/(BX1-BX0)*math.pi*3.6+.4)],-1)
    for i,sg in ((22,-1),(58,1),(92,-1),(126,1),(160,-1),(192,1)):
        q=p[i];g=p[i+3]-p[i-3];an=math.atan2(g[1],g[0])+sg*.8;e=q+np.array([math.cos(an),math.sin(an)])*44;e[1]=np.clip(e[1],BT+12,BB-12);P,ax,_=leafP(q,e,11);inlay(B,poly(P),LG,1.0,glow=.3,d=1.8);groove(B,line(ax[6:52],2),1.2,.6)
    inlay(B,taper(p,[(0,9),(.5,8),(1,4)],None),GOLD,1.1,d=1.8)
    P,ax,n=leafP((232,560),(352,318),42,bend=-10);inlay(F,poly(P),[(26,54,18),(66,108,40),(126,166,74),(222,238,160)],1.25,d=2.6);groove(F,line(ax[2:56],4),1.8,.7)
    for t in (14,24,34,44):
        for s in(-1,1): w=30*math.sin(math.pi*(t/60)**.78);groove(F,line(bez(ax[t-5],ax[t]+n*s*w*.35,ax[t+1]+n*s*w*.7,ax[t+4]+n*s*w),3),1.5,.55)
    o=NEW();G4=[(18,40,18),(58,104,44),(118,168,72),(222,244,160)]
    for r,t,w,bd in (((800,40),(452,-52),34,16),((830,44),(560,-6),30,10),((846,46),(660,8),24,6)):
        P,ax,_=back(r,t,w,bd);raised(o,P,G4,7,axis=(-.3,-.95));groove(o,line(ax[4:54],4),1.6,.65)
    return 合(B,F,o)
def 白羽():
    B,F=base('s',TINT['s'],1.55);c=BC;FE=[(108,122,150),(176,190,210),(230,234,240),(255,255,255)]
    P,ax,n=leafP((BX0+6,c+6),(BX1-70,c-6),19,bend=-4);inlay(B,poly(P),FE,1.1,d=2);groove(B,line(ax[1:58],3.4),1.4,.6)
    for t in range(8,54,5):
        for s in(-1,1): w=17*math.sin(math.pi*(t/60)**.78);groove(B,line(np.stack([ax[t],ax[min(59,t+4)]+n*s*w]),2),1.2,.42)
    for x in (BX0-8,BX1-52): inlay(B,poly([(x-7,BT+4),(x+7,BT+4),(x+7,BB-6),(x-7,BB-6)]),GOLD,1.2,d=1.8)
    ce=np.array([322.,392.])  # 星星：放高一点，离开下面那颗螺丝
    for r,o_ in ((40,45),(66,0)):
        for q in range(4):
            a=math.radians(q*90+o_+14);d=np.array([math.cos(a),math.sin(a)]);m=np.array([-d[1],d[0]]);inlay(F,poly([ce,ce+d*13+m*11,ce+d*r]),[(110,70,20),(190,130,50),(240,196,100),(255,244,190)],1.15,d=1.4);inlay(F,poly([ce,ce+d*13-m*11,ce+d*r]),[(60,38,14),(128,82,30),(186,128,56),(240,206,130)],1.0,d=1.4)
    o=NEW()
    for r,t,w,bd in (((770,40),(404,-66),25,20),((800,42),(474,-36),25,15),((826,44),(556,-10),24,10),((846,46),(646,8),21,6)):
        P,ax,n=back(r,t,w,bd);raised(o,P,[(90,102,130),(160,172,196),(226,230,238),(255,255,255)],7,axis=(-.3,-.95),k0=.08);groove(o,line(ax[4:56],3.4),1.4,.5)
        for q in range(12,54,7): groove(o,line(np.stack([ax[q],ax[min(59,q+5)]+n*w*.7*math.sin(math.pi*(q/60)**.78)]),2),1.2,.35);groove(o,line(np.stack([ax[q],ax[min(59,q+5)]-n*w*.7*math.sin(math.pi*(q/60)**.78)]),2),1.2,.35)
    return 合(B,F,o)
CO=[(92,26,36),(176,60,58),(232,124,102),(255,208,180)]
def 枝(o,p,ang,L,w,dp,seed):
    r=np.random.default_rng(seed);S=[]
    def br(p,a,L,w,dp):
        t=np.linspace(0,1,40);c=-.16 if dp==0 else .12*(1 if dp%2 else -1);q=np.array(p)+np.stack([np.cos(a+t*c),np.sin(a+t*c)],-1)*(L*t)[:,None];S.append((q,w))
        if dp<3: br(q[-1],a+.20+(r.random()-.5)*.1,L*.70,w*.82,dp+1);br(q[int(24)],a-.46,L*.50,w*.74,dp+1 if dp<1 else 3)
    br(p,ang,L,w,0);return S
def 珊瑚():
    B,F=base('w',TINT['w'],1.05);SE=[(4,50,62),(24,136,146),(96,220,214),(220,255,248)]
    for y,ph,w in ((BC-15,0,6.5),(BC+4,1.3,8),(BC+23,2.4,5.5)):
        x=np.linspace(BX0,BX1-54,240);u=(x-BX0)/54+ph;p=np.stack([x,y-7*np.abs(np.sin(u*1.35))+3],-1);inlay(B,line(p,w),SE,1.15,glow=.22,d=1.7)
    inlay(B,poly([(BX1-46,BT+4),(BX1-32,BT+4),(BX1-32,BB-6),(BX1-46,BB-6)]),[(70,34,24),(150,84,58),(214,142,104),(255,220,186)],1.2,d=1.8)
    m=np.zeros((H,W))
    for P,w0,w1 in ((((214,560),(240,470),(300,410),(376,372)),17,8),(((252,480),(250,440),(262,410),(288,372)),13,7),(((296,418),(306,392),(322,372),(340,346)),10,6),(((232,522),(262,506),(286,496),(312,470)),11,6)): m=np.maximum(m,taper(bez(*P),w0,w1))
    gm=nd.binary_erosion(F[...,3]>200,iterations=14);inlay(F,m*gm,[(130,60,56),(226,140,118),(255,206,184),(255,244,232)],1.15,d=2.2)
    o=NEW();m=np.zeros((H,W));ms=[]
    for P,w0,w1 in ((((834,46),(700,-8),(560,-14),(424,-62)),34,18),(((640,-10),(596,-44),(566,-62),(518,-88)),24,15),(((736,8),(704,-24),(672,-40),(632,-58)),24,15),(((560,-20),(512,-6),(480,0),(434,-2)),21,14),(((800,34),(784,6),(766,-8),(738,-22)),20,13)):
        q=bez(*P);ms.append(taper(q,w0,w1));t=np.linspace(0,2*math.pi,40);ms.append(poly(np.stack([q[-1][0]+w1*.62*np.cos(t),q[-1][1]+w1*.62*np.sin(t)],-1)))
    for q in ms: m=np.maximum(m,q)
    dk=nd.gaussian_filter((nd.distance_transform_edt(m<.5)<7).astype(float),.7);lay(o,dk,INK);h=np.minimum(nd.distance_transform_edt(m>.5),14);gy,gx=np.gradient(nd.gaussian_filter(h,2.2));lay(o,m,ramp(np.clip(.46+(gx*.35+gy*.95)*.46,0,1),CO))
    r=np.random.default_rng(4)
    for _ in range(46):
        y,x=r.integers(0,H),r.integers(0,W)
    return 合(B,F,o)
def 冰火():
    B,F=base('i',TINT['i'],1.0);r=np.random.default_rng(8);IC=[(30,86,140),(84,160,216),(170,226,252),(250,255,255)];HT=[(120,20,8),(220,70,24),(255,150,60),(255,236,170)]
    x=np.linspace(BX0,BX1-60,15);p=np.stack([x,BC+np.array([(-1)**i for i in range(15)])*(6+r.random(15)*9)],-1)  # 一道裂纹：靠枪身是火，往枪口变成冰
    for i in range(14):
        st=HT if i<7 else IC;inlay(B,line(p[i:i+2],8),st,1.4,glow=.35 if i<7 else .15,d=1.7)
        if i in (2,4,6,8,10,12): e=p[i]+np.array([26+r.random()*10,(-1)**i*24]);e[1]=np.clip(e[1],BT+8,BB-10);inlay(B,taper(np.stack([p[i]+(e-p[i])*t for t in np.linspace(0,1,12)]),6,1.5),st,1.3,d=1.5)
    ce=np.array([312.,410.])  # 握把：刻一朵雪花
    for q in range(6):
        a=math.radians(q*60+18);d=np.array([math.cos(a),math.sin(a)]);groove(F,line(np.stack([ce,ce+d*56]),7),2,.0);inlay(F,line(np.stack([ce+d*4,ce+d*54]),7),IC,1.2,d=1.8)
        for t in (26,42):
            for s in(-1,1): b=a+s*.95;inlay(F,line(np.stack([ce+d*t,ce+d*t+np.array([math.cos(b),math.sin(b)])*(60-t)*.55]),5),IC,1.2,d=1.5)
    o=NEW()
    for rt,t,w,kk in (((742,40),(430,-62),30,.45),((790,42),(520,-20),30,.5),((828,44),(618,4),26,.5),((852,46),(720,10),18,.5)):  # 一簇往后倒的冰棱，几个面，根粗、埋在枪身里
        a=np.array(rt,float);b=np.array(t,float);d=b-a;L=np.hypot(*d);d/=L;n=np.array([-d[1],d[0]]);sh_=b-d*w*1.9;Pq=[a+n*w,sh_+n*w*.92,b,sh_-n*w*.80,a-n*w];m=poly(Pq);dk=nd.gaussian_filter((nd.distance_transform_edt(m<.5)<7).astype(float),.7);lay(o,dk,INK)
        rid=n*w*(.18);tn=nd.gaussian_filter(np.random.default_rng(int(L)).random((H,W)),5);tn=(tn-tn.mean())/tn.std()*.05
        for poly_,v in (([a+n*w,sh_+n*w*.92,sh_+rid,a+rid],.34 if n[1]>0 else .9),([a+rid,sh_+rid,sh_-n*w*.80,a-n*w],.80 if n[1]>0 else .4),([sh_+n*w*.92,b,sh_+rid],.22 if n[1]>0 else .97),([sh_+rid,b,sh_-n*w*.80],.98 if n[1]>0 else .3)): lay(o,poly(poly_),ramp(np.clip(v+tn,0,1),IC))
        lerp(o,line(np.stack([a+rid,sh_+rid,b]),3)*.8,np.array([255,255,255.]))
    a=合(B,F,o)
    # 握把底：两层毛——后面一层暗、长，前面一层亮，上沿一圈短毛压在木头上
    f=np.array(Image.open('tmp/xb/毛.png')).astype(float);yy,xx=np.mgrid[:f.shape[0],:f.shape[1]];f[(yy>262)&(xx<37),3]=0
    def fur(w,h,rot,x,y,k,cool=1,flip=0):
        im=Image.fromarray(f.clip(0,255).astype('uint8')).rotate(90,expand=True)
        if flip: im=im.transpose(Image.FLIP_LEFT_RIGHT)
        im=im.resize((w,h),Image.LANCZOS);z=np.array(im).astype(float);t=np.linspace(0,1,w)[None,:];u=np.linspace(0,1,h)[:,None];sh_=(1.12-.5*np.abs(t-.36)**1.3*1.5)*(1.08-.34*u)*k;z[...,:3]=np.clip(z[...,:3]*sh_[...,None]*np.array([1.05,1.10,1.18]),0,255);im=Image.fromarray(z.astype('uint8')).rotate(rot,expand=True,resample=Image.BICUBIC);L=NEW();z=np.array(im).astype(float);X_,Y_=int(x+PX-im.width/2),int(y+PY-im.height/2);L[Y_:Y_+im.height,X_:X_+im.width]=z[:H-Y_];m=nd.gaussian_filter((L[...,3]>120).astype(float),.8);dk=nd.gaussian_filter((nd.distance_transform_edt(m<.5)<6).astype(float),.7);lay(a,dk,INK);lay(a,m,L[...,:3])
    fur(322,104,-3,176,764,.62,flip=1);fur(330,92,-3,172,728,1.0);return a
def 紫月():
    B,F=base('z',TINT['z'],1.08);V=[(60,24,110),(118,66,196),(184,130,250),(244,228,255)];c=BC
    def moon(cx,cy,r,ph): t=np.linspace(math.pi/2,3*math.pi/2,50);o=np.stack([cx+r*np.cos(t),cy+r*np.sin(t)],-1);i=np.stack([cx-r*ph*np.cos(t[::-1]),cy+r*np.sin(t[::-1])],-1);return np.vstack([o,i])
    md=(BX0+BX1-60)/2
    for dx,ph in ((-160,-.62),(-88,-.1),(88,-.1),(160,-.62)): P=moon(md-abs(dx),c,19,ph);P=P if dx<0 else np.stack([2*md-P[:,0],P[:,1]],-1);inlay(B,poly(P),GOLD,1.15,d=1.8)
    t=np.linspace(0,2*math.pi,90);inlay(B,poly(np.stack([md+29*np.cos(t),c+29*np.sin(t)],-1)),GOLD,1.15,d=1.8);inlay(B,poly(np.stack([md+20*np.cos(t),c+20*np.sin(t)],-1)),V,1.4,glow=.7,d=1.8)
    ce=np.array([262.,446.]);t=np.linspace(math.radians(20),math.radians(290),100);o=np.stack([ce[0]+62*np.cos(t),ce[1]+76*np.sin(t)],-1);t2=np.linspace(math.radians(283),math.radians(27),100);i=np.stack([ce[0]+19+47*np.cos(t2),ce[1]-10+56*np.sin(t2)],-1);inlay(F,poly(np.vstack([o,i])),GOLD,1.3,d=2.8)
    # 收起来的蝠翼：翼根在枪身前头，几根骨往击锤那边倒
    o=NEW();wr=(816,-14);tips=[(404,-84),(470,-18),(566,16)]
    P=np.vstack([bez((850,48),(852,20),(840,-4),wr,n=20),bez(wr,(700,-74),(540,-96),tips[0],n=50),bez(tips[0],(450,-64),(470,-44),tips[1],n=24),bez(tips[1],(520,-22),(552,-6),tips[2],n=24),bez(tips[2],(620,10),(660,20),(680,50),n=20)])
    m=raised(o,P,[(26,16,44),(66,42,102),(118,80,170),(196,160,240)],8);yy,xx=np.mgrid[:H,:W]
    for q in tips+[(680,50)]:
        L=np.array(q,float)-wr;l=np.hypot(*L);L/=l;al=(xx-PX-wr[0])*L[0]+(yy-PY-wr[1])*L[1];pr=(xx-PX-wr[0])*L[1]-(yy-PY-wr[1])*L[0];o[...,:3]*=(1-.42*np.clip(1-abs(pr+9)/(6+al*.05),0,1)*(al>20)*(m>.9))[...,None]
    for q,w in ((bez((836,44),(836,20),(830,0),wr),20),(bez(wr,(700,-66),(540,-86),(416,-80)),14),(bez(wr,(700,-50),(580,-36),(480,-18)),11),(bez(wr,(730,-24),(650,0),(574,14)),11)):
        mk=taper(q,[(0,w),(1,w*.4)],None);dk=nd.gaussian_filter((nd.distance_transform_edt(mk<.5)<3.4).astype(float),.6)*(nd.distance_transform_edt(m<.5)<7);lay(o,dk,INK);gy,gx=np.gradient(nd.gaussian_filter(mk,1.5));lay(o,mk,ramp(np.clip(.55+(gx*.4+gy)*2.4,0,1),GOLD))
    return 合(B,F,o)
def 铁():
    im=截短(np.array(G.Pn_长).astype(float),455,66);im=Image.fromarray(im.clip(0,255).astype('uint8'));k=1.43*Q;im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS);a=NEW();b=np.array(im).astype(float);h=min(b.shape[0],H-40);a[40:40+h,20:20+b.shape[1]]=b[:h,:W-20];return a
def 清青(t):  # 珊瑚握把右边那条窄边：混进去的青色全换成握把的红
    a=np.array(t).astype(float);yy,xx=np.mgrid[:a.shape[0],:a.shape[1]];z=(xx<445)&(yy>512)&(a[...,2]>a[...,0]+4)&(a[...,3]>20);z&=~((a[...,:3].max(2)<34));v=a[...,:3].max(2)*1.45;v=nd.gaussian_filter(v,.8);z=nd.gaussian_filter(nd.binary_dilation(z,iterations=1).astype(float),.6)*(xx<446)*(yy>510)
    lerp(a,z,np.stack([v,v*.34,v*.33],-1));return Image.fromarray(a.clip(0,255).astype('uint8'))
def 起步():  # 起步那把：铁左轮的握把上刻一片新叶，躲开螺丝
    a=铁();yy,xx=np.nonzero(a[...,3]>60);x0,y0=xx.min(),yy.min();w,h=xx.max()-x0,yy.max()-y0;p=lambda u,v:(x0+w*u-PX,y0+h*v-PY)
    P,ax,n=leafP(p(.135,.62),p(.255,.36),38,bend=-8);inlay(a,poly(P),[(26,54,18),(66,108,40),(126,166,74),(222,238,160)],1.25,d=2.6);groove(a,line(ax[2:56],4),1.8,.7);return a
FN={'a':起步,'b':铁,'f':青藤,'s':白羽,'w':珊瑚,'i':冰火,'z':紫月}
铁握=lambda bb,t:{'L':round(142*t.width/1504,1),'gx':.17,'gy':.72}
if __name__=='__main__':
    import json,os;HD=json.load(open('武器手工.json')) if os.path.exists('武器手工.json') else {};ks=_a or list(FN);I=Image.new('RGB',(1560,540*((len(ks)+1)//2)),(104,112,122))
    for n,k in enumerate(ks): t=Image.fromarray(FN[k]().clip(0,255).astype('uint8'));bb=t.getchannel('A').point(lambda v:255*(v>60)).getbbox();t=清青(t.crop(bb)) if k=='w' else t.crop(bb);HD[k+'_revolver']=铁握(bb,t) if k in 'ab' else {'L':round(142*t.width/1504,1),'gx':round((218+PX-bb[0])/t.width,4),'gy':round((592+PY-bb[1])/t.height,4)};t.save(f'tmp/rv/{k}.png');u=t.copy();u.thumbnail((770,530));I.paste(u,(5+n%2*780,5+n//2*540),u)
    _d=json.load(open('武器手工.json')) if os.path.exists('武器手工.json') else {};_d.update({k+'_revolver':HD[k+'_revolver'] for k in ks});json.dump(_d,open('武器手工.json','w'),ensure_ascii=False,indent=0);I.save(os.environ.get('OUT_','tmp/w2.jpg'),quality=90)
