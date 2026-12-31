#!/usr/bin/env python3
# 站姿前后对比图：python3 -W ignore scripts/od-stance-pic.py → public/_mock/旧地下城重画/10-站姿前后-*.jpg、13-站姿三版-*.jpg（每一格标红线 = 头顶、蓝线 = 脚，写百分比，超标写红字）
import importlib.util
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
R=Path(__file__).resolve().parent.parent;sp=importlib.util.spec_from_file_location('s',R/'scripts/od-stance.py');s=importlib.util.module_from_spec(sp);sp.loader.exec_module(s)
import json;s.M['od']=json.loads((R/'public/sprites/od/map.json').read_text());F=lambda z:ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc',z)
P,S,B=(92,35),(92,45),(80,55)
OLD=[('cut',0,'等着打',P),('cut',1,'抬手',P),('cut',2,'砍出去',S),('cut',3,'第二下抬手',P),('cut',4,'第二下',S),('cut',5,'最后重击',B)]
J=[('男木剑','boy',[('原来',OLD),('第1版',[('f_sword',i,t,l) for i,(t,l) in enumerate([('等着打',P),('抬手',P),('抡到一半',S),('砍出去',S),('顺势收到身后',P),('第二下一半',S),('第二下',S),('收回来',P),('最后重击',B)])]),('第2版',[('f2_sword',i,t,l) for i,(t,l) in enumerate([('等着打',P),('抬手',P),('砍下去',S),('砍到底',S),('收回来',P),('第二下往后拉',P),('往上撩',S),('大抬手',P),('最后重击',B)])])]),
 ('女稻草套','girl_scare',[('原来',[('cut',0,'等着打',P),('smash',0,'抬手',P),('smash',1,'砸下去',S),('smash',5,'收回来',P),('smash',2,'重击前高举',B)]),('第1版',[('f_scare',i,t,l) for i,(t,l) in enumerate([('等着打',P),('抬手',P),('抡到一半',S),('打出去',S),('收回来',P),('第二下往后拉',P),('刺到一半',S),('刺出去、最后重击',B),('收回来',P)])])])]
W,H=350,330
import sys
for name,w,rows in J:
    if len(sys.argv)>1 and name not in sys.argv: continue
    h,o=s.measure(w);C=Image.new('RGB',(9*W,len(rows)*(H+20)-20),'#d9b887');d=ImageDraw.Draw(C)
    for r,(ver,L) in enumerate(rows):
        for q,(a,i,t,(hh,ff)) in enumerate(L):
            v=o[a,i];x,y=q*W+125-v[5],r*(H+20)+H-14-v[6];im=Image.fromarray(v[4].astype('uint8'));C.paste(im,(x,y),im);hx,hy=v[2][:2];d.line((x+hx-60,y+hy,x+hx+60,y+hy),fill='#d02020',width=3)
            d.line((q*W+10,r*(H+20)+H-14-h*.92,q*W+W-14,r*(H+20)+H-14-h*.92),fill='#7a5a30',width=1)
            f=v[3] or [(0,0)];e=[f[0][0],f[-1][1]];b=26
            for z in(e[0]+b,e[1]-b) if v[1] else(): d.line((x+z,y+v[6]-26,x+z,y+v[6]+10),fill='#2050d0',width=4)
            d.text((q*W+8,r*(H+20)+6),f'{ver} {t}',font=F(20),fill='#3a2410');bad=lambda c:'#c01010' if c else '#1c6b1c'
            d.text((q*W+8,r*(H+20)+30),f'头 {v[0]}%',font=F(20),fill=bad(v[0]<hh));d.text((q*W+110,r*(H+20)+30),'脚 '+(f'{v[1]}%' if v[1] else '并拢'),font=F(20),fill=bad((v[1] or 0)>ff))
    C.save(R/f'public/_mock/旧地下城重画/{"13-站姿三版-" if len(rows)>2 else "10-站姿前后-"}{name}.jpg',quality=90);print(name)
