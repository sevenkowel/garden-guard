#!/usr/bin/env python3
# 旧地下城 34 套装扮的静止图（首页、装备页、选男女）：python3 -W ignore scripts/od-still.py [看 图名…]（约 15 秒）
#   人用 art-inbox/2027-01-01-hero/out/ 的「射」第 2 格（笑着把手伸出去，家伙整个露在外面；大稿比游戏里那张清楚），武器用 out/武器_*.png，握把对准拳头，最后把拳头盖回来
#   存 public/sprites/od/still_<boy|girl>_<武器或套装>.webp（440×440，脚底在 96% 高）
import importlib.util,json,math,os,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parent.parent;sp=importlib.util.spec_from_file_location('so',R/'scripts/ship-olddun.py');so=importlib.util.module_from_spec(sp);sp.loader.exec_module(so);gd=so.gd
HERO=Path(os.environ.get('HERO',R/'art-inbox/2027-01-01-hero/out'));J=json.loads((R/'public/sprites/gd/hand.json').read_text());GM=so.GM
SETS={'nut':'坚果','frost':'冰霜','flame':'烈焰','scare':'稻草'};FILE={'nut':'set_nut','frost':'set_frost','flame':'set_flame','scare':'set_scarecrow'}
WPN={};
for k,G in so.GRIPS.items():
    C=gd.cells(so.IN/f'out/武器_{k}.png',3,2,150)
    for i,((n,(gx,gy)),(m,b)) in enumerate(zip(G.items(),C)): WPN[n]=(m,gx-i%3*512+60,gy-i//3*512+60)
FLAT={'bow':-6,'slingshot':-4,'can':4,'comet_can':4} # 这几样正着拿
UP={'staff':-64,'sun_staff':-64,'set_scarecrow':-60,'vine_whip':-30,'hammer':-48,'set_nut':-48} # 别的斜着举在身前，剑尖朝上，不挡脸
S=440
def still(sex,st,gun,cellN=1,act='射'):
    w={'boy':'男','girl':'女'}[sex];n=f"{sex}{'_'+st if st else ''}_{'cut' if act=='砍' else 'shoot'}";C=gd.cells(HERO/f'主角_{w}{SETS.get(st,"")}_{act}.png',3,2,120);m,b=C[cellN];foot=max(C[j][1][3] for j in range(cellN//3*3,cellN//3*3+3))
    M=GM[n];g=Image.open(so.GD/f'{n}.webp').convert('RGBA').crop((cellN*M['w'],0,(cellN+1)*M['w'],M['h']));a=so.bb(g);k=(b[3]-b[1])/(a[3]-a[1]) # 游戏里一格 → 大稿放大几倍
    cx=(b[0]+b[2])/2+(M['ax']-(a[0]+a[2])/2)*k;x,y,deg=J[n][cellN];hx,hy=cx+x*k,b[3]+(y+(M['ay']-a[3]))*k;deg=FLAT.get(gun,UP.get(gun,-52))
    P,px,py=WPN[gun]
    if gun=='slingshot': P=P.transpose(0);px=P.width-px # 皮筋弹出去那一下：翻过来，不挡脸
    z=.24*k*(.8 if 'can' in gun else .84 if gun=='vine_whip' else .94 if gun=='hammer' else 1);q=S*.9/234/k # 按游戏里的个子缩，34 套一样高
    B=Image.new('RGBA',(1100,1100));ox,oy=550-cx,900-b[3];B.alpha_composite(m,(round(ox),round(oy)));A=Image.new('RGBA',B.size);p=P.resize((round(P.width*z),round(P.height*z)),3);L=Image.new('RGBA',(1100,1100));L.paste(p,(round(550-px*z),round(550-py*z)));L=L.rotate(-deg,3,center=(550,550));A.paste(L,(round(hx+ox-550),round(hy+oy-550)));B.alpha_composite(A)
    r=13*k;mk=Image.new('L',(1100,1100));ImageDraw.Draw(mk).ellipse([hx+ox-r,hy+oy-r,hx+ox+r,hy+oy+r],fill=255);T=Image.new('RGBA',B.size);T.alpha_composite(m,(round(ox),round(oy)));T.putalpha(Image.fromarray((np.asarray(mk).astype(int)*np.asarray(T.getchannel('A'))//255).astype('uint8')));B.alpha_composite(T)
    b2=so.bb(B);w2=S/q;c2=(b2[0]+b2[2])/2*.5+550*.5;y1=900+.04*w2;return B.crop((round(c2-w2/2),round(y1-w2),round(c2+w2/2),round(y1))).resize((S,S),3)
GUNS=['shovel','can','knight','staff','bow','sword','sun_staff','frost_hoe','slingshot','comet_can','vine_whip','hammer','thunder_rake']
if __name__=='__main__':
    L=[(s,'',g,g) for s in('boy','girl') for g in GUNS]+[(s,k,k,v) for s in('boy','girl') for k,v in FILE.items()]
    from scipy import ndimage
    def tidy(i): # 去掉零星的小碎点
        A=np.array(i);l,_=ndimage.label(A[...,3]>0);n=np.bincount(l.ravel());A[(n[l]<60)&(l>0)]=0;return Image.fromarray(A)
    for s,st,g,f in L: tidy(still(s,st,g)).save(so.OUT/f'still_{s}_{f}.webp',quality=90,method=6)
    print(len(L),'张')
