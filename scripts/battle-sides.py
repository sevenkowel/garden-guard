#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""每日对战地图两边的风景（2026-12-25，平板、电脑宽屏铺满用）

  python3 scripts/battle-sides.py [meadow farm volcano orchard beach snow mushroom]

地图是 9:16 竖图，路和坑位不动；这里用地图自己的地面、边上的树，加上第 2 版地图里画好的树和摆件，
往左右各接一块风景，出 public/sprites/battle/bg3_<图>_side.webp（左半张接在左边，右半张接在右边）。
紧挨地图的一条是地图边缘照镜子，所以接得上。有整张画好的横图时放 art-inbox/battle_maps3/side_<图>.png（同样左右各半）就直接用它。
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
H = 1280; W = 1200; K = H / 960  # 每边 1200 宽，够 2.4:1 的屏；坐标都按图高 960 写
# 边上照镜子的宽、地面离中间色多远算地面、摆件：(第几版的图, 框, 大小, 树干中线或 None, 出现的份量)，或者现成的透明图 (名字, 高, 份量)。
# 树干中线后面跟一串点 = 照着描的轮廓。写了树干中线的是贴着图边、缺一点的树：取没缺的半边照成一整棵（'L' 用左半边，'R' 用右半边）
TREE1 = [(50, 36), (62, 40), (72, 49), (76, 56), (89, 61), (95, 72), (105, 82), (106, 95), (100, 110), (90, 118), (87, 127), (75, 134), (90, 144), (106, 150), (111, 170), (96, 190), (75, 184), (62, 171), (50, 172)]
TREE2 = [(32, 476), (46, 479), (59, 487), (68, 501), (81, 506), (88, 516), (90, 530), (99, 537), (103, 552), (97, 567), (86, 578), (80, 588), (65, 592), (85, 602), (107, 615), (112, 630), (102, 645), (80, 652), (55, 643), (47, 637), (32, 637)]  # 树紧挨着别的树和栅栏，照着描的右半边
M = {
  'meadow': dict(strip=54, gap=112, obj=[(2, (0, 30, 116, 196), .62, (50, 'R', TREE1), 4), (2, (0, 470, 116, 656), .56, (32, 'R', TREE2), 4), (2, (358, 146, 436, 198), .62, None, 2), (2, (520, 280, 622, 342), .55, None, 1)], tint=(.5, .8, 1.05)),
  'orchard': dict(strip=50, gap=112, obj=[(2, (92, 114, 214, 278), .68, (148, 'R'), 4), (2, (104, 304, 234, 450), .68, None, 4), (2, (290, 58, 372, 134), .85, None, 2), (2, (66, 276, 126, 328), .6, None, 1)]),
  'farm': dict(strip=9, gap=0, beds=[(2, (72, 283, 169, 399)), (2, (300, 467, 479, 559)), (2, (557, 129, 646, 276)), (2, (407, 720, 648, 818))], obj=[(2, (58, 816, 134, 880), .75, None, 1), (2, (2, 410, 72, 518), .75, None, 1)]),
  'volcano': dict(strip=62, gap=150, obj=[(3, (50, 838, 110, 892), 1.35, None, 3), (2, (84, 755, 176, 830), .9, None, 3), (2, (553, 140, 624, 186), .95, None, 3), ('raid/star_rock', .5, 0)]),
  'beach': dict(strip=50, gap=130, sea=(150, 440, 95, 58, 84), obj=[(3, (5, 92, 86, 188), 1.15, None, 4), (3, (450, 66, 538, 164), 1.15, None, 4), (3, (12, 600, 94, 680), 1, None, 1), (3, (6, 354, 70, 408), 1, None, 1), (3, (352, 48, 388, 78), 1, None, 2), (3, (380, 96, 412, 124), 1, None, 2)]),
  'snow': dict(strip=42, gap=112, obj=[('raid/sn_pine', 112, 6), (3, (140, 848, 198, 902), 1, None, 1), (3, (48, 184, 94, 220), 1, None, 1), (3, (354, 862, 418, 902), .85, None, 1)]),
  'mushroom': dict(strip=50, gap=118, obj=[(3, (466, 684, 540, 780), 1.1, (514, 'L'), 3), (3, (470, 108, 540, 200), 1.1, (514, 'L'), 3), (3, (478, 330, 540, 426), 1.1, (524, 'L'), 3), (3, (476, 512, 540, 604), 1.1, (520, 'L'), 3), (3, (0, 372, 46, 420), 1.1, (17, 'R'), 2)]),
}

