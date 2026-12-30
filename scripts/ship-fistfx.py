#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""格斗家 12-30 重画的两样，ship-fist3.py 切不了的：python3 -W ignore scripts/ship-fistfx.py [ring|petal|band]
ring  旋风腿的火环：把一条火带（x_strip.png，头在右、尾巴在左）绕着人卷成一圈，火头转到 16 个角度各出一张；后半圈、前半圈分开存（fx_k_x_ringb / fx_k_x_ringf），人站在中间
petal 武神步的花瓣：12 片真花瓣排成一行 fx_k_x_petal.webp
band  闪电连环踢的蓝光带：拿原来那张 fx_q_band，把两头往中间收尖，条纹和颜色不变 → fx_k_q_band.webp"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = ROOT + '/art-inbox/2026-12-30-fistpose/'; OUT = ROOT + '/public/sprites/dun/'; do = sys.argv[1:] or ['ring', 'petal', 'band']
def save(o, n): f = OUT + n + '.webp'; Image.fromarray(o.clip(0, 255).astype(np.uint8)).save(f, quality=86, method=6, alpha_quality=90); print(n, o.shape[1], o.shape[0], os.path.getsize(f) // 1024, 'KB')
if 'ring' in do:
    im = Image.open(SRC + 'x_strip.png').convert('RGBA'); b = Image.new('RGBA', im.size, (0, 0, 0, 255)); b.alpha_composite(im); g = np.asarray(b.convert('RGB')).astype(float)
    base = [(0, 300), (325, 607), (640, 922)]  # 三条火各自的 [上边, 贴地的那条线]
    ROWS = []
    for t, y in base: q = np.zeros((300, 1536, 3)); a = g[max(0, y + 12 - 300):y + 12]; q[300 - len(a):] = a; ROWS.append(q)
    N, CW, CH = 16, 320, 170; cx, cy, rx, ry, HB = 160, 112, 118, 34, 78  # 一格多大；圈心、横竖半径、火多高
    X, Y = np.meshgrid(np.arange(CW) - cx + .5, np.arange(CH) - cy + .5); B = np.zeros((CH * 2, CW * 8, 4)); F = B.copy()
    # 火的颜色只跟多亮有关：量出「多亮 → 什么颜色」，边上按亮度变暗（白→黄→橙→红→没了），不会剩一块发白的断口
    G = np.concatenate([r.reshape(-1, 3) for r in ROWS]); L = G.sum(1) / 3; bins = np.clip(L, 0, 255).astype(int); cnt = np.bincount(bins, minlength=256); LUT = np.stack([np.bincount(bins, G[:, j], 256) / np.maximum(cnt, 1) for j in range(3)], 1); ok = cnt > 20; LUT = np.stack([nd.gaussian_filter1d(np.interp(np.arange(256), np.flatnonzero(ok), LUT[ok, j]), 4, mode='nearest') for j in range(3)], 1)
    SS = 3; XX, YY = np.meshgrid((np.arange(CW * SS) + .5) / SS - cx, (np.arange(CH * SS) + .5) / SS - cy)  # 放大三倍算，再缩回来，边是顺的
    def side(front, head, row):  # 半径随火苗忽大忽小，两头才不会像剪齐的
        lum = nd.gaussian_filter(row.sum(-1) / 3, 1.2); v = np.full(XX.shape, .3); R = np.ones(XX.shape); th = np.zeros(XX.shape)
        for _ in range(26):
            c = np.clip(XX / (rx * R), -1, 1); s = np.sqrt(1 - c * c) * (1 if front else -1); th = np.degrees(np.arctan2(s, c)); q = np.radians((head - th) % 360); v = v * .7 + .3 * np.clip((ry * R * s - YY) / HB, -.2, 1.3); R = R * .7 + .3 * (1 + .1 * np.clip(v, 0, 1) + .035 * np.sin(5 * q + 5 * v) + .02 * np.sin(11 * q - 7 * v))
        e = np.abs(XX / (rx * R)); back = (head - th) % 360; u = 1500 - back / 345 * 1460; w = 300 - 12 - v * 262
        o = nd.map_coordinates(lum, [w, u], order=1, mode='constant'); o[(e >= 1) | (back > 345)] = 0; lick = .75 + .25 * np.sin(v * 17 + np.radians(head) * 3); o *= np.clip((1 - e) * 9 * lick, 0, 1) ** .8 * np.clip((v + .1) * 14, 0, 1)
        return nd.gaussian_filter(o, 1.5).reshape(CH, SS, CW, SS).mean((1, 3))
    for i in range(N):
        for front, S in ((0, B), (1, F)):
            m = side(front, 360 * i / N, ROWS[i % 3]); mb = m if not front else mb; m = m * np.clip(1 - (mb - m) / 50, 0, 1) if front else m  # 前半圈的暗火不盖在后半圈的亮火上，不然发粉
            a = np.clip((m - 5) / 105, 0, 1) ** .85; k = np.clip(m, 0, 255); j = k.astype(int); j1 = np.minimum(j + 1, 255); g = LUT[j] + (LUT[j1] - LUT[j]) * (k - j)[..., None]; c = np.clip(g / np.maximum(a[..., None], .12), 0, 255); c = np.where(a[..., None] > .97, g, np.minimum(c, np.maximum(g, [255, 200, 90]))); y, x = i // 8 * CH, i % 8 * CW; S[y:y + CH, x:x + CW] = np.dstack([c, a * 255])
    save(B, 'fx_k_x_ringb'); save(F, 'fx_k_x_ringf')
if 'petal' in do:
    a = np.asarray(Image.open(SRC + 'x_petal.png').convert('RGBA')).astype(float); lb, n = nd.label(a[..., 3] > 200); sl = nd.find_objects(lb); big = sorted([i for i in range(n) if (lb[sl[i]] == i + 1).sum() > 4000], key=lambda i: (sl[i][0].start // 330, sl[i][1].start)); print(len(big), '片'); S = 84; o = Image.new('RGBA', (S * len(big), S))
    for k, i in enumerate(big):
        y, x = sl[i]; y = slice(max(0, y.start - 3), y.stop + 3); x = slice(max(0, x.start - 3), x.stop + 3); q = a[y, x].copy(); m = nd.binary_dilation(lb[y, x] == i + 1, iterations=1); q[..., 3] *= m; al = q[..., 3:] / 255; p = np.dstack([q[..., :3] * al, q[..., 3]]); z = 78 / max(p.shape[:2]); w, h = max(1, round(p.shape[1] * z)), max(1, round(p.shape[0] * z)); r = np.dstack([np.asarray(Image.fromarray(p[..., j].astype(np.float32)).resize((w, h), Image.LANCZOS)) for j in range(4)]); A = np.clip(r[..., 3:], 0, 255); c = np.where(A > 1, r[..., :3] / np.maximum(A / 255, .01), 0)
        o.paste(Image.fromarray(np.dstack([c, A]).clip(0, 255).astype(np.uint8)), (k * S + (S - w) // 2, (S - h) // 2))
    save(np.asarray(o), 'fx_k_x_petal')
if 'band' in do:
    a = np.asarray(Image.open(OUT + 'fx_q_band.webp').convert('RGBA')).astype(float); H, W = a.shape[:2]; CW = W // 4; cy = H * .5283; o = np.zeros_like(a); y = np.arange(H) + .5
    for i in range(4):
        q = a[:, i * CW:(i + 1) * CW]; q = np.dstack([q[..., :3] * q[..., 3:] / 255, q[..., 3]]); on = np.flatnonzero(q[..., 3].max(0) > 30); x0, x1 = on[0], on[-1]
        for x in range(CW):
            u = (x - x0) / (x1 - x0); r = np.clip((1 - u) / .4, 0, 1); l = np.clip(u / .3, 0, 1); k = max(.03, np.sin(r * np.pi / 2) ** .9 * np.sin(l * np.pi / 2) ** .7); f = np.clip((1 - u) / .16, 0, 1) ** .8 * np.clip(u / .12, 0, 1)  # 右头细到一个尖、慢慢淡，不留一条齐的亮边
            c = np.stack([np.interp(cy + (y - cy) / k, y, q[:, x, j], left=0, right=0) for j in range(4)], 1) * f; o[:, i * CW + x] = c
    A = o[..., 3:]; save(np.dstack([np.where(A > 0, o[..., :3] * 255 / np.maximum(A, 1), 0), A]), 'fx_k_q_band')
