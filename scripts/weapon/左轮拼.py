# 左轮：整张图被画图系统拦了（两种写法各 2 次），改成用第一轮画好的 W_rev 当底，自己换材料、拼 D_orn 里的装饰。python3 左轮拼.py → tmp/rv/<地方>.png
from PIL import Image,ImageDraw,ImageFilter;import numpy as np,os
from scipy import ndimage as nd
os.makedirs('tmp/rv',exist_ok=True);A=Image.open('out/W_rev.png').convert('RGBA')
PO=[(394,176),(400,171),(410,169),(422,170),(434,174),(444,182),(452,189),(462,195),(471,196.5),(478,194),(485,188),(492,185),(500,184),(506,160),(1536,160),(1536,560),(230,560),(230,430),(300,330),(345,325),(372,303),(402,285),(408,272),(425,265),(425,215),(436,208),(430,201),(420,191),(412,185),(403,183),(395,180)]
PP=[(539,711),(546,708),(556,706),(564,709),(571,716),(580,723),(592,727),(600,724),(606,718),(614,716),(616,690),(1230,690),(1230,1010),(430,1010),(430,900),(480,850),(508,815),(534,796),(546,781),(556,775),(556,745),(563,732),(557,723),(550,719),(541,715)]
def cut(P,box):
    m=Image.new('L',(A.width*3,A.height*3));ImageDraw.Draw(m).polygon([(x*3,y*3) for x,y in P],fill=255);m=np.array(m.resize(A.size,Image.LANCZOS)).astype(float)/255
    a=np.array(A).astype(float);al=np.clip((a[...,3]-110)*255/140,0,255);l,c=nd.label(nd.binary_dilation((al*m)>90,iterations=1));z=nd.sum(l>0,l,range(1,c+1));k=l==(1+int(np.argmax(z)));a[...,3]=al*m*k
    return Image.fromarray(a.clip(0,255).astype('uint8')).crop(box)
O=cut(PO,(240,160,1520,560));Pn=cut(PP,(430,695,1230,1010))
def cage(im,x0,x1,y0,y1,slot,cy,dy,sq,bar):
    """x0..x1、y0..y1 是转轮筒身；slot=(x,y,x,y) 正中那个弹孔；上下各再放一个压扁的，一共三个"""
    a=np.array(im).astype(float);st=a[bar[0]:bar[1],x0:x1,:3].mean(0,keepdims=True);yy=np.arange(y0,y1);c=(y0+y1)/2;sh=1.12-1.0*(np.abs(yy-c+4)/((y1-y0)/2))**2.2*.62
    n=np.random.default_rng(3).normal(0,2.2,(y1-y0,x1-x0,1));old=a[y0:y1,x0:x1,:3].copy();body=(st*sh[:,None,None]+n).clip(0,255)
    d=old.max(2,keepdims=True)<34;edge=np.zeros(d.shape,bool);edge[:3]=1;edge[-3:]=1
    a[y0:y1,x0:x1,:3]=np.where(edge&d,old,body);im=Image.fromarray(a.clip(0,255).astype('uint8'));P=np.array(im);s=np.array(O if False else im0).astype('uint8')[slot[1]:slot[3],slot[0]:slot[2]]
    for q,h,l in ((0,1,1),(-1,sq,.86),(1,sq,.8)):
        t=Image.fromarray(s).resize((s.shape[1],round(s.shape[0]*h)),Image.LANCZOS);b=np.array(t).astype(float);b[...,:3]*=l;H,W=b.shape[:2]
        m=Image.new('L',(W*4,H*4));ImageDraw.Draw(m).rounded_rectangle((3,3,W*4-4,H*4-4),H*2,fill=255);m=np.array(m.resize((W,H),Image.LANCZOS))[...,None]/255.;y=round(cy+q*dy-H/2)
        P[y:y+H,slot[0]:slot[2]]=(P[y:y+H,slot[0]:slot[2]]*(1-m)+b*m)
    return Image.fromarray(P)
def shr(im,x,n):
    a=np.array(im);f=24;w=np.linspace(0,1,f)[None,:,None];L=a[:,:x].astype(float);R_=a[:,x+n-f:].astype(float);L[:,-f:]=L[:,-f:]*(1-w)+R_[:,:f]*w;return Image.fromarray(np.concatenate([L,R_[:,f:]],1).clip(0,255).astype('uint8'))
