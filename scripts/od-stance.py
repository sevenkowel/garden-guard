#!/usr/bin/env python3
# 旧地下城主角打架站姿量尺：python3 -W ignore scripts/od-stance.py [人…]（全部约 20 秒；带 看 出标线图到 art-inbox/2027-01-01-olddun/look/）
#   头 = 头顶（帽顶，不算小苗、麦穗、冰晶、火苗）离脚底多高；脚 = 两只鞋中心隔多远；都除以站着（idle 第 1 格）的身高
#   标准（主人 2027-01-01）：普通攻击头 ≥92%、脚 ≤35%（往前跨一步那张 ≤45%）；大招重击头 ≥80%、脚 ≤55%
import json,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.signal import fftconvolve as F
R=Path(__file__).resolve().parent.parent;S=R/'public/sprites';M={d:json.loads((S/d/'map.json').read_text()) for d in('gd','od')}
WHO=['boy','girl']+[f'{w}_{s}' for w in('boy','girl') for s in('nut','frost','flame','scare')]
USE={'cut':range(6),'smash':(0,1,2,5),'shoot':range(5),'spin':range(6)}
def cell(n,i):
    for d in('od','gd'):
        if n in M[d]:
            m=M[d][n];c=m.get('c',m['n']);x,y=i%c*m['w'],i//c*m['h'];return np.array(Image.open(S/d/f'{n}.webp').convert('RGBA').crop((x,y,x+m['w'],y+m['h']))).astype(float),m['ax'],m['ay']
def top(a): return int(np.where((a[...,3]>128).any(1))[0][0])
def crown(a): # 从最高点往下，找装饰细脖子后面、帽子变宽的那一行
    al=a[...,3]>128;t=top(a);w=al.sum(1)[t:t+70].astype(int);best=t
    for y in range(8,60):
        if w[y]>=44 and w[y+6]>=62 and w[:y].min()>=0: best=t+y;break
    return best
def feet(a,ay):
    al=a[...,3]>128;m=al[max(0,ay-26):ay+3];lab,n=nd.label(m,np.ones((3,3)));r=[]
    for i in range(1,n+1):
        ys,xs=np.where(lab==i)
        if len(xs)>180: r.append([xs.min(),xs.max(),ys.max()])
    r.sort();return r
def pre(a,k=2): a=a[:a.shape[0]//k*k,:a.shape[1]//k*k];p=a[...,:3]*(a[...,3:]/255);p=np.dstack([p,a[...,3:]]);h,w=p.shape[:2];return p.reshape(h//k,k,w//k,k,4).mean((1,3))/255
def find(a,T,cx,cy): # 头在哪：站着那格的头（帽子加脸）转几个角度去对，返回帽顶那一点落在哪
    A=pre(np.pad(a,((50,50),(50,50),(0,0))));best=(1e9,)
    for r in range(-35,40,5):
        t=np.array(Image.fromarray(T.astype('uint8')).rotate(-r,3,center=(cx,cy+45)));t=pre(t.astype(float));m=(t[...,3]>.6).astype(float);n=m.sum();s=0
        for c in range(4): p=t[...,c]*m;s=s+F(A[...,c]**2,m[::-1,::-1],'valid')-2*F(A[...,c],p[::-1,::-1],'valid')+(p**2).sum()
        i=np.unravel_index(s.argmin(),s.shape);v=s[i]/n
        if v<best[0]:
            q=np.deg2rad(r);dx,dy=0,-45;x=cx+dx*np.cos(q)-dy*np.sin(q);y=cy+45+dx*np.sin(q)+dy*np.cos(q);best=(v,i[1]*2-50+x,i[0]*2-50+y,r)
    return best
def boots():
    import importlib.util as u;s=u.spec_from_file_location('sd',R/'scripts/ship-olddun.py');m=u.module_from_spec(s);s.loader.exec_module(m);return m.boots
def measure(w):
    BT=boots()
    a,ax,ay=cell(f'{w}_idle',0);cr=crown(a);H=ay-cr;al=a[...,3]>128;xs=np.where(al[cr+3])[0];cx=int((xs.min()+xs.max())/2)
    T=a.copy();T[cr+int(H*.44):]=0;x0=max(0,cx-62);T=T[max(0,cr-4):cr+int(H*.44),x0:cx+62];tx,ty=cx-x0,min(4,cr);out={}
    B=[f[1]-f[0] for f in feet(a,ay)];B=np.mean(B) if len(B)>1 else 50 # 一只鞋多宽
    def sp(f): # 两只鞋分得开就量两只鞋的正中；连在一起的（鞋挨着、家伙垂在脚边）用最外面两边减一只鞋
        if not f or f[-1][1]-f[0][0]<B*1.35: return None
        g=[q for q in f if B*.6<q[1]-q[0]<B*1.7];return round((sum(g[1][:2])-sum(g[0][:2]))/2/H*100) if len(f)==2 and len(g)==2 else round((f[-1][1]-f[0][0]-B)/H*100)
    r=feet(a,ay);out['idle',0]=(100,sp(r),(cx,cr,0,0),r,a,ax,ay);orn=cr-top(a)
    for k,L in [*USE.items(),*((n[len(w)+1:],range(9)) for n in M['od'] if n.startswith(f'{w}_f_'))]:
        for i in L:
            n=f'{w}_{k}'
            if n not in M['gd'] and n not in M['od']: continue
            b,bx,by=cell(n,i)
            if k=='spin': t=top(b)+orn;hx=int(np.where(b[top(b)+3,:,3]>128)[0].mean());hy,rot,v=t,0,0 # 有背面，对不上脸，用帽子上的装饰定位
            else: v,hx,hy,rot=find(b,T,tx,ty)
            f=feet(b,by);g=BT(Image.fromarray(b.astype('uint8')),by,1) if k[:2]=='f_' else 0 # 打架的图：家伙会垂在脚边，用切图那边认鞋的办法
            out[k,i]=(round((by-hy)/H*100),(round((sum(g[1])-sum(g[0]))/2/H*100) if len(g)==2 else None) if g else sp(f),(hx,hy,rot,v),f,b,bx,by)
    return H,out
if __name__=='__main__':
    arg=[x for x in sys.argv[1:] if x!='看'];see='看' in sys.argv;res={}
    from concurrent.futures import ThreadPoolExecutor
    for w,(H,o) in zip(arg or WHO,ThreadPoolExecutor(4).map(measure,arg or WHO)):
        res[w]={f'{k}{i}':v[:2] for (k,i),v in o.items()};print(w,'身高',H,' '.join(f'{k}{i}:{v[0]}/{v[1]}' for (k,i),v in o.items()))
        if see:
            C=Image.new('RGB',(8*240,-(-len(o)//8)*280),'#8fc25e');d=ImageDraw.Draw(C)
            for q,((k,i),v) in enumerate(o.items()):
                x,y=q%8*240+120-v[5],q//8*280+268-v[6];im=Image.fromarray(v[4].astype('uint8'));C.paste(im,(x,y),im);h=v[2];d.line((x+h[0]-40,y+h[1],x+h[0]+40,y+h[1]),fill='red',width=2);d.text((q%8*240+4,q//8*280+4),f'{k}{i} {v[0]}/{v[1]} {h[2]} {h[3]:.3f}',fill='black')
                for f in v[3]: m=x+(f[0]+f[1])/2;d.line((m,y+v[6]-20,m,y+v[6]+6),fill='blue',width=3)
            C.save(R/f'art-inbox/2027-01-01-olddun/look/站姿_{w}.jpg')
    if not arg: (R/'art-inbox/2027-01-01-olddun/站姿.json').write_text(json.dumps(res))
