#!/usr/bin/env python3
# 怪转身中间的几张（2027-01-01，主人嫌左右对调像纸片翻面）：python3 -W ignore scripts/ship-turn.py [怪…] [看]
#   原图 art-inbox/2027-01-01-turn/<怪>.png（<怪> 写 mob_… / boss_… / zombie_…）：一行三只，从左到右是转 30 度、转 60 度、正面，都从「朝左」开始转；后半程由游戏左右翻过来用。身子长的多一张（K 里写 more），不然一下子缩短太多
#   切成 sprites/<dungeon|zombies|battle>/<怪>_t1…t3.webp：比例和平时那张一样，脚底在同一条线上，身子的转轴在图正中。用在 learn/foe-pose.js 的 TURNS（加一只：那里写几张 + 这里加一行）
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as N
R=Path(__file__).resolve().parent.parent;IN=R/'art-inbox/2027-01-01-turn';S0=R/'public/sprites'
# side 平时那张；k 放大多少（不写就按第一张和平时一样高，三张用同一个倍数，勺子伸高了不会把身子缩小）；s 哪一张要单独放大一点；dx 各往右挪多少（占平时那张的宽）
# n 一行几只（不写是 3）；fly 会飞的：按身子正中对准，不看脚；body 平时那张头上有飞着的小点，量高矮时只看最大的那一块
K={'boss_king':dict(side='boss_king_own',dir='zombies',s=[1,1,.98]),
  'mob_cellar_worm':dict(side='mob_cellar_worm',more='mob_cellar_worm_0',s=[1,1.08,1,1]),
  'mob_castle_jester':dict(side='mob_castle_jester_own'),
  'mob_cellar_potato':dict(side='mob_cellar_potato'),
  'mob_cellar_scarecrow':dict(side='mob_cellar_scarecrow_own'),
  'mob_mush_toad':dict(side='mob_mush_toad',n=4),
  'mob_mush_spore':dict(side='mob_mush_spore'),
  'mob_lava_slime':dict(side='mob_lava_slime',n=4,body=1),
  'mob_orchard_worm':dict(side='mob_orchard_worm'),
  'mob_ice_hedgehog':dict(side='mob_ice_hedgehog',n=4,s=[1,1,.98,.97]),
  'mob_mush_shaman':dict(side='mob_mush_shaman_own'),
  'mob_moon_lantern':dict(side='mob_moon_lantern_own'),
  'mob_castle_mage':dict(side='mob_castle_mage_own'),
  'mob_castle_drummer':dict(side='mob_castle_drummer_own'),
  'mob_lava_cactus':dict(side='mob_lava_cactus'),
  'mob_cellar_pumpkin':dict(side='mob_cellar_pumpkin'),
  'mob_mush_snail':dict(side='mob_mush_snail',n=4),
  'mob_ice_walrus':dict(side='mob_ice_walrus'),
  'mob_meadow_stump':dict(side='mob_meadow_stump'),
  'mob_farm_cabbage':dict(side='mob_farm_cabbage_own'),
  'mob_lava_golem':dict(side='mob_lava_golem'),
  'mob_volcano_turtle':dict(side='mob_volcano_turtle',n=4),
  'mob_beach_crab':dict(side='mob_beach_crab',n=4,s=[1,.96,.94,.93]),
  'mob_ice_snowman':dict(side='mob_ice_snowman'),
  'mob_snow_yeti':dict(side='mob_snow_yeti',n=4),
  'mob_castle_knight':dict(side='mob_castle_knight_own'),
  'mob_cellar_rat':dict(side='mob_cellar_rat'),
  'mob_ice_penguin':dict(side='mob_ice_penguin',n=4,s=[1,1,.97,.94]),
  'mob_lava_chili':dict(side='mob_lava_chili_own'),
  'mob_meadow_squirrel':dict(side='mob_meadow_squirrel'),
  'mob_farm_mole':dict(side='mob_farm_mole'),
  'mob_lava_lizard':dict(side='mob_lava_lizard',n=4,s=[1,.98,.94,1.02]),
  'mob_ice_snowball':dict(side='mob_ice_snowball'),
  'mob_snow_husky':dict(side='mob_snow_husky',n=4),
  'mob_castle_hound':dict(side='mob_castle_hound',n=4,s=[1,1,.98,.97]),
  'mob_mush_bat':dict(side='mob_mush_bat',fly=1),
  'mob_cellar_crow':dict(side='mob_cellar_crow',fly=1),
  'mob_mush_jelly':dict(side='mob_mush_jelly',fly=1),
  'mob_lava_moth':dict(side='mob_lava_moth',fly=1),
  'mob_volcano_ember':dict(side='mob_volcano_ember',fly=1,s=[1,.97,.95]),
  'mob_orchard_hornet':dict(side='mob_orchard_hornet',n=4,fly=1),
  'mob_beach_gull':dict(side='mob_beach_gull',fly=1),
  'mob_ice_sprite':dict(side='mob_ice_sprite',fly=1),
  'mob_moon_owl':dict(side='mob_moon_owl',fly=1),
  'mob_castle_gargoyle':dict(side='mob_castle_gargoyle',fly=1),
  'boss_cellar':dict(side='boss_cellar_own'),
  'boss_mush':dict(side='boss_mush_own'),
  'boss_ice':dict(side='boss_ice_own'),
  'boss_lava':dict(side='boss_lava_own'),
  'boss_castle':dict(side='boss_castle_own'),
  'zombie_normal':dict(side='zombie_normal_own_i',dir='battle'),
  'zombie_cone':dict(side='zombie_cone_own_i',dir='battle'),
  'zombie_bucket':dict(side='zombie_bucket_own_i',dir='battle'),
  'zombie_pole':dict(side='zombie_pole_own_i',dir='battle',n=4),
  'zombie_bat':dict(side='zombie_bat_own_i',dir='battle',fly=1),
  'zombie_balloon':dict(side='zombie_balloon_own_i',dir='battle',fly=1)}
