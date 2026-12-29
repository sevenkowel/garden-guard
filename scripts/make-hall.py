# -*- coding: utf-8 -*-
"""我的创作的六张海报：大厅入口 hall、做卡牌 card、出一节课 lesson、做皮肤 skin、做关卡 level、卡牌对战 duel，用现成素材拼成 public/sprites/make/<名字>.webp。
用法：python3 scripts/make-hall.py [名字…]。想换成整张画好的，放进 art-inbox/2026-12-29-make/<名字>.png 再跑。
规矩同别的大厅海报：左上角留空放标题，主角放右边。"""
import sys
from pathlib import Path
from PIL import Image
H = Path(__file__).resolve().parent
R = H.parent; SP = R / 'public/sprites'; INB = R / 'art-inbox/2026-12-29-make'
src = (H / 'shop-hall.py').read_text().split("ROOM = sp(")[0]; ns = {'__file__': str(H / 'shop-hall.py'), '__name__': 'x'}; exec(compile(src, 'shop-hall', 'exec'), ns); put, sp = ns['put'], ns['sp']  # 只借贴图的小工具
def card(plant, frame='cq_r', w=300):
    f = sp(f'cards/{frame}'); o = Image.new('RGBA', f.size, (0, 0, 0, 0)); p = sp(f'plants/{plant}'); p = p.crop(p.getbbox()); p.thumbnail((290, 290))
    o.alpha_composite(f); o.alpha_composite(p, (210 - p.width // 2, 262 - p.height // 2)); return o
def fan(o, l, w, x, y, gap, tilt=9):
    for i, c in enumerate(l): k = i - (len(l) - 1) / 2; put(o, c, w, x + round(k * gap), y, -tilt * k, shade=False)
def meadow(size, top=560): return sp('battle/bg3_meadow').crop((0, top, 1080, top + round(1080 * size[1] / size[0]))).resize(size, Image.LANCZOS)
def room(size):
    b = sp('cls/room'); h = round(b.width * size[1] / size[0]); return b.crop((0, 90, b.width, min(b.height, 90 + h))).resize(size, Image.LANCZOS)
def hall():
    o = room((900, 440)); fan(o, [card('sunflower', 'cq_sr'), card('pea'), card('nut', 'cq_ssr')], 200, 640, 418, 128); put(o, sp('study/owl_teacher_happy'), 210, 330, 436); return o
def one():
    o = meadow((760, 560)); fan(o, [card('nut', 'cq_ssr'), card('fire_pea', 'cq_r')], 205, 520, 545, 165, 12); return o
def lesson():
    o = room((760, 560)); put(o, sp('study/owl_teacher_explain'), 310, 570, 556); return o
def skin():
    o = meadow((760, 560), 640); put(o, sp('battle/fx_petal_whirl'), 370, 565, 560, shade=False)
    p = sp('plants/pea'); put(o, p, 290, 565, 548); put(o, sp('skins/pirate'), 170, 565, 352, shade=False); put(o, sp('icons/eq_weapon_knight'), 150, 690, 520, shade=False); return o
def level():
    o = Image.new('RGB', (760, 560), (139, 107, 69)).convert('RGBA'); t = lambda n: sp(f'make/t_{n}'); m = ['wwwwwwwww', 'w_______w', 'w_______w', 'w__g_n__w', 'w___b_bgw', 'w_______w', 'wwwwwwwww']
    d = {'w': 'wall', 'b': 'box', 'g': 'goal', 'n': 'nut'}; s = 88; f = Image.new('RGBA', (s, s), (236, 211, 160, 255)); g = Image.new('RGBA', (s, s), (228, 199, 143, 255))
    for y, r in enumerate(m):
        for x, c in enumerate(r):
            at = (x * s - 16, y * s - 28); o.paste(g if (x + y) % 2 else f, at)
            if c in d: i = t(d[c]).resize((s, s), Image.LANCZOS); o.paste(i, at, i)
    return o
def duel():
    o = meadow((1200, 420), 700)
    for n, x, flip in (('sunflower', 470, 1), ('pea', 640, 1), ('ice_pea', 900, 0), ('tall_nut', 1070, 0)):
        p = sp(f'plants/{n}'); p = p.transpose(Image.FLIP_LEFT_RIGHT) if flip else p; put(o, p, 190, x, 400)
    return o
ALL = {'hall': hall, 'card': one, 'lesson': lesson, 'skin': skin, 'level': level, 'duel': duel}
if __name__ == '__main__':
    (SP / 'make').mkdir(exist_ok=True)
    for n in sys.argv[1:] or ALL:
        f = INB / f'{n}.png'; o = (Image.open(f) if f.exists() else ALL[n]()).convert('RGB'); p = SP / f'make/{n}.webp'; o.save(p, quality=84, method=6); print(p.name, o.size, p.stat().st_size, '画好的' if f.exists() else '拼的')
