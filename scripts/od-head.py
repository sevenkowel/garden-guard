#!/usr/bin/env python3
# 旧地下城打架整张画的大小：python3 -W ignore scripts/od-head.py 名字[@版]… [存]（一套约 10 秒）
#   按头（帽子加脸，不算小苗）量：先拿站着那格的头对第 1 格，定这一套缩多少；再拿第 1 格的头去对其余八格，和第 1 格差超过 3% 的单独缩放到一样大
#   存：每格缩几倍写进 scripts/od-size.json，ship-olddun.py 切图时用；对比图 art-inbox/2027-01-01-olddun/look/头_<名字>.jpg（上面原样、下面对齐后）
import importlib.util,json,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.signal import fftconvolve as F
R=Path(__file__).resolve().parent.parent;H0=R/'art-inbox/2027-01-01-olddun'
def mod(n,p): s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
MAN={'主角_男_打弹弓':{3:1.02},'主角_女烈焰_打火把':{7:.95},'主角_女坚果_打坚果棒':{7:.94},'主角_男坚果_打坚果棒':{7:.96}} # 看图改的：{图名: {第几格(从 0): 头是第 1 格的几倍}}
TALL={'主角_男_打法杖':1.02,'主角_男坚果_打坚果棒':1.045,'主角_男稻草_打叉子':1.03} # 帽子的样子对不太准、切出来比站着矮的，整套再放大一点
def gray(a): a=np.asarray(a).astype(float);A=a[...,3:]/255;g=(a[...,:3]*A+255*(1-A)).mean(-1);return g,a[...,3]
def fit(im,T,S,Rt):
    '''T（带透明的头）放大 s 倍、转 r 度，在 im 里哪儿最像：返回 (像几分, s, r, 中心 x, y)'''
    g,_=gray(im);best=(-1,)
    for s in S:
        t0=T.resize((max(8,round(T.width*s)),max(8,round(T.height*s))),3)
        for r in Rt:
            t,a=gray(t0.rotate(-r,3,expand=True) if r else t0);m=(a>150).astype(float);n=m.sum();t=(t-(t*m).sum()/n)*m;v0=(t*t).sum()
            if t.shape[0]>=g.shape[0] or t.shape[1]>=g.shape[1]: continue
            f=lambda p,q:F(p,q[::-1,::-1],'valid');s1=f(g,m);va=np.maximum(f(g*g,m)-s1*s1/n,n*30);c=f(g,t)/np.sqrt(va*v0);i=np.unravel_index(c.argmax(),c.shape)
            if c[i]>best[0]: best=(float(c[i]),float(s),r,i[1]+t.shape[1]/2,i[0]+t.shape[0]/2)
    return best
def dome(m,X,Y,hh,r):
    '''帽子多宽：按头的歪度摆正，从帽顶往下一到五成，每一行穿过头中间那一段有多宽（苗太细、家伙挨着的行靠取中间值躲开）'''
    from scipy import ndimage as nd
    g=m.rotate(r,3,center=(X,Y));a=np.asarray(g)[...,3]>128;L=[]
    for t in np.arange(-.62,.06,.04):
        y=int(Y+hh*t);row=a[y];x=int(X)
        if not row[x]: continue
        l=x-np.argmin(row[:x+1][::-1]);q=x+np.argmin(row[x:]);L.append(q-l)
    return np.array(L,float)
