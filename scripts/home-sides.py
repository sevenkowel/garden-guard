#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""首页花园两边的风景（2026-12-25，平板竖屏、窄一点的电脑窗口用）

  python3 scripts/home-sides.py  →  public/sprites/base/home_side.webp、home_night_side.webp

手机那张首页画是 9:16，屏幕比它宽时两边接上这一张（左半张接左边，右半张接右边）：天空、远树照镜子，
小河接着流出去，草地用画里的草铺，树从横屏那张画里抠。整张画好的（1440×1920，同样左右各半）
放 art-inbox/2026-12-25-home/home_side.png 再跑就换上。白天的画换了要重跑。
"""
import os, importlib.util
import numpy as np
from PIL import Image
from scipy import ndimage as nd
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
B = 'public/sprites/base/'; H = 1920; W = 720
A = np.asarray(Image.open(B + 'home_scene.webp').convert('RGB'), 'float32'); L = np.asarray(Image.open(B + 'home_scene_wide.webp').convert('RGB'), 'float32')
rng = np.random.default_rng(7)
# 横屏画里的整棵树：框，几倍大，份量，树冠（中心和半宽半高，保证抠不缺）
TREES = [((20, 510, 200, 708), 1.15, 5, (110, 600, 82, 78)), ((272, 596, 440, 756), 1.15, 4, (354, 665, 73, 58)), ((1690, 434, 1850, 616), 1.15, 5, (1769, 513, 71, 68)), ((1330, 34, 1484, 184), 1.2, 3, (1405, 98, 68, 54))]
GRASS = [(1040, 880, 1500, 1070), (560, 940, 790, 1070)]  # 横屏画里平整的草地

def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def is_grass(p):
    r, g, b = p[..., 0], p[..., 1], p[..., 2]; lum = r * .3 + g * .59 + b * .11
    return (g > r) & (g > b * 1.35) & (lum > 135) & (lum < 215)

def tree(box, sc, crown):  # 从框边往里漫：草地漫得过去，碰到描边停；漫不到的就是树
    x0, y0, x1, y1 = box; p = L[y0:y1, x0:x1]; s = nd.gaussian_filter(p, (.7, .7, 0)); lum = s @ np.array([.3, .59, .11], 'float32')
    ok = nd.binary_erosion(lum > 118, iterations=1, border_value=1); rim = np.zeros_like(ok); rim[[0, -1]] = True; rim[:, [0, -1]] = True
    m = ~nd.binary_dilation(nd.binary_propagation(rim & ok, mask=ok), iterations=1); m = nd.binary_opening(m, iterations=2); lab, n = nd.label(m)
    if n: m = nd.binary_fill_holes(lab == 1 + int(np.argmax(nd.sum(m, lab, range(1, n + 1)))))
    yy, xx = np.mgrid[y0:y1, x0:x1]; cx, cy, rx, ry = crown; m |= ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < 1; m &= (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < 1.3) | (yy > cy) & (np.abs(xx - cx) < rx * .42)  # 树干两边的影子不要
    al = nd.gaussian_filter(m.astype('float32'), .8); e = np.minimum.outer(np.minimum(np.arange(y1 - y0), np.arange(y1 - y0)[::-1]), np.full(x1 - x0, 99)); e = np.minimum(e, np.minimum(np.arange(x1 - x0), np.arange(x1 - x0)[::-1])[None]); al *= np.clip(e / 4, 0, 1)
    im = Image.fromarray(np.dstack([p, al * 255]).clip(0, 255).astype('uint8')); im = im.crop(im.getbbox()); return im.resize((round(im.width * sc), round(im.height * sc)), Image.LANCZOS)

def quilt(w):  # 草地：从平整的地方取小块，重叠着铺
    P = 96; O = 36; out = np.zeros((H + P, w + P, 3), 'float32'); mean = np.concatenate([L[b[1]:b[3], b[0]:b[2]].reshape(-1, 3) for b in GRASS]).mean(0)
    for y in range(0, H, P - O):
        for x in range(0, w, P - O):
            best = None
            for _ in range(24):
                b = GRASS[0 if rng.random() < .7 else 1]; j = int(rng.integers(b[0], b[2] - P)); i = int(rng.integers(b[1], b[3] - P)); p = L[i:i + P, j:j + P]; p = p + (mean - p.reshape(-1, 3).mean(0)) * .8
                if rng.random() < .5: p = p[:, ::-1]
                o = out[y:y + P, x:x + P]; e = (((p[:, :O] - o[:, :O]) ** 2).sum() if x else 0) + (((p[:O] - o[:O]) ** 2).sum() if y else 0)
                if best is None or e < best[0]: best = (e, p, o)
            _, p, o = best; m = np.ones((P, P), 'float32')
            if x: m[:, :O] = np.minimum(m[:, :O], np.linspace(0, 1, O)[None])
            if y: m[:O] = np.minimum(m[:O], np.linspace(0, 1, O)[:, None])
            out[y:y + P, x:x + P] = o * (1 - m[..., None]) + p * m[..., None]
    return out[:H, :w], mean

def paste(g, im, cx, by, shadow=True):
    q = np.asarray(im, 'float32'); x = round(cx - im.width / 2); y = round(by - im.height)
    if shadow:  # 影子朝右下，和画里一样
        yy, xx = np.mgrid[0:H, 0:W]; d = ((xx - cx - SUN * im.width * .3) / (im.width * .62)) ** 2 + ((yy - by + im.height * .07) / (im.height * .17)) ** 2; g *= 1 - smooth(-d, -1.12, -.8)[..., None] * np.array([.3, .2, .2], 'float32')
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + im.width), min(H, y + im.height)
    if x1 <= x0 or y1 <= y0: return
    q = q[y0 - y:y1 - y, x0 - x:x1 - x]; al = q[..., 3:] / 255; g[y0:y1, x0:x1] = g[y0:y1, x0:x1] * (1 - al) + q[..., :3] * al

def side(right):  # x=0 是挨着画的那边，往外走；左边的最后翻过来
    global SUN; SUN = 1 if right else -1
    e = A[:, ::-1] if right else A; g, mean = quilt(W); yy, xx = np.mgrid[0:H, 0:W].astype('float32')
    s = e[:, :200]; ok = is_grass(s); num = nd.gaussian_filter1d((s * ok[..., None]).sum(1), 80, axis=0); den = nd.gaussian_filter1d(ok.sum(1).astype('float32'), 80)[:, None]; g += (num / np.maximum(den, 1e-3) - mean)[:, None]  # 每一段高度的草色跟着画边上走
    far = g.copy(); g = g * .97
    # 河：取边上一段水，拉平了照镜子铺，再按坡度斜出去
    n = 96; top, bot, sl = ((575, 730, -.42) if right else (905, 1075, .24)); h0 = bot - top; strip = np.stack([nd.map_coordinates(e[..., c], [np.add.outer(np.arange(top, bot), np.arange(n) * -sl), np.tile(np.arange(n), (h0, 1))], order=1) for c in range(3)], -1)
    k = np.arange(W) % (2 * n - 2); k = np.where(k < n, k, 2 * n - 2 - k); dy = sl * 420 * (1 - np.exp(-np.arange(W) / 420)); v = yy - top - dy[None]; tex = np.stack([nd.map_coordinates(strip[..., c], [v.clip(0, h0 - 1), np.tile(k, (H, 1))], order=1) for c in range(3)], -1); al = smooth(v, 0, 16) * smooth(-v, -h0 + 1, -h0 + 17); g = g * (1 - al[..., None]) + tex * al[..., None]
    # 天空和远处的树：整条照镜子
    m = e[:, :W]; line = 300 + 12 * np.sin(np.arange(W) / 60); a1 = smooth(-yy, -line[None] - 34, -line[None] + 6); g = g * (1 - a1[..., None]) + m * a1[..., None]
    # 挨着画的一条照镜子，伸得远的整棵树、底下的大灌木留全
    reach = np.full(H, 104.); reach[:420] = 190; reach[1690:] = 285
    for a, b in ([(480, 712), (1420, 1500)] if right == 0 else [(490, 575), (950, 1130), (1420, 1600)]): reach[a:b] = 12  # 栅栏别照成 V 形
    reach[top - 16:bot + 26] = 10; reach = nd.gaussian_filter1d(reach, 9); a2 = smooth(-xx, -reach[:, None], -reach[:, None] * .7); g = g * (1 - a2[..., None]) + m * a2[..., None]
    pool = [(tree(b, sc, c), wt) for b, sc, wt, c in TREES]; p = np.array([w for _, w in pool], float); p /= p.sum(); spots = []
    if right == 0: spots += [(112, 706, 0), (112, 1512, 2)]
    else: spots += [(108, 560, 2), (122, 1120, 0), (106, 1600, 1)]
    for _ in range(6000):
        x = rng.uniform(170, W + 60); y = rng.uniform(400, H + 90); r0 = top + sl * 420 * (1 - np.exp(-x / 420))
        if r0 - 6 < y < r0 + h0 + 150 or (y > 1660 and x < 330): continue
        need = (222 - 50 * min(1, x / W)) * (.72 + .4 * y / H)
        if all((x - q[0]) ** 2 + ((y - q[1]) * 1.2) ** 2 > need ** 2 for q in spots): spots.append((x, y, int(rng.choice(len(pool), p=p))))
    for x, y, i in sorted(spots, key=lambda q: q[1]):
        im = pool[i][0]; z = (.74 + .42 * y / H) * rng.uniform(.92, 1.1); im = im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS)
        if not right: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        paste(g, im, x, y)
    return g if right else g[:, ::-1]

done = 'art-inbox/2026-12-25-home/home_side.png'
if os.path.exists(done): im = Image.open(done).convert('RGB').resize((W * 2, H), Image.LANCZOS)
else: im = Image.fromarray(np.concatenate([side(False), side(True)], 1).clip(0, 255).astype('uint8'))
im.save(B + 'home_side.webp', quality=82, method=6)
sp = importlib.util.spec_from_file_location('night', 'scripts/night-home.py'); nm = importlib.util.module_from_spec(sp); sp.loader.exec_module(nm)
nm.night('home_side.webp', dict(out='home_night_side.webp', sky=290, box={}, window=[], lamp=[], fire=[], green=[-900, -900, 95, 125]))
print('home_side.webp', os.path.getsize(B + 'home_side.webp') // 1024, 'KB')
