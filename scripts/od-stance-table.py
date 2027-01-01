#!/usr/bin/env python3
# 34 套打架站姿的总表：python3 scripts/od-stance-table.py（读 od-stance.py 量好的 站姿.json，写 docs/design/2027-01-01-旧地下城主角打架站姿.md 里的表）
import json,re
from pathlib import Path
R=Path(__file__).resolve().parent.parent;J=json.loads((R/'art-inbox/2027-01-01-olddun/站姿.json').read_text());DOC=R/'docs/design/2027-01-01-旧地下城主角打架站姿.md'
NAME=dict(shovel='小铲子',can='水壶',knight='骑士剑',staff='法杖',bow='弓',sword='木剑',sun_staff='太阳法杖',frost_hoe='冰霜锄',slingshot='弹弓',comet_can='彗星水壶',vine_whip='藤鞭',hammer='锤子',thunder_rake='雷霆耙',nut='坚果套',frost='冰霜套',flame='烈焰套',scare='稻草套')
KIND=dict(hammer='smash',frost_hoe='smash',thunder_rake='smash',nut='smash',scare='smash',shovel='smash',bow='bow',slingshot='sling',staff='cast',sun_staff='cast',flame='cast',can='pour',comet_can='pour')
# [哪一下, 图, 头不低于, 脚不宽于]：平时 92/35，往前压一步那张 92/45，整套最后一下和放招 80/55
P,S,B=(92,35),(92,45),(80,55)
USE=dict(cut=[('等着打','cut0',P),('抬手','cut1',P),('砍出去','cut2',S),('第二下抬手','cut3',P),('第二下','cut4',S),('最后重击','cut5',B)],
 smash=[('等着打','cut0',P),('抬手','smash0',P),('砸下去','smash1',S),('收回来','smash5',P),('重击前高举','smash2',B)],
 bow=[('等着打 拉弦','shoot0',P),('射出去','shoot1',S)],sling=[('等着打','cut0',P),('拉皮筋','shoot0',P),('射出去','shoot1',S)],
 cast=[('等着打','cut0',P),('抬手','shoot2',P),('打出去','shoot3',S)],pour=[('等着打','cut0',P),('倒水','shoot4',S),('放招抬手','shoot2',B)])
row=[];bad=set();allc=set();nb=0
for g in('boy','girl'):
    for a in NAME:
        su=a in('nut','frost','flame','scare');w=f'{g}_{a}' if su else g;c=[];n=0
        for t,k,(h0,f0) in USE[KIND.get(a,'cut')]:
            h,f=J[w][k];hb=h<h0;fb=(f or 0)>f0;allc.add((w,k));x=hb or fb;n+=x;x and bad.add((w,k));c.append(f"{t} {'**' if hb else ''}{h}{'**' if hb else ''}/{'**' if fb else ''}{'并拢' if f is None else f}{'**' if fb else ''}")
        nb+=n>0;row.append(f"| {'男' if g=='boy' else '女'} {NAME[a]} | {n}/{len(c)} | {'；'.join(c)} |")
T='| 哪一套 | 超标几张 | 每一张：头顶 % / 两脚 %（粗体 = 超标） |\n|---|---|---|\n'+'\n'.join(row)
s=DOC.read_text();s=re.sub(r'<!--表-->.*<!--表完-->',lambda m:f'<!--表-->\n{T}\n<!--表完-->',s,flags=re.S);DOC.write_text(s);print(len(row),'套，有超标的',nb,'；身子一共',len(allc),'张，超标',len(bad))
for k in('cut0','cut1','cut2','cut3','cut4','cut5','smash0','smash1','smash2','smash5','shoot0','shoot1','shoot2','shoot3','shoot4'): print(k,sum((w,k) in bad for w in J),'/',sum((w,k) in allc for w in J))
