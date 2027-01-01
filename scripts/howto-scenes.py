#!/usr/bin/env python3
"""「怎么玩」四步图解的小场景（2026-12-23，2027-01-02 用新画的主角、怪、植物重拼 15 张）：全部用项目里现成的图拼，一步一张，480×320。
一张只讲一个动作：谁、往哪、碰到什么会怎样，不看字也懂。360 宽的手机上一张只有约 135 宽，所以主角、主要的东西至少 214 高（60 点），小东西少放。
手指 hand()、绿箭头 arrow()、主角 hero() 每张都用同一种，别再另画。界面在 public/js/learn/howto.js。
用法：python3 scripts/howto-scenes.py [battle1 …]"""
import math
import os
import re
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
    f = load('cards/' + frame).copy(); p = load(plant); k = min(318 / p.width, 330 / p.height); p = p.resize((int(p.width * k), int(p.height * k)), Image.LANCZOS)
    f.alpha_composite(p, (210 - p.width // 2, 428 - p.height)); return f


def slot(icon, frame):
    f = load('dungeon/' + frame).resize((200, 200)); p = load(icon); k = min(130 / p.width, 130 / p.height); p = p.resize((int(p.width * k), int(p.height * k)), Image.LANCZOS)
    f.alpha_composite(p, (100 - p.width // 2, 100 - p.height // 2)); return f


P = 'plants/'
Z = 'battle/zombie_'  # 12-31 起后面都接 _own：游戏里现在的怪，不再是老绿脸
GOLD = (255, 214, 90)
WHITE = (255, 250, 232)
# 换过的存成新名字（线上旧版还在用老名字），howto.js 里的两个名单要一样：_v2、_v3 都是 2027-01-01 前后用新主角、新怪重拼的
V3 = {'battle2', 'coop1', 'chess4'}
V2 = {'battle1', 'battle3', 'battle4', 'coop2', 'coop3', 'coop4', 'adv1', 'adv2', 'adv3', 'adv4', 'dgr1', 'dgr2', 'dgr3', 'dgr4', 'chess1', 'chess2', 'chess3'}
INK = (74, 38, 16, 255)


def row(src, name):
    """gd-map.js、man-parts.js 里的一行数字"""
    return eval(re.search(r'\b' + name + r'"?: ?(\[[^;]*?\])(?:,"|,?\n|\}|, [a-z])', open(f'public/js/play/{src}.js').read()).group(1))


def hero(act, i, look='boy', tool=True):
    """新主角的一格，连手里的铲子一起拼好（拳头盖在铲子上，和 play/gd.js 画的一样）；手里拿不了东西的格子传 tool=False"""
    n, w, h, ax, ay = row('gd-map', f'{look}_{act}')[:5]; f = Image.open(f'{S}gd/{look}_{act}.webp').convert('RGBA').crop((i * w, 0, i * w + w, h)); pad = 130
    o = Image.new('RGBA', (w + pad * 2, h + pad * 2)); o.paste(f, (pad, pad))
    if tool:
        g = HAND[f'{look}_{act}'][i]; x, y, aw, ah, px, py = row('man-parts', 'shovel'); z = .62; a = Image.open(S + 'hero/arms.webp').convert('RGBA').crop((x, y, x + aw, y + ah)).resize((int(aw * z), int(ah * z)), Image.LANCZOS)
        gx, gy = pad + ax + g[0], pad + ay + g[1]; c = Image.new('RGBA', (400, 400)); c.paste(a, (int(200 - px * z - 6), int(200 - py * z))); c = c.rotate(-g[2], Image.BICUBIC); t = Image.new('RGBA', o.size); t.paste(c, (gx - 200, gy - 200)); o.alpha_composite(t)
        m = Image.new('L', o.size); ImageDraw.Draw(m).ellipse((gx - 13, gy - 13, gx + 13, gy + 13), fill=255); t = Image.new('RGBA', o.size); t.paste(f, (pad, pad)); o.paste(t, (0, 0), Image.composite(t.getchannel('A'), Image.new('L', o.size), m))
    return o.crop(o.getbbox())


HAND = {k: eval(v.replace('0,', '0,')) for k, v in re.findall(r'^  (\w+): (\[\[.*\]),$', open('public/js/play/gd-map.js').read().split('export const GRIP')[1], re.M)}


def hand(rot=28, h=400):
    """点一下的手指：和主角一样的肤色、奶白袖口、深棕描边，外面一圈白边，放在什么上面都看得清；指尖朝左上"""
    q = 4; o = Image.new('L', (110 * q, 150 * q)); d = ImageDraw.Draw(o); R = lambda x, y, x2, y2, r: d.rounded_rectangle((x * q, y * q, x2 * q, y2 * q), r * q, fill=255)
    R(38, 10, 58, 90, 10); R(36, 58, 96, 112, 17); m = o.rotate(0); d = ImageDraw.Draw(m); d.line([(40 * q, 96 * q), (20 * q, 72 * q)], fill=255, width=19 * q); d.ellipse((10 * q, 62 * q, 30 * q, 82 * q), fill=255); d.ellipse((30 * q, 84 * q, 52 * q, 106 * q), fill=255)
    cu = Image.new('L', m.size); ImageDraw.Draw(cu).rounded_rectangle((38 * q, 106 * q, 96 * q, 130 * q), 8 * q, fill=255)
    al = Image.new('L', m.size); al.paste(255, (0, 0), m); al.paste(255, (0, 0), cu); big = lambda a, n: a.filter(ImageFilter.MaxFilter(n * q + 1))
    c = Image.new('RGBA', m.size); c.paste((255, 252, 240, 255), (0, 0), big(al, 12)); c.paste(INK, (0, 0), big(al, 6)); c.paste((255, 205, 160, 255), (0, 0), m)
    d = ImageDraw.Draw(c); [d.line([(x * q, 66 * q), (x * q, 88 * q)], fill=(176, 104, 62, 255), width=3 * q) for x in (60, 73, 85)]; d.line([(44 * q, 20 * q), (44 * q, 58 * q)], fill=(255, 232, 205, 255), width=5 * q)
    c.paste(INK, (0, 0), big(cu, 3)); c.paste((255, 246, 222, 255), (0, 0), cu.filter(ImageFilter.MinFilter(q + 1))); return c.rotate(rot, Image.BICUBIC, expand=True).crop(c.rotate(rot, Image.BICUBIC, expand=True).getbbox())


def rim(im, w=5, col=WHITE):
    """外面描一圈浅色边，花背景上也看得清"""
    p = w * 3; o = Image.new('RGBA', (im.width + p * 2, im.height + p * 2)); a = Image.new('L', o.size); a.paste(im.getchannel('A'), (p, p)); m = a.filter(ImageFilter.MaxFilter(w * 2 + 1)).filter(ImageFilter.GaussianBlur(1)); o.paste(col + (255,), (0, 0), m); o.alpha_composite(im, (p, p)); return o


def arrow(rot):
    """绿箭头：0 朝上、90 朝左、-90 朝右"""
    a = Image.open(S + 'cards/arrow_up.webp').convert('RGBA'); w, h = a.size; m = Image.new('L', a.size); ImageDraw.Draw(m).polygon([(w * .02, h * .48), (w * .5, 0), (w * .98, h * .48), (w * .98, h * .6), (w * .76, h * .6), (w * .76, h), (w * .24, h), (w * .24, h * .6), (w * .02, h * .6)], fill=255)
    a.putalpha(Image.composite(a.getchannel('A'), Image.new('L', a.size), m)); return rim(a.crop(a.getbbox()), 6).rotate(rot, Image.BICUBIC, expand=True)


def broken():
    """碎成两半的心"""
    h = load('battle/ui_heart'); w, t = h.size; zig = [(.5, 0), (.42, .22), (.58, .4), (.42, .58), (.56, .76), (.5, 1)]; o = Image.new('RGBA', (int(w * 1.6), int(t * 1.2)))
    for side, r, x in ((0, 7, 0), (1, -7, .3)):
        m = Image.new('L', h.size); ImageDraw.Draw(m).polygon([(0 if not side else w, 0), *[(a * w, b * t) for a, b in zig], (0 if not side else w, t)], fill=255); e = Image.new('RGBA', h.size); e.paste(h, (0, 0), Image.composite(h.getchannel('A'), Image.new('L', h.size), m))
        l = ImageDraw.Draw(e); l.line([(a * w, b * t) for a, b in zig], fill=INK, width=max(4, w // 26)); e.putalpha(Image.composite(h.getchannel('A'), Image.new('L', h.size), m)); e = e.rotate(r, Image.BICUBIC, expand=True); o.alpha_composite(e, (int(x * w), 0))
    return o.crop(o.getbbox())


def battle2():  # 点一下路边的空地，豌豆就种在那儿；怪正从路上走来
    s = Scene('battle/bg2_meadow', .215, .2, .5); s.put(Z + 'normal_own_w2', 62, 214, 138, shadow='foot'); s.put('battle/focus_ring', 262, 332, 92, shadow=False); s.put(P + 'pea_p0', 262, 312, 222, shadow='foot', glow=GOLD); s.put(hand(), 388, 318, 128); return s


def battle4():
    s = Scene('adventure/head_day', .15, 0, .6); s.put('base/b_house', 74, 272, 188, shadow='foot'); s.put(P + 'pea_p0', 212, 312, 214, flip=True, shadow='foot'); s.put(Z + 'normal_own', 404, 312, 214, shadow='foot'); s.put('battle/fx_pea_shot_v2', 314, 214, 38); [s.put('battle/ui_heart', x, 66, 50) for x in (230, 286, 342)]; return s



def coop1():  # 中间一道篱笆分开：左边一条路豌豆守，右边一条路向日葵守
    s = Scene('battle/bg2_meadow', .225, .2, .5);
    road = Image.open(f'{S}battle/bg2_meadow.webp').convert('RGB').crop((225, 400, 225 + 300, 400 + 400)).resize((W * K // 2, H * K), Image.LANCZOS).convert('RGBA'); s.c.paste(road, (0, 0)); s.c.paste(road.transpose(Image.FLIP_LEFT_RIGHT), (W * K // 2, 0))
    d = ImageDraw.Draw(s.c); d.rectangle((234 * K, 0, 246 * K, H * K), fill=INK); d.rectangle((236 * K, 0, 244 * K, H * K), fill=WHITE + (255,))
    s.put(Z + 'normal_own_w2', 64, 128, 116, shadow='foot'); s.put(Z + 'cone_own_w2', 416, 128, 120, flip=True, shadow='foot'); s.put(P + 'pea_p0', 142, 306, 214, shadow='foot'); s.put(P + 'sunflower_p3', 340, 306, 214, shadow='foot'); return s


def adv3():
    s = Scene('adventure/head_day', 0, 0, .6); s.put(P + 'pea_p3', 108, 312, 214, flip=True, shadow='foot'); s.put(Z + 'normal_own', 392, 312, 214, shadow='foot'); s.put('battle/fx_pea_shot_v2', 246, 218, 48); s.put('battle/fx_impact', 318, 242, 100, shadow=False); return s



def face(plant, box, d=300):
    """头像：植物的脸放进金边圆框"""
    o = Image.new('RGBA', (d, d)); m = ImageDraw.Draw(o); m.ellipse((0, 0, d - 1, d - 1), fill=INK); m.ellipse((8, 8, d - 9, d - 9), fill=GOLD + (255,)); m.ellipse((26, 26, d - 27, d - 27), fill=INK); c = Image.new('L', (d, d)); ImageDraw.Draw(c).ellipse((32, 32, d - 33, d - 33), fill=255)
    p = load(plant); w, h = p.size; p = p.crop((int(w * box[0]), int(h * box[1]), int(w * box[2]), int(h * box[3]))); k = (d - 76) / max(p.size); p = p.resize((int(p.width * k), int(p.height * k)), Image.LANCZOS); i = Image.new('RGBA', (d, d), (206, 236, 170, 255)); i.alpha_composite(p, ((d - p.width) // 2, (d - p.height) // 2)); o.paste(i, (0, 0), c); return o


def chess4():  # 豌豆的头像发光了，点它，放一发大的
    s = Scene('chess/board6_v2', 0, .5, 1, -.12); s.put(P + 'pea_p3', 100, 232, 214, flip=True, shadow='foot'); s.put(Z + 'bucket_own_hurt', 398, 300, 224, shadow='foot'); s.put('battle/fx_pea_shot_v2', 262, 138, 84, glow=GOLD); s.put(face(P + 'pea_p0', (0, 0, 1, .62)), 196, 312, 128, shadow=False, glow=GOLD); s.put(hand(), 268, 318, 112); return s


# ---------- 2027-01-02 重拼的 ----------
def tile(icon, edge, on=False):
    """三选一的一块：奶白底、彩色边、中间一个大图案，和地下城里的祝福牌一个样"""
    o = Image.new('RGBA', (300, 380)); d = ImageDraw.Draw(o); d.rounded_rectangle((0, 0, 299, 379), 44, fill=INK); d.rounded_rectangle((7, 7, 292, 372), 38, fill=edge); d.rounded_rectangle((20, 20, 279, 359), 28, fill=(255, 246, 222, 255))
    p = load(icon); k = min(220 / p.width, 230 / p.height); p = p.resize((int(p.width * k), int(p.height * k)), Image.LANCZOS); o.alpha_composite(p, (150 - p.width // 2, 190 - p.height // 2)); return o


def battle1():  # 手指点中一张卡，打上勾
    s = Scene('adventure/pk_stage', .1, 0, .7, .1); s.put(card(P + 'sunflower_p0', 'card_r'), 82, 282, 190, rot=7); s.put(card(P + 'nut_p0'), 398, 282, 190, rot=-7); s.put(card(P + 'pea_p0', 'card_ssr'), 240, 312, 290, glow=GOLD); s.put('ui/lv_check_v2', 322, 92, 78); s.put(hand(), 330, 316, 124); return s


def battle3():  # 背景暗下来，三张并排，点中间那张
    s = Scene('battle/bg2_meadow', .1, .45, .7, -.45); s.put(card(P + 'cherry_p0', 'card_sr'), 80, 268, 196); s.put(card(P + 'dragon_fire', 'card_ssr'), 400, 268, 196); s.put(card(P + 'ice_pea_p0', 'card_r'), 240, 306, 268, glow=GOLD); s.put(arrow(0), 330, 102, 88); s.put(hand(), 322, 318, 124); return s



def coop2():  # 怪走到小房子，两个人共用的心就碎一颗
    s = Scene('adventure/head_day', .15, 0, .5, .06); s.put('base/b_house', 92, 302, 206, shadow='foot'); s.put(Z + 'normal_own', 384, 312, 214, shadow='foot'); s.put(arrow(90), 250, 300, 74); s.put(broken(), 236, 136, 118, glow=WHITE); s.put(P + 'pea_p0', 124, 112, 100, flip=True).put(P + 'sunflower_p0', 346, 104, 96); return s


def coop3():  # 豌豆把卡递给向日葵
    s = Scene('adventure/pk_stage', .1, 0, .7, .08); s.put(P + 'pea_p0', 88, 312, 216, flip=True, shadow='foot'); s.put(P + 'sunflower_p3', 400, 312, 216, shadow='foot'); s.put(card(P + 'dragon_fire', 'card_ssr'), 236, 194, 178, rot=-6, glow=GOLD); s.put(arrow(-90), 246, 288, 76); return s


def coop4():  # 左边守住、右边守住，才有奖杯
    s = Scene('adventure/head_day', .15, 0, .6, .08); s.put(P + 'pea_p0', 84, 314, 216, flip=True, shadow='foot'); s.put(P + 'sunflower_p3', 398, 314, 216, shadow='foot'); s.put('ui/lv_check_v2', 62, 86, 76).put('ui/lv_check_v2', 418, 86, 76); s.put('ui/ui_trophy', 244, 300, 212, glow=GOLD); return s


def adv1():  # 点亮着的 1 号树桩，后面的还锁着
    s = Scene('hall1/adv_day_wide', .1, .12, .5); s.put('adventure/lvpad_day_lock', 392, 158, 128, shadow='foot'); s.put('ui/ui_lock_s_v2', 392, 92, 66); s.put('adventure/lvpad_glow', 172, 284, 158, shadow=False); s.put('adventure/lvpad_day', 172, 296, 206, glow=GOLD); s.text('1', 168, 158, 78, ew=9); s.put(hand(), 282, 310, 136); return s


def adv2():  # 图上举手，主角也举手
    s = Scene('adventure/pk_stage', .05, 0, .75, .12); up = hero('push', 5, tool=False); b = Image.new('RGBA', (300, 400)); d = ImageDraw.Draw(b); d.rounded_rectangle((0, 0, 299, 399), 36, fill=INK); d.rounded_rectangle((7, 7, 292, 392), 30, fill=(196, 128, 62, 255)); d.rounded_rectangle((24, 24, 275, 375), 20, fill=(206, 236, 250, 255))
    k = 330 / up.height; u = up.resize((int(up.width * k), 330), Image.LANCZOS); b.alpha_composite(u, (150 - u.width // 2, 36)); s.put(b, 104, 300, 250, shadow='foot'); s.put(arrow(-90), 238, 206, 80); s.put(up, 376, 312, 280, shadow='foot'); return s


def adv4():  # 房子守住了，跳起来拿星星
    s = Scene('adventure/head_day', .15, 0, .6, .06); s.put('base/b_house', 366, 306, 196, shadow='foot'); [s.put('icons/ui_star_gold', x, y, h, rot=r, glow=GOLD) for x, y, h, r in ((300, 96, 82, 8), (400, 84, 76, -8), (196, 108, 98, 10))]; s.put(hero('joy', 1, tool=False), 106, 304, 226, shadow='foot'); return s


def dgr1():  # 手指拖着圆盘往右，人就往右跑，自己会打
    s = Scene('dungeon/dg_cellar_arena', 0, .42, 1); s.put('dungeon/mob_cellar_pumpkin', 424, 226, 150, shadow='foot'); s.put(hero('runh', 2), 284, 300, 224, shadow='foot'); s.put('battle/fx_slash', 378, 212, 116, shadow=False)
    o = Image.new('RGBA', s.c.size); d = ImageDraw.Draw(o); d.ellipse([v * K for v in (10, 158, 142, 290)], fill=(255, 255, 255, 80), outline=(255, 255, 255, 235), width=4 * K); d.ellipse([v * K for v in (84, 194, 142, 252)], fill=(255, 255, 255, 240)); s.c.alpha_composite(o); s.put(arrow(-90), 112, 146, 70); s.put(hand(), 146, 316, 104); return s



def dgr2():  # 地上亮红圈，石头要砸下来，赶快跑开
    s = Scene('dungeon/dg_cellar_arena', 0, .42, 1); o = Image.new('RGBA', s.c.size); ImageDraw.Draw(o).ellipse([v * K for v in (22, 210, 232, 306)], fill=(255, 50, 30, 120)); s.c.alpha_composite(o); s.put('battle/fx_warn_ring', 127, 316, 116, shadow=False); s.put('battle/fx_boulder_v2', 122, 168, 128); s.put(hero('run', 2, tool=False), 300, 300, 230, shadow='foot'); s.put(arrow(-90), 428, 234, 84); return s


def dgr3():  # 三块里点一块
    s = Scene('dungeon/dg_cellar_arena', 0, .42, 1, -.45); s.put(tile('icons/skill_star_v2', (160, 88, 210, 255)), 82, 262, 184); s.put(tile('icons/skill_spring_v2', (70, 130, 220, 255)), 398, 262, 184); s.put(tile('icons/sskill_quest_v2', (240, 178, 50, 255)), 240, 300, 256, glow=GOLD); s.put(hand(), 322, 318, 124); return s


def dgr4():  # 两扇亮着的门，走进有宝箱的那扇
    s = Scene('dungeon/dg_cellar_arena', 0, .2, 1, -.12); chest = 'icons/node_chest_v2' if os.path.exists(S + 'icons/node_chest_v2.webp') else 'icons/node_chest'
    for ic, x, h in ((chest, 108, 128), ('icons/node_camp_v2', 400, 108)): s.put('adventure/lvpad_glow', x, 196, 74, shadow=False); s.put(ic, x, 176, h, glow=GOLD if x < 200 else None)
    s.put(hero('up', 0, tool=False), 282, 318, 218, shadow='foot'); s.put(arrow(48), 176, 282, 108); return s



def chess1():  # 花一枚金币，点卡买下
    s = Scene('chess/board6_v2', 0, .5, 1, -.12); s.put(card(P + 'sunflower_p0'), 82, 272, 196); s.put(card(P + 'cherry_p0', 'card_sr'), 398, 272, 196); s.put(card(P + 'pea_p0', 'card_r'), 240, 306, 276, glow=GOLD); s.put('icons/ui_coin_game', 156, 312, 92); s.put(hand(), 324, 318, 124); return s


def chess2():  # 坚果放前面，豌豆放后面
    s = Scene('chess/board6_v2', .1, .54, .5); s.put(arrow(0), 64, 196, 116); s.put(P + 'nut_p0', 196, 220, 216, shadow='foot'); s.put('ui/st_def_v2', 262, 214, 74); s.put(P + 'pea_p0', 384, 314, 216, shadow='foot'); return s



def chess3():  # 三个一样的，合成一个更大的两颗星
    s = Scene('chess/hall_bg', 0, .1, 1, .12); [s.put(P + 'pea_p0', x, y, 126, flip=True, shadow='foot') for x, y in ((124, 158), (62, 296), (184, 296))]; s.put(arrow(-90), 268, 236, 72); s.put(P + 'pea_p0', 386, 312, 226, flip=True, shadow='foot', glow=GOLD); s.put('chess/star_tag_2_v2', 386, 84, 66); return s


if __name__ == '__main__':
    A = {k: v for k, v in list(globals().items()) if k[-1:].isdigit() and callable(v)}
    for k in (sys.argv[1:] or A): A[k]().save(k + ('_v2' if k in V2 else '_v3' if k in V3 else ''))
    print(f'✓ {len(sys.argv[1:] or A)} 张，共 {sum(os.path.getsize(OUT + f) for f in os.listdir(OUT)) // 1024}KB')
