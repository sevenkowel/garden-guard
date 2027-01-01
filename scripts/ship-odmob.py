#!/usr/bin/env python3
# 旧地下城重画的 9 只怪，也给每日对战、怪物图鉴、棋局、闯塔、木剑传说用（2027-01-01）：python3 scripts/ship-odmob.py（约 2 秒）
#   从 sprites/od/m_<怪>.webp 取「站」和「出招」两格 → sprites/dungeon/mob_<怪>_own.webp、_own_b.webp；换图登记在 redraw.js 的 OWN_ART，旧图不动
#   个子照老图一样高（血条、碰撞都不变），脚在 85% 高的地方，出招那张画布可以大一圈；冰大王、骑士的走路四格 + 站着 → raid/walk_*_own.webp（花园行动的冰霜守卫、黑甲队长）
import json
from pathlib import Path
from PIL import Image
S=Path(__file__).resolve().parent.parent/'public/sprites';M=json.loads((S/'od/map.json').read_text())
bb=lambda m:m.getchannel('A').point(lambda v:255*(v>60)).getbbox()
def cell(n,i):
    m=M[n];c=m.get('c') or m['n'];x,y=i%c*m['w'],i//c*m['h'];return Image.open(S/f"od/{'b_ice_v2' if n=='b_ice' else n}.webp").convert('RGBA').crop((x,y,x+m['w'],y+m['h'])),m
def place(im,ax,ay,size):
    q=Image.new('RGBA',(size,size));q.alpha_composite(im,(0,0),(0,0)) if 0 else q.paste(im,(round(size/2-ax),round(size*.85-ay)));return q
def need(im,ax,ay): # 这一格要多大的画布才装得下
    a=bb(im);return max((ax-a[0])*2,(a[2]-ax)*2,(ay-a[1])/.85,(a[3]-ay)/.15)+6
for n in sorted(k for k in M if k.startswith('m_')):
    k=n[2:];old=Image.open(S/f'dungeon/mob_{k}.webp').convert('RGBA');o=bb(old);a,m=cell(n,0);b,_=cell(n,6);h=bb(a);ax,ay=m['ax'],m['ay']
    size=round(old.width*(h[3]-h[1])/(o[3]-o[1]));size=max(size,round(need(a,ax,ay)));sb=max(size,round(need(b,ax,ay)))
    place(a,ax,ay,size).save(S/f'dungeon/mob_{k}_own.webp',quality=90,method=6);place(b,ax,ay,sb).save(S/f'dungeon/mob_{k}_own_b.webp',quality=90,method=6);print(k,size,sb)
# 花园行动的走路图：大王、骑士的走路四格 + 站着一格原样拼过去，同一只怪只有一个样子。身高占、地面 两个数写进 learn/raid-walk.js 的 NEW
for src,out,who in(('b_ice','walk_boss_ice_own','冰霜守卫'),('m_castle_knight','walk_mob_castle_knight_own','黑甲队长')):
    F=[cell(src,i) for i in(1,2,3,4,0)];B=[bb(f) for f,_ in F];m=F[0][1];ax,ay=m['ax'],m['ay'];w=2*max(max(ax-b[0],b[2]-ax) for b in B)+8;t=min(b[1] for b in B)-4;H=max(b[3] for b in B)+4-t;q=Image.new('RGBA',(w*5,H))
    for i,(f,_) in enumerate(F): q.paste(f.crop((round(ax-w/2),t,round(ax-w/2)+w,t+H)),(i*w,0))
    q.save(S/f'raid/{out}.webp',quality=90,method=6);print(who,q.size,'身高占',round((ay-min(b[1] for b in B))/H,3),'地面',round((ay-t)/H,3))
