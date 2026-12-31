#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海传说 13 件老特效重画 + 11 件微调（2027-01-01，TAI-96）：python3 -W ignore scripts/ship-dunfx13.py [名字…]（全部约 40 秒）
原稿 art-inbox/2027-01-01-mobs/out/特效_<名字>_<甲|乙>.png、微_<名字>_<甲|乙>.png；用哪一版写在 PICK。出 public/sprites/dun/fxn_<名字>.webp，旧的 fx_<名字>.webp 不动，还没接进游戏。
格子排法和旧图一样（一排四格；裂缝两格：刚裂、凉了），直接换名字就能用；四格用同一个框裁，中心不跳。贴地的（GROUND）最低一行就是地面。
黑底的光按亮度转透明；中性白的刀光、旋转（slash、spin）由这里上色，出 slash2、rslash、spin、spin2、rspin 五张"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
R = Path(__file__).resolve().parent.parent; IN = R / 'art-inbox/2027-01-01-mobs/out'; OUT = R / 'public/sprites/dun'
PICK = {}  # 名字: 甲 / 乙，不写就是甲
HI = {'ball': 230, 'bolt': 300, 'burst': 330, 'burst2': 340, 'crack': 200, 'evil': 340, 'guard': 300, 'mhit': 230, 'palm': 260, 'smash': 300, 'thrust': 200, 'whirl': 200, 'laser': 230, 'slash': 300, 'spin': 220, 'moon': 260, 'quake': 300, 'fquake': 300, 'root': 300, 'sea': 300, 'missile': 300}  # 一格多高
GROUND = {'bolt', 'smash', 'quake', 'fquake', 'root', 'sea', 'missile'}; SOLID = {'quake', 'fquake', 'root', 'sea', 'missile'}
TINT = {'slash': {'slash2': ((150, 8, 14), (255, 64, 48)), 'rslash': ((120, 4, 34), (240, 40, 84))}, 'spin': {'spin': ((10, 60, 150), (70, 170, 255)), 'spin2': ((150, 8, 14), (255, 64, 48)), 'rspin': ((120, 4, 34), (240, 40, 84))}}  # 暗处、亮处；最亮的芯发白
def light(a):  # 黑底的光：亮度当透明度，颜色除回去
    m = a[..., :3].max(-1); al = np.clip((m - 10) / 215, 0, 1); al = al ** 0.9; c = a[..., :3] / np.maximum(m, 1)[..., None] * np.maximum(m, 40)[..., None]; return np.dstack([np.clip(c, 0, 255), al * 255])
def tint(a, lo, hi):
    v = np.clip((a[..., :3].mean(-1) - 10) / 235, 0, 1)[..., None]; lo, hi, wt = (np.array(q, float) for q in (lo, hi, (255, 250, 246))); c = np.where(v < 0.55, lo + (hi - lo) * v / 0.55, hi + (wt - hi) * (v - 0.55) / 0.45); return np.dstack([c, np.clip(v[..., 0] * 1.25, 0, 1) ** 0.9 * 255])
def shrink(b, s):
    p = b / 255; p = p.copy(); p[..., :3] *= p[..., 3:]; w, h = max(1, round(b.shape[1] * s)), max(1, round(b.shape[0] * s)); o = np.clip(np.stack([np.array(Image.fromarray(p[..., i].astype(np.float32)).resize((w, h), Image.LANCZOS)) for i in range(4)], -1), 0, 1); al = np.maximum(o[..., 3:], 1e-4); o[..., :3] = np.clip(o[..., :3] / al, 0, 1); return (o * 255 + 0.5).astype(np.uint8)
def grid(a, n):
    h, w = a.shape[:2]
    if n == 'crack': return [a[:h // 2], a[h // 2:]]
    if n == 'laser': return [a[h * i // 4:h * (i + 1) // 4] for i in range(4)]
    return [a[h * r // 2:h * (r + 1) // 2, w * c // 2:w * (c + 1) // 2] for r in (0, 1) for c in (0, 1)]
def row(cs, n, name):
    g = np.max([c[..., 3] for c in cs], 0) > 14; ys, xs = np.where(g); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; h, w = g.shape
    if n not in GROUND and n != 'laser': r = max(h / 2 - y0, y1 - h / 2); y0, y1 = int(max(0, h / 2 - r)), int(min(h, h / 2 + r))  # 上下左右都绕着正中裁
    if n != 'laser': r = max(w / 2 - x0, x1 - w / 2); x0, x1 = int(max(0, w / 2 - r)), int(min(w, w / 2 + r))
    edge = [i + 1 for i, c in enumerate(cs) if max(c[0, :, 3].max() if n != 'bolt' else 0, c[-1, :, 3].max(), c[:, 0, 3].max(), c[:, -1, 3].max()) > 40]; s = min(1, HI[n] / (y1 - y0)); o = [shrink(c[y0:y1, x0:x1], s) for c in cs]; S = np.concatenate(o, 1); f = OUT / f'fxn_{name}.webp'; Image.fromarray(S).save(f, quality=86, alpha_quality=88, method=6); print(f'✓ fxn_{name} {S.shape[1]}×{S.shape[0]} {f.stat().st_size // 1024}KB' + (f'  ? 第 {edge} 格碰到边' if edge else ''))
def one(n):
    v = PICK.get(n, '甲'); f = next((q for q in (IN / f'特效_{n}_{v}.png', IN / f'微_{n}_{v}.png') if q.exists()), None)
    if not f: return print('缺', n, v)
    a = np.array(Image.open(f).convert('RGBA')).astype(float)
    if n in TINT: [row([tint(c, *q) for c in grid(a, n)], n, k) for k, q in TINT[n].items()]; return
    if n in SOLID: a[..., 3] = np.clip((a[..., 3] - 12) / 235, 0, 1) * 255
    else: a = light(a)
    row(grid(a, n), n, n)
if __name__ == '__main__': [one(n) for n in sys.argv[1:] or HI]
