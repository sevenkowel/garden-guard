# kit.py：弹弓小豆 p0～p5：身子（Codex 画的，没有手）+ 弹弓、手、皮兜（定拉@2 上取下来的 件/）+ 现画的胳膊和皮筋
import json,math,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
S=2;W,H=1148,1148;OX,OY=74,76                     # 底稿坐标：一个人约 760 高，脚底 y=900
DARK=(47,27,3,255)
def pm(im):a=np.asarray(im,'float32');return Image.fromarray(np.dstack([a[...,:3]*a[...,3:]/255,a[...,3]]).round().astype('uint8'),'RGBA')
def un(im):a=np.asarray(im,'float32');k=np.maximum(a[...,3:],1);return Image.fromarray(np.dstack([(a[...,:3]*255/k).clip(0,255),a[...,3]]).round().astype('uint8'),'RGBA')
def place(C,im,piv,at,ang=0,k=1):    # im 上的 piv 点放到底稿 at，转 ang 度（正的是顺时针），放大 k
    a=math.radians(ang);c,s=math.cos(a)*k*S,math.sin(a)*k*S;X,Y=(at[0]+OX)*S,(at[1]+OY)*S
    D=c*c+s*s;ia,ib,id_,ie=c/D,s/D,-s/D,c/D
    t=pm(im).transform(C.size,Image.AFFINE,(ia,ib,piv[0]-ia*X-ib*Y,id_,ie,piv[1]-id_*X-ie*Y),Image.BICUBIC);C.alpha_composite(un(t))
def curve(p,n=22):
    o=[];q=[p[0]]+list(p)+[p[-1]]
    for i in range(1,len(q)-2):
        a,b,c,e=map(np.array,q[i-1:i+3])
        for t in np.linspace(0,1,n):o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-e)*t*t+(3*b-a-3*c+e)*t**3)))
    return o
def stroke(d,p,w,c):
    q=[((x+OX)*S,(y+OY)*S) for x,y in p];d.line(q,fill=c,width=max(1,round(w*S)),joint='curve');r=w*S/2
    for x,y in q:d.ellipse([x-r,y-r,x+r,y+r],fill=c)
def shift(p,k):                     # 整条线往旁边挪 k（正的在下边）
    o=[]
    for i,(x,y) in enumerate(p):
        a=p[max(0,i-1)];b=p[min(len(p)-1,i+1)];l=math.hypot(b[0]-a[0],b[1]-a[1]) or 1;n=(-(b[1]-a[1])/l,(b[0]-a[0])/l)
        if n[1]<0:n=(-n[0],-n[1])
        o.append((x+n[0]*k,y+n[1]*k))
    return o
def rope(C,p,w=17):
    L=Image.new('RGBA',C.size);d=ImageDraw.Draw(L);p=curve(p) if len(p)>2 else p
    stroke(d,p,w,DARK);stroke(d,p,w-7.5,(150,200,22,255));stroke(d,shift(p,2.4),2.6,(104,152,8,255));stroke(d,shift(p,-1.8),3.4,(214,240,104,255));C.alpha_composite(L)
def arm(C,p,r=33,melt=False):        # 圆管胳膊：深描边、中间亮、下边暗
    p=curve(p);L=Image.new('RGBA',C.size);stroke(ImageDraw.Draw(L),p,r*2,DARK)
    M=Image.new('L',C.size);stroke(ImageDraw.Draw(M),p,r*2-18,255)
    F=Image.new('RGBA',C.size,(206,216,24,255));d=ImageDraw.Draw(F);stroke(d,shift(p,r*.62),r*.62,(150,172,8,255));stroke(d,shift(p,-r*.2),r*.5,(222,228,44,255));F=F.filter(ImageFilter.GaussianBlur(5*S));d=ImageDraw.Draw(F);stroke(d,shift(p[3:-3],-r*.42),r*.13,(240,243,130,255));F=F.filter(ImageFilter.GaussianBlur(1.6*S))
    L.paste(F,(0,0),M)
    if melt:                          # 近的那只胳膊长在身上：肩膀那头 20 像素里从没有到有
        x0,y0=p[0];i=min(len(p)-1,12);dx,dy=p[i][0]-x0,p[i][1]-y0;l=math.hypot(dx,dy) or 1;yy,xx=np.mgrid[0:C.height,0:C.width]/S;xx=xx-OX;yy=yy-OY
        t=((xx-x0)*dx/l+(yy-y0)*dy/l);a=np.asarray(L).copy();near=np.hypot(xx-x0,yy-y0)<r*2.2;a[...,3]=np.where(near,a[...,3]*np.clip((t+4)/26,0,1),a[...,3]).astype('uint8');L=Image.fromarray(a)
    C.alpha_composite(L)
