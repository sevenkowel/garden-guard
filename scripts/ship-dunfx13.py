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
PICK = dict(missile='乙', root='乙', quake='乙', spin='乙', smash='乙', thrust='乙', whirl='乙', evil='乙', crack='丙')  # 名字: 甲 / 乙，不写就是甲
HI = {'ball': 230, 'bolt': 300, 'burst': 330, 'burst2': 340, 'crack': 200, 'evil': 340, 'guard': 300, 'mhit': 230, 'palm': 260, 'smash': 300, 'thrust': 200, 'whirl': 200, 'laser': 120, 'slash': 300, 'spin': 220, 'moon': 260, 'quake': 300, 'fquake': 300, 'root': 300, 'sea': 300, 'missile': 300}  # 一格多高
GROUND = {'bolt', 'smash', 'quake', 'fquake', 'root', 'sea', 'missile'}; SOLID = {'crack', 'quake', 'fquake', 'root', 'sea', 'missile'}
TINT = {'slash': {'slash2': ((150, 8, 14), (255, 64, 48)), 'rslash': ((150, 6, 24), (226, 26, 48), (255, 206, 200))}, 'spin': {'spin': ((10, 60, 150), (70, 170, 255)), 'spin2': ((150, 8, 14), (255, 64, 48)), 'rspin': ((150, 6, 24), (226, 26, 48), (255, 206, 200))}}  # 暗处、亮处；最亮的芯发白
def light(a):  # 黑底的光：亮度当透明度，颜色除回去
    m = a[..., :3].max(-1); al = np.clip((m - 10) / 215, 0, 1); al = al ** 0.78; c = a[..., :3] / np.maximum(m, 1)[..., None] * 255;  # 颜色提到最亮、只靠透明度变淡，普通叠上去才不会发灰
    return np.dstack([np.clip(c, 0, 255), al * 255])
def rim(a):  # 透明底的：火苗外面那圈灰白的雾，颜色换成里面实的那块的，再淡一点，免得像白边
    from scipy import ndimage as nd
    al = np.clip((a[..., 3] - 12) / 235, 0, 1); k = nd.binary_erosion(al > 0.9, iterations=7); k |= nd.binary_erosion(al > 0.9, iterations=2) & ~nd.binary_dilation(k, iterations=12); i = nd.distance_transform_edt(~k, return_distances=False, return_indices=True); c = a[..., :3][i[0], i[1]]; c = np.dstack([nd.gaussian_filter(c[..., j], 3) for j in range(3)]); t = np.clip((0.96 - al) / 0.2, 0, 1)[..., None]
    return np.dstack([a[..., :3] * (1 - t) + c * t, al ** 1.7 * 255])
def haze(a):  # 画的时候外面带了一层灰白的雾：从外往里灌，只灌灰白、半透明的，碰到有颜色的、有黑边的就停
    from scipy import ndimage as nd
    al = a[..., 3] / 255; mx = a[..., :3].max(-1); s = (mx - a[..., :3].min(-1)) / np.maximum(mx, 1); p = ((s < 0.2) & (mx > 120)) | (al < 0.6) | ((s < 0.47) & (mx > 190) & (al < 0.968))
    L, c = nd.label(p); e = np.unique(np.concatenate([L[0], L[-1], L[:, 0], L[:, -1]])); z = nd.sum(p, L, range(c + 1)); m = nd.mean(np.where(mx > 0, mx, 255), L, range(c + 1)); q = nd.mean(al, L, range(c + 1)); out = np.isin(L, [i for i in range(1, c + 1) if i in e or (z[i] > 60 and q[i] < 0.97 and m[i] < 246)])
    k = ~out; L, c = nd.label(k); z = nd.sum(k, L, range(1, c + 1)); k = np.isin(L, [i + 1 for i, v in enumerate(z) if v > 40]); f = nd.binary_fill_holes(nd.binary_closing(k, iterations=5)) & ~k; L, c = nd.label(f); z = nd.sum(f, L, range(1, c + 1)); g = nd.mean(mx, L, range(1, c + 1)); k |= np.isin(L, [i + 1 for i, v in enumerate(z) if v < 500 and g[i] < 215]); i = nd.binary_erosion(k, iterations=3); d, ix = nd.distance_transform_edt(~i, return_indices=True); c = a[..., :3][ix[0], ix[1]]; c = np.dstack([nd.gaussian_filter(c[..., j], 1.2) for j in range(3)]); t = (k & ~i)[..., None] * np.clip((0.55 - s) / 0.3, 0, 1)[..., None] * (mx > 110)[..., None]
    return np.dstack([np.where(k[..., None], a[..., :3] * (1 - t) + c * t, c), np.clip(nd.gaussian_filter(k.astype(float), 1.1) * 1.6 - 0.45, 0, 1) * 255])