bb=lambda m:m.getchannel('A').point(lambda v:255*(v>60)).getbbox()
def foot(m): # 贴着地的那一条左右正中
    a=np.asarray(m.getchannel('A'))>110;y=np.where(a.any(1))[0].max();h=max(3,int(m.height*.03));x=np.where(a[y-h:y+1].any(0))[0];return (x.min()+x.max()+1)/2
def mid(m): a=np.asarray(m.getchannel('A'))>110;y,x=np.nonzero(a);return x.mean(),y.mean()
def solo(m): a=np.asarray(m).copy();lab,n=N.label(a[...,3]>60,np.ones((3,3)));a[lab!=1+int(np.argmax(N.sum(np.ones_like(lab),lab,range(1,n+1))))]=0;return Image.fromarray(a)
def cut(p,n3=3):
    im=Image.open(p).convert('RGBA');a=np.asarray(im).copy();lab,n=N.label(a[...,3]>24,np.ones((3,3)));s=N.sum(np.ones_like(lab),lab,range(1,n+1));big=[i+1 for i in np.argsort(-s)[:n3]];L=[]
    at={i:N.center_of_mass(lab==i)[1] for i in big}
    for i in range(1,n+1): # 小碎块归到最近的那一只，太小的是脏点
        if i in big or s[i-1]<60: continue
        c=N.center_of_mass(lab==i)[1];lab[lab==i]=min(big,key=lambda q:abs(at[q]-c))
    for i in sorted(big,key=lambda q:at[q]): q=a.copy();q[lab!=i]=0;m=Image.fromarray(q);L.append(m.crop(bb(m)))
    return L
def main():
    A=sys.argv[1:];dry='看' in A;names=[x for x in A if x!='看'] or list(K)
    for k in names:
        c=K[k];OUT=S0/c.get('dir','dungeon');side=Image.open(OUT/f"{c['side']}.webp").convert('RGBA');sb=bb(solo(side) if c.get('body') else side);H=sb[3]-sb[1];row=[side]
        L=cut(IN/f'{k}.png',c.get('n',3));Z=[c.get('k',1)*H/L[0].height]*len(L)
        if c.get('more'): m=cut(IN/f"{c['more']}.png")[0];L.insert(0,m);Z.insert(0,H/m.height) # 多出来的那张放最前面（只转一点点）
        n=len(L)
        for i,m in enumerate(L):
            z=Z[i]*c.get('s',[1]*n)[i]
            m=m.resize((round(m.width*z),round(m.height*z)),3);ax=(mid(m)[0] if c.get('fly') else foot(m))-c.get('dx',[0]*n)[i]*side.width
            size=int(max(side.width,2*max(ax,m.width-ax)+8));size=max(size,int(np.ceil((m.height+4)/.85)));q=Image.new('RGBA',(size,size));dy=sb[3]-side.height*.85;top=round(size*.85-side.height*.85+mid(side)[1]-mid(m)[1]) if c.get('fly') else round(size*.85+dy-m.height);q.paste(m,(round(size/2-ax),top));row.append(q)
            if not dry: q.save(OUT/f'{k}_t{i+1}.webp',quality=90,method=6)
            print(k,i+1,f'缩 {z:.3f}',q.size,'脸在',bb(q))
        fx=foot(side);W=max(q.width for q in row);S=Image.new('RGB',(W*(2*n+1),W),(150,190,120)) # 转一次从头到尾排开看
        for j,(q,f) in enumerate([(q,0) for q in row]+[(q,1) for q in row[-2::-1]]):
            x=(W-q.width)//2+(round(q.width/2-fx) if q is side else 0);g=q
            if f: g=q.transpose(0);x=(W-q.width)//2-(round(q.width/2-fx) if q is side else 0)
            S.paste(g,(j*W+x,round(W*.85-q.height*.85)),g)
        p=IN/f'看_{k}.jpg';S.save(p,quality=90);print(p)
main()