def load(n, v):
    im = Image.open(f'art-inbox/battle_maps{v}/bg{v}_{n}.png').convert('RGB')
    return np.asarray(im.resize((round(im.width * H / im.height), H), Image.LANCZOS)).astype(np.float32)

def main_color(a, side):
    s = a[int(H * .15):int(H * .85)][::3, ::3].reshape(-1, 3); q = (s // 10).astype(int); key = q[:, 0] * 10000 + q[:, 1] * 100 + q[:, 2]
    u, c = np.unique(key, return_counts=True); best = u[np.argmax(c)]; return np.median(s[key == best], 0)

def quilt(a, gc, near, rng, w):  # 从平整的地面上取小块，重叠着铺满，接缝走误差最小的地方
    P = 84; O = 30; d = np.abs(nd.gaussian_filter(a, (2, 2, 0)) - gc).max(2); good = (nd.minimum_filter((d < near).astype(np.uint8), size=P, origin=0) > 0)
    ys, xs = np.nonzero(good[P // 2:-P // 2, P // 2:-P // 2])
    if len(ys) < 50: raise SystemExit(f'平整的地面太少（{len(ys)}），调 near')
    out = np.zeros((H + P, w + P, 3), np.float32); step = P - O
    for y in range(0, H, step):
        for x in range(0, w, step):
            best = None
            for i in rng.integers(0, len(ys), 26):
                p = a[ys[i]:ys[i] + P, xs[i]:xs[i] + P]; p = p + (gc - p.reshape(-1, 3).mean(0)) * .85
                if rng.random() < .5: p = p[:, ::-1]
                o = out[y:y + P, x:x + P]; e = 0
                if x: e += ((p[:, :O] - o[:, :O]) ** 2).sum()
                if y: e += ((p[:O] - o[:O]) ** 2).sum()
                if best is None or e < best[0]: best = (e, p, o)
            _, p, o = best; m = np.ones((P, P), np.float32)
            if x: m[:, :O] = np.minimum(m[:, :O], np.linspace(0, 1, O)[None])
            if y: m[:O] = np.minimum(m[:O], np.linspace(0, 1, O)[:, None])
            out[y:y + P, x:x + P] = o * (1 - m[..., None]) + p * m[..., None]
    g = out[:H, :w]; n = nd.gaussian_filter(rng.normal(size=(H, w)), 90); return g + (n / np.abs(n).max() * 7)[..., None]

def cut(a, box, sc, half, gc, to):  # 抠一件：连影子一起，边上羽化；地面颜色差一点的补过来
    x0, y0, x1, y1 = [round(v * K) for v in box]; pad = max(0, -y0); y0 = max(0, y0); x0 = max(0, x0); p = a[y0:y1, x0:x1].copy()
    if half:
        cx = round(half[0] * K) - x0; s = p[:, cx:] if half[1] == 'R' else p[:, :cx][:, ::-1]; p = np.concatenate([s[:, ::-1], s], 1)
    ring = np.concatenate([p[:4].reshape(-1, 3), p[:, :4].reshape(-1, 3), p[:, -4:].reshape(-1, 3)]); d0 = np.abs(ring - gc).sum(1); lg = np.median(ring[d0 <= np.percentile(d0, 50)], 0)
    d = np.abs(nd.gaussian_filter(p, (1, 1, 0)) - lg).sum(2); m = nd.binary_opening(d > 34, iterations=1) if half else nd.binary_opening(d > 34, iterations=2); L, c = nd.label(nd.binary_dilation(m, iterations=2))
    if c:
        ar = nd.sum(m, L, range(1, c + 1)); m = m & np.isin(L, [i + 1 for i, v in enumerate(ar) if v > .2 * max(ar)])
    m = nd.binary_fill_holes(nd.binary_closing(np.pad(m, 12), iterations=9 if half else 4))[12:-12, 12:-12]
    if half and len(half) > 2:
        n = Image.new('L', (p.shape[1], p.shape[0])); mid = p.shape[1] / 2
        for q in (1, -1): ImageDraw.Draw(n).polygon([(mid + q * (x - half[0]) * K, y * K - y0) for x, y in half[2]], fill=255)
        m = np.asarray(n) > 0
    al = nd.gaussian_filter(nd.binary_dilation(m, iterations=2).astype(np.float32), 2.2)
    e = np.minimum.outer(np.minimum(np.arange(p.shape[0]) + (99 if not y0 else 0), np.arange(p.shape[0])[::-1]), np.full(p.shape[1], 99)); e = np.minimum(e, np.minimum(np.arange(p.shape[1]), np.arange(p.shape[1])[::-1])[None]); al = al * np.clip(e / 5, 0, 1)
    p = p + (to - lg) * np.clip(1 - d / 130, 0, 1)[..., None]
    im = Image.fromarray(np.dstack([np.clip(p, 0, 255), al * 255]).astype(np.uint8)); return im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)

def paste(g, im, cx, by):  # 底边中点对准 (cx, by)
    x = round(cx - im.width / 2); y = round(by - im.height); s = np.asarray(im).astype(np.float32)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(g.shape[1], x + im.width), min(g.shape[0], y + im.height)
    if x1 <= x0 or y1 <= y0: return
    q = s[y0 - y:y1 - y, x0 - x:x1 - x]; al = q[..., 3:] / 255; g[y0:y1, x0:x1] = g[y0:y1, x0:x1] * (1 - al) + q[..., :3] * al

def side(n, right, c, src, gc, rng):  # 画的时候 x=0 是挨着地图的那边，往外走；最后左边那块再翻过来
    a = src[3]; edge = a[:, ::-1] if right else a  # edge[:, 0] 是地图的边
    g = quilt(a, gc, c.get('near', 26), rng, W)
    # 地图边上比中间暗一点：量出边上地面每一段高度的颜色，两边的地面跟着它走，才没有一道缝
    e = edge[:, :round(70 * K)]; ok = np.abs(nd.gaussian_filter(e, (2, 2, 0)) - gc).sum(2) < 110; num = nd.gaussian_filter1d((e * ok[..., None]).sum(1), 70, axis=0); den = nd.gaussian_filter1d(ok.sum(1).astype(np.float32), 70)[:, None]
    ec = num / np.maximum(den, 1e-3); ec = np.where(den > 4, ec, np.median(ec[den[:, 0] > 4], 0) if (den > 4).any() else gc); g = g + ((ec - gc).mean(1, keepdims=True) * gc / gc.mean())[:, None]; ec = g.mean(1)
    if c.get('sea'):  # 海边：最上面一条海接着地图画
        l, r, first, y0, y1 = [round(v * K) for v in c['sea']]; seg = a[:, l:r]; cols = [edge[:, :(edge.shape[1] - l) if right else first]]
        if right: cols.append(seg)
        else:
            end = edge[:y0, first - 1]; k = int(np.argmin([np.abs(seg[:y0, i] - end).sum() for i in range(seg.shape[1] // 2)])); cols.append(seg[:, k:])
        while sum(q.shape[1] for q in cols) < W: cols += [seg[:, ::-1], seg]
        top = np.concatenate(cols, 1)[:, :W]
        if not right:
            f = 26; x = cols[0].shape[1]
            for i in range(f): t = i / f * .5; top[:, x - f + i] = top[:, x - f + i] * (1 - t) + top[:, min(W - 1, x + f - i)] * t; top[:, x + f - 1 - i] = top[:, x + f - 1 - i] * (1 - t) + top[:, x - f + i] * t if 0 else top[:, x + f - 1 - i]
        al = np.clip((y1 - np.arange(H)) / (y1 - y0), 0, 1)[:, None, None]; g = g * (1 - al) + top * al
    st = round(c['strip'] * K); s = edge[:, :st * 2]; al = np.clip((st - np.arange(st * 2)) / (st * .55), 0, 1)[None].repeat(H, 0)
    d = np.abs(nd.gaussian_filter(s, (1, 1, 0)) - ec[:, None] if ec.ndim == 2 else s - gc).sum(2); m = nd.binary_opening(d > 54, iterations=2); m[round(866 * K):round(872 * K)] = 0; L, k = nd.label(m)
    for i, o in enumerate(nd.find_objects(L)):  # 只露一半的摆件整件留下，伸得太远的（路）不要
        if o[1].start < st * .7 and o[1].stop < st * 1.95: al = np.maximum(al, nd.gaussian_filter(nd.binary_dilation(L == i + 1, iterations=3).astype(np.float32), 2.5))
    g[:, :st * 2] = g[:, :st * 2] * (1 - al[..., None]) + s * al[..., None]
    if n != 'farm':  # 底下两角的大灌木整丛留下（路到不了这么低）
        y0, x1 = round(868 * K), round(128 * K); s = edge[y0:, :x1]; d = np.abs(nd.gaussian_filter(s, (1, 1, 0)) - np.median(ec, 0)).sum(2)
        m = nd.binary_fill_holes(nd.binary_opening(np.pad(d > 60, ((0, 1), (0, 0)), constant_values=True), iterations=3)); L, k = nd.label(m); m = np.isin(L, np.unique(L[-14:, :8])[1:])[:-1] & m[:-1]
        al = nd.gaussian_filter(m.astype(np.float32), 1.6) * np.clip((x1 - np.arange(x1)) / 12, 0, 1) * np.clip(np.arange(H - y0) / 10, 0, 1)[:, None]; g[y0:, :x1] = g[y0:, :x1] * (1 - al[..., None]) + s * al[..., None]
    if c.get('beds'): beds(g, c, src, np.median(ec, 0), rng, st)
    gm = np.median(ec, 0); pool = [piece(o, src, gm) for o in c['obj'] if o[-1]]
    if c.get('tint'):
        for im, wt in pool[:2]:
            q = np.asarray(im).astype(np.float32); q[..., :3] *= np.array(c['tint']); pool.append((Image.fromarray(q.clip(0, 255).astype(np.uint8)), wt * .8))
    if c['gap']:
        big = np.array([w for _, w in pool], float); big /= big.sum(); spots = []; gap = c['gap'] * K; ylo = (c['sea'][4] + 60) * K if c.get('sea') else 40 * K
        for _ in range(4000):
            x = rng.uniform(st * 1.7, W + 30); y = rng.uniform(ylo, H + 50 * K); need = gap * (1.15 - .35 * min(1, x / W * 1.4))
            if all((x - q[0]) ** 2 + ((y - q[1]) * 1.15) ** 2 > need ** 2 for q in spots): spots.append((x, y, int(rng.choice(len(pool), p=big))))
        for x, y, i in sorted(spots, key=lambda q: q[1]):
            im = pool[i][0]; k = rng.uniform(.9, 1.1); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            if right == 0: im = im.transpose(Image.FLIP_LEFT_RIGHT)  # 左边整块最后要翻回来，先翻一次，光的方向才对
            paste(g, im, x, y)
    return g if right else g[:, ::-1]

def piece(o, src, gm):
    if isinstance(o[0], str):
        im = Image.open(f'public/sprites/{o[0]}.webp').convert('RGBA'); im = im.crop(im.getbbox()); h = round(o[1] * K); im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
        pad = round(h * .1); sh = Image.new('RGBA', (im.width + pad * 2, im.height + pad)); q = np.zeros((sh.height, sh.width), np.float32); yy, xx = np.mgrid[:sh.height, :sh.width]
        q[((xx - sh.width * .54) / (im.width * .52)) ** 2 + ((yy - h * .95) / (h * .1)) ** 2 < 1] = 1; al = nd.gaussian_filter(q, 2) * 90
        sh = Image.fromarray(np.dstack([np.full_like(q, 70), np.full_like(q, 80), np.full_like(q, 150), al]).astype(np.uint8)); sh.alpha_composite(im, (pad, 0)); return sh, o[2]
    a = src[o[0]]; return cut(a, o[1], o[2], o[3], main_color(a, 0), gm), o[4]

def beds(g, c, src, gc, rng, st):  # 农场：外面是一块一块的菜地
    ims = [cut(src[v], b, .82, None, main_color(src[v], 0), gc) for v, b in c['beds']]; extra = [piece(o, src, gc)[0] for o in c['obj']]
    x = st + 40 * K; k = int(rng.integers(len(ims)))
    while x < W + 60:  # 一列种一样菜，整整齐齐
        im = ims[k % len(ims)]; k += 1; y = -rng.uniform(.1, .7) * im.height; j = 0; gapy = int(rng.integers(2, 5))
        while y < H:
            if j == gapy: e = extra[int(rng.integers(len(extra)))]; paste(g, e, x + im.width / 2, y + e.height); y += e.height + 16 * K; gapy += int(rng.integers(3, 6))
            paste(g, im, x + im.width / 2, y + im.height); y += im.height + 12 * K; j += 1
        x += im.width + 34 * K

for n in sys.argv[1:] or list(M):
    done = f'art-inbox/battle_maps3/side_{n}.png'; o = f'public/sprites/battle/bg3_{n}_side.webp'
    if os.path.exists(done): im = Image.open(done).convert('RGB').resize((W * 2, H), Image.LANCZOS); how = '画好的'
    else:
        c = M[n]; src = {3: load(n, 3), 2: load(n, 2)}; gc = main_color(src[3], 0); rng = np.random.default_rng(12); how = '拼的'
        im = Image.fromarray(np.concatenate([side(n, r, c, src, gc, rng) for r in (0, 1)], 1).clip(0, 255).astype(np.uint8))
    im.save(o, quality=80, method=6); print(os.path.basename(o), im.size, os.path.getsize(o) // 1024, 'KB', how)
