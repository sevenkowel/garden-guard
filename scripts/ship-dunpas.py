#!/usr/bin/env python3
"""雾海传说：剑客新被动的五样图（2027-01-01，借力、斩弹、断招两样、长锋）。  python3 -W ignore scripts/ship-dunpas.py [名字…]  约 3 秒
原图 art-inbox/2026-12-31-way/out/<名字>.png，切成 public/sprites/dun/fxw_sw<名字>.webp。画法在 way-view.js。
黑底的是光（越亮越实），绿底的是实心的东西。每格的中心按画出来的东西自己量，不按直线切：斩弹照两半合起来的正中，裂痕照交叉的那一点。
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ND
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); IN = f'{R}/art-inbox/2026-12-31-way/out/'; OUT = f'{R}/public/sprites/dun/fxw_sw'
# 竖着排四条的（剑上的光）：一条切成多大；横着排的：几格、一格多大、每格多大一块（原图像素）、中心（不写就自己量）
STRIP = {'lend': (512, 96), 'long': (384, 64)}
CELL = {'split': (4, 160, 'g', None), 'snap': (4, 256, 'k', None), 'dent': (3, 200, 'g', None)}
rd = lambda n: np.asarray(Image.open(f'{IN}{n}.png').convert('RGB')).astype(np.float32)
def light(a, lo=10):  # 黑底的光：亮多少就实多少，颜色还原成没压黑的
    m = a.max(2); al = np.clip((m - lo) / (235 - lo), 0, 1); return np.dstack([np.clip(a / np.maximum(m[..., None], 1) * 255, 0, 255), al * 255])
def solid(a):  # 绿底：离绿多远就多实，边上沾的绿去掉
    g = a[..., 1] - np.maximum(a[..., 0], a[..., 2]); al = 1 - np.clip((g - 20) / 150, 0, 1); o = a.copy(); o[..., 1] = np.minimum(o[..., 1], np.maximum(o[..., 0], o[..., 2])); inn = al > .98
    i = ND.distance_transform_edt(~inn, return_distances=False, return_indices=True); e = (al > 0) & ~inn; o[e] = o[i[0][e], i[1][e]]; return np.dstack([o, al * 255])
def put(im, box, size):  # box 可以伸出图外，空的补透明；先乘上透明度再缩，边才不发黑
    x0, y0, x1, y1 = [int(round(v)) for v in box]; p = max(0, -x0, -y0, x1 - im.shape[1], y1 - im.shape[0]); q = np.pad(im, ((p, p), (p, p), (0, 0))) if p else im; c = q[y0 + p:y1 + p, x0 + p:x1 + p]; al = c[..., 3:] / 255
    f = [np.asarray(Image.fromarray(ch).resize(size, Image.LANCZOS)) for ch in np.moveaxis(np.dstack([c[..., :3] * al, al * 255]).astype(np.float32), 2, 0)]; a = np.clip(f[3], 0, 255)
    return np.dstack([np.clip(np.stack(f[:3], 2) / np.maximum(a[..., None] / 255, 1e-3), 0, 255), a]).round().astype(np.uint8)
def groups(al, n, ax):  # 沿一个方向找 n 堆：先找 n-1 条最宽的空白
    s = (al > 24).sum(1 - ax) > 0; idx = np.nonzero(s)[0]; gap = np.diff(idx); cut = sorted(np.argsort(gap)[-(n - 1):]); e = [idx[0], *[v for k in cut for v in (idx[k] + 1, idx[k + 1])], idx[-1] + 1]; return list(zip(e[::2], e[1::2]))
def save(n, im): Image.fromarray(im).save(f'{OUT}{n}.webp', quality=90, method=6, alpha_quality=95); print(n, im.shape[1], 'x', im.shape[0], f'{os.path.getsize(f"{OUT}{n}.webp") / 1024:.0f}KB')
def thick(a, k=2.8):  # 借力的芯在手机上只有半个像素：拿最平的第一条竖着撑厚，当每一条的剑身，火苗还是各画各的
    m = a.max(2); g = groups(m, 4, 0); rows = [int((m[y0:y1] * (m[y0:y1] > 150)).sum(1).argmax()) + y0 for y0, y1 in g]; r = 60; base = a[rows[0] - r:rows[0] + r + 1]; ys = np.arange(-r, r + 1) / k + r
    i = ys.astype(int); t = (ys - i)[:, None, None]; f = base[i] * (1 - t) + base[np.minimum(i + 1, 2 * r)] * t; f = f * (np.clip(1 - np.abs(np.arange(-r, r + 1)) / (r * .62), 0, 1) ** .7)[:, None, None]; o = a.copy()
    for y in rows: o[y - r:y + r + 1] = np.maximum(o[y - r:y + r + 1], f)
    return o
def strip(n):
    W, H = STRIP[n]; im = light(thick(rd(n)) if n == 'lend' else rd(n)); al = im[..., 3]; g = groups(al, 4, 0); xs = np.nonzero((al > 60).any(0))[0]; x0, x1 = xs[0], xs[-1] + 1; o = []
    for a, b in g:  # 芯对齐：最亮的那一行放在格子同一高度
        y = (al[a:b] * (al[a:b] > 120)).sum(1).argmax() + a; L = x1 - x0; h = L * H / W; o.append(put(im, (x0, y - h * .68 if n == 'lend' else y - h / 2, x1, y + h * .32 if n == 'lend' else y + h / 2), (W, H)))
    if n == 'long':  # 接在剑身上的那头从没有慢慢变实，像从剑里长出来，不留一道边
        t = np.clip(np.arange(W) / (W * .46), 0, 1); t = t * t * (3 - 2 * t)
        for q in o: q[..., 3] = (q[..., 3] * t).astype(np.uint8)
    o = np.vstack(o); save(n, o)
    if n == 'long':  # 光刃跟着那一招的颜色：崩山红里透白、邪光斩紫白，别的用蓝白
        for k, col in (('longr', (255, 26, 58)), ('longp', (160, 52, 255))): c = o[..., :3].astype(np.float32); w = (c.min(2) / np.maximum(c.max(2), 1))[..., None] ** 1.5; q = o.copy(); q[..., :3] = (255 * w + np.array(col) * (1 - w)).round(); save(k, q)
def cells(n):
    k, S, bg, _ = CELL[n]; im = (solid if bg == 'g' else light)(rd(n)); al = im[..., 3]; g = groups(al, k, 1); B = []
    for a, b in g:
        ys = np.nonzero((al[:, a:b] > 24).any(1))[0]; cx, cy = (a + b) / 2, (ys[0] + ys[-1]) / 2
        if n == 'snap': w = im[:, a:b, :3].min(2) * (al[:, a:b] > 200) > 235; cx, cy = ((np.nonzero(w)[1].mean() + a, np.nonzero(w)[0].mean()) if w.sum() > 200 else (cx, cy))
        B.append((cx, cy, max(cx - a, b - cx, cy - ys[0], ys[-1] - cy)))
    r = max(v[2] for v in B) * 1.04; save(n, np.hstack([put(im, (x - r, y - r, x + r, y + r), (S, S)) for x, y, _ in B]))
for n in sys.argv[1:] or [*STRIP, *CELL]: (strip if n in STRIP else cells)(n)