K={'弹弓':Image.open('件/弹弓净.png'),**{n:Image.open(f'件/新{n}.png') for n in ('拳','捏','张','叉腰','皮兜满','皮兜空')}};P0=json.load(open('件/位.json'))
PIV={'弹弓':(150-P0['弹弓'][0],678-P0['弹弓'][1]),**{n:(K[n].width/2,K[n].height*.5) for n in ('拳','捏','叉腰')},'张':(K['张'].width*.5,K['张'].height*.62),'皮兜满':(K['皮兜满'].width/2,K['皮兜满'].height*.6),'皮兜空':(K['皮兜空'].width/2,K['皮兜空'].height*.42)}
SZ={'弹弓':1,'拳':.36,'捏':.38,'张':.4,'叉腰':.38,'皮兜满':.35,'皮兜空':.33}
def part(C,n,at,ang=0,k=1):place(C,K[n],PIV[n],at,ang,SZ[n]*k)
def sling(C,fist,a):part(C,'弹弓',fist,a);part(C,'拳',(fist[0]-3,fist[1]),a*.5,.86)
TIPL=(92-150,527-678);TIPR=(199-150,519-678)                                          # 两个叉头绑绳的地方（离拳头）
def rot(v,a):a=math.radians(a);return (v[0]*math.cos(a)-v[1]*math.sin(a),v[0]*math.sin(a)+v[1]*math.cos(a))
add=lambda a,b:(a[0]+b[0],a[1]+b[1])
def draw(f,body,legs=None):
    C=Image.new('RGBA',(W*S,H*S));im,piv,k=body
    fist=f['fist'];a=f.get('tilt',0);tl,tr=add(fist,rot(TIPL,a)),add(fist,rot(TIPR,a))
    arm(C,[f['sh1'],*f.get('mid1',[]),fist]);
    if legs:place(C,legs[0],legs[1],(450,900),0,legs[2])
    place(C,im,piv,f.get('at',(450,900)),f.get('lean',0),k)
    po=f.get('pouch');pa=f.get('pa',0);pk='皮兜满' if f.get('full') else '皮兜空'
    if po:
        e1=add(po,rot((-43,-7),pa));e2=add(po,rot((-39,10),pa))
        if f.get('nest'):e1=add(po,rot((40,-5),pa));e2=add(po,rot((-40,-5),pa))
        front=f.get('ahead') or f.get('nest')            # 皮兜弹到弹弓前面去了（刚松手）
        if f.get('nest'):sling(C,fist,a)
        rope(C,[tl,*f.get('b1',[]),e2])
        if front:rope(C,[tr,*f.get('b2',[]),e1])
        if not f.get('nest'):sling(C,fist,a)
        if not front:rope(C,[tr,*f.get('b2',[]),e1])
        part(C,pk,po,pa,f.get('pk',1))
    else:
        rope(C,[tl,*f.get('b1',[((tl[0]+tr[0])/2,(tl[1]+tr[1])/2+16)]),tr]);sling(C,fist,a)
    if f.get('hand'):
        if f.get('sh2'):arm(C,[f['sh2'],*f.get('mid2',[]),f['hand']],melt=True)
        part(C,f['h'],f['hand'],f.get('ha',0))
    if f.get('turn') or f.get('sy'):C=lean(C,f.get('turn',0),f.get('sy',1),f.get('sx',1))
    return un(pm(C).resize((W,H),Image.LANCZOS))
def lean(C,deg,sy=1,sx=1,foot=(500,900),legs=95):   # 脚不动，整个人以脚底为轴前后仰：正的往后（右）。脚踝往上慢慢转起来，脚底一直平着；sy、sx 是压扁
    a=np.asarray(pm(C),'float32');H_,W_=a.shape[:2];s=H_/H;yy,xx=np.mgrid[0:H_,0:W_].astype('float32')/s;X=xx-(foot[0]+OX);Y=(foot[1]+OY)-yy   # Y 离地多高
    t=np.clip(Y/legs,0,1);t=t*t*(3-2*t);th=np.radians(deg)*t;c,n=np.cos(th),np.sin(th)
    u=(X*c-Y*n)/(1+(sx-1)*t);v=(X*n+Y*c)/(1+(sy-1)*t);u=np.where(Y<0,X,u);v=np.where(Y<0,Y,v)
    px=(u+foot[0]+OX)*s;py=((foot[1]+OY)-v)*s;x0=np.floor(px).astype(int);y0=np.floor(py).astype(int);fx=(px-x0)[...,None];fy=(py-y0)[...,None]
    g=lambda y,x:np.where(((x>=0)&(x<W_)&(y>=0)&(y<H_))[...,None],a[np.clip(y,0,H_-1),np.clip(x,0,W_-1)],0)
    o=(g(y0,x0)*(1-fx)+g(y0,x0+1)*fx)*(1-fy)+(g(y0+1,x0)*(1-fx)+g(y0+1,x0+1)*fx)*fy
    return un(Image.fromarray(o.round().clip(0,255).astype('uint8'),'RGBA'))
