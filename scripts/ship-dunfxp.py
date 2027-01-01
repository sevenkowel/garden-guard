#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海传说 5 样太淡太细的特效重画（2027-01-01，TAI-96）：python3 -W ignore scripts/ship-dunfxp.py [名字…]（约 10 秒）
原稿 art-inbox/2027-01-01-kat/补/out/<名字>_<版>.png（2×2 四格、透明底、形状是实的），用哪一版写在 PICK。出 public/sprites/dun/fxn_<名字>_v2.webp（iburst 是 fxn_iburst.webp）。
格子大小、画多大、摆在哪儿照老图 fx_<名字>（place），游戏里只换文件名（foe-pose.js 的 fxNew）；iburst（冰冻弹的爆光）没有老图，照 burst2。"""
import importlib.util, sys
from pathlib import Path
import numpy as np
import scipy.ndimage as nd
from PIL import Image
R = Path(__file__).resolve().parent.parent; IN = R / 'art-inbox/2027-01-01-kat/补/out'; OUT = R / 'public/sprites/dun'
q = importlib.util.spec_from_file_location('fx13', R / 'scripts/ship-dunfx13.py'); X = importlib.util.module_from_spec(q); q.loader.exec_module(X)
PICK = {'palm': 1, 'burst2': 2, 'iburst': 1, 'whirl': 2, 'guard': 2}; LIKE = {'iburst': 'burst2'}
def box(l):  # 几格合起来占的地方：左、右、上、下
    m = nd.binary_opening(np.max([v[..., 3] for v in l], 0) > 50); y = np.where(m.sum(1) > 2)[0]; x = np.where(m.sum(0) > 2)[0]; return x[0], x[-1] + 1, y[0], y[-1] + 1
def place(cs, old, n):  # 画得和老图一样大（看最亮的两格），放不下就缩到放得下，不许切边；最亮那格的正中对准老图的正中
    a = np.array(Image.open(OUT / f'fx_{old}.webp').convert('RGBA')); W = round(a.shape[1] / 4); H = a.shape[0]; o = [a[:, round(a.shape[1] / 4 * i):round(a.shape[1] / 4 * i) + W] for i in range(4)]
    A, B, U = box(o[1:3]), box(cs[1:3]), box(cs); M, N = box([o[1]]), box([cs[1]]); k0 = (((A[1] - A[0]) * (A[3] - A[2])) / ((B[1] - B[0]) * (B[3] - B[2]))) ** 0.5; k = min(k0, (W - 6) / (U[1] - U[0]), (H - 6) / (U[3] - U[2]))
    x = (M[0] + M[1]) / 2 - (N[0] + N[1]) / 2 * k; y = (M[2] + M[3]) / 2 - (N[2] + N[3]) / 2 * k; x = min(max(x, 3 - U[0] * k), W - 3 - U[1] * k); y = min(max(y, 3 - U[2] * k), H - 3 - U[3] * k); r = []
    for c in cs:
        p = X.shrink(c.astype(float), k); q = np.zeros((H, W, 4), np.uint8); h, w = p.shape[:2]; X0, Y0 = round(x), round(y); x0, y0, x1, y1 = max(0, X0), max(0, Y0), min(W, X0 + w), min(H, Y0 + h); q[y0:y1, x0:x1] = p[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0]; r.append(q)
    print(f'  {n} 按老图该缩到 {k0:.2f}，用 {k:.2f}'); return r
def one(n):
    a = np.array(Image.open(IN / f'{n}_{PICK[n]}.png').convert('RGBA').resize((1536, 1024), Image.LANCZOS)).astype(float); a[..., 3][a[..., 3] < 14] = 0
    cs = X.grid(a, n); edge = [i + 1 for i, c in enumerate(cs) if max(c[0, :, 3].max(), c[-1, :, 3].max(), c[:, 0, 3].max(), c[:, -1, 3].max()) > 60]
    if n == 'burst2': w = cs[1][..., :3].min(-1) > 225; d = nd.distance_transform_edt(w); k = (np.exp(-d / 26) * w * 0.85)[..., None]; cs[1] = cs[1].copy(); cs[1][..., :3] = cs[1][..., :3] * (1 - k) + np.array([255, 226, 120.]) * k  # 中间那团白太平，往外慢慢变成暖黄
    o = place([c.astype(np.uint8) for c in cs], LIKE.get(n, n), n); S = np.concatenate(o, 1); f = OUT / f"fxn_{n}{'' if n in LIKE else '_v2'}.webp"; Image.fromarray(S).save(f, quality=88, alpha_quality=92, method=6)
    print(f'✓ {f.name} {S.shape[1]}×{S.shape[0]} {f.stat().st_size // 1024}KB 每格实心 ' + ' '.join(f'{(c[..., 3] > 200).mean() * 100:.0f}%' for c in o) + (f'  ? 原稿第 {edge} 格碰到边' if edge else ''))
if __name__ == '__main__': [one(n) for n in sys.argv[1:] or PICK]
