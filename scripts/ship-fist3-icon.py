#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""格斗家的技能图标第二版：python3 scripts/ship-fist3-icon.py → public/sprites/dun/fist_icon2.webp（13 格，每格 168）
老的 12 格照旧，第 10、11 格换成烈焰焚步、极武霸皇踢，末尾加第 12 格地狱摇篮；金边圆框从老图标上取（12 格里都一样的那一圈就是框）。
原图 art-inbox/2026-12-29-fist3/icon/。老图 fist_icon.webp 是线上版本在用的，别删"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = ROOT + '/public/sprites/dun/'; S = 168
old = Image.open(D + 'fist_icon.webp').convert('RGBA'); A = np.asarray(old).astype(float); C = np.stack([A[:, k * S:(k + 1) * S] for k in range(12)])
sd = nd.gaussian_filter(C[..., :3].std(0).mean(-1), 1.2); y, x = np.mgrid[:S, :S]; r = np.hypot(x - 83.5, y - 83.5)
hole = nd.binary_opening((sd > 34) & (r < 66) | (r < 48), iterations=2); lb, _ = nd.label(hole); hole = nd.binary_fill_holes(lb == lb[84, 84])
hole = nd.binary_closing(hole, iterations=4); m = nd.gaussian_filter(nd.binary_dilation(hole).astype(float), .9)[..., None]
frame = np.median(C, 0)
def cell(n, z, dx=0, dy=0):  # z = 原图多大一块放进框里（几成），dx dy 往哪挪
    im = Image.open(ROOT + f'/art-inbox/2026-12-29-fist3/icon/ic_{n}.png').convert('RGB'); W = im.width; w = W * z; cx, cy = W * (.5 + dx), W * (.5 + dy)
    p = np.asarray(im.resize((S, S), Image.LANCZOS, box=(cx - w / 2, cy - w / 2, cx + w / 2, cy + w / 2))).astype(float)
    bg = np.array([10, 16, 62.]) * np.clip(1.15 - r / 90, .3, 1)[..., None]; p = np.maximum(p, bg)  # 底色和老图标一样是深蓝，不是死黑
    o = frame.copy(); o[..., :3] = p * m + frame[..., :3] * (1 - m); o[..., 3] = np.maximum(frame[..., 3], m[..., 0] * 255); return Image.fromarray(o.clip(0, 255).astype(np.uint8))
if 'wu' in sys.argv:  # 武神步单独一张 wu_icon.webp（一格），金圈用老图标第 8 格的：python3 scripts/ship-fist3-icon.py wu
    a = np.asarray(old.crop((8 * S, 0, 9 * S, S))).copy(); a[..., 3] = (a[..., 3] * np.clip((r - 63) / 2, 0, 1)).astype(np.uint8); q = Image.new('RGBA', (S, S)); q.paste(Image.open(ROOT + '/art-inbox/2026-12-30-wustep/icon.png').convert('RGBA').resize((136, 136), Image.LANCZOS), (16, 16))
    b = np.asarray(q).copy(); b[..., 3] = (b[..., 3] * np.clip((66 - r) / 2, 0, 1)).astype(np.uint8); q = Image.fromarray(b); q.alpha_composite(Image.fromarray(a)); q.save(D + 'wu_icon.webp', quality=90, method=6); print('wu_icon', q.size); sys.exit()
out = Image.new('RGBA', (S * 13, S)); out.paste(old, (0, 0)); out.paste(cell('burn', .84, 0, -.03), (S * 10, 0)); out.paste(cell('king', .84, .01, -.03), (S * 11, 0)); out.paste(cell('cradle', .9, .01, -.01), (S * 12, 0))
out.save(D + 'fist_icon2.webp', quality=90, method=6); print(out.size, os.path.getsize(D + 'fist_icon2.webp') // 1024, 'KB')
