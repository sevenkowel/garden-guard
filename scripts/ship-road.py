# -*- coding: utf-8 -*-
"""摩托、赛车和路边风景（12-26，任务单 45 起）：art-inbox/2026-12-26-road/<名字>.png → public/sprites/play/，切完把名字写进 play2-real.txt（顶替图脚本就不会再盖掉），再跑 ship-play.py 登记
python3 -W ignore scripts/ship-road.py [名字…]
  车都按轮子对齐：同一张里轮底一样高、轮子中心在格子正中，换动作时不会左右跳。CUT 是分界线（没写就等分），PICK 是取第几格（画反了的在这里换），MID 是点名的轮子中心"""
import os, re, sys, importlib.util
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{R}/art-inbox/2026-12-26-road'; OUT = f'{R}/public/sprites/play'; REAL = f'{R}/scripts/play2-real.txt'; LAN = Image.LANCZOS
CARS = {**{f'road_moto{i}': (f'mbike{i}', 3, 320) for i in range(1, 6)}, **{f'road_foe{i}': (f'mfoe{i}', 4, 280) for i in range(1, 6)}, **{f'road_boss{i}': (f'mboss{i}', 4, 400) for i in range(1, 6)}, **{f'road_car{i}': (f'rcar{i}', 4, 300) for i in range(1, 6)}}
CUT = {'road_moto1': [570, 1370], 'road_foe1': [518, 1055, 1673]}
MID = {'road_moto1': [325, 1067, 1659], 'road_foe1': [254, 756, 1252, None]}
FOOT = {'road_car': .87, 'road_bos': .95}  # 赛车轮子站在格子的 87% 高，大 Boss 95%，底下留给喷出来的火；游戏里画低一点补回来（race.js 的 LOW、moto.js 的 0.05）
PICK = {f'road_car{i}': [0, 2, 1, 3] for i in range(1, 6)}
GRID = {'road_racefoe': ('race_foe', 4, 2, 250, 1), 'road_king': ('race_king', 5, 1, 250, 1), 'road_item': ('track_item', 5, 3, 160, 2), 'road_parts': ('road_part', 6, 2, 120, 3), 'road_weapon': ('moto_weapon', 6, 1, 130, 3), 'road_pad': ('pad_icon2', 4, 2, 130, 3)}  # 名字、几列、几行、每格多大；1 一样大、脚对齐　2 各自撑满、脚对齐　3 各自撑满、放正中
POST = {'road_poster_moto': ('moto', 240), 'road_poster_race': ('race', 400)}  # 海报：从左边第几个像素开始裁成 6:5


def load(name):
    s = importlib.util.spec_from_file_location(name, f'{R}/scripts/{name}.py'); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m


AW = load('ship-awaken')
# 点名的白，原图坐标：KEEP 是画的（手套、雪、脸），留住；DROP 是空隙（星星圈里、胳膊缝），挖掉
KEEP = {'road_king': [(280, 278), (1421, 393)], 'road_moto1': [(201, 345)], 'road_moto3': [(264, 161), (1005, 161), (1614, 161), (1630, 239), (1214, 348), (1538, 348)], 'road_moto4': [(1555, 351), (168, 350)], 'road_side4': [(1214, 45)]}
DROP = {'road_boss1': [(1974, 148), (859, 172), (1239, 215), (942, 341), (707, 349)], 'road_boss2': [(1974, 151), (1826, 155), (1249, 245), (896, 351), (690, 346), (805, 369)], 'road_boss3': [(1921, 147), (1221, 207), (665, 255), (1211, 263), (922, 294), (2052, 268), (131, 278), (2029, 325)],
        'road_boss4': [(1860, 152), (681, 305), (2026, 279)], 'road_boss5': [(1956, 156), (774, 375), (159, 356), (384, 356)], 'road_foe1': [(2004, 119)], 'road_foe2': [(1929, 115)], 'road_foe3': [(1969, 108), (1835, 340)], 'road_foe4': [(1984, 87)], 'road_foe5': [(2021, 120), (842, 194)],
        'road_parts': [(1322, 685), (720, 705)], 'road_side2': [(1004, 630)], 'road_pad': [(728, 574), (1047, 574)]}


