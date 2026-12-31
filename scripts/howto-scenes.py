#!/usr/bin/env python3
"""「怎么玩」四步图解的小场景（2026-12-23）：全部用项目里现成的图拼，一步一张，480×320。
哪张不够好看，让 codex 画一张同名的放进 public/sprites/howto/ 就行，代码不用改（界面在 public/js/learn/howto.js）。
用法：python3 scripts/howto-scenes.py [battle1 …]"""
import os
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

S = 'public/sprites/'
OUT = S + 'howto/'
W, H, K = 480, 320, 2  # 先按两倍画再缩小，边缘干净
FONT = 'public/fonts/kuaile2.woff2'


def load(n):
    im = Image.open(f'{S}{n}.webp').convert('RGBA')
    return im.crop(im.getbbox()) if n.split('/')[0] not in ('cards',) else im


class Scene:
    def __init__(s, bg, x=0, y=0, w=1, dim=0):
        """bg 图里从 (x, y) 开始、宽 w（都是占整张图的比例）截一块铺满；dim 把背景压暗 / 提亮，让前面的东西跳出来"""
        im = Image.open(f'{S}{bg}.webp').convert('RGB'); cw = im.width * w; ch = cw * H / W
        x0 = im.width * x; y0 = min(im.height * y, im.height - ch) if im.height >= ch else 0
        if im.height < ch: ch = im.height; cw = ch * W / H; x0 = min(im.width * x, im.width - cw)
        s.c = im.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W * K, H * K), Image.LANCZOS).convert('RGBA')
        if dim: s.c.alpha_composite(Image.new('RGBA', s.c.size, (255, 248, 225, int(255 * dim)) if dim > 0 else (40, 24, 10, int(-255 * dim))))

    def put(s, n, cx, by, h, flip=False, rot=0, shadow=True, a=1, glow=None):
        """把图 n 放上去：cx 中心横坐标、by 脚底纵坐标、h 高（按 480×320 算）"""
        im = load(n) if isinstance(n, str) else n
        if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        im = im.resize((max(1, int(im.width * h * K / im.height)), int(h * K)), Image.LANCZOS)
        if rot: im = im.rotate(rot, Image.BICUBIC, expand=True)
        if a < 1: im.putalpha(im.getchannel('A').point(lambda v: int(v * a)))
        x, y = int(cx * K - im.width / 2), int(by * K - im.height)
        if glow:
            g = Image.new('RGBA', s.c.size); m = Image.new('L', s.c.size); m.paste(im.getchannel('A'), (x, y)); m = m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(9)).point(lambda v: min(255, int(v * 1.7)))
            g.paste(Image.new('RGBA', s.c.size, glow + (255,)), (0, 0), m); s.c.alpha_composite(g)
        if shadow == 'foot':
            sh = Image.new('RGBA', s.c.size); w = im.width * .36; ImageDraw.Draw(sh).ellipse((cx * K - w, by * K - 9 * K, cx * K + w, by * K + 5 * K), fill=(40, 24, 8, 95)); s.c.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
        elif shadow:
            sh = Image.new('RGBA', s.c.size); sh.paste(Image.new('RGBA', im.size, (40, 24, 8, 110)), (x, y + 4 * K), im.getchannel('A')); s.c.alpha_composite(sh.filter(ImageFilter.GaussianBlur(4)))
        t = Image.new('RGBA', s.c.size); t.paste(im, (x, y), im); s.c.alpha_composite(t); return s

    def text(s, t, cx, cy, size, fill='#fff8e1', edge='#5c2e10', ew=5):
        ImageDraw.Draw(s.c).text((cx * K, cy * K), t, font=ImageFont.truetype(FONT, size * K), fill=fill, stroke_width=ew, stroke_fill=edge, anchor='mm'); return s

    def save(s, n):
        os.makedirs(OUT, exist_ok=True); im = s.c.convert('RGB').resize((W, H), Image.LANCZOS); im.save(f'{OUT}{n}.webp', quality=84, method=6)