def stone(a, o, n):  # 飞起来的石头是实的，不能跟着光一起变透明：按灰色认出来，填满、去掉碎点
    from scipy import ndimage as nd
    r, b = a[..., 0], a[..., 2]; m = a[..., :3].max(-1); k = (m > 48) & (np.abs(b - r) < 26) & (m < 190)
    k = nd.binary_opening(nd.binary_closing(k, iterations=3), iterations=2); L, c = nd.label(k)
    if c: z = nd.sum(k, L, range(1, c + 1)); k = np.isin(L, [i + 1 for i, v in enumerate(z) if v > 150])
    k = nd.gaussian_filter(k.astype(float), 1.1)[..., None]; o[..., :3] = o[..., :3] * (1 - k) + np.clip(a[..., :3] * 1.15, 0, 255) * k; o[..., 3] = np.maximum(o[..., 3], k[..., 0] * 255); return o
def tint(a, lo, hi, wt=(255, 250, 246)):
    v = np.clip((a[..., :3].mean(-1) - 10) / 235, 0, 1)[..., None]; lo, hi, wt = (np.array(q, float) for q in (lo, hi, wt)); c = np.where(v < 0.55, lo + (hi - lo) * v / 0.55, hi + (wt - hi) * (v - 0.55) / 0.45); return np.dstack([c, np.clip(v[..., 0] * 1.25, 0, 1) ** 0.9 * 255])
def shrink(b, s):
    p = b / 255; p = p.copy(); p[..., :3] *= p[..., 3:]; w, h = max(1, round(b.shape[1] * s)), max(1, round(b.shape[0] * s)); o = np.clip(np.stack([np.array(Image.fromarray(p[..., i].astype(np.float32)).resize((w, h), Image.LANCZOS)) for i in range(4)], -1), 0, 1); al = np.maximum(o[..., 3:], 1e-4); o[..., :3] = np.clip(o[..., :3] / al, 0, 1); return (o * 255 + 0.5).astype(np.uint8)
def grid(a, n):
    h, w = a.shape[:2]
    if n == 'crack': return [a[:h // 2], a[h // 2:]]
    if n == 'laser': return [a[h * i // 4:h * (i + 1) // 4] for i in range(4)]
    return [a[h * r // 2:h * (r + 1) // 2, w * c // 2:w * (c + 1) // 2] for r in (0, 1) for c in (0, 1)]
def fade(c, k=14):  # 四条边 14 像素里慢慢淡掉
    c = c.copy(); h, w = c.shape[:2]; r = lambda L: np.clip(np.minimum(np.arange(L) + 0.5, L - np.arange(L) - 0.5) / k, 0, 1); c[..., 3] *= np.minimum(r(h)[:, None], r(w)[None]); return c
def row(cs, n, name):
    m = np.max([c[..., 3] for c in cs], 0); h, w = m.shape; q = (lambda v: (np.where(v)[0].min(), np.where(v)[0].max() + 1)); T = 14 if n in SOLID else 70
    (y0, y1), (x0, x1) = q((m > T).sum(1) > (0 if n in SOLID else 5)), q((m > T).sum(0) > (0 if n in SOLID else 5)); p = 0 if n in SOLID else round((x1 - x0) * 0.03); x0, x1, y0, y1 = max(0, x0 - p), min(w, x1 + p), max(0, y0 - p), min(h, y1 + (min(p, 8) if n in GROUND else p))  # 按看得清的部分裁，零星火星不算；裁口再慢慢淡掉
    if n not in GROUND: r = max(h / 2 - y0, y1 - h / 2); y0, y1 = int(max(0, h / 2 - r)), int(min(h, h / 2 + r))  # 上下左右都绕着正中裁
    if n != 'laser': r = max(w / 2 - x0, x1 - w / 2); x0, x1 = int(max(0, w / 2 - r)), int(min(w, w / 2 + r))
    edge = [i + 1 for i, c in enumerate(cs) if max(c[0, :, 3].max() if n != 'bolt' else 0, c[-1, :, 3].max(), c[:, 0, 3].max(), c[:, -1, 3].max()) > 40]; s = min(1, HI[n] / (y1 - y0)); o = [shrink(fade(c[y0:y1, x0:x1]) if n not in SOLID else c[y0:y1, x0:x1], s) for c in cs]; S = np.concatenate(o, 1); f = OUT / f'fxn_{name}.webp'; Image.fromarray(S).save(f, quality=86, alpha_quality=88, method=6); print(f'✓ fxn_{name} {S.shape[1]}×{S.shape[0]} {f.stat().st_size // 1024}KB' + (f'  ? 第 {edge} 格碰到边' if edge else ''))
def one(n):
    v = PICK.get(n, '甲'); f = next((q for q in (IN / f'特效_{n}_{v}.png', IN / f'微_{n}_{v}.png') if q.exists()), None)
    if not f: return print('缺', n, v)
    a = np.array(Image.open(f).convert('RGBA')).astype(float)
    if n in TINT: [row([tint(c, *q) for c in grid(a, n)], n, k) for k, q in TINT[n].items()]; return
    if (n, v) == ('missile', '乙'): a = haze(a)
    elif n in SOLID: a = rim(a)
    else: b = light(a); a = stone(a, b, n) if n == 'smash' else b
    row(grid(a, n), n, n)
if __name__ == '__main__': [one(n) for n in sys.argv[1:] or HI]
