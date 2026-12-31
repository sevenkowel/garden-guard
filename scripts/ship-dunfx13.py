#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海传说 13 件老特效重画 + 11 件微调（2027-01-01，TAI-96）：python3 -W ignore scripts/ship-dunfx13.py [名字…]（全部约 40 秒）
原稿 art-inbox/2027-01-01-mobs/out/特效_<名字>_<甲|乙>.png、微_<名字>_<甲|乙>.png；用哪一版写在 PICK。出 public/sprites/dun/fxn_<名字>.webp，旧的 fx_<名字>.webp 不动，格子照旧图摆（fit），游戏里只换文件名（foe-pose.js 的 fxNew）。
格子排法和旧图一样（一排四格；裂缝两格：刚裂、凉了），直接换名字就能用；四格用同一个框裁，中心不跳。贴地的（GROUND）最低一行就是地面。
黑底的光按亮度转透明；中性白的刀光、旋转（slash、spin）由这里上色，出 slash2、rslash、spin、spin2、rspin 五张"""
import sys
from pathlib import Path
import numpy as np
import scipy.ndimage as nd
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
def side(c, k=10):  # 贴地的：左右和上边慢慢淡掉，底下那条地面线不动
    c = c.astype(float); h, w = c.shape[:2]; r = lambda L: np.clip((np.minimum(np.arange(L), L - 1 - np.arange(L)) + 0.5) / k, 0, 1); t = np.clip((np.arange(h) + 0.5) / k, 0, 1); c[..., 3] *= np.minimum(r(w)[None], t[:, None]); return c.astype(np.uint8)
BOLD = {'spin': (2.1, 5, 0.9), 'thrust': (3.6, 8, 1.0, (24, 104, 220)), 'bolt': (2.4, 7, 1.0), 'smash': (1.6, 6, 1.0, (22, 96, 214))}  # 太细的：加粗几像素、外面一圈光多宽、多浓、（可以不写）往什么颜色上染
def over(a, b):  # b 盖在 a 上面（预乘）
    p, q = a / 255, b / 255; al = q[..., 3:] + p[..., 3:] * (1 - q[..., 3:]); rgb = q[..., :3] * q[..., 3:] + p[..., :3] * p[..., 3:] * (1 - q[..., 3:]); return (np.concatenate([rgb / np.maximum(al, 1e-4), al], -1) * 255 + 0.5).clip(0, 255).astype(np.uint8)
def zoom(c, kx, ky):  # 绕着正中放大缩小
    h, w = c.shape[:2]; p = shrink(c.astype(float), 1) if kx == ky == 1 else np.array(Image.fromarray(c).resize((round(w * kx), round(h * ky)), Image.LANCZOS)); q = np.zeros_like(c); H, W = p.shape[:2]; x, y = (w - W) // 2, (h - H) // 2; q[max(0, y):min(h, y + H), max(0, x):min(w, x + W)] = p[max(0, -y):max(0, -y) + min(h, y + H) - max(0, y), max(0, -x):max(0, -x) + min(w, x + W) - max(0, x)]; return q
def bold(c, n, i):  # 加粗、加亮：几份大小差一点点的叠在一起，芯更白，外面垫一圈深色的光
    r, g, al, *hue = BOLD[n]; r = r * (1 if i in (1, 2) else 0.7); L = c.astype(float); lum = nd.gaussian_filter(nd.grey_dilation(L[..., 3], footprint=np.hypot(*np.ogrid[-4:5, -4:5]) <= r + 0.6), 0.7); idx = nd.distance_transform_edt(L[..., 3] < 24, return_distances=False, return_indices=True); rgb = L[..., :3][tuple(idx)]; k = np.clip((lum - 150) / 90, 0, 1)[..., None] * 0.55; rgb = rgb * (1 - k) + 255 * k; 
    if hue: q = np.clip((235 - lum) / 150, 0, 1)[..., None] * 0.75; rgb = rgb * (1 - q) + np.array(hue[0], float) * q
    body = np.concatenate([rgb, np.clip(lum * 1.25, 0, 255)[..., None]], -1); m = L[..., 3] > 60; base = L[..., :3][m].mean(0) if m.any() else np.array([120, 120, 120]); deep = np.array(hue[0], float) * 0.72 if hue else np.clip((base - base.min() * 0.75) * 0.8, 0, 255); glow = np.zeros_like(L); glow[..., :3] = deep; glow[..., 3] = np.clip(nd.gaussian_filter(lum, g) * 1.7, 0, 255) * al; o = over(glow, body); o = over(o, c) if n == 'smash' else o  # 重击里有石头，原来的盖回最上面，不然糊成白块
    if not hue: return o
    h, w = o.shape[:2]; e = np.clip((np.minimum(np.arange(w), w - 1 - np.arange(w)) + 0.5) / (w * 0.08), 0, 1); o = o.astype(float); o[..., 3] *= e[None]; return o.astype(np.uint8)
def tail(o, n):  # 最后一格几乎没有的：把第三格淡一半、散开一点垫在底下，看着是慢慢没的
    e = [float((c[..., 3].astype(float) ** 1.2).sum()) for c in o]
    if e[3] > e[2] * 0.42: return o
    p = o[2].astype(float); z = zoom(o[2], 1.05, 1.05 if n not in GROUND else 1.0); z = z.astype(float); z[..., 3] = np.clip(nd.gaussian_filter(z[..., 3], 1.2) * 0.5, 0, 255); t = o[3].astype(float); t[..., 3] = np.clip(t[..., 3] * 1.5, 0, 255); print(f'  最后一格只有第三格的 {e[3] / e[2] * 100:.0f}%，垫了一层'); return [*o[:3], over(z, t)]
def fit(cs, name, n):  # 摆成和旧图一模一样的格子：一格的宽高比、画的东西多大、摆在哪儿都照旧的，游戏里只换文件名，大小不用改一个数
    a = np.array(Image.open(OUT / f'fx_{name}.webp').convert('RGBA')); k = len(cs); cw = a.shape[1] / k; old = [a[:, round(cw * i):round(cw * (i + 1)), 3] for i in range(k)]; use = (0, 1) if k == 2 else (1, 2)
    def box(l, ch, c0):  # 主要两格合起来，量成「一格宽的几成」
        m = np.max([v[:, :min(q.shape[1] for q in l)] > 50 for v in l], 0); m = nd.binary_opening(m, iterations=1); y = np.where(m.sum(1) > 2)[0]; x = np.where(m.sum(0) > 2)[0]; return x[0] / c0, (x[-1] + 1) / c0, y[0] / c0, (y[-1] + 1) / c0
    A = box([old[i] for i in use], a.shape[0], cw); w1 = cs[0].shape[1]; B = box([cs[i][..., 3] for i in use], cs[0].shape[0], w1); g = lambda q: ((q[1] - q[0]), (q[3] - q[2])); (wa, ha), (wb, hb) = g(A), g(B); H = 150 if n == 'laser' else 200 if n == 'crack' else a.shape[0]; W = round(cw * H / a.shape[0]); kx = ky = ((wa * ha) / (wb * hb)) ** 0.5
    if n in ('laser', 'spin'): kx, ky = wa / wb, ha / hb  # 光柱、转圈：长和粗各照各的
    m1 = 0 if k == 2 else 1; A = box([old[m1]], a.shape[0], cw); B = box([cs[m1][..., 3]], cs[0].shape[0], w1)  # 摆在哪儿只看最亮的那一格
    o = []; cut = 0
    for c in cs:
        w, h = round(w1 * kx * W / w1), round(c.shape[0] * ky * W / w1); p = shrink(c, h / c.shape[0]) if abs(kx - ky) < 1e-6 else np.array(Image.fromarray(c).resize((w, h), Image.LANCZOS)); h, w = p.shape[:2]; x = round((A[0] + A[1]) / 2 * W - (B[0] + B[1]) / 2 * w); y = round((A[3] * W - B[3] * w * ky / kx) if n in GROUND else ((A[2] + A[3]) / 2 * W - (B[2] + B[3]) / 2 * w * ky / kx))
        if k == 4 and n in GROUND and n != 'bolt':  # 贴地的后两格，烟散得比格子还宽：绕着脚下缩到放得下，不许切出直边
            m = p[..., 3] > 110; xs = np.where(m.sum(0) > 2)[0]; ys = np.where(m.sum(1) > 2)[0]
            if len(xs):
                cx = (A[0] + A[1]) / 2 * W; l, r, t, b = x + xs[0], x + xs[-1] + 1, y + ys[0], y + ys[-1] + 1; cy = A[3] * W; lim = [(cx - 5) / max(cx - l, 1), (W - 5 - cx) / max(r - cx, 1), (cy - 5) / max(cy - t, 1)]; s = max(0.72, min(1, *lim))
                if s < 0.995: p = shrink(p.astype(float), s); x, y = round(cx - (cx - x) * s), round(cy - (cy - y) * s); h, w = p.shape[:2]; print(f'  第 {len(o) + 1} 格缩到 {s:.2f}')
        q = np.zeros((H, W, 4), np.uint8); X0, Y0, X1, Y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h); q[Y0:Y1, X0:X1] = p[Y0 - y:Y1 - y, X0 - x:X1 - x]; cut += (p[..., 3] > 60).sum() - (q[..., 3] > 60).sum(); o.append(side(q) if n in GROUND else q if n in SOLID else fade(q.astype(float), 12).astype(np.uint8))
    o = [side(c) if n in GROUND else c for c in tail(o, n)] if k == 4 else o; o = [bold(c, n, i) for i, c in enumerate(o)] if n in BOLD else o
    print(f'  {name} 放大 {kx:.2f}×{ky:.2f}，一格 {W}×{H}' + (f'，边上裁掉 {cut / sum((c[..., 3] > 60).sum() for c in cs) / kx / ky * (w1 / W) ** 2 * 100:.1f}%' if cut > 0 else '')); return o
def row(cs, n, name):
    m = np.max([c[..., 3] for c in cs], 0); h, w = m.shape; q = (lambda v: (np.where(v)[0].min(), np.where(v)[0].max() + 1)); T = 14 if n in SOLID else 70
    (y0, y1), (x0, x1) = q((m > T).sum(1) > (0 if n in SOLID else 5)), q((m > T).sum(0) > (0 if n in SOLID else 5)); p = 0 if n in SOLID else round((x1 - x0) * 0.03); x0, x1, y0, y1 = max(0, x0 - p), min(w, x1 + p), max(0, y0 - p), min(h, y1 + (min(p, 8) if n in GROUND else p))  # 按看得清的部分裁，零星火星不算；裁口再慢慢淡掉
    if n not in GROUND: r = max(h / 2 - y0, y1 - h / 2); y0, y1 = int(max(0, h / 2 - r)), int(min(h, h / 2 + r))  # 上下左右都绕着正中裁
    if n != 'laser': r = max(w / 2 - x0, x1 - w / 2); x0, x1 = int(max(0, w / 2 - r)), int(min(w, w / 2 + r))
    edge = [i + 1 for i, c in enumerate(cs) if max(c[0, :, 3].max() if n != 'bolt' else 0, c[-1, :, 3].max(), c[:, 0, 3].max(), c[:, -1, 3].max()) > 40]; s = min(1, HI[n] / (y1 - y0)); o = [shrink(fade(c[y0:y1, x0:x1]) if n not in SOLID else c[y0:y1, x0:x1], s) for c in cs]; o = fit(o, name, n); S = np.concatenate(o, 1); f = OUT / f'fxn_{name}.webp'; Image.fromarray(S).save(f, quality=86, alpha_quality=88, method=6); print(f'✓ fxn_{name} {S.shape[1]}×{S.shape[0]} {f.stat().st_size // 1024}KB' + (f'  ? 第 {edge} 格碰到边' if edge else ''))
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
