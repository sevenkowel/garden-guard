# -*- coding: utf-8 -*-
"""挖洞淘金、接水管、往上跳、盖高楼（12-26，任务单 50）：art-inbox/2026-12-26-play3/<名字>.png → public/sprites/play/，切完把名字写进 play2-real.txt，再跑 ship-play.py 登记
python3 -W ignore scripts/ship-play3.py [名字…]（全部约 10 秒）
  水管：弯头、四通的竖管画偏了 77 像素，pipe_tile() 里只拉伸直管那一段把它挪回正中，管口不变形；蓝的橙的由灰的换色
  台子：SURF 是脚踩的那条线在格子里的高度，花、铃铛、螺旋桨随便往上往下伸"""
import os, sys
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
import importlib.util
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); LAN = Image.LANCZOS; SRC = f'{R}/art-inbox/2026-12-26-play3'; REAL = f'{R}/scripts/play2-real.txt'; SURF = 60
_s = importlib.util.spec_from_file_location('road', f'{R}/scripts/ship-road.py'); RD = importlib.util.module_from_spec(_s); _s.loader.exec_module(RD); RD.SRC = SRC; save = RD.save
RD.KEEP.update({'dig_mole': [(1470, 355), (607, 363)], 'dig_foe': [(1192, 433)]})
raw = lambda n: Image.open(f'{SRC}/{n}.png').convert('RGB')
box = lambda j: j.crop(j.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
sc = lambda j, k: j.resize((max(1, round(j.width * k)), max(1, round(j.height * k))), LAN)


def cells(n, cols, rows):
    im = RD.clear(n); w, h = im.width / cols, im.height / rows
    return [box(im.crop((round(i % cols * w), round(i // cols * h), round((i % cols + 1) * w), round((i // cols + 1) * h)))) for i in range(cols * rows)]


def sheet(cs, cols, W, H, n):  # cs：每格 (图, 左, 上)
    o = Image.new('RGBA', (W * cols, H * ((len(cs) + cols - 1) // cols)))
    for i, (j, x, y) in enumerate(cs): c = Image.new('RGBA', (W, H)); c.paste(j, (round(x), round(y))); o.paste(c, (i % cols * W, i // cols * H))
    return save(o, n)


foot = lambda j, S, pad=3: (j, (S - j.width) / 2, S - pad - j.height)
mid = lambda j, S: (j, (S - j.width) / 2, (S - j.height) / 2)


def dig_foe():
    im = RD.clear('dig_foe'); w = im.width / 6; cs = []
    for i in range(6):
        a = np.asarray(im.crop((round(i * w), 0, round((i + 1) * w), im.height))).copy()
        if i in (3, 4):  # 木乃伊身后的梯子、手里的绳子去掉：游戏里自己有梯子和绳子
            m = Image.new('L', (a.shape[1] * 4, a.shape[0] * 4)); ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in EDGE[i]], fill=255); a[..., 3] = np.minimum(a[..., 3], np.asarray(m.resize((a.shape[1], a.shape[0]), LAN).filter(ImageFilter.GaussianBlur(.7))))
        j = box(Image.fromarray(a)); cs.append(box(j.rotate(30, Image.BICUBIC, expand=True)) if i == 4 else j)
    k = 162 / max(c.height for c in cs[:3]); return sheet([foot(sc(c, min(k, 178 / c.width, 176 / c.height)), 180, 4) for c in cs], 6, 180, 180, 'dig_foe')
EDGE = {  # 手工描的外轮廓（格子里的坐标）：和木头、绳子一个颜色，自动分不开
    3: [(76, 233), (80, 220), (90, 215), (104, 218), (104, 206), (110, 200), (120, 197), (127, 199), (127, 188), (138, 178), (150, 175), (162, 179), (170, 190), (173, 191), (178, 180), (190, 175), (202, 179), (207, 190), (208, 210), (222, 216), (236, 224), (250, 240), (262, 262), (268, 285), (268, 305), (278, 304), (290, 304), (302, 312), (309, 328), (307, 344), (298, 356), (284, 364), (262, 370), (246, 378), (238, 380), (240, 392), (236, 410), (232, 418), (243, 424), (250, 436), (251, 452), (240, 455), (180, 455), (178, 444), (180, 434), (166, 434), (166, 462), (172, 478), (173, 500), (166, 508), (106, 508), (100, 502), (100, 488), (106, 470), (113, 460), (113, 440), (115, 424), (106, 414), (104, 398), (106, 386), (106, 379), (92, 372), (70, 364), (56, 356), (47, 338), (48, 318), (58, 307), (70, 304), (82, 308), (84, 300), (82, 285), (84, 270), (92, 252), (80, 245)],
    4: [(27, 260), (32, 248), (44, 243), (56, 248), (56, 238), (62, 231), (66, 230), (64, 212), (72, 198), (86, 195), (96, 202), (100, 207), (112, 206), (111, 194), (118, 184), (128, 181), (138, 185), (144, 196), (156, 216), (172, 218), (190, 224), (210, 238), (224, 252), (232, 265), (236, 280), (242, 292), (252, 292), (262, 288), (274, 290), (286, 302), (289, 320), (284, 336), (276, 344), (281, 360), (278, 376), (270, 384), (272, 396), (282, 398), (285, 412), (280, 430), (266, 446), (250, 458), (236, 461), (220, 458), (205, 456), (190, 459), (170, 458), (150, 452), (134, 440), (122, 424), (118, 436), (100, 436), (84, 430), (86, 410), (92, 392), (88, 396), (80, 402), (70, 398), (58, 388), (60, 380), (50, 384), (34, 364), (36, 350), (50, 342), (66, 338), (60, 320), (59, 300), (62, 288), (50, 278), (40, 276), (30, 270)]}


def dig_mole(): cs = cells('dig_mole', 2, 1); k = min(176 / max(c.width for c in cs), 176 / max(c.height for c in cs)); return sheet([foot(sc(c, k), 180, 4) for c in cs], 2, 180, 180, 'dig_mole')


def dig_tile():
    c = cells('dig_tile', 3, 2); S = 132; full = lambda j, w=S, h=S: j.resize((w, h), LAN); lad = c[2]; lad = lad.crop((0, 12, lad.width, lad.height - 12)); rope = c[3]; rope = rope.crop((10, 0, rope.width - 10, rope.height))
    return sheet([(full(c[0]), 0, 0), (full(c[1]), 0, 0), (full(lad, 116, S), 8, 0), (full(rope, S, 26), 0, 4), (full(c[5], 126, S), 3, 0), (full(c[4]), 0, 0), (full(c[0]), 0, 0), (full(c[1]), 0, 0)], 4, S, S, 'dig_tile')


def dig_item():
    c = cells('dig_item', 3, 2); k = min(156 / c[0].height, 158 / c[1].width); fit = lambda j, m: sc(j, m / max(j.size))
    return sheet([foot(sc(c[0], k), 160), foot(sc(c[1], k), 160), mid(fit(c[2], 150), 160), foot(fit(c[3], 156), 160), foot(fit(c[4], 140), 160), foot(fit(c[5], 152), 160)], 3, 160, 160, 'dig_item')


def dig_bg(): T = lambda j, k, a: Image.fromarray(np.clip(np.asarray(j).astype(float) @ np.array(k).T + np.array(a), 0, 255).astype('uint8')); one, two = (raw(f'dig_bg{i}').resize((860, 1075), LAN) for i in (1, 2)); D = np.diag; return '　'.join(save(j, f'dig_bg{i}', 80) for i, j in ((1, one), (2, T(two, [[.4, .1, .1], [.2, .5, .45], [0, .3, .85]], (0, 4, 6))), (3, T(one, [[.45, .3, 0], [.5, .62, 0], [.12, .1, .7]], (0, 2, 0))), (4, two), (5, T(two, [[.9, .1, .35], [.1, .5, .12], [.1, .1, .42]], (6, 0, 0)))))


def pipe_tile():
    im = np.asarray(RD.clear('pipe_tile')); G = 627; S = 156; q = [im[:G, :G], im[:G, G:], im[G:, :G], im[G:, G:]]
    def warp(a, pts):  # 横向分段拉伸：pts 是 (原来的 x, 挪到的 x)
        xs = np.interp(np.arange(G), [p[1] for p in pts], [p[0] for p in pts]); pm = a.astype(float); pm[..., :3] *= pm[..., 3:] / 255; f = np.floor(xs).astype(int); t = (xs - f)[None, :, None]; o = pm[:, f] * (1 - t) + pm[:, np.minimum(f + 1, G - 1)] * t; al = np.maximum(o[..., 3:], 1e-6); return np.dstack([np.clip(o[..., :3] * 255 / al, 0, 255), o[..., 3]]).astype('uint8')
    q[1] = warp(q[1], [(0, 0), (30, 107), (375, 452), (548, 548), (627, 627)]); c4 = q[3]; q[3] = warp(c4, [(0, 0), (20, 97), (376, 453), (548, 548), (627, 627)]); m = q[3].astype(float); mir = m[110:500, ::-1].copy(); t = np.clip((np.arange(G) - 200) / 26, 0, 1)[None, :, None]; m[110:500] = mir * (1 - t) + m[110:500] * t; q[3] = m.astype('uint8')  # 左边的管口照右边镜像
    def tint(a, c):  # 灰的换成蓝的、橙的：深的压成同色的深，亮的留成高光
        if c is None: return Image.fromarray(a)
        v = a[..., :3].astype(float).mean(-1, keepdims=True) / 255; brown = (a[..., 0].astype(int) - a[..., 2] > 24)[..., None]; c = np.array(c, float); m = v / .68; o = np.where(m < 1, c * (m ** 1.15), c + (255 - c) * np.clip((v - .68) / .32, 0, 1) ** 1.3); return Image.fromarray(np.dstack([np.where(brown, a[..., :3], np.clip(o, 0, 255)), a[..., 3]]).astype('uint8'))
    cs = [(tint(a, c).resize((S, S), LAN), 0, 0) for c in (None, (58, 158, 250), (252, 146, 40)) for a in q]; e = Image.new('RGBA', (S, S)); rk = cells('dig_tile', 3, 2)[1]; rk = sc(rk, 128 / max(rk.size)); return sheet(cs + [(e, 0, 0)] * 3 + [mid(rk, S)], 4, S, S, 'pipe_tile')


def pipe_tap(): cs = cells('pipe_tap', 2, 1); k = min(176 / max(c.width for c in cs), 218 / max(c.height for c in cs)); return sheet([(c, (180 - c.width) / 2, 220 - c.height) for c in (sc(c, k) for c in cs)], 2, 180, 220, 'pipe_tap')


def jump_plat():
    out = []
    for i, c in enumerate(cells('jump_plat', 4, 3)):
        c = sc(c, 174 / c.width); a = np.asarray(c)[..., 3] > 90; row = a.sum(1); y = next(y for y in range(c.height) if row[y] > c.width * LINE.get(i, .74)); out.append((c, 3, SURF - y))
    return sheet(out, 4, 180, 170, 'jump_plat')
LINE = {}


def jump_item():
    c = cells('jump_item', 3, 2); k = 142 / c[1].height; fit = lambda j, m: sc(j, m / max(j.size)); im = raw('jump_item'); a = np.asarray(im.crop((1024, 512, 1536, 1024))).astype(float); lo = a.min(-1); al = np.clip((250 - lo) / 150, 0, 1) ** .8; ys, xs = np.nonzero(al > .25); cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2; rr = (np.ptp(ys) + np.ptp(xs)) / 4; yy, xx = np.mgrid[0:512, 0:512]; d = np.hypot(yy - cy, xx - cx) / rr; al = np.where(d > 1.02, 0, np.maximum(al, np.where(d < 1, .1 + .1 * d ** 4, 0))); hi = np.clip((d - .8) / .1, 0, 1) * (d < 1); al = np.maximum(al, hi * .55); bub = Image.fromarray(np.dstack([a, al * 255]).astype('uint8')).crop((int(cx - rr) - 3, int(cy - rr) - 3, int(cx + rr) + 4, int(cy + rr) + 4)).resize((148, 148), LAN)
    return sheet([foot(sc(c[0], k), 150, 2), foot(sc(c[1], k), 150, 2), mid(fit(c[2], 146), 150), mid(fit(c[3], 146), 150), mid(fit(c[4], 146), 150), mid(bub, 150)], 3, 150, 150, 'jump_item')


def jump_bg():
    out = []
    for i in (1, 2, 3):  # 上下接起来滚：底下那一段慢慢变成顶上的颜色
        a = np.asarray(raw(f'jump_bg{i}').resize((640, 1137), LAN)).astype(float); d = a[:6].mean((0, 1)) - a[-6:].mean((0, 1)); t = np.clip((np.arange(1137) - 937) / 200, 0, 1)[:, None, None]; out.append(save(Image.fromarray(np.clip(a + d * t, 0, 255).astype('uint8')), f'jump_bg{i}', 80))
    return '　'.join(out)


def high_room(): return sheet([(c.resize((280, 146), LAN), 0, 0) for c in cells('high_room', 4, 2)], 4, 280, 146, 'high_room')


def high_hook():
    cs = cells('high_hook', 2, 1); k = 196 / max(c.height for c in cs); out = []
    for c in cs: c = sc(c, k); a = np.asarray(c)[:20, :, 3] > 90; x = np.nonzero(a.any(0))[0]; out.append((c, 100 - (x.min() + x.max()) / 2, 2))
    return sheet(out, 2, 200, 200, 'high_hook')


def high_bg():
    out = []
    for i in (1, 2, 3): j = raw(f'high_bg{i}').resize((840, 700), LAN).convert('RGBA'); al = np.clip((np.arange(700) / 700 - .08) / .34, 0, 1); al = (al * al * (3 - 2 * al) * 255).astype('uint8'); j.putalpha(Image.fromarray(np.broadcast_to(al[:, None], (700, 840)).copy())); out.append(save(j, f'high_bg{i}', 82))
    return '　'.join(out)


def poster(): return '　'.join(save(raw(f'{n}_poster').resize((640, 533), LAN), n, 84) for n in ('dig', 'pipe', 'jump', 'high'))


JOBS = [dig_foe, dig_mole, dig_tile, dig_item, dig_bg, pipe_tile, pipe_tap, jump_plat, jump_item, jump_bg, high_room, high_hook, high_bg, poster]


def one(n): RD.done.clear(); return globals()[n](), list(RD.done)


if __name__ == '__main__':
    todo = [f.__name__ for f in JOBS if not sys.argv[1:] or f.__name__ in sys.argv[1:]]; got = []
    with ProcessPoolExecutor(5) as ex:
        for t, d in ex.map(one, todo): got += d; print(t)
    have = set(open(REAL).read().split()); open(REAL, 'w').write('\n'.join(sorted(have | set(got))) + '\n')