def small(m,z): return m.resize((round(m.width*z),round(m.height*z)),4)
def size(v):
    sd=mod('sd',R/'scripts/ship-olddun.py');st=mod('st',R/'scripts/od-stance.py');gd=sd.gd;f=v.split('@')[0];_,w,act=f.split('_');who,s=w[0],w[1:];base=f'{gd.WHO[who]}{"_"+gd.SET[s] if s else ""}'
    a,ax,ay=st.cell(f'{base}_idle',0);cr=st.crown(a);H=ay-cr;al=a[...,3]>128;xs=np.where(al[cr+3])[0];cx=int((xs.min()+xs.max())/2);h=int(H*.43)
    T=Image.fromarray(a[cr:cr+h,max(0,cx-58):cx+58].astype('uint8'));C=gd.cells(H0/f'out/{v}.png',3,3,120);Z=1/3
    # 第 1 格：站着那格的头放大 1.4～2.4 倍来对
    i0=small(C[0][0],Z);b=fit(i0,small(T,.5),np.arange(.86,1.66,.05),(-8,0,8));b=fit(i0,small(T,.5),np.arange(b[1]-.05,b[1]+.06,.0125),(b[2]-4,b[2],b[2]+4));k0=b[1]*.5/Z # 第 1 格的头是游戏里的几倍
    m=C[0][0];X,Y=b[3]/Z,b[4]/Z;hw,hh=T.width*k0/2,T.height*k0/2;T1=m.crop((round(X-hw),round(Y-hh),round(X+hw),round(Y+hh))).rotate(b[2],3);K=[1/k0];V=[b[0]];P=[(X,Y,hh,b[2])]
    for m,_ in C[1:]:
        g=small(m,Z);q=fit(g,small(T1,Z),np.arange(.8,1.22,.04),(-24,-12,0,12,24));q=fit(g,small(T1,Z),np.arange(q[1]-.03,q[1]+.04,.01),(q[2]-6,q[2],q[2]+6));K.append(1/k0/q[1]);V.append(q[0]);P.append((q[3]/Z,q[4]/Z,hh*q[1],q[2]))
    D0=dome(C[0][0],*P[0]);dm=[1.];
    for (m,_),p in zip(C[1:],P[1:]):
        L=dome(m,*p);z=min(len(L),len(D0));dm.append(float(np.median(L[:z]/D0[:z])))
    # 两个办法合着看：差不多就取中间；对得不像（头盔反光、转身多）信帽宽；举着家伙的那格帽宽会把胳膊算进去，信对头
    Q=[K[0]/x for x in K];q=[1.]+[a if abs(a-b)>.06 and v>=.5 else b if v<.5 and b<1.06 else (a+b)/2 if abs(a-b)<=.06 else 1. for a,b,v in zip(Q[1:],dm[1:],V[1:])];q=[MAN.get(f,{}).get(i,x) for i,x in enumerate(q)]
    ft=max(C[j][1][3] for j in range(3));kh=H*.985/(ft-(P[0][1]-P[0][2]));k=float(np.sqrt(K[0]*min(max(kh,K[0]*.9),K[0]*1.1)))*TALL.get(f,1) # 头一样大、个子也差不多高：各让一半
    edge=[i+1 for i,(m,b) in enumerate(C) if (np.asarray(m)[[0,-1],:,3]>40).any() or (np.asarray(m)[:,[0,-1],3]>40).any()]
    print('   对头',' '.join(f'{x:.2f}' for x in Q),'像',' '.join(f'{x:.2f}' for x in V),'\n   帽宽',' '.join(f'{x:.2f}' for x in dm),f'| 头 {K[0]:.3f} 高 {kh:.3f}',f'| 贴边被切 {edge}' if edge else '')
    return f,v,[k]*9,q,[k if abs(x-1)<=.03 else k/x for x in q],C,P
def pic(f,v,K,V,N,C,P):
    W,Hh=300,300;I=Image.new('RGB',(9*W,2*Hh),'#9fc486');d=ImageDraw.Draw(I)
    for q,L in enumerate(([K[0]]*9,N)):
        for i,(m,b) in enumerate(C):
            k=L[i];foot=max(C[j][1][3] for j in range(i//3*3,i//3*3+3))*k;g=m.resize((round(m.width*k),round(m.height*k)),3);x=round(i*W+W/2-(b[0]+b[2])/2*k);y=round(q*Hh+Hh-14-foot);I.paste(g,(x,y),g);X,Y,hh,r=P[i];d.rectangle((x+X*k-50,y+(Y-hh)*k,x+X*k+50,y+(Y+hh)*k),outline='red')
            d.text((i*W+6,q*Hh+4),f'{i+1} x{L[i]/K[0]:.3f} {V[i]:.2f}',fill='black')
    I.save(H0/f'look/头_{v}.jpg',quality=85);I=Image.new('RGB',(9*150,140),'#9fc486');d=ImageDraw.Draw(I)
    for i,(m,b) in enumerate(C):
        k=N[i];X,Y,hh,r=P[i];g=m.rotate(r,3,center=(X,Y));g=g.resize((round(g.width*k),round(g.height*k)),3);I.paste(g.crop((round(X*k)-75,round(Y*k)-70,round(X*k)+75,round(Y*k)+70)),(i*150,0),g.crop((round(X*k)-75,round(Y*k)-70,round(X*k)+75,round(Y*k)+70)));d.rectangle((i*150+19,14,i*150+131,110),outline='red');d.text((i*150+2,1),f'{i+1} {k/N[0]:.2f}',fill='black')
    I.save(H0/f'look/只头_{v}.png')
if __name__=='__main__':
    for v in [x for x in sys.argv[1:] if x!='存']:
        r=size(v);f,v,K,V,N=r[:5];pic(*r);print(v,f'缩 {K[0]:.3f}','放大',' '.join(f'{x/K[0]:.3f}' for x in N),flush=True)
        if '存' in sys.argv:
            import fcntl;lk=open(H0/'.锁','w');fcntl.flock(lk,2);q=R/'scripts/od-size.json';D=json.loads(q.read_text()) if q.exists() else {};D[f]=[round(x,4) for x in N];q.write_text('{\n'+',\n'.join(json.dumps(k,ensure_ascii=False)+': '+json.dumps(x) for k,x in D.items())+'\n}\n');lk.close()
