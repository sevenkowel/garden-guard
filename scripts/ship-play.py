# -*- coding: utf-8 -*-
"""小游戏屋的图（12-25，codex 画，任务单 26～28）：art-inbox/2026-12-25-play/play_<名字>.png → public/sprites/play/<名字>.webp，再把到了哪些写进 public/js/play/art.js
python3 scripts/ship-play.py [名字…]：不写名字就把来了的全切一遍（已经切过、原图没变的跳过；--all 全部重切）
海报、背景、棋盘整张缩小；单个的抠掉白底、裁边；一张画好几样的按格子排整齐（SHEET：几列、几行、每格多大、foot 脚对齐）"""
import os, re, sys, importlib.util
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{R}/art-inbox/2026-12-25-play'; OUT = f'{R}/public/sprites/play'; ART = f'{R}/public/js/play/art.js'
FULL = {'hall': 1080, 'board_xq': 800, 'board_go': 800, 'ground': 240, 'bomb_ground': 240, 'snow_bg': 860, 'gold_bg': 860, 'bubble_bg': 860, 'brick': 128, 'water': 128, 'ice': 128, 'bush': 128,
        'pac_wall': 200, 'plane_bg': 640, 'brick_bg': 720, 'fruit_bg': 720, 'run_bg': 1500, 'mush_bg': 1500, 'snake_ground': 160, 'jungle_board': 720}  # 整张用，宽多少
POSTER = {'tank', 'snow', 'bomb', 'gold', 'bubble', 'box', 'xq', 'five', 'pac', 'plane', 'brick2', 'slice', 'go', 'jungle', 'match', 'link', 'run', 'mush', 'snake', 'road', 'sudoku'}
SHEET = {'snow_a': (4, 2, 150, 1), 'snow_b': (4, 2, 150, 1), 'snow_foe': (4, 2, 140, 1), 'snow_ball': (4, 1, 140, 0), 'snow_tile': (4, 1, 160, 0), 'bomb_hero': (3, 3, 132, 1), 'bomb_block': (2, 1, 110, 0), 'bomb_item': (4, 1, 110, 0), 'bomb_fire': (2, 1, 120, 0),
         'gold_miner': (2, 1, 330, 1), 'gold_hook': (2, 1, 120, 0), 'gold_item': (4, 2, 160, 0), 'bubble_set': (6, 1, 130, 0), 'box_hero': (3, 2, 150, 1), 'box_tile': (3, 2, 150, 0),
         'pac_hero': (3, 1, 110, 0), 'pac_foe': (6, 1, 100, 0), 'pac_item': (4, 1, 100, 0), 'plane_me': (3, 1, 160, 0), 'plane_foe': ([3, 2], 2, 150, 0), 'plane_item': (5, 1, 110, 0), 'brick_pad': (1, 3, 360, 0), 'brick_set': (4, 2, 130, 0), 'brick_item': (4, 1, 110, 0),
         'fruit_a': (4, 2, 160, 0), 'fruit_b': (4, 2, 170, 0), 'fruit_juice': (4, 1, 170, 0), 'pad_icon': (3, 2, 130, 0), 'pad_base': (2, 2, 150, 0), 'jungle_ani': (4, 2, 120, 0), 'link_tile': (2, 1, 130, 0), 'match_set': (6, 1, 120, 0),
         'run_hero': (5, 2, 160, 1), 'run_tiles': (3, 2, 220, 1), 'mush_hero': (4, 2, 130, 1), 'mush_foe': (4, 2, 140, 1), 'mush_tile': (4, 2, 160, 1), 'mush_item': (4, 1, 110, 0), 'snake_set': (4, 1, 110, 0), 'road_hero': (6, 1, 120, 1), 'road_car': (3, 2, 190, 1), 'road_tile': (4, 1, 128, 0), 'road_river': (4, 1, 220, 0)}
FULLCELL = {'box_tile', 'road_tile'}  # 一格铺满，不留边
FILL = {'box_tile', 'bomb_block', 'bubble_set', 'road_tile', 'match_set', 'jungle_ani', 'link_tile'}  # 每格自己撑满（方块、圆泡泡），不按共同比例
HOLE = {'gold_hook', 'gold_miner', 'run_tiles'}  # 中间有空隙的（圆环、架子腿之间）：围起来的白底也挖掉
LONE = 't1 t2 t3 e1 e2 e3 e4 boss pot pot_broken p_fire p_shield p_clock p_bomb p_wall xq_red xq_black go_black go_white snow_boss bubble_gun plane_boss run_boss'.split()  # 单个的，抠白底
SIZE = {'boss': 230, 'snow_boss': 420, 'plane_boss': 380, 'run_boss': 440, 'bubble_gun': 300}  # 单个的最长边，没写的 128


def load(name):
    s = importlib.util.spec_from_file_location(name, f'{R}/scripts/{name}.py'); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m


AT = lambda n: f'{SRC}/play_{n}.png'; AS = lambda n: n  # 原图在哪、存成什么名字（ship-own.py 借这里切图时会换掉）
def save(im, n, q=88):
    p = f'{OUT}/{AS(n)}.webp'; im.save(p, quality=q, method=6); os.chmod(p, 0o644); return f'{n} {im.size} {os.path.getsize(p) // 1024}KB'


