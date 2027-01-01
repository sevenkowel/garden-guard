# -*- coding: utf-8 -*-
"""用心闯塔的图（12-26）：python3 scripts/tower-art.py（约 3 秒）。全部从现成的图里裁：每个地方一张屋里的背景、塔顶的天、门、梯子、石板，和小游戏屋的海报 → public/sprites/play/tower*.webp
想换成专门画的：放 art-inbox/2026-12-26-tower/<名字>.png（bg_cellar 横着 720×320、door、ladder、stone、sky、well、tower 海报 640×533…）再跑，有就用它"""
import os, colorsys
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = f'{R}/public/sprites/'; O = S + 'play/'; IN = f'{R}/art-inbox/2026-12-26-tower/'
op = lambda n: Image.open(f'{S}{n}.webp').convert('RGBA')
def save(im, n, q=86, w=None):
    f = IN + n.replace('tower_', '') + '.png'
    if os.path.exists(f): im = Image.open(f); im = im.resize((im.width * im.height and (w or im.width), round(im.height * (w or im.width) / im.width)), Image.LANCZOS)
    p = f'{O}{n}.webp'; im.save(p, quality=q, method=6); os.chmod(p, 0o644); print(n, im.size, os.path.getsize(p) // 1024, 'KB')
for f, y in [('cellar', 620), ('mushroom', 690), ('ice', 700), ('lava', 670), ('castle', 730)]:  # 糊一点、淡一点，小人和怪才看得清
    g = '_n' if f == 'castle' else ''  # 城堡 12-31 换成没有骷髅、绿脸的
    q = op(f'dungeon/dg_{f}_fight{g}').convert('RGB').crop((0, y - 50, 720, y + 270)).filter(ImageFilter.GaussianBlur(3.2)); save(ImageEnhance.Brightness(ImageEnhance.Contrast(q).enhance(.82)).enhance(1.06), f'tower_bg_{f}{g}', w=720)
p = op('dungeon/tower_cover').convert('RGB'); h = 330; ov = 70; L = p.crop((0, 0, 262, h)); Q = p.crop((462, 0, 720, h)); o = Image.new('RGB', (262 + 258 - ov, h)); o.paste(L, (0, 0)); m = Image.linear_gradient('L').rotate(90).resize((ov, h)); k = Image.new('L', Q.size, 255); k.paste(m, (0, 0)); o.paste(Q, (262 - ov, 0), k)  # 天：左右两边接起来，去掉中间的塔
b = o.filter(ImageFilter.GaussianBlur(26)); m = Image.new('L', o.size, 0); ImageDraw.Draw(m).ellipse((185, 165, 275, 360), fill=255); o.paste(b, (0, 0), m.filter(ImageFilter.GaussianBlur(9))); save(o, 'tower_sky', w=450)
w = op('adventure/house_tomb'); save(w.crop((430, 0, 596, 190)), 'tower_door', 90, 166); save(w.crop((20, 60, 320, 190)), 'tower_stone', 90, 300)
t = op('play/road_tile').crop((384, 0, 512, 128)).rotate(90, expand=True); px = t.load()
for x in range(t.width):
    for y in range(t.height):
        r, g, b_, a = px[x, y]; hh, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b_ / 255); px[x, y] = (r, g, b_, a if 24 <= x <= 40 or 87 <= x <= 104 or (s > .62 and v > .42 and .03 < hh < .13) else 0)
save(t.crop((14, 0, 114, 128)), 'tower_ladder', 92, 100)
# 海报：塔的封面做底，小人、怪、心从现成的来。左上角留给名字，左下角留给小标签
bg = op('dungeon/tower_cover').convert('RGB'); W, H = 640, 533; z = 660 / bg.width; bg = bg.resize((660, round(bg.height * z)), Image.LANCZOS); bg = bg.crop((10, 60, 650, 60 + H)).convert('RGBA')
def put(n, x, y, w, flip=False, rot=0):
    i = op(n); i = i.crop(i.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()); i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)
    if flip: i = i.transpose(Image.FLIP_LEFT_RIGHT)
    if rot: i = i.rotate(rot, expand=True, resample=Image.BICUBIC)
    a = i.getchannel('A'); sh = Image.new('RGBA', i.size, (40, 20, 6, 0)); sh.putalpha(a.point(lambda v: v * 90 // 255)); sh = sh.filter(ImageFilter.GaussianBlur(5)); bg.alpha_composite(sh, (max(0, x - i.width // 2 + 5), max(0, y - i.height + 7))); bg.alpha_composite(i, (x - i.width // 2, y - i.height))
fl = Image.new('RGBA', (W, 90), (0, 0, 0, 0)); st = op('play/tower_stone')
for x in range(0, W, 150): fl.alpha_composite(st.resize((150, 65)), (x, 0)); fl.alpha_composite(st.resize((150, 65)), (x - 0, 62)) if x + 150 <= W else None
bg.alpha_composite(fl, (0, H - 62)); put('dungeon/boss_mush', 500, H - 50, 210); put('dungeon/hero/hero_boy_knight_strike', 268, H - 46, 250)
for i in range(3): put('battle/ui_heart', 440 + i * 58, 236 - (i == 1) * 12, 56, rot=(8, 0, -8)[i])
save(bg.convert('RGB'), 'tower', 84, 640)
