#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# ship-pea-big.py：带豌豆的整张图（海报、勋章、炮手、叶子号、冰火兄弟…）换成弹弓小豆以后存进游戏；约 15 秒
#   python3 -W ignore scripts/ship-pea-big.py [名字开头…]   不写就全部；画好的在 art-inbox/2027-01-01-pea/整张/新/（只换了豌豆那一块，别处和原图一样）
#   全是新名字，旧图线上还在用，别删。做完跑 scripts/ship-play.py（登记）、scripts/gd-map.py（格子位置），再 ./scripts/sync-core.sh
#   「怎么玩」的步骤图不在这里，是 scripts/howto-scenes.py 拼的
import json,os,shutil,sys
from PIL import Image
S='art-inbox/2027-01-01-pea/整张/新/';P='public/sprites/'
ONE={'hall1_b_fence':'hall1/b_fence_v2','hall1_shop_skin':'hall1/shop_skin_v2','hall1_make_skin':'hall1/make_skin_v2','hall1_make_duel':'hall1/make_duel_v2','hall1_make_hall':'hall1/make_hall_v2','home_day':'hall1/home_day_v2','home_day_wide':'hall1/home_day_wide_v2','home_eve':'hall1/home_eve_v2','home_eve_wide':'hall1/home_eve_wide_v2','tasks_hall_sport':'tasks/hall_sport_v2','lobby_chess':'lobby/chess_v2','lobby_dig':'lobby/dig_v2','ui_tg_team_v2':'ui/tg_team_v3',
     'play_bubble':'gd/poster_bubble','play_duo':'gd/poster_duo','play_xq':'gd/poster_xq','gd_poster_plane':'gd/poster_plane_v2','medal_mg_king':'medal/mg_king_v2','medal_mg_lv150':'medal/mg_lv150_v2','play_plane_me':'play/plane_me_v2'}
ROW={'bb_pod':'bb_pod2','ice_run':'ice2_run','ice_act':'ice2_act','chili_run':'chili2_run','chili_act':'chili2_act'}   # 一排几格的，格子位置跟着记进 gd/map.json
def save(im,n,q=88):
    if im.mode=='RGBA' and im.getextrema()[3][0]==255: im=im.convert('RGB')
    im.save(f'{P}{n}.webp',quality=q,method=6,alpha_quality=95);print(n,im.size,os.path.getsize(f'{P}{n}.webp')//1024,'KB')
def spare():   # 冰火兄弟在按键上、新图没到时用的小图：站、跑1、跑2、跳、推、高兴，一格 200
    M=json.load(open(P+'gd/map.json'))
    for a,o in(('chili2','duo_fire2'),('ice2','duo_ice2')):
        S2=Image.new('RGBA',(1200,200))
        for i,(s,k) in enumerate((('act',0),('run',0),('run',1),('act',1),('act',3),('act',5))):
            m=M[f'{a}_{s}'];c=Image.open(f'{P}gd/{a}_{s}.webp').convert('RGBA').crop((k*m['w'],0,(k+1)*m['w'],m['h']));c=c.crop(c.getbbox());z=min(192/c.width,190/max(c.height,M[f'{a}_act']['h']*.86));c=c.resize((round(c.width*z),round(c.height*z)),Image.LANCZOS);S2.alpha_composite(c,(i*200+(200-c.width)//2,197-c.height))
        save(S2,f'play/{o}')
if __name__=='__main__':
    A=sys.argv[1:];ok=lambda n:not A or any(n.startswith(a) for a in A)
    for a,b in ONE.items():
        if ok(a): save(Image.open(f'{S}{a}.png'),b,86 if a.startswith('home_') else 88)
    mp=P+'gd/map.json';M=json.load(open(mp));N=json.load(open(S+'gd/map.json'))
    for a,b in ROW.items():
        if ok(a) and a in N: shutil.copy(f'{S}gd/{a}.webp',f'{P}gd/{b}.webp');M[b]=N[a];print(b,N[a])
    json.dump(M,open(mp,'w'),ensure_ascii=False,separators=(',',':'),sort_keys=True)
    if ok('spare') and 'chili2_act' in M and 'ice2_act' in M: spare()