def one(n):
    im = Image.open(AT(n)).convert('RGB')
    if n.startswith('board_'):  # 棋盘：四个圆角外面的白底抠掉，再裁到木框边
        AW = load('ship-awaken'); SH = load('ship-sport'); a = np.asarray(AW.unwhite(np.asarray(im), solid=True)); ys, xs = np.nonzero(a[..., 3] > 30); c = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); w = FULL[n]; return save(SH.shrink(c, (w, round(w * (1 if n == 'board_go' else 9 / 8)))), n)
    if n == 'plane_bg': im = im.crop((0, round(im.height * 0.14), im.width, round(im.height * 0.86)))  # 上下两头发白，裁掉
    if n in POSTER or n in FULL: w = FULL.get(n, 640); return save(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), n, 84)
    AW = load('ship-awaken'); SH = load('ship-sport'); a = np.asarray(AW.unwhite(np.asarray(im), solid=n not in HOLE)).copy(); al = a[..., 3] > 30
    if n not in SHEET:
        lab, k = nd.label(al); sz = np.bincount(lab.ravel()); a[np.isin(lab, np.nonzero(sz < 60)[0])] = 0; ys, xs = np.nonzero(a[..., 3] > 30); c = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); s = SIZE.get(n, 128) / max(c.size); return save(SH.shrink(c, (round(c.width * s), round(c.height * s))), n)
    cols, rows, S, foot = SHEET[n]; per = cols if isinstance(cols, list) else [cols] * rows; cols = max(per); H, W = al.shape; lab, k = nd.label(nd.binary_dilation(al, iterations=3)); sz = np.bincount(lab.ravel()); cen = nd.center_of_mass(al, lab, range(1, k + 1)); cell = [[] for _ in range(cols * rows)]
    big = [i for i in range(1, k + 1) if sz[i] > H * W * 0.002]; row = lambda i: min(rows - 1, int(cen[i - 1][0] * rows / H)); home = {}
    if len(set(per)) > 1:  # 个数不一样的那种：一行里从左到右数
        for r in range(rows): home.update({i: (r, c) for c, i in enumerate(sorted((i for i in big if row(i) == r), key=lambda i: cen[i - 1][1]))})
    else: home = {i: (row(i), min(cols - 1, int(cen[i - 1][1] * cols / W))) for i in big}
    dist = [nd.distance_transform_edt(lab != b) for b in big] if any(sz[i] >= 60 and i not in home for i in range(1, k + 1)) else []
    for i in range(1, k + 1):  # 小碎片（汗珠、火星）跟着最近的那个大的走
        if sz[i] < 60: continue
        r, c = home[i] if i in home else home[big[int(np.argmin([d[int(cen[i - 1][0]), int(cen[i - 1][1])] for d in dist]))]]; cell[r * cols + c].append(i)
    if any(not cell[r * cols + c] for r in range(rows) for c in range(per[r])): return f'✗ {n}：第 {[i + 1 for i, c in enumerate(cell) if not c]} 格没找到东西，看看原图'
    cuts = []
    for ids in cell:
        if not ids: cuts.append(None); continue
        m = np.isin(lab, ids); ys, xs = np.nonzero(m & al); b = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy(); b[~m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]] = 0; cuts.append(Image.fromarray(b))
    k0 = (S - 6) / max(max(c.size) for c in cuts if c); out = Image.new('RGBA', (cols * S, rows * S))
    for i, c in enumerate(cuts):
        if not c: continue
        s = (S - (0 if n in FULLCELL else 6)) / max(c.size) if n in FILL else k0; c = SH.shrink(c, (max(1, round(c.width * s)), max(1, round(c.height * s)))); out.alpha_composite(c, ((i % cols) * S + (S - c.width) // 2, (i // cols) * S + (S - 3 - c.height if foot else (S - c.height) // 2)))
    return save(out, n)


MADE = {'plane_me_v2', 'plane_elite', 'plane_shot', 'plane_ball', 'plane_me1', 'plane_me2', 'plane_me3', 'plane_me4', 'plane_me5', 'plane_wing', *(f'plane_bot{i}' for i in range(6)), 'tank_me', 'tank_boss', 'bomb_kind', 'pac_king', 'tower', *(f'tower_{x}' for x in ('bg_cellar', 'bg_mushroom', 'bg_ice', 'bg_lava', 'bg_castle', 'sky', 'door', 'ladder', 'stone'))}  # scripts/ship-plane.py、ship-gear.py、tower-art.py 做的，这里只登记
MADE |= {f[:-5] for f in (os.listdir(OUT) if os.path.isdir(OUT) else []) if re.match(r'(mbike\d|mfoe\d|mboss\d|rcar\d|race|track_|moto|hill|duo|dig|pipe|jump|high|road_part|pad_icon2|bridge)', f) and not f.endswith('_v2.webp')}  # 第二辑（12-26）：play2-stand.py 的顶替图、ship-play2.py 的正式图
KNOWN = set(FULL) | POSTER | set(SHEET) | set(LONE) | MADE  # 第二、三批的图也在同一个文件夹里，做到那一批再登记怎么切
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); arg = [x for x in sys.argv[1:] if not x.startswith('-')]; have = sorted(f[5:-4] for f in (os.listdir(SRC) if os.path.isdir(SRC) else []) if re.match(r'play_\w+\.png$', f) and f[5:-4] in KNOWN - MADE); new = lambda n: '--all' in sys.argv or not os.path.exists(f'{OUT}/{n}.webp') or os.path.getmtime(f'{OUT}/{n}.webp') < os.path.getmtime(f'{SRC}/play_{n}.png')
    with ProcessPoolExecutor(4) as ex:
        for l in ex.map(one, arg or [n for n in have if new(n)]): print(l)
    got = sorted(f[:-5] for f in os.listdir(OUT) if f.endswith('.webp') and f[:-5] in KNOWN); s = open(ART, encoding='utf-8').read(); s = re.sub(r'new Set\(\[.*?\]\)', 'new Set([' + ', '.join(f"'{g}'" for g in got) + '])', s, flags=re.S); open(ART, 'w', encoding='utf-8').write(s); print(f'登记了 {len(got)} 张')
