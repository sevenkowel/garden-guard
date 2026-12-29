# -*- coding: utf-8 -*-
"""我的创作「做关卡」画图用的小图：从四个小游戏现成的图里剪，出成 public/sprites/make/t_<名字>.webp（96×96，按钮和画布都用）。
用法：python3 scripts/make-tiles.py [看]（写「看」另存一张总图到 /tmp/tiles.png）。名字和 public/js/cls/mk-level.js 的 LG 对得上，加一样格子两边都要写。"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
SP = Path(__file__).resolve().parent.parent / 'public/sprites'
def im(n): p = SP / f'{n}_own.webp'; return Image.open(p if p.exists() else SP / f'{n}.webp').convert('RGBA')  # 有重画的原创版就用新的
def cell(n, i, c, r=1):
    o = im(f'play/{n}'); w, h = o.width // c, o.height // r; return o.crop((i % c * w, i // c * h, i % c * w + w, i // c * h + h))
def fit(o, s=92, full=False):
    if not full: o = o.crop(o.getbbox())
    k = s / max(o.size); o = o.resize((max(1, round(o.width * k)), max(1, round(o.height * k))), Image.LANCZOS); b = Image.new('RGBA', (96, 96), (0, 0, 0, 0)); b.alpha_composite(o, ((96 - o.width) // 2, (96 - o.height) // 2)); return b
def on(a, b, s, x, y): o = a.copy(); t = b.crop(b.getbbox()); t.thumbnail((s, s), Image.LANCZOS); o.alpha_composite(t, (x, y)); return o
def stump(): return im('play/mush_tile').crop((31, 222, 128, 316))
def pit():
    o = Image.new('RGBA', (96, 96), (0, 0, 0, 0)); d = ImageDraw.Draw(o); d.rounded_rectangle((2, 22, 94, 94), 8, fill=(122, 70, 34, 255)); d.rectangle((2, 20, 94, 34), fill=(108, 178, 62, 255)); d.rectangle((24, 14, 72, 96), fill=(43, 30, 20, 255)); return o
T = {
    'wall': lambda: fit(cell('box_tile', 1, 3, 2)), 'goal': lambda: fit(cell('box_tile', 2, 3, 2)), 'box': lambda: fit(cell('box_tile', 3, 3, 2)), 'boxon': lambda: fit(cell('box_tile', 4, 3, 2)), 'nut': lambda: fit(cell('box_hero', 0, 3, 2)),
    'hedge': lambda: fit(im('play/pac_wall')), 'bean': lambda: fit(cell('pac_item', 0, 4), 58), 'gold': lambda: fit(cell('pac_item', 1, 4), 80), 'bug': lambda: fit(cell('pac_foe', 0, 6)), 'pac': lambda: fit(cell('pac_hero', 1, 3)),
    'brick': lambda: fit(cell('mush_tile', 2, 4, 2)), 'leaf': lambda: fit(cell('mush_tile', 3, 4, 2)), 'leafm': lambda: on(fit(cell('mush_tile', 3, 4, 2)), cell('mush_item', 1, 4), 56, 20, 20), 'sun': lambda: fit(cell('mush_item', 0, 4), 78),
    'k0': lambda: fit(cell('mush_foe', 0, 4, 2)), 'k1': lambda: fit(cell('mush_foe', 1, 4, 2)), 'k2': lambda: fit(cell('mush_foe', 2, 4, 2)), 'k3': lambda: fit(cell('mush_foe', 3, 4, 2)), 'stump': lambda: fit(stump()), 'stumpk': lambda: on(on(Image.new('RGBA', (96, 96), (0, 0, 0, 0)), cell('mush_foe', 3, 4, 2), 58, 22, 0), stump(), 60, 18, 44), 'pit': pit, 'mush': lambda: fit(cell('mush_hero', 0, 4, 2)), 'flag': lambda: fit(cell('mush_tile', 7, 4, 2)),
    'tbrick': lambda: fit(im('play/brick')), 'ice': lambda: fit(im('play/ice')), 'bush': lambda: fit(im('play/bush')), 'water': lambda: fit(im('play/water')), 'pot': lambda: fit(im('play/pot')), 'tank': lambda: fit(im('play/t1')), **{f'e{i}': (lambda i=i: fit(im(f'play/e{i}').rotate(180))) for i in range(1, 5)},
}
for i in range(6): T[f'bt{i + 1}'] = lambda i=i: fit(cell('tank_boss', i, 6))
for i, c in enumerate((0, 3, 1, 2, 0)): T[f'bp{i + 1}'] = lambda c=c: fit(cell('pac_foe', c, 6))
for i, n in enumerate(('snail', 'pillow', 'curlhorn', 'thorn_queen_a', 'jade_dragon_a')): T[f'bm{i + 1}'] = lambda n=n: fit(im(f'zombies/boss_{n}'))
if __name__ == '__main__':
    out = {n: f() for n, f in T.items()}; tot = 0
    for n, o in out.items(): p = SP / f'make/t_{n}.webp'; o.save(p, quality=86, method=6); tot += p.stat().st_size
    print(len(out), '张', tot // 1024, 'KB')
    if len(sys.argv) > 1:
        b = Image.new('RGBA', (1000, 104 * 5), (230, 215, 180, 255)); d = ImageDraw.Draw(b)
        for i, (n, o) in enumerate(out.items()): x, y = i % 10 * 100, i // 10 * 104; b.alpha_composite(o, (x, y)); d.text((x + 2, y + 92), n, fill=(0, 0, 0, 255))
        b.convert('RGB').save('/tmp/tiles.png')
