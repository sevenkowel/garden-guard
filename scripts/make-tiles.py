# -*- coding: utf-8 -*-
"""我的创作「做关卡」画图用的小图：从四个小游戏现成的图里剪，出成 public/sprites/make/t2_<名字>.webp（96×96，按钮和画布都用）。
用法：python3 scripts/make-tiles.py [看]（写「看」另存一张总图到 art-inbox/tiles.png）。名字和 public/js/cls/mk-level.js 的 LG 对得上，加一样格子两边都要写。
2027-01-02 换成游戏里现在的样子（坦克、怪、大王都用 gd/ 里新画的），存成新名字 t2_，老的 t_ 线上旧版还在用，别删。
大小只有两种：铺满一格的（墙、箱子、草丛、水）92，站在格子里的（人、怪、坦克、大王）最长边 86，都放在正中间；豆子、小太阳本来就小。"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
SP = Path(__file__).resolve().parent.parent / 'public/sprites'
FULL, BODY = 92, 86
def im(n): p = SP / f'{n}_own.webp'; return Image.open(p if p.exists() else SP / f'{n}.webp').convert('RGBA')  # 有重画的原创版就用新的
def cell(n, i, c, r=1, d='play/'):
    o = im(d + n); w, h = o.width // c, o.height // r; return o.crop((i % c * w, i // c * h, i % c * w + w, i // c * h + h))
def fit(o, s=FULL):
    o = o.crop(o.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()); k = s / max(o.size); o = o.resize((max(1, round(o.width * k)), max(1, round(o.height * k))), Image.LANCZOS); b = Image.new('RGBA', (96, 96), (0, 0, 0, 0)); b.alpha_composite(o, ((96 - o.width) // 2, (96 - o.height) // 2)); return b
def gd(n, i=0, s=BODY): import json; c = json.loads((SP / 'gd/map.json').read_text())[n]; return fit(im(f'gd/{n}').crop((i * c['w'], 0, i * c['w'] + c['w'], c['h'])), s)  # 主角组新画的，一排几格
def on(a, b, s, x, y): o = a.copy(); t = b.crop(b.getbbox()); t.thumbnail((s, s), Image.LANCZOS); o.alpha_composite(t, (x, y)); return o
def stump(): return im('play/mush_tile').crop((31, 222, 128, 316))
def leafy(): o = im('play/pac_wall_v2'); return o.crop((0, 0, o.width // 2, o.height // 2))  # 整张太密，缩成一格看不出叶子
T = {
    'wall': lambda: fit(cell('box_tile', 1, 3, 2)), 'goal': lambda: fit(cell('box_tile', 2, 3, 2)), 'box': lambda: fit(cell('box_tile', 3, 3, 2)), 'boxon': lambda: fit(cell('box_tile', 4, 3, 2)), 'nut': lambda: gd('nut_walk', 1),
    'hedge': lambda: fit(leafy()), 'bean': lambda: fit(im('hall1/t_bean'), 58), 'gold': lambda: fit(cell('pac_item', 1, 4), 80), 'bug': lambda: gd('pc_lady', 3), 'pac': lambda: gd('pc_ham_r', 1),
    'brick': lambda: fit(cell('mush_tile', 2, 4, 2)), 'leaf': lambda: fit(cell('mush_tile', 3, 4, 2)), 'leafm': lambda: on(fit(cell('mush_tile', 3, 4, 2)), cell('mush_item', 1, 4), 56, 20, 20), 'sun': lambda: fit(cell('mush_item', 0, 4), 78),
    'k0': lambda: gd('ms_barrel'), 'k1': lambda: gd('ms_walnut'), 'k2': lambda: gd('ms_eggplant'), 'k3': lambda: gd('ms_cactus'), 'stump': lambda: fit(stump()), 'stumpk': lambda: on(on(Image.new('RGBA', (96, 96), (0, 0, 0, 0)), gd('ms_cactus'), 58, 20, 0), stump(), 60, 18, 44), 'pit': lambda: fit(im('hall1/t_pit')), 'mush': lambda: fit(cell('mush_hero', 0, 4, 2), BODY), 'flag': lambda: fit(cell('mush_tile', 7, 4, 2)),
    'tbrick': lambda: fit(im('play/brick')), 'ice': lambda: fit(im('play/ice')), 'bush': lambda: fit(im('play/bush')), 'water': lambda: fit(im('play/water')), 'pot': lambda: fit(im('play/pot'), BODY), 'tank': lambda: gd('tk_me'),
    'e1': lambda: gd('tk_crate_d'), 'e2': lambda: gd('tk_skate_d'), 'e3': lambda: fit(im('play/e3').rotate(180), BODY), 'e4': lambda: fit(im('play/e4').rotate(180), BODY),  # 后两辆游戏里也还是老图，画了新的再换
    'bp5': lambda: fit(im('hall1/t_bp5'), BODY),
}
for i, n in enumerate(('stove', 'horn', 'rocket', 'chief', 'frost', 'ghost')): T[f'bt{i + 1}'] = lambda n=n: gd(f'tk_{n}_u')
for i, n in enumerate(('lady', 'worm', 'moth', 'beetle')): T[f'bp{i + 1}'] = lambda n=n: gd(f'pc_{n}', 3 if n != 'moth' else 2)
for i, n in enumerate(('zombies/boss_snail', 'zombies/boss_pillow', 'zombies/boss_curlhorn', 'hall1/boss_thorn_queen_a', 'hall1/boss_jade_dragon_a')): T[f'bk{i + 1}'] = lambda n=n: fit(im(n), BODY)
if __name__ == '__main__':
    out = {n: f() for n, f in T.items()}; tot = 0
    for n, o in out.items(): p = SP / f'make/t2_{n}.webp'; o.save(p, quality=86, method=6); tot += p.stat().st_size
    print(len(out), '张', tot // 1024, 'KB')
    if len(sys.argv) > 1:
        b = Image.new('RGBA', (1000, 108 * 5), (230, 215, 180, 255)); d = ImageDraw.Draw(b)
        for i, (n, o) in enumerate(out.items()): x, y = i % 10 * 100, i // 10 * 108; b.alpha_composite(o, (x, y)); d.text((x + 2, y + 94), n, fill=(0, 0, 0, 255))
        b.convert('RGB').save('art-inbox/tiles.png')
