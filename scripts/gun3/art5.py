#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""枪手五处改动（12-31）的图：python3 -W ignore scripts/gun3/art5.py [名字…]，不写就全做；没到的跳过
原图放 art-inbox/2026-12-31-gun/out/，切好的直接放进 public/sprites/dun/"""
import os, sys
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); IN = R + '/art-inbox/2026-12-31-gun/out/'; OUT = R + '/public/sprites/dun/'
_a, sys.argv = sys.argv, ['x', 'none']; src = open(R + '/scripts/fx-dun.py', encoding='utf8').read().split("for k in sys.argv[1:] or ALL")[0]; F = {'__file__': R + '/scripts/fx-dun.py'}; exec(compile(src, 'fx-dun', 'exec'), F); sys.argv = _a
key, sm, L3 = F['key'], F['sm'], Image.LANCZOS
def put(n, a, q=90): im = a if isinstance(a, Image.Image) else Image.fromarray(np.asarray(a).clip(0, 255).astype(np.uint8), 'RGBA'); im.save(OUT + n + '.webp', quality=q, method=6, alpha_quality=95); print(n, im.size, os.path.getsize(OUT + n + '.webp') // 1024, 'KB')
def grid(a, nx, ny): H, W = a.shape[0] // ny, a.shape[1] // nx; return [a[y * H:(y + 1) * H, x * W:(x + 1) * W] for y in range(ny) for x in range(nx)]
def rgba(n): return np.asarray(Image.open(IN + n + '.png').convert('RGBA'))
def crisp(a, lo=150, hi=235): a = a.astype(float).copy(); a[..., 3] = np.clip((a[..., 3] - lo) / (hi - lo), 0, 1) * 255; return a  # 去掉透明底图外面那圈淡淡的光晕，缩小以后边才干净
def bb(a, t=60): ys, xs = np.where(a[..., 3] > t); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
def win(a, cx, cy, w, h):  # 以 (cx, cy) 为中心取一块，出了边补透明
    o = np.zeros((h, w, 4), float); x0, y0 = int(round(cx - w / 2)), int(round(cy - h / 2)); X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(a.shape[1], x0 + w), min(a.shape[0], y0 + h); o[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] = a[Y0:Y1, X0:X1]; return Image.fromarray(o.clip(0, 255).astype(np.uint8), 'RGBA')
def jet(n):  # 一条火舌（冰舌）的一生 8 格：尖头都对在右边正中间，画的时候尖头在哪儿就打到哪儿
    a = key(Image.open(IN + n + '.png').convert('RGB'), .05, .36, 175); L = []; w, h, W, H = 600, 144, 460, 110; tip = None
    for i, c in enumerate(grid(a, 2, 4)):
        x0, y0, x1, y1 = bb(c, 70)
        if i < 6: ys = np.where(c[:, x1 - 4, 3] > 40)[0]; tip = (x1, ys.mean() if len(ys) else (y0 + y1) / 2)
        else: tip = (tip[0] if i == 6 else tip[0], (y0 + y1) / 2)
        im = win(c, tip[0] - w / 2 + 12, tip[1], w, h).resize((W, H), L3); L.append(np.asarray(im)); print(n, i, 'tip', tip, 'h', y1 - y0)
    put('fx_' + n, np.concatenate(L, 1), 88)
def skull():  # 破防的骷髅四格：淡淡的 → 裂了一道 → 完整 → 盾炸开
    C = [(416, 256), (1120, 256), (406, 764), (1121, 740)]; a = crisp(rgba('skull')); put('ic_crk', np.concatenate([np.asarray(win(a, x, y, 524, 524).resize((108, 108), L3)) for x, y in C], 1), 92)
def heavy():  # 三档重弹，一档两格：弹头对在同一个地方，三档按同一个比例缩，大小差别是真的
    G = grid(crisp(rgba('heavy'), 40, 215), 2, 3); B = [bb(c) for c in G]; w = max(b[2] - b[0] for b in B) + 16; h = max(b[3] - b[1] for b in B) + 12; W = 300; k = W / w; L = []
    for c, b in zip(G, B): print('heavy', b); L.append(np.asarray(win(c, b[2] + 8 - w / 2, (b[1] + b[3]) / 2, w, h).resize((W, round(h * k)), L3)))
    put('fx_heavy', np.concatenate([np.concatenate(L[i:i + 2], 1) for i in (0, 2, 4)], 0), 90)
def brk(): G = grid(crisp(rgba('break'), 165, 240), 2, 2); n = min(G[0].shape[:2]); put('fx_break', np.concatenate([np.asarray(win(c, c.shape[1] / 2, c.shape[0] / 2, n, n).resize((240, 240), L3)) for c in G], 1), 88)
def shell():  # 三种机枪弹头，一行一个：弹尖对在右边
    G = grid(crisp(rgba('shell'), 20, 215), 1, 3); B = [bb(c) for c in G]; w = max(b[2] - b[0] for b in B) + 12; h = max(b[3] - b[1] for b in B) + 12; W = 200
    for b in B: print('shell', b)
    put('fx_shell', np.concatenate([np.asarray(win(c, b[2] + 6 - w / 2, (b[1] + b[3]) / 2, w, h).resize((W, round(h * W / w)), L3)) for c, b in zip(G, B)], 0), 92)
ALL = {'fjet': lambda: jet('fjet'), 'ijet': lambda: jet('ijet'), 'skull': skull, 'heavy': heavy, 'break': brk, 'shell': shell}
for k in sys.argv[1:] or ALL:
    if os.path.exists(IN + k + '.png'): ALL[k]()
    else: print('没到', k)
