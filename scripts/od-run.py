#!/usr/bin/env python3
# 旧地下城主角「跑着打、挨打、转身」整张画（<人>_r_<武器>，9 格）：python3 -W ignore scripts/od-run.py 名字[@版]… [存]（一套约 10 秒）
#   名字像 主角_男_跑大木锤，原图在 art-inbox/2027-01-01-olddun/out/。头的大小拿同一套定稿打架图（主角_男_打大木锤）第 1 格去对，左右按头的位置定，跑起来脸不晃
#   不写 存 只出对比图 look/跑_<名字>.jpg（最后一个是定稿第 1 格）；存：切进 public/sprites/od/，再跑 od-map.py 和 sync-core.sh
#   9 格：0～2 端着家伙跑（循环） 3 抬手 4 打出去 5 收势 6 挨打往后一仰 7 站回来 8 转身露正面
import importlib.util,json,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parent.parent;H0=R/'art-inbox/2027-01-01-olddun'
def mod(n,p): s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
oh=mod('oh',R/'scripts/od-head.py');sd=mod('sd',R/'scripts/ship-olddun.py');gd=sd.gd;SIZE=json.loads((R/'scripts/od-size.json').read_text())
LEAN=[10,10,10,-2,18,10] # 头比站着等的时候往前多少：跑着微微前倾，抬手收回来，打出去往前探
MAN={'主角_女烈焰_跑火把':{3:.98}} # 看图改的：{名字: {第几格(从 0): 再乘几倍}}
DOWN={'主角_女烈焰_跑火把':{3:11}} # 画得离地的往下放几像素
def head0(f): # 定稿第 1 格：头在哪、多大、缩几倍
    c=H0/f'look/头0_{f}.json'
    if not c.exists():
        r=oh.size(f);X,Y,hh,a=r[6][0];C=r[5];T=C[0][0];c.write_text(json.dumps([X,Y,hh,a]))
    return json.loads(c.read_text())
def run(v,save):
    f=v.split('@')[0];g=f.replace('_跑','_打');_,w,act=g.split('_');who,st=w[0],w[1:];base=f'{gd.WHO[who]}{"_"+gd.SET[st] if st else ""}';k0=SIZE[g][0];m0,b0=gd.cells(H0/f'out/{g}.png',3,3,120)[0]
    X,Y,hh,a=head0(g);hw=hh*1.3;T=m0.crop((round(X-hw),round(Y-hh),round(X+hw),round(Y+hh))).rotate(a,3);Z=1/3;C=gd.cells(H0/f'out/{v}.png',3,3,120);foot0=b0[3];L0=sd.boots(m0,foot0,1/k0);mid0=(L0[0][0]+L0[-1][1])/2;dx0=(X-mid0)*k0
    K=[];V=[];P=[];tall0=(foot0-(Y-hh))*k0
    for i,(m,b) in enumerate(C):
        if i==8: # 正面对不上侧脸，跟同一排站着那格用一样的倍数
            K.append(0);V.append(0);P.append(((b[0]+b[2])/2,b[1]+hh*1.5,hh,0));continue
        s=oh.small(m,Z);q=oh.fit(s,oh.small(T,Z),np.arange(.8,1.22,.04),(-24,-12,0,12,24));q=oh.fit(s,oh.small(T,Z),np.arange(q[1]-.03,q[1]+.04,.01),(q[2]-6,q[2],q[2]+6));K.append(k0/q[1]);V.append(q[0]);P.append((q[3]/Z,q[4]/Z,hh*q[1],q[2]))
    for r in((0,1,2),(3,4,5),(6,7)): # 同一排差不到 3% 的用同一个倍数，不然会一胀一缩
        md=float(np.median([K[i] for i in r]))
        for i in r: K[i]=md if abs(K[i]/md-1)<.035 else K[i]
    K[8]=K[7]*.985
    K=[x*MAN.get(f,{}).get(i,1) for i,x in enumerate(K)];F=[]
    for i,(m,b) in enumerate(C):
        k=K[i];row=range(i//3*3,i//3*3+3);foot=max(C[j][1][3]*K[j] for j in row if j<6 or j==i or j==7 and i==6);m2=m.resize((round(m.width*k),round(m.height*k)),3)
        if i<6: x=P[i][0]*k-dx0-LEAN[i]
        else: L=sd.boots(m2,round(foot),1);x=(L[0][0]+L[-1][1])/2-(6 if i==6 else 0)
        F.append((m2,x,round(foot)-DOWN.get(f,{}).get(i,0)))
    print(v,'缩',' '.join(f'{x:.3f}' for x in K),'像',' '.join(f'{x:.2f}' for x in V),'站高',round(tall0),'九格头顶高',' '.join(str(round(F[i][2]-(P[i][1]-P[i][2])*K[i])) for i in range(9)))
    if save: meta={};n=f'{base}_r_{sd.FG[act[1:]]}';sd.pack(n,F,meta);p=sd.OUT/'map.json';M=json.loads(p.read_text());M[n]=meta;p.write_text(json.dumps(M,ensure_ascii=False,separators=(',',':'),sort_keys=True));print(n,meta)
    W=270;I=Image.new('RGB',(W*6,620),'#d9b887');d=ImageDraw.Draw(I);fm=m0.resize((round(m0.width*k0),round(m0.height*k0)),3)
    for i in range(9):
        m,x,y=F[i];q=i%6;yy=300 if i<6 else 605;I.paste(m,(round(q*W+120-x),yy-y),m);d.line((q*W,yy,q*W+W,yy),fill='#a0703a')
    I.paste(fm,(round(4*W+120-mid0*k0),605-round(foot0*k0)),fm);d.text((4*W+6,315),'0',fill='black');[d.line((0,yy-tall0,6*W,yy-tall0),fill='#d02020') for yy in(300,605)];I.save(H0/f'look/跑_{v}.jpg',quality=88)
if __name__=='__main__':
    for v in [x for x in sys.argv[1:] if x!='存']: run(v,'存' in sys.argv)