def clear(n, look=False):  # 抠白底。围起来的白分两种：四周是深色描边的是真空隙，挖掉；四周是鲜亮颜色的是高光，填回去
    src = np.asarray(Image.open(f'{SRC}/{n}.png').convert('RGB')); a = np.asarray(AW.unwhite(src, dig=DROP.get(n, ()))).copy(); lab, k = nd.label(a[..., 3] < 128); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))); box = nd.find_objects(lab); lum = src.astype(float).max(-1); left = []
    for i in range(1, k + 1):
        if i in edge: continue
        y, x = box[i - 1]; y = slice(max(0, y.start - 14), y.stop + 14); x = slice(max(0, x.start - 14), x.stop + 14); m = lab[y, x] == i; size = int(m.sum()); far = nd.distance_transform_edt(~m); ring = (far > 3) & (far < 9); dark = float((lum[y, x][ring] < 110).mean()); has = lambda d: any(y.start <= q[1] < y.stop and x.start <= q[0] < x.stop and m[q[1] - y.start, q[0] - x.start] for q in d.get(n, []))
        if (size < 30 or dark < .5 or has(KEEP)) and not has(DROP): u = far < 5; a[y, x][u, 3] = 255; a[y, x][u, :3] = src[y, x][u]
        else: ys, xs = np.nonzero(m); left.append((int(xs[len(xs) // 2]) + x.start, int(ys[len(ys) // 2]) + y.start, size, round(dark, 2)))
    return left if look else Image.fromarray(a)

def save(j, n, q=88): p = f'{OUT}/{n}.webp'; j.save(p, quality=q, method=6); os.chmod(p, 0o644); done.append(n); return f'{n} {j.size} {os.path.getsize(p) // 1024}KB'


def gaps(a, cols):  # 分界线：挑最宽的几道空白，格子不是等分的也切得对
    on = (a[..., 3] > 40).any(0); xs = np.nonzero(on)[0]; run = []; p = xs[0]
    for x in xs[1:]:
        if x - p > 1: run.append((x - p, (x + p) // 2))
        p = x
    return sorted(m for _, m in sorted(run)[-(cols - 1):])


def grid(src):
    name, cols, rows, S, kind = GRID[src]; im = clear(src); a = np.asarray(im).copy(); lab, n = nd.label(nd.binary_dilation(a[..., 3] > 40, iterations=3)); H, W = lab.shape; cells = [[] for _ in range(cols * rows)]
    big = [i for i in range(1, n + 1) if (lab == i).sum() > H * W * .004]; cen = {i: nd.center_of_mass(lab == i) for i in range(1, n + 1)}; per = [sorted((i for i in big if min(rows - 1, int(cen[i][0] * rows / H)) == r), key=lambda i: cen[i][1]) for r in range(rows)]
    for i in range(1, n + 1):  # 每一块归到最近的那一格（火苗、冷气、护膝的另一只跟着走）
        r = min(rows - 1, int(cen[i][0] * rows / H)); cells[r * cols + min(cols - 1, int(cen[i][1] * cols / W))].append(i)
    cut = []
    for ids in cells: m = np.isin(lab, ids); ys, xs = np.nonzero(m & (a[..., 3] > 30)); b = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy(); b[~m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]] = 0; cut.append(Image.fromarray(b))
    k0 = (S - 6) / max(max(c.size) for c in cut); out = Image.new('RGBA', (S * cols, S * rows))
    for i, c in enumerate(cut): k = k0 if kind == 1 else (S - 6) / max(c.size); c = c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), LAN); out.alpha_composite(c, (i % cols * S + (S - c.width) // 2, i // cols * S + ((S - c.height) // 2 if kind == 3 else S - 3 - c.height)))
    return save(out, name)


def poster(src): n, x = POST[src]; im = Image.open(f'{SRC}/{src}.png').convert('RGB'); w = round(im.height * 1.2); x = min(x, im.width - w); return save(im.crop((x, 0, x + w, im.height)).resize((640, 533), LAN), n, 84)


def cars(src):
    name, cols, S = CARS[src]; im = clear(src); a = np.asarray(im); w = im.width; wb = None; cut = [0, *(CUT.get(src) or gaps(a, cols)), w]; got = []
    if src[:8] in FOOT: wb = np.median([np.nonzero((a[:, cut[i]:cut[i + 1], 3] > 40).any(1))[0].max() for i in range(cols)]) + 3  # 轮子最底下在哪一行，再往下的是火
    for i in range(cols):
        x0, x1 = cut[i], cut[i + 1]; m = a[:, x0:x1, 3] > 40; ys, xs = np.nonzero(m); lb = min(ys.max(), wb or 1e9); low = xs[(ys > lb - (ys.max() - ys.min()) * .09) & (ys <= lb)]; c = (MID.get(src) or [None] * cols)[i]; c = c if c is not None else x0 + (np.quantile(low, .03) + np.quantile(low, .97)) / 2
        got.append((x0 + xs.min(), x0 + xs.max() + 1, ys.min(), ys.max() + 1, c, x0, x1))
    wheel = [g[3] for g in got]
    if src[:8] in FOOT: m = round(np.median(wheel)); wheel = [m if abs(v - m) > 6 else v for v in wheel]  # 喷火那格最底下是火，不是轮子
    top = min(g[2] for g in got); base = max(wheel); half = max(max(g[4] - g[0], g[1] - g[4]) for g in got); k = min((S * FOOT.get(src[:8], 1) - 6) / (base - top), (S / 2 - 3) / half); out = Image.new('RGBA', (S * cols, S)); order = PICK.get(src, range(cols))
    for i, j in enumerate(order):
        x, r, t, b, c, x0, x1 = got[j]; p = im.crop((x, t, r, b)); p = p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), LAN); out.alpha_composite(p, (max(0, round(i * S + S / 2 - (c - x) * k)), round(S * FOOT.get(src[:8], 1) - 3 - ((base if src[:8] not in FOOT else wheel[j]) - t) * k)))
    print('  轮子中心', [round(g[4]) for g in got], '底', [g[3] for g in got], '缩', round(k, 3)); return save(out, name)


def side(n):  # 路边摆件 4×2：脚站在格子底边
    im = clear(f'road_side{n}'); w, h = im.width / 4, im.height / 2; S = 220; out = Image.new('RGBA', (S * 4, S * 2)); k = min((S - 6) / w, (S - 6) / h); cells = []
    for i in range(8):
        c = im.crop((round(i % 4 * w) + 1, round(i // 4 * h) + 1, round((i % 4 + 1) * w) - 1, round((i // 4 + 1) * h) - 1)); cells.append(c.crop(c.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()))
    k = min((S - 6) / max(c.width for c in cells), (S - 6) / max(c.height for c in cells))
    for i, c in enumerate(cells): c = c.resize((round(c.width * k), round(c.height * k)), LAN); out.alpha_composite(c, (i % 4 * S + (S - c.width) // 2, i // 4 * S + S - 3 - c.height))
    return save(out, f'track_side{n}')


def far(n):  # 远景：游戏里一张正一张反接着画，不会露缝；夜里那张没画就压暗换蓝
    out = []
    for t in ('', 'n'):
        p = f'{SRC}/road_far{n}{t}.png'
        if not os.path.exists(p):
            if t == '': continue
            j = Image.open(f'{SRC}/road_far{n}.png').convert('RGB'); j = Image.fromarray(np.clip(np.asarray(j).astype(float) * np.array((.26, .33, .55)) + np.array((2, 6, 24)), 0, 255).astype('uint8'))
        else: j = Image.open(p).convert('RGB')
        out.append(save(j.resize((1500, 500), LAN), f'track_far{n}{t}', 84))
    return '　'.join(out)


def one(n):
    done.clear(); t = cars(n) if n in CARS else grid(n) if n in GRID else poster(n) if n in POST else side(n[9:]) if n.startswith('road_side') else far(n[8:]) if n.startswith('road_far') and not n.endswith('n') else ''; return t, list(done)


done = []
if __name__ == '__main__':
    if sys.argv[1:2] == ['holes']:  # 只看挖掉了哪些空隙：holes [图名…]
        for f in sorted(os.listdir(SRC)):
            n = f[:-4]
            if f.endswith('.png') and not re.match('road_(far|poster)', n) and (not sys.argv[2:] or n in sys.argv[2:]): print(n, clear(n, True))
        sys.exit()
    todo = [f[:-4] for f in sorted(os.listdir(SRC)) if f.endswith('.png') and (not sys.argv[1:] or f[:-4] in sys.argv[1:])]; got = []
    with ProcessPoolExecutor(5) as ex:
        for t, d in ex.map(one, todo): got += d; t and print(t)
    have = set(open(REAL).read().split()) if os.path.exists(REAL) else set(); open(REAL, 'w').write('\n'.join(sorted(have | set(got))) + '\n')