O=shr(O,760,340);Pn=shr(Pn,480,190)
im0=O;O=cage(O,304,424,32,166,(306,87,411,118),100,41,.74,(80,84))
_o=np.array(O);_o[31:38,407:423]=_o[39,407:423];_o[159:166,407:423]=_o[157,407:423];O=Image.fromarray(_o)  # 转轮右边两个黑缺口补平
im0=Pn;p=np.array(Pn);p[26:33,218:296,:3]=(20,18,20);Pn=Image.fromarray(p)
O.save('tmp/rv/o.png');Pn.save('tmp/rv/p.png')
def hsv(a):
    r,g,b=[a[...,i]/255. for i in range(3)];M=a[...,:3].max(2)/255.;m=a[...,:3].min(2)/255.;d=M-m+1e-6;h=np.where(M==r,(g-b)/d%6,np.where(M==g,(b-r)/d+2,(r-g)/d+4))*60;return h,d/(M+1e-6),M
def ramp(v,c):  # v 0..1 → 几档颜色
    x=np.linspace(0,1,len(c));c=np.array(c,float);return np.stack([np.interp(v,x,c[:,i]) for i in range(3)],-1)
H,S,V=hsv(np.array(O).astype(float));yy,xx=np.mgrid[:O.height,:O.width]
hot=(S>.72)&(V>.42)&(H<56)&(((xx>300)&(xx<420)&(yy>54)&(yy<157)&(xx>311)&(xx<409))|((xx>474)&(xx<904)&(yy>52)&(yy<68)))
hot&=~((xx<420)&(V<.62)&(H>30));wood=(xx<250)&(yy>135)&(H<27)&(S>.25)|((xx<250)&(yy>135)&(H>330)&(S>.2))
wood=nd.binary_opening(nd.binary_closing(wood,iterations=2),iterations=1);brass=nd.median_filter(nd.binary_closing((H>24)&(H<58)&(S>.24)&~hot&~wood,iterations=3).astype('uint8'),5).astype(bool)&~hot&~wood
wood=nd.binary_closing(wood,iterations=4)&~brass
sof=lambda m:nd.gaussian_filter(m.astype(float),.7)[...,None]
def make(steel,br,wd,lt,g0=1.45,k0=.12):
    a=np.array(O).astype(float);v=a[...,:3].max(2)/255.;c=a[...,:3].copy();r=ramp((v*g0).clip(0,1),steel)
    for m,k,g in ((brass,br,1.05),(wood,wd,1.5),(hot,lt,1)): r=r*(1-sof(m))+ramp((v*g).clip(0,1),k)*sof(m)
    dk=(v<k0)[...,None];a[...,:3]=np.where(dk,c,r);return Image.fromarray(a.clip(0,255).astype('uint8'))
K=(14,13,20)
R={'f':make([K,(58,62,58),(120,128,116),(214,218,200)],[K,(92,70,34),(156,122,62),(232,206,140)],[K,(62,58,30),(110,100,54),(172,160,100)],[(10,40,14),(40,130,50),(120,214,90),(226,255,190)]),
 's':make([K,(92,104,122),(168,180,196),(246,248,252)],[K,(112,84,40),(186,146,70),(250,226,160)],[K,(150,140,122),(214,204,184),(250,246,232)],[(70,46,8),(196,140,40),(250,214,110),(255,250,216)],2.6,.045),
 'w':make([K,(26,64,76),(56,118,128),(176,224,220)],[K,(104,60,44),(172,102,74),(240,184,146)],[K,(110,34,34),(176,66,58),(234,142,120)],[(4,40,50),(20,130,140),(90,220,214),(216,255,248)]),
 'i':make([K,(58,56,64),(112,110,122),(214,216,226)],[K,(60,96,122),(120,172,200),(222,244,252)],[K,(140,132,120),(206,198,182),(246,240,226)],[(60,8,4),(190,44,20),(255,120,50),(255,226,170)]),
 'z':make([K,(46,36,62),(86,70,112),(190,170,216)],[K,(116,80,28),(196,148,56),(252,222,132)],[K,(44,26,56),(84,54,104),(158,120,184)],[(30,8,60),(110,50,190),(180,120,250),(240,222,255)])}
