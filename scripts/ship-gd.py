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
ACT={'转身':'turn','走':'walk','跑':'run','正走':'down','背走':'up','跳':'jump','推':'push','砍':'cut','砸':'smash','射':'shoot','倒':'hurt','乐':'joy','爬':'climb','站':'idle'}
LOOP={'走':6,'跑':6,'推':4,'正走':6,'背走':6,'爬':4} # 前几格是循环的，按帽顶对齐
K=.6 # 定型 390 高 → 234 高：手机上最大约 78 点，三倍屏正好
def cells(p,c,r,drop=0):
    '''按整块归格：每块看中心在哪一格；比 drop 小的零碎块不要'''
    a=np.asarray(Image.open(p).convert('RGBA')).copy();al=a[:,:,3];al[al<16]=0;H,W=al.shape;w,h=W/c,H/r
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
    _,w,act=f.split('_');who,st=w[0],w[1:];C=cells(IN/f'out/{f}.png',3,2,120);T=face(who,st);hs=[headsize(m,T) if m else None for m,b in C];ok=[h for h in hs if h];s=float(np.median(ok)) if len(ok)>1 else SC.get(w,1.08);k=K/s;F=[]
    for r in(0,1):
        row=C[r*3:r*3+3];foot=max(b[3] for m,b in row if m)
        for j,(m,b) in enumerate(row):
            i=r*3+j;cx=top(m) if i<LOOP.get(act,0) else m.width/2;F.append((m.resize((round(m.width*k),round(m.height*k)),3),cx*k,foot*k))
    n=f'{WHO[who]}{"_"+SET[st] if st else ""}_{ACT[act]}';meta={'k':round(K,3)}
    if not dry: pack(n,F,meta)
    print(n,f'头 {s:.2f}',' '.join(f'{h:.2f}' if h else '-' for h in hs),meta.get('w'),meta.get('h'));return n,meta
if __name__=='__main__':
    A=[x for x in sys.argv[1:] if x!='看'];dry='看' in sys.argv;mp=OUT/'map.json';M=json.loads(mp.read_text()) if mp.exists() else {}
    OKS=set((IN/'过关.txt').read_text().split())
    for p in sorted((IN/'out').glob('主角_*.png')):
        f=p.stem
        if f not in OKS or (A and not any(f.startswith(x) for x in A)): continue
        n,m=hero(f,dry);M[n]=m
    if not dry: mp.write_text(json.dumps(M,ensure_ascii=False,separators=(',',':'),sort_keys=True))