def card(plant, frame='card_n'):
    """一张植物卡：卡框 + 窗口里的植物"""
    f = load('cards/' + frame).copy(); p = load(plant); k = min(210 / p.width, 220 / p.height); p = p.resize((int(p.width * k), int(p.height * k)), Image.LANCZOS)
    f.alpha_composite(p, (180 - p.width // 2, 325 - p.height)); return f


def slot(icon, frame):
    f = load('dungeon/' + frame).resize((200, 200)); p = load(icon); k = min(130 / p.width, 130 / p.height); p = p.resize((int(p.width * k), int(p.height * k)), Image.LANCZOS)
    f.alpha_composite(p, (100 - p.width // 2, 100 - p.height // 2)); return f


P = 'plants/'
Z = 'battle/zombie_'  # 12-31 起后面都接 _own：游戏里现在的怪，不再是老绿脸
GOLD = (255, 214, 90)
NEW = {'battle2', 'battle4', 'coop1', 'adv3', 'chess4'}  # 有怪的五张：12-31 换成现在的怪，存成新名字 <玩法><第几步>_n.webp（线上旧版还在用老名字）；howto.js 的 NEW 要一样


def battle1():
    s = Scene('adventure/pk_stage', .1, 0, .7, .15); s.put('ui/bt_deck_tray', 240, 300, 58)
    s.put(card(P + 'sunflower', 'card_r'), 98, 280, 176, rot=5); s.put(card(P + 'nut'), 382, 280, 176, rot=-5); s.put(card(P + 'pea', 'card_ssr'), 240, 272, 216, glow=GOLD); return s


def battle2():
    s = Scene('battle/bg2_meadow', .12, .2, .62); s.put('battle/focus_ring', 262, 206, 62, shadow=False); s.put(P + 'pea', 262, 196, 118, shadow='foot'); s.put('cards/arrow_up', 262, 74, 58, rot=180); s.put(Z + 'normal_own', 150, 244, 112, shadow='foot'); return s


def battle3():
    s = Scene('battle/bg2_meadow', .1, .45, .7, -.42)
    s.put(card(P + 'cherry', 'card_sr'), 92, 270, 190, rot=6); s.put(card(P + 'dragon_fire', 'card_ssr'), 388, 270, 190, rot=-6); s.put(card(P + 'ice_pea', 'card_r'), 240, 300, 224, glow=GOLD); s.put('cards/arrow_up', 240, 78, 70); return s


def battle4():
    s = Scene('adventure/head_day', .15, 0, .6); s.put('base/b_house', 92, 276, 190, shadow='foot'); s.put(P + 'pea', 226, 292, 116, flip=True, shadow='foot'); s.put('battle/fx_pea_shot', 288, 240, 28)
    s.put(Z + 'normal_own', 426, 268, 104, shadow='foot'); s.put(Z + 'cone_own', 362, 294, 122, shadow='foot'); s.put('battle/ui_heart', 182, 70, 50).put('battle/ui_heart', 240, 70, 50).put('battle/ui_heart', 298, 70, 50); return s


def coop1():
    s = Scene('battle/bg3_snow', 0, .16, 1); s.put(P + 'pea', 232, 150, 104, shadow='foot'); s.put(P + 'sunflower', 236, 292, 104, shadow='foot'); s.put(Z + 'normal_own', 118, 164, 96, shadow='foot'); s.put(Z + 'cone_own', 366, 288, 104, shadow='foot'); return s


def coop2():
    s = Scene('adventure/head_day', .15, 0, .6, .12); s.put('base/b_house', 240, 238, 176, shadow='foot'); s.put('battle/ui_heart', 240, 300, 112, glow=(255, 240, 200)); s.put(P + 'pea', 84, 286, 136, flip=True, shadow='foot'); s.put(P + 'sunflower', 396, 286, 136, shadow='foot'); return s


def coop3():
    s = Scene('adventure/pk_stage', .1, 0, .7, .12); s.put(P + 'pea', 76, 284, 136, flip=True, shadow='foot'); s.put(P + 'sunflower', 404, 284, 136, shadow='foot'); s.put(card(P + 'dragon_fire', 'card_ssr'), 222, 262, 190, rot=6, glow=GOLD); s.put('battle/fx_route_arrow', 322, 194, 62); return s


def coop4():
    s = Scene('adventure/head_day', .15, 0, .6, .1); s.put('dungeon/ui_victory_banner', 240, 134, 124); s.text('守住了', 240, 86, 36, '#fff8e1', '#8a4a16', 6); s.put(P + 'pea', 122, 290, 140, flip=True, shadow='foot'); s.put(P + 'sunflower', 358, 290, 140, shadow='foot'); s.put('icons/res_sun', 240, 280, 108, glow=GOLD); return s


def adv1():
    s = Scene('adventure/day_wide', .2, 0, .55); s.put('adventure/lvpad_day_lock', 398, 142, 82); s.put('adventure/lvpad_day', 246, 212, 96); s.put('adventure/lvpad_day', 104, 294, 118, glow=GOLD); s.text('1', 100, 208 + 6, 44).text('2', 243, 146, 34); s.put('adventure/lvpad_flag', 104, 296, 38); return s


def adv2():
    s = Scene('adventure/pk_stage', .05, 0, .75, .3); s.put('adventure/pose_squat', 78, 292, 136, shadow='foot'); s.put('adventure/pose_jack', 240, 296, 208, shadow='foot'); s.put('adventure/pose_arms', 402, 292, 146, shadow='foot'); return s


def adv3():
    s = Scene('adventure/head_day', 0, 0, .6); s.put(P + 'pea', 92, 290, 168, flip=True, shadow='foot'); s.put('battle/fx_pea_shot', 212, 212, 46).put('battle/fx_pea_shot', 280, 214, 36); s.put(Z + 'normal_own', 396, 292, 152, shadow='foot'); s.put('battle/fx_impact', 336, 222, 84, shadow=False); return s


def adv4():
    s = Scene('adventure/head_day', .15, 0, .6, .12); s.put('icons/ui_star_gold', 96, 154, 96, rot=10).put('icons/ui_star_gold', 384, 154, 96, rot=-10).put('icons/ui_star_gold', 240, 138, 122, glow=GOLD); s.put('base/b_house', 240, 304, 164, shadow='foot'); return s


def dg1():
    s = Scene('dungeon/eq_room_bg', 0, .3, 1, .06); s.put('dungeon/hero_boy_idle', 240, 306, 224, shadow='foot')
    for ic, fr, x, y in (('icons/eq_hat_straw', 'slot_r1', 84, 146), ('icons/eq_cloth_overall', 'slot_r2', 84, 276), ('icons/eq_weapon_bow', 'slot_r4', 396, 146), ('icons/eq_shoe_boots', 'slot_r3', 396, 276)): s.put(slot(ic, fr), x, y, 108)
    return s


def dg2():
    s = Scene('dungeon/dg_cellar_fight', 0, .5, 1); s.put(P + 'pea', 84, 292, 136, flip=True, shadow='foot'); s.put(P + 'nut', 396, 292, 136, shadow='foot'); s.put('dungeon/hero_boy_win', 240, 300, 226, shadow='foot'); return s


def dg3():
    s = Scene('dungeon/dg_cellar_fight', 0, .5, 1, -.12); s.put('dungeon/hero_boy_strike', 118, 300, 196, shadow='foot'); s.put('battle/fx_impact', 232, 236, 108, shadow=False); s.put('dungeon/mob_cellar_pumpkin', 350, 300, 206, flip=False, shadow='foot'); return s


def dg4():
    s = Scene('dungeon/dg_cellar_fight', 0, .5, 1, -.2); s.put('icons/chest_gold_open', 240, 306, 196, glow=GOLD, shadow='foot'); s.put(slot('icons/set_scarecrow_hat', 'slot_r3'), 84, 196, 116, rot=8).put(slot('icons/eq_weapon_sword', 'slot_r4'), 396, 196, 116, rot=-8); return s


def chess1():
    s = Scene('chess/hall_bg', 0, .1, 1, .1); s.put(card(P + 'pea'), 92, 276, 180, rot=5).put(card(P + 'nut', 'card_r'), 388, 276, 180, rot=-5).put(card(P + 'cherry', 'card_sr'), 240, 276, 216, glow=GOLD); s.put('icons/ui_coin_game', 300, 312, 82); return s


def chess2():
    s = Scene('chess/board', .05, .3, .9); s.put(P + 'nut', 132, 146, 108, shadow='foot').put(P + 'ice_pea', 330, 142, 104, shadow='foot'); s.put(P + 'pea', 176, 290, 108, shadow='foot').put(P + 'sunflower', 352, 290, 108, shadow='foot'); return s


def chess3():
    s = Scene('chess/hall_bg', 0, .1, 1, .2); [s.put(P + 'pea', x, 280, 104, flip=True, shadow='foot') for x in (52, 126, 200)]; s.put('battle/fx_route_arrow', 270, 234, 52); s.put(P + 'pea', 386, 294, 172, flip=True, shadow='foot', glow=GOLD); s.put('icons/ui_star_gold', 352, 106, 60).put('icons/ui_star_gold', 418, 106, 60); return s


def chess4():
    s = Scene('chess/board', .05, .3, .9); s.put(P + 'nut', 120, 286, 132, shadow='foot').put(P + 'pea', 64, 168, 104, flip=True, shadow='foot'); s.put('battle/fx_impact', 240, 226, 110, shadow=False); s.put(Z + 'bucket_own', 352, 290, 156, shadow='foot').put(Z + 'normal_own', 420, 168, 118, shadow='foot'); return s


if __name__ == '__main__':
    A = {k: v for k, v in list(globals().items()) if k[-1:].isdigit() and callable(v)}
    for k in (sys.argv[1:] or A): A[k]().save(k + ('_n' if k in NEW else ''))
    print(f'✓ {len(sys.argv[1:] or A)} 张，共 {sum(os.path.getsize(OUT + f) for f in os.listdir(OUT)) // 1024}KB')
