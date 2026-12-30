#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""剑客「崩山裂地斩」的图（12-31 主人选的「鲜红」）：python3 -W ignore scripts/ship-duns4.py [看 [武器]]（约 8 秒）
人：原图 art-inbox/2026-12-31-s4/K0…K3.png（一张里三个姿势，透明底）切成 public/sprites/dun/s4_pose.webp，位置写进 public/js/dun/s4-art.js（别手改）；手是空握的，剑由游戏套上去，办法和 ship-duns0.py 一样
岩浆：用原来那几张岩浆图，按「多亮」换成红色里对应的深浅（最深 → 深红 → 鲜红 → 带粉的白），石头只去掉黄味；另起新名字，旧图线上的老版本还在用，别删
加「看」另出一张带剑的预览 /tmp/duns4/cut.jpg，武器写 b_sword、f_great 这样的名字"""
import json,os,sys
import numpy as np
from PIL import Image,ImageDraw
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC=ROOT+'/art-inbox/2026-12-31-s4/'; OUT=ROOT+'/public/sprites/dun/'
RAMP=[(0,'16040a'),(.12,'34060f'),(.3,'8a0818'),(.48,'cc0c20'),(.66,'f51a30'),(.82,'ff4256'),(.93,'ff8590'),(1,'ffd6da')]
h2=lambda h:[int(h[i:i+2],16) for i in (0,2,4)]
def red(im):
    a=np.asarray(im.convert('RGBA')).astype(np.float32); r,g,b,al=[a[...,i] for i in range(4)]; mx=a[...,:3].max(-1); mn=a[...,:3].min(-1); s=(mx-mn)/np.maximum(mx,1); t=np.clip((.30*r+.62*g+.08*b)/235,0,1)
    x=[p for p,_ in RAMP]; c=np.dstack([np.interp(t,x,[h2(h)[i] for _,h in RAMP]) for i in range(3)])
    w=np.clip((s-.42)/.3,0,1); w=w*w*(3-2*w); w=np.maximum(w,np.clip((mx-150)/60,0,1)*(s>.3)); l=(.3*r+.59*g+.11*b)[...,None]; stone=l*np.array([1.03,.96,1.0]); o=c*w[...,None]+stone*(1-w[...,None]); return Image.fromarray(np.dstack([o,al]).clip(0,255).astype(np.uint8))
def dusty(im):  # 尘土：土黄 → 带一点灰红的烟
    a=np.asarray(im.convert('RGBA')).astype(np.float32); l=(.3*a[...,0]+.59*a[...,1]+.11*a[...,2])[...,None]*.8; return Image.fromarray(np.dstack([l*np.array([1.08,.92,.96]),a[...,3]]).clip(0,255).astype(np.uint8))
# 原来的名字 → 新名字。打中、着火、尘土别的招还用原来那张
NAMES=[('bground2','bground3'),('bsplash2','bsplash3'),('bcol2','bcol3'),('bglow2','bglow3'),('brock','brock3'),('fulla','bfull'),('hit2','bhit'),('fire','bfire'),('dust','bdust')]
for n,o in NAMES: i0=Image.open(f'{OUT}fx_{n}.webp'); (dusty(i0) if n=='dust' else red(i0)).save(f'{OUT}fx_{o}.webp',quality=92,method=5)
K=.55; Q=.18; L=430 # K 存图缩多少，Q 画出来多大，L 腾空时腰带到「脚底线」多远
# 名字: 图, 左右范围, 腰带 x, 脚底线 y（None = 腰带 y + L）, 腰带 y, 握把 [x, y, 剑朝哪], 盖在剑前面的手, 剑在身后；F 是每张画里的人缩到一样大
F={'b1':.96,'b2':.96,'b3':.96,'d1':1.03,'d2':1.03,'d3':1.03}
f2=lambda *c:[[[round(x+r*u),round(y+r*v)] for u,v in ((-1,-.3),(-.7,-.85),(0,-1),(.75,-.8),(1,0),(.75,.8),(0,1),(-.75,.8))] for x,y,r in c]
P={
'a1':('K0',0,620,395,895,625,[245,640,-125],f2((254,626,27),(250,660,22)),0),
'a2':('K0',620,1080,900,None,440,[950,288,-102],f2((948,272,27),(953,305,24)),0),
'a3':('K0',1080,1536,1345,None,400,[1400,188,-122],f2((1393,170,26),(1410,204,24)),0),
'b1':('K1',0,440,320,None,452,[152,250,-172],f2((172,232,34),(138,270,26)),0),
'b2':('K1',460,960,870,None,455,[690,260,-196],f2((706,242,32),(676,280,26)),0),
'b3':('K1',1000,1500,1400,None,452,[1194,283,-206],f2((1206,262,34),(1190,300,26)),0),
'c1':('K2',0,560,315,None,480,[436,152,-132],f2((436,150,34)),0),
'c2':('K2',560,1090,730,None,555,[1020,488,-62],f2((1018,472,24),(1012,508,24)),0),
'c3':('K2',1090,1536,1275,None,620,[1452,788,12],f2((1468,782,26),(1438,796,26)),0),
'd1':('K3',0,495,238,898,745,[447,758,27],f2((426,749,20),(468,769,20)),0),
'd2':('K3',500,993,738,898,755,[948,761,27],f2((927,752,20),(969,772,20)),0),
'd3':('K3',994,1536,1262,898,768,[1470,765,27],f2((1449,756,20),(1492,776,20)),0),
}
G=json.loads(open(ROOT+'/public/js/dun/gear-art.js').read().split('GEAR = ')[1].split(';')[0])
src={}; cells=[]; J={'Q':Q,'K':K}
def im(s):
    if s not in src: src[s]=Image.open(f'{SRC}{s}.png').convert('RGBA')
    return src[s]
for n,(s,x0,x1,bx,sole,by,g,o,back) in P.items():
    f=F.get(n,1); m=im(s).crop((x0,0,x1,1024)); a=np.asarray(m).astype(np.float32); al=np.clip((a[...,3:]/255-.03)/.94,0,1); p=np.dstack([a[...,:3]*al,al*255])
    w,h=round(m.width*K*f),round(m.height*K*f); q=np.dstack([np.asarray(Image.fromarray(p[...,i]).resize((w,h),Image.LANCZOS)) for i in range(4)]); A=np.clip(q[...,3:],0,255); c=np.where(A>1,q[...,:3]/np.maximum(A/255,.004),0); g_=c.mean(-1,keepdims=True); c=g_+(c-g_)*.93; c=c*np.array([.915,.95,1.03]); m2=Image.fromarray(np.dstack([c,A]).clip(0,255).astype(np.uint8))
    b=m2.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox(); b=(max(0,b[0]-1),max(0,b[1]-1),min(w,b[2]+1),min(h,b[3]+1)); ay=sole*f if sole else by*f+L
    J[n]={'r':[0,0,b[2]-b[0],b[3]-b[1],round((bx-x0)*f-b[0]/K,1),round(ay-b[1]/K,1)],'g':[round((g[0]-bx)*f,1),round(g[1]*f-ay,1),g[2]],'o':[[[round((x-bx)*f,1),round(y*f-ay,1)] for x,y in pl] for pl in o],**({'back':1} if back else {})}; cells.append((n,m2.crop(b)))
x=y=hh=0; at=[]
for n,c in sorted(cells,key=lambda c:-c[1].height):
    if x+c.width>2040: x=0;y+=hh+2;hh=0
    at.append((n,c,x,y)); J[n]['r'][:2]=[x,y]; x+=c.width+2; hh=max(hh,c.height)
S=Image.new('RGBA',(max(a[2]+a[1].width for a in at),y+hh))
for n,c,x,y in at: S.paste(c,(x,y))
S.save(OUT+'s4_pose.webp',quality=92,method=6,alpha_quality=96); open(ROOT+'/public/js/dun/s4-art.js','w').write('// scripts/ship-duns4.py 写的，别手改\nexport const POSE = '+json.dumps(J,separators=(',',':'))+';\n'); print(S.size,os.path.getsize(OUT+'s4_pose.webp')//1024,'KB')
if len(sys.argv)>1 and sys.argv[1]=='看':
    os.makedirs('/tmp/duns4',exist_ok=True)
    wt=sys.argv[2] if len(sys.argv)>2 else 'b_sword'; q=G[wt]; W=Image.open(f'{ROOT}/public/sprites/dun/wh_{wt}.webp').convert('RGBA').crop((q[0],q[1],q[0]+q[2],q[1]+q[3])); rk=.181/Q
    cw,ch=840,1200; nc=6; O=Image.new('RGB',(cw*nc//2,ch*-(-len(P)//nc)//2)); 
    for i,n in enumerate(P):
        r=J[n]['r']; g=J[n]['g']; T=Image.new('RGBA',(1600,1700)); full=Image.new('RGBA',T.size); full.paste(S.crop((r[0],r[1],r[0]+r[2],r[1]+r[3])).resize((round(r[2]/K),round(r[3]/K)),Image.LANCZOS),(round(700-r[4]),round(1300-r[5])))
        a=g[2]; w=W if abs(a)<=90 else W.transpose(Image.FLIP_TOP_BOTTOM); gy=q[5] if abs(a)<=90 else q[3]-q[5]; big=Image.new('RGBA',(1200,1200)); w=w.resize((round(w.width*rk),round(w.height*rk)),Image.LANCZOS); big.paste(w,(round(600-q[4]*rk),round(600-gy*rk))); big=big.rotate(-a,Image.BICUBIC); wl=Image.new('RGBA',T.size); wl.paste(big,(round(100+g[0]),round(700+g[1])))
        if J[n].get('back'): T.alpha_composite(wl);T.alpha_composite(full)
        else:
            T.alpha_composite(full);T.alpha_composite(wl);m=Image.new('L',T.size,0);d=ImageDraw.Draw(m)
            for pl in J[n]['o']: d.polygon([(x+700,y+1300) for x,y in pl],fill=255)
            f=np.asarray(full).copy();f[...,3]=np.minimum(f[...,3],np.asarray(m));T.alpha_composite(Image.fromarray(f))
        c=T.crop((300,300,1140,1500));bg=Image.new('RGBA',c.size,(110,130,130,255));bg.alpha_composite(c);d=ImageDraw.Draw(bg);d.line((0,1000,840,1000),fill=(255,255,255,255));d.text((8,8),n,fill=(255,255,0));O.paste(bg.convert('RGB').resize((cw//2,ch//2),Image.LANCZOS),(i%nc*cw//2,i//nc*ch//2))
    O.save('/tmp/duns4/cut.jpg',quality=90)

