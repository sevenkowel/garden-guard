#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""格斗家「闪电连环踢」切图：python3 -W ignore scripts/ship-flashkick.py [名字…]
原图 art-inbox/2026-12-29-flashkick/，切到 public/sprites/dun/，尺寸表写进 public/js/dun/flash-view.js 的 ART4：[几格, 一格裁剩几成宽, 对齐点 x, y]
黑底的光按亮度转透明；分格不匀的写进 ROW（每格的上边、下边、中线）"""
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = os.environ.get('SRC') or ROOT + '/art-inbox/2026-12-29-flashkick/'; OUT = ROOT + '/public/sprites/dun/'
# 名字: (列, 行, 切出来一格多宽, 对齐点 x, y)
L = {'band': (1, 4, 900, .5, .5), 'boom': (3, 2, 460, .5, .5), 'spear': (2, 2, 420, .12, .5), 'start': (2, 2, 460, .5, .8)}
ROW = {'band': [(0, 265, 140), (265, 510, 388), (510, 735, 621), (735, 941, 824)]}
def light(im):
    g = np.asarray(im.convert('RGB')).astype(float); a = np.clip((g.max(-1) - 9) / 236, 0, 1); c = np.clip(g / np.maximum(g.max(-1, keepdims=True) / 255, .06), 0, 255)
    c = c * (1 - a[..., None] ** 2) + g * a[..., None] ** 2; return np.dstack([c, np.clip(a ** .8, 0, 1) * 255]).clip(0, 255).astype(np.uint8)
T = ROOT + '/public/js/dun/flash-view.js'; V = open(T).read(); J = json.loads(re.search(r'ART4 = (\{.*?\});', V)[1])
for n in sys.argv[1:] or [*L, 'icon']:
    if not os.path.exists(SRC + n + '.png'): print('还没到', n); continue
    im = Image.open(SRC + n + '.png')
    if n == 'icon':  # 套上别的技能一样的金圈，单独一张 flash_icon.webp（一格）
        S = Image.open(OUT + 'fist_icon.webp').convert('RGBA'); s = S.height; ring = S.crop((8 * s, 0, 9 * s, s)); yy, xx = np.mgrid[:s, :s]; r = np.hypot(xx - s / 2 + .5, yy - s / 2 + .5)
        a = np.asarray(ring).copy(); a[..., 3] = (a[..., 3] * np.clip((r - 63) / 2, 0, 1)).astype(np.uint8); d = im.convert('RGBA').resize((136, 136), Image.LANCZOS); q = Image.new('RGBA', (s, s)); q.paste(d, ((s - 136) // 2,) * 2); b = np.asarray(q).copy(); b[..., 3] = (b[..., 3] * np.clip((66 - r) / 2, 0, 1)).astype(np.uint8)
        q = Image.fromarray(b); q.alpha_composite(Image.fromarray(a)); q.save(OUT + 'flash_icon.webp', quality=90, method=6); print('icon', q.size); continue
    nx, ny, w, ax, ay = L[n]; W, H = im.width / nx, im.height / ny; a = light(im); C = [a[round(H * (i // nx)):round(H * (i // nx)) + int(H), round(W * (i % nx)):round(W * (i % nx)) + int(W)] for i in range(nx * ny)]
    if n in ROW:
        hh = max(max(c - t, b - c) for t, b, c in ROW[n]); C = []
        for t, b, c in ROW[n]: q = np.zeros((hh * 2, a.shape[1], 4), np.uint8); q[hh - (c - t):hh + (b - c)] = a[t:b]; C.append(q)
        H = hh * 2; ay = .5
    al = np.max([c[..., 3] for c in C], 0); ys, xs = np.where(al > 14); p = 4; x0, x1, y0, y1 = max(0, xs.min() - p), min(al.shape[1], xs.max() + p), max(0, ys.min() - p), min(al.shape[0], ys.max() + p); s = w / W; cw, ch = round((x1 - x0) * s), round((y1 - y0) * s)
    if cw * len(C) > 4090: cw, ch = 4090 // len(C), round(ch * (4090 // len(C)) / cw)
    o = Image.new('RGBA', (cw * len(C), ch))
    for i, c in enumerate(C): o.paste(Image.fromarray(c[y0:y1, x0:x1]).resize((cw, ch), Image.LANCZOS), (i * cw, 0))
    o.save(OUT + f'fx_q_{n}.webp', quality=86, method=6, alpha_quality=90); J[n] = [len(C), round((x1 - x0) / W, 4), round((ax - x0 / W), 4), round((ay * H - y0) / (y1 - y0), 4)]; print(n, o.size, os.path.getsize(OUT + f'fx_q_{n}.webp') // 1024, 'KB', J[n])
open(T, 'w').write(re.sub(r'ART4 = \{.*?\};', lambda _: 'ART4 = ' + json.dumps(J) + ';', V, count=1))