for k,i in R.items(): i.save(f'tmp/rv/_{k}.png')
import 装饰
_O={}
def orn(n):
    if n not in _O: _O[n]=装饰.画(n)
    return _O[n].copy()
def 短(i,x0=470,qx=.60,qy=1.42,cy=61): # 枪管：长度压到六成、粗四成；坐标原点不变
    b=np.array(i).astype(float);W=b.shape[1];n=int((W-x0)*qx);o=np.zeros((b.shape[0],x0+n,4));o[:,:x0]=b[:,:x0];Y=np.arange(b.shape[0])
    for k in range(n):
        q=1+(qy-1)*min(1,k/(n*.12));sc=cy+(Y-cy)/q
        for c in range(4): o[:,x0+k,c]=np.interp(sc,Y,b[:,min(W-1,x0+int(k/qx)),c],left=0)
    return Image.fromarray(o.clip(0,255).astype('uint8'))
R长=dict(R);Pn_长=Pn;R={k:短(v) for k,v in R.items()};PN0=Pn
def put(c,n,x,y,w,rot=0,flip=0,anc=(.5,.5),dim=1,h=None):
    o=orn(n)
    if flip: o=o.transpose(Image.FLIP_LEFT_RIGHT)
    f=w/o.width;o=o.resize((round(w),round(h or o.height*f)),Image.LANCZOS)
    if dim!=1: q=np.array(o).astype(float);q[...,:3]*=dim;o=Image.fromarray(q.clip(0,255).astype('uint8'))
    ax,ay=anc[0]*o.width,anc[1]*o.height;S=2*max(o.size)+4;t=Image.new('RGBA',(S,S));t.alpha_composite(o,(round(S/2-ax),round(S/2-ay)));t=t.rotate(rot,resample=Image.BICUBIC);c.alpha_composite(t,(round(x+PX-S/2),round(y+PY-S/2))) if x+PX-S/2>=0 and y+PY-S/2>=0 else c.alpha_composite(t.crop((max(0,-round(x+PX-S/2)),max(0,-round(y+PY-S/2)),S,S)),(max(0,round(x+PX-S/2)),max(0,round(y+PY-S/2))))
PX,PY=60,190
def base(i): c=Image.new('RGBA',(i.width+120,i.height+230));return c
def under(k,*o):
    c=base(R[k])
    for q in o: put(c,*q[0],**q[1])
    c.alpha_composite(R[k],(PX,PY));return c
q=lambda *a,**k:(a,k)
Z={}
if __name__!='__main__': under=lambda *a:base(R['f']);put=lambda *a,**k:None  # 被别的脚本引用时不画旧装饰
c=under('f',q(3,505,48,88,anc=(.5,1),h=88));put(c,1,606,66,290);put(c,2,92,268,112,rot=58);Z['f']=c
c=under('s',q(4,475,46,225,anc=(.95,.95),rot=4,h=112));put(c,5,612,72,215);put(c,6,80,262,90);Z['s']=c
c=under('w',q(7,505,54,170,anc=(.62,.97),h=118),q(8,622,46,190,anc=(.5,1),h=72));Z['w']=c
c=under('i',q(9,622,62,205,anc=(.5,1),h=118));put(c,10,74,366,200,rot=-3,h=74);Z['i']=c
c=under('z',q(12,560,56,300,anc=(.97,.95),h=128,rot=-6));put(c,11,96,262,78,rot=20);Z['z']=c
P2=短(Pn,x0=int(Pn.width*.5),cy=45);c=base(P2);c.alpha_composite(P2,(PX,PY));Z['b']=c
c=base(P2);c.alpha_composite(P2,(PX,PY));put(c,2,90,205,96,rot=62);Z['a']=c
if __name__=='__main__': [i.crop(i.getbbox()).save(f'tmp/rv/{k}.png') for k,i in Z.items()]
if __name__=='__main__':
    W=Image.new('RGB',(1520,1560),(104,112,122))
    for n,k in enumerate('abfswiz'):
        t=Z[k].crop(Z[k].getbbox());t=t.resize((740,round(740*t.height/t.width)),Image.LANCZOS) if k not in 'ab' else t.resize((560,round(560*t.height/t.width)),Image.LANCZOS);W.paste(t,(10+n%2*760,10+n//2*390),t)
    W.save('tmp/rv/看.jpg',quality=90)
