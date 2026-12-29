#!/usr/bin/env python3
# 剑客「怒气爆发」的图（12-29，约 5 秒）：python3 -W ignore scripts/ship-nu.py [shards burst ring swirl crack icon]
#   从 art-inbox/2026-12-29-nuqi/<名字>.png 切成 public/sprites/dun/fx_nu_*.webp 和图标 sword_icon2.webp。绿底抠绿、黑底按亮度转透明，几格排成一行
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = R + '/art-inbox/2026-12-29-nuqi/'; O = R + '/public/sprites/dun/'
def light(im, tone=1):  # 黑底的光
    g = np.asarray(im.convert('RGB')).astype(float); m = g.max(-1); a = np.clip((m - 10) / 225, 0, 1); c = np.clip(g / np.maximum(m[..., None] / 255, .06), 0, 255); c = c * (1 - a[..., None] ** 2) + g * a[..., None] ** 2; return np.dstack([c * tone, a ** .8 * 255]).clip(0, 255).astype(np.uint8)
def green(im):
    g = np.asarray(im.convert('RGB')).astype(float); bg = np.median(g[:12].reshape(-1, 3), 0); k = g[..., 1] - np.maximum(g[..., 0], g[..., 2]); K = max(40, bg[1] - max(bg[0], bg[2])); a = np.clip(1.06 - k / (K * .82), 0, 1); a[a < .05] = 0; c = g.copy(); c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]) * .9); return np.dstack([c, a * 255]).clip(0, 255).astype(np.uint8)
def cells(a, nx, ny): H, W = a.shape[0] / ny, a.shape[1] / nx; return [a[round(H * y):round(H * y) + int(H), round(W * x):round(W * x) + int(W)] for y in range(ny) for x in range(nx)]
def tone(a, s=.92, v=.94):  # 颜色收一点，不刺眼
    c = a[..., :3].astype(float); y = c.mean(-1, keepdims=True); a = a.copy(); a[..., :3] = ((y + (c - y) * s) * v).clip(0, 255); return a
def even(a):  # 第四格太淡，提亮到看得见
    H, W = a.shape[0] // 2, a.shape[1] // 2; q = a[H:, W:]; q[..., 3] = (q[..., 3] * 2.6).clip(0, 235); q[..., :3] = (q[..., :3] * 1.15).clip(0, 255); return a
def row(n, L, w, h, q=80): o = Image.new('RGBA', (w * len(L), h)); [o.paste(Image.fromarray(tone(c)).resize((w, h), Image.LANCZOS), (i * w, 0)) for i, c in enumerate(L)]; o.save(O + n + '.webp', quality=q, method=6); print(n, o.size, os.path.getsize(O + n + '.webp') // 1024, 'KB')
def main_blob(a):  # 只留最大的一块（单片碎片），居中放进 1:2 的框
    l, n = nd.label(a[..., 3] > 40); k = 1 + np.argmax(nd.sum(np.ones_like(l), l, range(1, n + 1))); ys, xs = np.where(l == k); b = a.copy(); b[nd.binary_dilation(l == k, iterations=2) == 0] = 0; b = b[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = b.shape[:2]; H = int(max(h, w * 1.6) * 1.04); W = int(H * .64); q = np.zeros((H, W, 4), np.uint8); q[(H - h) // 2:(H - h) // 2 + h, (W - w) // 2:(W - w) // 2 + w] = b; return q
def center(a, th=30):  # 光圈：按外沿的正中对齐，裁成方的
    ys, xs = np.where(a[..., 3] > th); y, x = (np.percentile(ys, .3) + np.percentile(ys, 99.7)) / 2, (np.percentile(xs, .3) + np.percentile(xs, 99.7)) / 2; r = int(max(np.percentile(xs, 99.7) - x, np.percentile(ys, 99.7) - y) * 1.05); p = np.pad(a, ((r, r), (r, r), (0, 0))); y, x = int(y) + r, int(x) + r; return p[y - r:y + r, x - r:x + r]
J = {
    'shards': lambda im: row('fx_nu_shards', [main_blob(c) for c in cells(green(im), 4, 2)], 110, 172),
    'burst': lambda im: row('fx_nu_burst', cells(green(im), 3, 2), 512, 512), 'ring': lambda im: row('fx_nu_ring', [center(c) for c in cells(even(light(im)), 2, 2)], 512, 512),
    'swirl': lambda im: row('fx_nu_swirl', [center(c) for c in cells(light(im), 2, 2)], 420, 420), 'crack': lambda im: row('fx_nu_crack', [center(green(im), 60)], 512, 512), 'icon': lambda im: row('sword_icon2', [center(green(im), 60)], 168, 168, 88) }
for n in sys.argv[1:] or J:
    if os.path.exists(S + n + '.png'): J[n](Image.open(S + n + '.png'))
    else: print('还没到', n)
