#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""剑客的刀光（12-27 第三版，照着《地下城与勇士》的动图一格一格看着做的）：python3 -W ignore scripts/fx-dun.py [名字…]，不写就全做
要点：软的光、没有黑边；里面是一丝一丝顺着刀走的拖痕；外圈透、中间亮；四格 = 扫出来 → 最亮 → 从尾巴开始散 → 只剩几丝
每张横着四格，直接写进 public/sprites/dun/fx_*.webp"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
OUT = os.environ.get('FX_OUT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/public/sprites/dun/'
sm = lambda x, a, b: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))
def noise(rs, h, w, sy, sx):  # 平滑的随机纹理，0～1
    n = nd.gaussian_filter(rs.random((h, w)), (sy, sx), mode='wrap'); return (n - n.min()) / (n.max() - n.min())
def look(n, u, v): h, w = n.shape; return nd.map_coordinates(n, [np.mod(v, 1) * (h - 1), np.mod(u, 1) * (w - 1)], order=1, mode='wrap')
def ramp(I, cols):  # 亮度 → 颜色：暗处深色、中间本色、最亮发白
    k = np.linspace(0, 1, len(cols)); c = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in cols], float); return np.stack([np.interp(I, k, c[:, i]) for i in range(3)], -1)
def cell(I, cols, a=1.0):  # 亮度图 → 带透明的一格
    I = np.clip(I, 0, 1.25); return np.dstack([ramp(np.clip(I, 0, 1) ** 1.25, cols), np.clip(I * 1.9 * a, 0, 1) ** .85 * 255]).clip(0, 255).astype(np.uint8)
def over(b, t):  # 把一层盖在另一层上
    ba, ta = b[..., 3:] / 255., t[..., 3:] / 255.; a = ta + ba * (1 - ta); return np.dstack([(t[..., :3] * ta + b[..., :3] * ba * (1 - ta)) / np.maximum(a, 1e-4), a * 255]).clip(0, 255).astype(np.uint8)
def grid(w, h): return np.meshgrid((np.arange(w) + .5) / h * 2 - w / h, (np.arange(h) + .5) / h * 2 - 1)
def save(name, cells, q=86): im = Image.fromarray(np.concatenate(cells, 1), 'RGBA'); im.save(OUT + f'fx_{name}.webp', quality=q, method=6, alpha_quality=90); print(name, im.size, os.path.getsize(OUT + f'fx_{name}.webp') // 1024, 'KB')
# 一道弯刀光：a0→a1 刀从哪扫到哪（度，0 朝右、90 朝下），T 最厚处占半径几成，fr 第几格
def arc(X, Y, cols, seed, a0, a1, T=.5, fr=1, R=.9, sq=1., tilt=0, peak=.62, wisp=1.):
    rs = np.random.RandomState(seed); t = np.radians(tilt); x = X * np.cos(t) + Y * np.sin(t); y = (-X * np.sin(t) + Y * np.cos(t)) / sq; r = np.hypot(x, y); th = np.degrees(np.arctan2(y, x)); s = np.sign(a1 - a0); u = np.mod((th - a0) * s, 360) / abs(a1 - a0)  # u 0 尾 → 1 刀头
    head = [.66, 1., 1.02, 1.04][fr]; tail = [0, 0, .12, .3][fr]; uu = (u - tail) / max(head - tail, .01); on = (u < head) & (u > tail); uu = np.clip(uu, 0, 1)
    prof = np.where(uu < peak, sm(uu, 0, peak) ** .8, np.clip(1 - ((uu - peak) / (1 - peak)) ** 2.4, 0, 1)) * T * [.85, 1, .9, .7][fr]
    n1 = noise(rs, 256, 128, 1.1, 26); n2 = noise(rs, 256, 256, 2.6, 34); n3 = noise(rs, 128, 128, 7, 12)
    edge = R * (1 - .012 * (look(n2, u * .9, r * 0) - .5)); v = (r - (edge - prof)) / np.maximum(prof, 1e-3)  # v 0 里 → 1 外
    st = look(n1, u * .5 + seed * .1, r * .62); st2 = look(n2, u * .8, r * 1.3)
    body = np.clip(v, 0, 1) ** .8 * (.26 + .72 * sm(st, .3, .74)); rim = np.exp(-((v - .82) / .13) ** 2) * .62 * np.clip(prof / T * 1.6, 0, 1); I = body * (.75 + .5 * st2) + rim
    I *= sm(1.035 - v, 0, .05) * sm(v, -.02, .16) * on * sm(uu, 0, .16)
    if fr == 0: I *= .8 + .5 * sm(uu, .5, 1)
    if fr >= 2: d = look(n1, u * .6, r * .9) * .65 + look(n3, u * 2, r * 2) * .35; k = [.34, .46][fr - 2]; I *= sm(d + uu * .22, k, k + .24) * [.9, .7][fr - 2]
    glow = nd.gaussian_filter(I, X.shape[0] * .018) * .75; return np.maximum(I, glow * wisp)
FIRE = ['#8a1200', '#e03a00', '#ff7a12', '#ffb43a', '#ffe79a', '#fffdf0']; BLUE = ['#1c1a8a', '#3a37d8', '#6f7bff', '#a9c4ff', '#e4ecff', '#ffffff']; PINK = ['#4a1a8c', '#8a3fe0', '#c68bff', '#f0c2ff', '#ffe6fb', '#ffffff']
CYAN = ['#0b3f9c', '#1a7fe6', '#48c0ff', '#a6eaff', '#e6fbff', '#ffffff']; GOLD = ['#7a3a00', '#d87a00', '#ffb020', '#ffd866', '#fff2b8', '#ffffff']; STEEL = ['#5d7396', '#8fa6c8', '#c4d3e8', '#e8f0fa', '#ffffff', '#ffffff']; ROSE = ['#7a0a2c', '#d81f4c', '#ff5a5a', '#ff9a5e', '#ffdc9a', '#fffbe8']
def moon(name, cols, col2, seed, a0=-134, a1=108, T=.82, S=460, sq=1., tilt=0):  # 大弯刀光：外面套一层淡的，看着才厚
    X, Y = grid(S, S); L = []
    for f in range(4): b = cell(arc(X, Y, 0, seed + 7, a0 + 12, a1 - 10, T * .8, f, .97, sq, tilt - 7) * .55, col2, .8); L.append(over(b, cell(arc(X, Y, 0, seed, a0, a1, T, f, .86, sq, tilt), cols)))
    save(name, L)
def halo(name, cols, col2, seed, S=640, H=260):  # 绕身体一圈的扁刀光（分前后半圈画）
    X, Y = grid(S, H); L = []; k = S / H
    for f in range(4):
        x = X / k; I = arc(x, Y, 0, seed, -205, 140, .62, f, .88, 1., 0, .7); J = arc(x, Y, 0, seed + 5, -30, 300, .4, f, .97, 1., 0, .6); L.append(over(cell(J * .6, col2, .8), cell(I, cols)))
    save(name, L)
def lance(name, cols, seed, W=640, H=150):  # 一口气刺出去：中间一条最亮，外面是一束拖丝
    X, Y = grid(W, H); A = W / H; u = (X + A) / (2 * A); L = []
    for f in range(4):
        rs = np.random.RandomState(seed); n = noise(rs, 256, 256, 1.6, 40); n2 = noise(rs, 200, 200, 5, 20); hd, tl = [(.7, .0), (1, .0), (1, .25), (1, .5)][f]; q = np.clip((u - tl) / (hd - tl), 0, 1); w = np.where(q < .8, sm(q, 0, .8) ** .7, np.sqrt(np.clip((1 - q) / .2, 0, 1))) * [.62, .8, .66, .42][f]; v = np.abs(Y) / np.maximum(w, .001)
        I = np.exp(-(v / .16) ** 2) * 1.1 + np.clip(1 - v, 0, 1) * (.2 + .95 * sm(look(n, u * .6, Y * .55 + .5), .4, .72)); I *= (u < hd) * sm(q, 0, .3)
        if f >= 2: I *= sm(look(n, u * .8, Y * .7 + .3) * .7 + look(n2, u, Y * .5) * .3, [.36, .52][f - 2], [.6, .74][f - 2])
        L.append(cell(np.maximum(I, nd.gaussian_filter(I, 5) * .7), cols))
    save(name, L)
def shock(name, cols, seed, S=640, H=230):  # 砸地：贴地一圈往外射的光丝（扁的）
    X, Y = grid(S, H); k = S / H; x = X / k; r = np.hypot(x, Y); th = np.arctan2(Y, x) / (2 * np.pi) + .5; L = []
    for f in range(4):
        rs = np.random.RandomState(seed); n = noise(rs, 40, 420, 9, 1.5); n2 = noise(rs, 60, 240, 14, 3); a, b = [(.05, .5), (.3, .86), (.52, .97), (.7, 1.)][f]; e = look(n2, th, r * 0 + .3) * .16
        I = sm(r, a - .1, a + .12) * sm(b - e - r, 0, .3) * (.18 + 1.15 * sm(look(n, th, r * .4), .4, .74)); I += np.exp(-((r - a - .1) / .07) ** 2) * [.9, .6, .2, 0][f]; L.append(cell(I * [1.1, 1, .7, .36][f], cols))
    save(name, L)
def dive(name, cols, seed, W=190, H=520):  # 从天上落下来：竖着的光丝，下面密上面散
    X, Y = grid(W, H); v = (Y + 1) / 2; a = W / H; L = []
    for f in range(4):
        rs = np.random.RandomState(seed + f); n = noise(rs, 200, 256, 34, 1.7); n2 = noise(rs, 200, 256, 20, 4); x = X / a; w = (.34 + .5 * v) * [.8, 1, .9, .7][f]; I = np.clip(1 - np.abs(x) / w, 0, 1) ** .7 * (.08 + 1.2 * sm(look(n, x * .4 + .5, v * .5), .45, .78)) * sm(v, 0, [.8, .55, .7, .9][f]) * sm(1.0 - v, 0, .07); I += np.exp(-(x / .1) ** 2) * sm(v, .25, 1) * sm(1 - v, 0, .06) * [.8, 1, .5, 0][f]; L.append(cell(I * [1, 1.05, .7, .36][f], cols))
    save(name, L)
def crescent(X, Y, seed, a0, a1, T, pal, R=.92, cx=-.35, sq=1., tilt=0, peak=.52, p=1.15, a=1., tex=1.):
    """一片干净的大月牙：两头细得像针、中间厚，里面全空。颜色顺着月牙走：两头深、中间淡，外沿最亮"""
    t = np.radians(tilt); x0, y0 = X - cx, Y; x = x0 * np.cos(t) + y0 * np.sin(t); y = (-x0 * np.sin(t) + y0 * np.cos(t)) / sq; r = np.hypot(x, y); th = np.degrees(np.arctan2(y, x)); u = (th - a0) / (a1 - a0); on = (u > 0) & (u < 1); u = np.clip(u, 0, 1)
    prof = np.where(u < peak, np.sin(np.pi / 2 * u / peak), np.sin(np.pi / 2 * (1 - u) / (1 - peak))) ** p * T + 1e-4; v = (r - (R - prof)) / prof; px = 3.2 / X.shape[0]
    rs = np.random.RandomState(seed); n = noise(rs, 256, 256, 1.2, 40); st = sm(look(n, u * .5, v * .5 + .2), .34, .7); mid = np.sin(np.pi * u) ** 1.5
    k = np.clip(mid * .55 + sm(v, .1, 1) * .34 + (st - .5) * .16 * tex, 0, 1); al = sm(v, -.02, .5) * (.72 + .22 * sm(v, .45, .95)) * (1 - .22 * tex * (1 - st) * (1 - .6 * mid)); al *= sm(prof * (1 - v), 0, px * 1.2) * sm(prof * v, 0, px * 2) * on
    al = np.clip(al * a, 0, 1); return np.dstack([ramp(k, pal), al * 255]).clip(0, 255).astype(np.uint8)
WUP = ['#2218c0', '#4a34f2', '#8a5cf8', '#d68cf4', '#ffc4e6', '#fff4fa']; HOT = ['#d81a10', '#ff5a1e', '#ffa040', '#ffd68a', '#fff0cc', '#fffdf4']; MAG = ['#4a1ab0', '#9a30d8', '#ee50b0', '#ffa0c0', '#ffdcc8', '#fffaf0']; RED = ['#a80a28', '#ee2a3a', '#ff6a4a', '#ffa878', '#ffe2c0', '#fffdf4']; INK = ['#05020c'] * 2
def wu():  # 幻影剑舞的剑气（照鬼剑士剑魂的原版）：1 主月牙 2 上面拖得长的 3 从脚边扫出去的长弧 4 黑影子。都是空心的，怪看得清
    S = 420; X, Y = grid(S, S); g = lambda c: c
    A = crescent(X, Y, 301, -116, 106, .58, WUP, 1.0, -.3, .9, 0, .54, 1.25)
    B = crescent(X, Y, 305, -160, 94, .6, WUP, 1.0, -.22, .82, -6, .6, 1.25)
    C = crescent(X, Y, 309, -60, 172, .3, WUP, 1.06, -.24, .66, -14, .4, 1.4)
    D = crescent(X, Y, 311, -120, 112, .62, INK, 1., -.24, .86, 4, .5, 1.2, .7)
    save('wu', [A, B, C, D], 88)
def wuf():  # 幻影剑舞最后一剑：一大片红橙的月牙，里面透着红光，三种颜色轮着闪；第四格是地上一排斜着的火刺
    S = 560; X, Y = grid(S, S); L = []
    for k, (pal, col) in enumerate(((HOT, (255, 70, 20)), (MAG, (232, 40, 170)), (RED, (240, 24, 40)))):
        r = np.hypot(X + .12, Y / .96); base = np.zeros((S, S, 4), np.uint8); rs = np.random.RandomState(320 + k); n = look(noise(rs, 200, 200, 3, 26), np.arctan2(Y, X) / 6.28, r); base[..., :3] = col; base[..., 3] = (sm(.92 - r, 0, .1) * sm(r + X * .55, .3, 1.05) * (.72 + .3 * n) * 255 * sm(X, -.7, .1)).astype(np.uint8)
        c = over(base, crescent(X, Y, 331, -128, 100, .5, pal, 1.02, -.1, .96, 0, .5, 1., .95)); c = over(c, crescent(X, Y, 335, -150, 66, .32, [pal[2], pal[3], '#cfd6dc', '#eef0ee', '#ffffff'], .84, -.02, .8, -16, .6, 1.1, .85)); c = over(c, crescent(X, Y, 339, -80, 118, .28, [pal[2], pal[3], '#cfd6dc', '#eef0ee', '#ffffff'], .9, -.1, .84, 14, .45, 1.1, .85)); L.append(c)
    rs = np.random.RandomState(350); I = np.zeros((S, S)); 
    n = noise(rs, 256, 256, 30, 3)
    for x0, h, w, ln in ((-.62, .5, .13, -.62), (-.3, .36, .15, -.4), (-.05, .95, .2, -.95), (.2, .5, .16, -.42), (.42, .78, .17, -.6), (.62, .5, .15, -.3), (.8, .34, .12, -.1), (-.8, .22, .1, -.3)):
        q = np.clip((.86 - Y) / h, 0, 1); xm = x0 + ln * q; hw = w * (1 - q) ** .85 * (1 - .25 * look(n, X * 2, Y)) + 1e-3; d = (X - xm) / hw; I = np.maximum(I, np.where(d < 0, 1 - .1 * np.abs(d), 1 - .75 * d) * (np.abs(d) < 1) * (q > 0) * (q < 1) * (1.05 - .55 * q))
    I = np.maximum(I, np.exp(-((Y - .86) / .05) ** 2) * sm(1 - np.abs(X), 0, .5)); star = np.exp(-(np.hypot(X - .72, Y - .8) / .1) ** 2) * 1.2; I = np.maximum(I, star); L.append(cell(np.maximum(nd.gaussian_filter(I, .8), nd.gaussian_filter(I, 10) * .6), ['#c01c00', '#ff5a00', '#ff9414', '#ffc044', '#ffec9c', '#fffdf0'])); save('wuf', L, 86)
def cut():  # 手边那一小道青白的刀光（三种弯法 + 散掉）
    X, Y = grid(220, 220); P = ['#0a4ad8', '#1c9cff', '#5ce0ff', '#c8faff', '#ffffff']; save('cut', [crescent(X, Y, 360 + k, a, b, T, P, .92, cx, sq, tl, pk, 1.1, 1.2, .6) for k, (a, b, T, cx, sq, tl, pk) in enumerate(((-100, 96, .2, -.3, .5, 0, .7), (-20, 150, .3, -.1, .8, 10, .5), (-150, 40, .28, 0, .7, -8, .6), (-100, 96, .08, -.3, .5, 0, .7)))])
def sphere():  # 时空斩：罩住人的蓝色透明球（1 球 2 只剩一圈光）
    S = 320; X, Y = grid(S, S); r = np.hypot(X, Y) / .92; rs = np.random.RandomState(371); n = look(noise(rs, 256, 256, 14, 14), X * .5 + .5, Y * .5 + .5); L = []
    rim = np.exp(-((r - .97) / .028) ** 2); inn = sm(r, .35, 1) ** 1.6 * (r < .99); hi = np.exp(-((np.hypot(X + .1, Y + .12) - .72) / .05) ** 2) * sm(-X - Y, .5, 1.1)
    I = np.clip(rim * 1.1 + inn * (.34 + .3 * n) + hi * .7 + (r < .99) * .1 * n, 0, 1.1); L.append(np.dstack([ramp(np.clip(I, 0, 1), ['#12329c', '#1f62e0', '#3fb0ff', '#a4f0ff', '#ffffff']), np.clip(I * 1.25, 0, 1) * 255]).clip(0, 255).astype(np.uint8))
    I = np.clip(np.exp(-((r - .9) / .05) ** 2) * 1.1 + np.exp(-((r - .74) / .02) ** 2) * .6 * sm(X + .3 * Y, -.6, .6), 0, 1.1); I = np.maximum(I, nd.gaussian_filter(I, 7) * .8); L.append(cell(I, CYAN)); save('sphere', L)
def vcrack():  # 出剑前，人身后往上裂开的几道黑缝（两格：刚裂 / 裂到头）
    W, H = 520, 300; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); X -= W / 2; Y -= H * .78; L = []
    for f in range(2):
        rs = np.random.RandomState(381); D = np.full(X.shape, 999., np.float32)
        def seg(D, x0, y0, x1, y1, w0, w1): dx, dy = x1 - x0, y1 - y0; t = np.clip(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy + 1e-6), 0, 1); return np.minimum(D, np.hypot(X - x0 - t * dx, Y - y0 - t * dy) - (w0 + (w1 - w0) * t))
        for a, Ln, w in ((-142, 250, 5), (-116, 190, 3), (-64, 180, 3), (-38, 255, 5), (-12, 200, 3), (-168, 190, 3), (14, 120, 2.4), (166, 120, 2.4)):
            Ln *= [.5, 1][f]; x = y = 0.; A = np.radians(a); m = 6
            for k in range(m):
                b = A + rs.uniform(-.55, .55); x1 = x + np.cos(b) * Ln / m; y1 = y + np.sin(b) * Ln / m; D = seg(D, x, y, x1, y1, w * (1 - k / m) + .5, w * (1 - (k + 1) / m) + .3)
                if k in (1, 3): c = b + rs.choice([-1, 1]) * rs.uniform(.6, 1.); q = rs.uniform(18, 46) * [.5, 1][f]; D = seg(D, x1, y1, x1 + np.cos(c) * q, y1 + np.sin(c) * q, 1.6, .2)
                x, y = x1, y1
        d = np.maximum(D, 0); I = np.exp(-d / 2.6) + np.exp(-d / 12.) * .6; C = cell(np.clip(I, 0, 1.1), ['#1a48c0', '#2f7cf4', '#79c0ff', '#d6efff', '#ffffff']).astype(float); k = sm(-D, -.9, .6)[..., None]; C = C * (1 - k) + np.array([6, 4, 16, 255.]) * k; L.append(C.clip(0, 255).astype(np.uint8))
    save('vcrack', L)
def rift():  # 大招最后三剑劈开的裂口（中间在左边 36%）：1 斜上一道 2 加斜下一道 3 加横的一道，四周全裂 4 黑缝变成白光，要炸了
    W, H = 760, 420; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); cx, cy = W * .36, H * .52; X = X - cx; Y = Y - cy; rs = np.random.RandomState(12); R = np.hypot(X, Y); TH = np.arctan2(Y, X)
    def seg(D, x0, y0, x1, y1, w0, w1): dx, dy = x1 - x0, y1 - y0; t = np.clip(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy + 1e-6), 0, 1); return np.minimum(D, np.hypot(X - x0 - t * dx, Y - y0 - t * dy) - (w0 + (w1 - w0) * t))
    def way(a, L, w, n, jit): a0 = np.radians(a); pt = [(0., 0.)]; [pt.append((np.cos(a0) * L * k / n + rs.uniform(-1, 1) * jit * np.sin(a0), np.sin(a0) * L * k / n + rs.uniform(-1, 1) * jit * np.cos(a0))) for k in range(1, n + 1)]; return [(*pt[k], *pt[k + 1], w * (1 - k / n) ** .9, w * (1 - (k + 1) / n) ** .9) for k in range(n)]
    big = [way(a, L, w, 7, 3) + way(a + 180 + rs.uniform(-6, 6), 250, w * .62, 5, 4) for a, L, w in ((-24, 470, 13), (21, 460, 13), (-2, 480, 12))]
    rad = []; ang = np.sort((np.arange(19) + rs.uniform(-.3, .3, 19)) / 19 * 360)
    for a in ang: L = rs.uniform(130, 300) * (1.15 if abs(np.cos(np.radians(a))) > .6 else .8); rad.append(way(a, L, rs.uniform(1.6, 3.8), 5, 15))
    web = []
    for q, r0 in ((1, 0), (2, 0), (3, 1)):
        for k in range(19):
            A, B = rad[k], rad[(k + 1) % 19]
            if rs.random() < .74: web.append((A[q][0], A[q][1], B[min(4, q + rs.randint(0, 2))][0], B[min(4, q)][1], 2.2 - q * .4, 1.2 - q * .2))
    for b in big:  # 大裂口两边分出来的小岔
        for k in (1, 2, 3, 4):
            for sg in (-1, 1): x, y = b[k][0], b[k][1]; a = np.arctan2(b[k][3] - y, b[k][2] - x) + sg * rs.uniform(.6, 1.1); L = rs.uniform(19, 62); web.append((x, y, x + np.cos(a) * L, y + np.sin(a) * L, 3.4, .2))
    F = lambda l: __import__('functools').reduce(lambda D, q: seg(D, *q), l, np.full(X.shape, 999., np.float32)); D1, D2, D3 = (F(b) for b in big); Dr = F([q for l in rad for q in l]); Dw = F(web); Z = lambda l, k: F([(*(v * k for v in t[:4]), t[4] * k ** .5, t[5] * k ** .5) for t in l]); small = [np.minimum(Z([t for l in rad for t in l], k), Z(web[:-24], k)) for k in (.42, .7)]; ICE = ['#1a48c0', '#2f7cf4', '#79c0ff', '#d6efff', '#ffffff']
    sec = np.searchsorted(ang, np.degrees(TH) % 360) % 19; ring = np.digitize(R + 14 * np.sin(TH * 9), [60, 120, 190]); br = rs.uniform(.3, 1.25, (19, 4))[sec, ring]; sh = .8 + .2 * np.sin(TH * 19 + br * 9)
    L = []
    for f in range(4):
        D = [np.minimum(D1, small[0]), np.minimum(np.minimum(D1, D2), small[1]), np.minimum(np.minimum(np.minimum(D1, D2), D3), np.minimum(Dr, Dw)), np.minimum(np.minimum(np.minimum(D1, D2), D3), np.minimum(Dr, Dw))][f]; far = [130, 200, 330, 330][f]
        fill = (br * sh * sm(far - R, 0, far * .62) * [1, 1, 1.05, .0][f]) if f < 3 else np.zeros(X.shape); d = np.maximum(D, 0); g = np.exp(-d / [3.2, 3.2, 3.2, 2][f]) + np.exp(-d / [15., 15., 15., 9][f]) * [.62, .62, .62, .5][f]; I = np.maximum(fill * .92, g); I = nd.gaussian_filter(I, .7); C = cell(np.clip(I, 0, 1.1), ICE if f < 3 else CYAN).astype(float)
        if f < 3: k = sm(-D, -.9, .7)[..., None]; C = C * (1 - k) + np.array([6, 4, 16, 255.]) * k
        else: k = sm(-D, -1.2, .6)[..., None]; C = C * (1 - k) + 255. * k
        e = sm(np.minimum(np.minimum(X + cx, W - X - cx), np.minimum(Y + cy, H - Y - cy)), 0, 26); C[..., 3] *= e; L.append(C.clip(0, 255).astype(np.uint8))
    save('rift', L)
def space():  # 裂开以后的星空（1 暗的星空 2 炸开时的亮云），铺满整个画面，不透明
    W, H = 760, 380; X, Y = grid(W, H); X = X / (W / H); rs = np.random.RandomState(31); q = sum(look(noise(rs, 256, 256, s, s), X * .5 + .5, Y * .5 + .5) * w for s, w in ((26, .5), (11, .3), (4, .2))); p = sum(look(noise(rs, 256, 256, s, s), X * .5 + .5, Y * .5 + .5) * w for s, w in ((30, .6), (9, .4))); q = (q - q.min()) / (q.max() - q.min()); p = (p - p.min()) / (p.max() - p.min())
    st = nd.gaussian_filter((rs.random(X.shape) > .9992).astype(float), .7) * 5 + nd.gaussian_filter((rs.random(X.shape) > .99985).astype(float), 1.7) * 26; neb = sm(q, .42, .95); red = sm(p, .6, 1.); a = np.stack([10 + 62 * neb + 120 * red, 8 + 34 * neb + 12 * red, 30 + 176 * neb + 60 * red], -1) + st[..., None] * np.array([235, 240, 255])
    c = sm(q, .25, .8); w = np.clip(np.exp(-(X ** 2 + Y ** 2) / .07) * 1.25 + sm(p, .62, .95) * .7, 0, 1)[..., None]; b = np.stack([24 + 60 * c, 70 + 150 * c, 226 + 29 * c], -1) * (1 - w) + 255 * w; im = Image.fromarray(np.hstack([a, b]).clip(0, 255).astype(np.uint8)); im.save(OUT + 'fx_space.webp', quality=82, method=6); print('space', im.size, os.path.getsize(OUT + 'fx_space.webp') // 1024, 'KB')
def key(im, lo=.05, top=.42, base=90): q = np.asarray(im).astype(float); m = q.max(-1, keepdims=True); return np.dstack([q / np.maximum(m, 1) * np.maximum(m, base * (m > 0)), np.clip((m[..., 0] / 255. - lo) / top, 0, 1) * 255]).clip(0, 255).astype(np.uint8)  # 黑底的图：亮度当透明度
ART = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/art-inbox/2026-12-27-dgsword2/'
BENG = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/art-inbox/2026-12-29-beng/'
def degreen(p):  # 绿底抠掉：绿比红、蓝多出来多少就透明多少，边上沾的绿压回去
    a = np.asarray(Image.open(p).convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = np.maximum(r, b); al = 1 - sm(g - m, 12, 110); a[..., 1] = np.minimum(g, m); k = np.clip(al, .25, 1)[..., None]; a[..., :3] = np.where(al[..., None] < .98, np.clip(a / k, 0, 255) * .5 + a * .5, a); return np.dstack([a, al * 255]).clip(0, 255).astype(np.uint8)
def sheet(a, nx, ny, hh, pad=6, each=1):  # 分格图 → 几格，左右按同一个框、地面线对齐，高 hh
    H, W = a.shape[0] // ny, a.shape[1] // nx; C = [a[y * H:(y + 1) * H, x * W:(x + 1) * W].copy() for y in range(ny) for x in range(nx)]; B = []
    for c in C:
        m = c[..., 3] > 60; l, n = nd.label(m); sz = nd.sum(m, l, range(1, n + 1)); [c.__setitem__(l == i + 1, 0) for i, z in enumerate(sz) if z < 25]; ys, xs = np.where(c[..., 3] > 60); B.append((xs.min(), ys.min(), xs.max(), ys.max()))
    half = max(max(W / 2 - b[0], b[2] - W / 2) for b in B) + pad; top = max(b[3] - b[1] for b in B) + pad; low = [b[3] for b in B]
    if len(C) > 4: low[-1] = low[-2]  # 最后一格只剩飘着的液滴，别拽到地上
    out = []
    for c, lo in zip(C, low):
        x0 = int(W / 2 - half); y0 = int(lo - top); cv = np.zeros((int(top + pad), int(2 * half), 4), np.uint8); sy0, sx0 = max(0, y0), max(0, x0); p = c[sy0:min(H, y0 + cv.shape[0]), sx0:min(W, x0 + cv.shape[1])]; cv[sy0 - y0:sy0 - y0 + p.shape[0], sx0 - x0:sx0 - x0 + p.shape[1]] = p; out.append(Image.fromarray(cv).resize((round(cv.shape[1] * hh / cv.shape[0]), hh), Image.LANCZOS))
    return out
def same(L):  # 几格补成一样宽
    w = max(i.width for i in L); o = []
    for i in L: c = Image.new('RGBA', (w, i.height)); c.paste(i, ((w - i.width) // 2, 0)); o.append(np.array(c))
    return o
def beng():  # 崩山裂地斩（12-29 照 DNF 重画，任务单「崩山裂地斩特效」）：裂开的石板、溅起来那一下、两种岩浆柱、红光
    A = [degreen(BENG + n + '.png') for n in ('ground', 'ground_hot')]; A[0][..., :3] = np.clip(A[0][..., :3] * 1.28 + 6, 0, 255); A[1][..., :3] = np.clip(A[1][..., :3] * [1, .92, .9] + np.where(A[1][..., 0:1] < 110, A[1][..., :3] * .22, 0), 0, 255); ys, xs = np.where(A[0][..., 3] > 60); bx = (max(0, xs.min() - 6), max(0, ys.min() - 6), xs.max() + 6, ys.max() + 6)
    save('bground', [np.asarray(Image.fromarray(a).crop(bx).resize((900, round(900 * (bx[3] - bx[1]) / (bx[2] - bx[0]))), Image.LANCZOS)) for a in A])
    deep = lambda L: [np.dstack([(c[..., :3] * [.95, .95, .8]).astype(np.uint8), c[..., 3]]) for c in L]  # 稍微压深一点，芯子要留着橙色的亮，不然像血
    save('bsplash', deep(same(sheet(degreen(BENG + 'splash.png'), 2, 2, 380)))); save('bcol', deep(same(sheet(degreen(BENG + 'col_a.png'), 3, 2, 300) + sheet(degreen(BENG + 'col_b.png'), 3, 2, 300))))  # 十二格一排，总宽别过 4096，手机画不了
    g = np.asarray(Image.open(BENG + 'glow.png').convert('RGB')).astype(float); al = g.max(-1); al = np.clip(al - 10, 0, 245) / 245; L = same(sheet(np.dstack([np.clip(g / np.maximum(al, .08)[..., None], 0, 255), al * 255]).clip(0, 255).astype(np.uint8), 2, 2, 260))
    for c in L: h, w = c.shape[:2]; Y, X = np.mgrid[:h, :w]; c[..., 3] = (c[..., 3] * (1 - sm(np.abs(X / w * 2 - 1), .62, .98)) * sm(Y / h, .01, .3)).astype(np.uint8)  # 边上收虚，别露出方框
    save('bglow', L)
def lava():  # 岩浆：Codex 画的一大片（两行两列四格，黑底），高高矮矮密密麻麻
    im = Image.open(ART + 'lavafield.png').convert('RGB'); W, H = im.width // 2, im.height // 2; L = []
    for f in range(4): c = Image.fromarray(key(im.crop((f % 2 * W, f // 2 * H, f % 2 * W + W, f // 2 * H + H)), .05, .4), 'RGBA').resize((600, round(600 * H / W)), Image.LANCZOS); L.append(np.asarray(c))
    save('lavaf', L)
def solid(im, lo=16, op=2):  # 黑底的实心东西（石头、冰、玻璃）：只去掉和边连着的黑，里面的暗处留着
    g = np.asarray(im.convert('RGB')).astype(float); m = nd.gaussian_filter(g.max(-1), .8); far = nd.binary_propagation(np.pad(np.zeros(m.shape, bool), 1, constant_values=True), mask=np.pad(m < lo, 1, constant_values=True))[1:-1, 1:-1]
    hard = nd.binary_opening(~far, iterations=op); al = np.clip(nd.gaussian_filter(nd.binary_erosion(hard).astype(float), .9), 0, 1); q = key(im.convert('RGB'), .05, .5); inn = al[..., None]; return np.dstack([g * inn + q[..., :3] * (1 - inn), np.maximum(al * 255, q[..., 3] * .8)]).clip(0, 255), g.max(-1) / 255.
def plat():  # 时空站台：1 地上裂开的 2 浮在空中的
    im = Image.open(ART + 'platform.png').convert('RGB'); H = im.height // 2; L = [np.asarray(Image.fromarray(solid(im.crop((0, k * H, im.width, k * H + H)))[0].astype(np.uint8), 'RGBA').crop((190, 0, im.width - 190, H)).resize((640, round(640 * H / (im.width - 380))), Image.LANCZOS)) for k in (0, 1)]; save('plat', L, 86)
def crystal():  # 冻住怪的大冰晶：边和切面实，中间透，看得见里面的怪
    a, v = solid(Image.open(ART + 'crystal.png')); a[..., 3] *= np.clip(.02 + 1.25 * nd.gaussian_filter(v, 1.5) ** 1.7, 0, 1); c = Image.fromarray(a.astype(np.uint8), 'RGBA'); c = c.crop(c.getchannel('A').point(lambda q: 255 if q > 20 else 0).getbbox()); c = c.resize((round(420 * c.width / c.height), 420), Image.LANCZOS); c.save(OUT + 'fx_crystal.webp', quality=86, method=6); print('crystal', c.size, os.path.getsize(OUT + 'fx_crystal.webp') // 1024, 'KB')
def glass():  # 碎玻璃八块（Codex 画的，黑底 4×2）
    im = Image.open(ART + 'glass.png').convert('RGB'); w, h = im.width // 4, im.height // 2; L = []
    for k in range(8):
        a, v = solid(im.crop((k % 4 * w, k // 4 * h, k % 4 * w + w, k // 4 * h + h))); a[..., :3] = np.clip(a[..., :3] * 1.25 + 26, 0, 255); a[..., 3] *= np.clip(.55 + .9 * v, 0, 1); c = Image.fromarray(a.astype(np.uint8), 'RGBA'); c = c.crop(c.getchannel('A').point(lambda q: 255 if q > 24 else 0).getbbox()); c.thumbnail((232, 232), Image.LANCZOS); o = Image.new('RGBA', (240, 240)); o.paste(c, ((240 - c.width) // 2, (240 - c.height) // 2)); L.append(np.asarray(o))
    save('glass', L, 84)
def half():  # 大招左下角的半身像（绿底抠掉）+ 眼神特写
    im = np.asarray(Image.open(ART + 'half.png').convert('RGB')).astype(float); d = im[..., 1] - np.maximum(im[..., 0], im[..., 2]); al = 1 - sm(d, 26, 110); al = np.minimum(al, nd.gaussian_filter(al, .7)); im[..., 1] = np.minimum(im[..., 1], np.maximum(im[..., 0], im[..., 2]) + 6); c = Image.fromarray(np.dstack([im, al * 255]).clip(0, 255).astype(np.uint8), 'RGBA'); c = c.crop(c.getchannel('A').point(lambda q: 255 if q > 30 else 0).getbbox()); c = c.resize((round(560 * c.width / c.height), 560), Image.LANCZOS); c.save(OUT + 'ult_half.webp', quality=88, method=6); e = Image.open(ART + 'eyes.png').convert('RGB'); e = e.resize((900, round(900 * e.height / e.width)), Image.LANCZOS); e.save(OUT + 'ult_eye.webp', quality=84, method=6); print('half', c.size, 'eye', e.size)
# ---- 12-29 照用户给的四段录屏重做：剑舞、拔刀、冰刃、崩山 ----
def soft(c, s, k=.8):  # 给一层加一圈同色的软光
    f = c.astype(float); a = f[..., 3:] / 255.; p = f[..., :3] * a; g = np.dstack([nd.gaussian_filter(p[..., i], s) for i in range(3)]); ga = nd.gaussian_filter(a[..., 0], s)[..., None]; return over(np.dstack([g / np.maximum(ga, 1e-3), ga * 255 * k]).clip(0, 255).astype(np.uint8), c)
def sweep(X, Y, seed, a0, a1, T, pal, R=.9, cx=0., cy=0., sq=1., tilt=0, peak=.6, p=1., a=1., rough=.5):
    """一道快刀的光：外沿实、里面化成一丝丝拖痕，两头散开，像用毛笔扫出来的"""
    t = np.radians(tilt); x0, y0 = X - cx, Y - cy; x = x0 * np.cos(t) + y0 * np.sin(t); y = (-x0 * np.sin(t) + y0 * np.cos(t)) / sq; r = np.hypot(x, y); th = np.degrees(np.arctan2(y, x)); s = np.sign(a1 - a0); w = np.mod((th - a0) * s, 360) / abs(a1 - a0); on = w < 1; u = np.clip(w, 0, 1)
    prof = np.where(u < peak, np.sin(np.pi / 2 * u / peak), np.sin(np.pi / 2 * (1 - u) / (1 - peak))) ** p * T + 1e-4; v = (r - (R - prof)) / prof; rs = np.random.RandomState(seed); n = noise(rs, 256, 200, 1.3, 46); n2 = noise(rs, 200, 200, 3, 30)
    st = look(n, u * .45, r * .9); st2 = look(n2, u * .7 + .3, r * .7); inn = np.clip(v, 0, 1); al = sm(inn + (st - .5) * rough * (1.15 - inn), .05, .62) * (.5 + .5 * sm(inn, .2, .8)); end = sm(np.minimum(u, 1 - u) + (st2 - .5) * .16, .0, .13); px = 2 / X.shape[0]
    al *= end * sm(1 - v, 0, px / np.maximum(prof, px) * 1.5) * sm(v, -.05, .1) * on; k = np.clip(np.sin(np.pi * u) ** 1.1 * .5 + sm(inn, .15, .85) * .5 + (st - .5) * .25, 0, 1); return np.dstack([ramp(k, pal), np.clip(al * a, 0, 1) * 255]).clip(0, 255).astype(np.uint8)
def stack(*l): o = l[0]; [o := over(o, q) for q in l[1:]]; return o
VWH = ['#2a1ce0', '#5a48f6', '#9d86ff', '#e2d4ff', '#ffffff', '#ffffff']; VGH = ['#1c12e0', '#3426ff', '#5a48ff', '#8a70ff', '#bca6ff', '#ecdfff']; PGH = ['#5a30f0', '#9a58f4', '#d878e8', '#f490c0', '#ffa6a0', '#ffd0b8']; HOTW = ['#c01808', '#ff4a10', '#ff8a24', '#ffc860', '#fff0b8', '#ffffff']; MAGW = ['#5a18d8', '#a828f0', '#e45cf8', '#f8b0ff', '#ffffff', '#ffffff']
def dance():  # 幻影剑舞：0 一直留着的两层淡月牙（蓝紫 + 粉橙） 1 竖着的一刀 2 从脚边扫出来的一刀 3 从头顶盖下来的一刀
    S = 460; X, Y = grid(S, S); g = lambda c: soft(c, 9, .55)
    A = stack(sweep(X, Y, 401, -112, 112, .42, PGH, .98, -.04, 0, .92, 0, .55, 1., .56, 1.), sweep(X, Y, 402, -118, 104, .5, VGH, .98, -.22, 0, .94, 4, .5, 1., .8), sweep(X, Y, 409, -80, 90, .2, VWH, .96, -.26, 0, .94, 4, .55, 1., .7))
    B = stack(sweep(X, Y, 403, -124, 96, .7, VGH, 1., -.2, 0, .92, 0, .5, 1., .8), sweep(X, Y, 404, -96, 92, .5, VWH, .98, -.24, 0, .94, 0, .52, .9))
    C = stack(sweep(X, Y, 405, 172, -64, .44, VGH, 1.04, -.12, -.16, .62, -10, .66, 1., .8), sweep(X, Y, 406, 164, -40, .32, VWH, 1.02, -.12, -.16, .62, -10, .66, .9))
    D = stack(sweep(X, Y, 407, -176, 66, .6, VGH, 1.04, -.12, .12, .66, 6, .62, 1., .85), sweep(X, Y, 408, -164, 52, .46, VWH, 1.02, -.12, .12, .66, 6, .66, .9))
    save('wu2', [g(q) for q in (A, B, C, D)], 86)
def dancef():  # 剑舞收尾：0 往上撩的一道 1 低身重劈，白紫的一大片 2 同一片变成火色 3 散掉
    S = 560; X, Y = grid(S, S); L = []; rs = np.random.RandomState(420); n = noise(rs, 220, 220, 4, 30)
    L.append(soft(stack(sweep(X, Y, 421, 112, -122, .5, VGH, .98, -.2, 0, .98, 4, .5, 1., .8), sweep(X, Y, 422, 100, -112, .34, VWH, .97, -.2, 0, .98, 4, .5, .9)), 10, .6))
    for k, (pal, gl) in enumerate(((MAGW, (206, 40, 250)), (HOTW, (255, 74, 10)))):
        r = np.hypot(X + .1, Y * 1.04); th = np.arctan2(Y, X); base = np.zeros((S, S, 4), np.uint8); q = look(n, th / 6.28 + .5, r * .8); base[..., :3] = gl; base[..., 3] = (sm(.96 - r, 0, .14) * sm(r + X * .6, .25, 1.1) * sm(X, -.75, .15) * (.35 + .75 * sm(q, .3, .75)) * 235).astype(np.uint8)
        L.append(soft(stack(base, sweep(X, Y, 431, -140, 96, .62, pal, 1., -.12, 0, .96, 0, .5, .9, 1., .7), sweep(X, Y, 432, -168, 60, .34, pal, .88, -.1, .02, .78, -14, .6, .9, .95, .8), sweep(X, Y, 433, 150, -50, .36, pal, .94, -.16, -.06, .7, 8, .6, .9, .95, .8), sweep(X, Y, 434, -90, 80, .22, ['#ffffff'] * 2, .97, -.1, 0, .97, 0, .5, .8, 1., .4)), 14, .7))
    c = L[1].astype(float); f = look(noise(rs, 220, 220, 3, 34), np.arctan2(Y, X) / 6.28 + .5, np.hypot(X, Y)); c[..., 3] *= sm(f, .5, .72) * .8; L.append(c.clip(0, 255).astype(np.uint8)); save('wuf2', L, 84)
def needle():  # 怪身上的细刀痕：白、金、青、橙。中间鼓、两头尖得像针
    W, H = 460, 46; X, Y = grid(W, H); A = W / H; L = []
    for pal in (['#d8ccff', '#fff4e0', '#ffffff'], ['#ff9a10', '#ffd040', '#fffbe0'], ['#18c8e8', '#8cf6f0', '#ffffff'], ['#e86a10', '#ffa030', '#ffe0a0']):
        u = np.clip(1 - np.abs(X) / (A * .98), 0, 1); w = u ** 1.5 * .6 + .012; d = np.abs(Y) / w; I = np.exp(-(d / .8) ** 4); g = np.exp(-(d / 1.5) ** 2) * .42 * u; L.append(np.dstack([ramp(np.clip(1.25 - d * .85, 0, 1), pal), np.clip(np.maximum(I, g) * sm(u, 0, .04), 0, 1) * 255]).clip(0, 255).astype(np.uint8))
    save('needle', L, 90)
def draw2():  # 拔刀斩：很扁很宽的一圈。0 身后上半圈（蓝，右头最亮） 1 身前下半圈（细，奶白边）
    W, H = 820, 250; X, Y = grid(W, H); x = X / (W / H) * 1.0; y = Y; BL2 = ['#1c14b0', '#2432ea', '#2f62ff', '#4c9cff', '#9cdcff', '#ffffff']; FR = ['#2416c8', '#4030ee', '#5a58ff', '#7f8cff', '#bcc8ff', '#f4f2ff']
    a = stack(sweep(x, y, 441, -176, 20, .46, BL2, .97, 0, .2, 1.1, 0, .86, 1., 1., .6), sweep(x, y, 442, -168, 12, .1, ['#cfe4ff', '#ffffff', '#ffffff'], .97, 0, .2, 1.1, 0, .8, 1.1, 1., .3)); b = stack(sweep(x, y, 443, -14, 178, .46, FR, .97, 0, -.2, 1.1, 0, .4, .9, 1., .7), sweep(x, y, 444, 0, 172, .045, ['#ffe0bc', '#fffaf0', '#ffffff'], .97, 0, -.2, 1.1, 0, .5, .8, 1., .2)); save('draw2', [soft(a, 6, .6), soft(b, 5, .5)], 86)
def poly(sz, P, rs, lit=1.):  # 一根冰柱：[底中心 x, y, 高, 宽, 歪多少]，左亮右暗、中间一条棱、边上发白
    from PIL import ImageDraw; W, H = sz; im = Image.new('RGBA', (W * 2, H * 2)); d = ImageDraw.Draw(im); mixc = lambda a, b, t: tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
    for x, y, h, w, le in P:
        q = lambda dx, dy: ((x + dx * w + le * dy) * 2, (y - dy) * 2); m = rs.uniform(-.12, .16); sh = h * (rs.uniform(.6, .72) if h > 130 else rs.uniform(.3, .5)); top = q(m * .6, h); a, b, c1 = q(-.5, 0), q(m, -w * .12), q(.5, 0); A, B, C = q(-.46, sh * .92), q(m, sh * 1.0), q(.44, sh * .84); j = rs.uniform(0, .25)
        d.polygon([a, b, B, A], fill=(*mixc((112, 206, 255), (214, 248, 255), j + .3), 236)); d.polygon([b, c1, C, B], fill=(*mixc((30, 112, 226), (70, 160, 250), j), 240)); d.polygon([A, B, top], fill=(*mixc((190, 238, 255), (255, 255, 255), j + .5), 246)); d.polygon([B, C, top], fill=(*mixc((70, 158, 246), (130, 206, 255), j), 244))
        e = q(m * .4, sh * .3); d.polygon([a, e, q(-.47, sh * .55)], fill=(176, 232, 255, 240)); d.polygon([c1, q(m, sh * .45), q(.45, sh * .5)], fill=(26, 92, 208, 242)); d.line([a, A, top, C, c1], fill=(240, 253, 255, 235), width=3); d.line([b, B, top], fill=(255, 255, 255, 200), width=2)
    return im.resize((W, H), Image.LANCZOS)
def pillars():  # 冰柱一丛：0 刚冒头 1 一小丛 2 两根高的 3 最高的一根。底下一层白霜雾
    W, H = 300, 420; L = []; X, Y = np.meshgrid(np.arange(W), np.arange(H)); B = H - 26
    for f, (n, h0, tall) in enumerate(((4, 104, []), (5, 122, [(.4, 214, 60, .04), (.66, 172, 52, .18)]), (5, 124, [(.27, 276, 62, -.05), (.68, 330, 66, .12), (.47, 206, 56, .03)]), (5, 124, [(.52, 392, 88, .13), (.27, 244, 62, -.04), (.76, 206, 54, .2)]))):
        rs = np.random.RandomState(450 + f); back = [(W * x, B - 12, h, w, le) for x, h, w, le in tall]; mid = [(W * (.12 + .76 * (k + .5) / n) + rs.uniform(-8, 8), B - rs.uniform(0, 8), h0 * rs.uniform(.55, 1.15) * (1 - abs((k + .5) / n - .5) * .7), rs.uniform(38, 54), rs.uniform(-.12, .24) + ((k + .5) / n - .5) * .5) for k in range(n)]; fr = [(W * (.16 + .68 * (k + .5) / n) + rs.uniform(-9, 9), B + 10, h0 * rs.uniform(.34, .6), rs.uniform(26, 36), ((k + .5) / n - .5) * .9 + rs.uniform(-.1, .1)) for k in range(n)]
        c = np.asarray(poly((W, H), back + mid + fr, rs)); m = np.exp(-(((X - W / 2) / (W * .4)) ** 2 + ((Y - B - 6) / 17.) ** 2) * 1.4) * .85; mist = np.dstack([np.full((H, W), 236.), np.full((H, W), 248.), np.full((H, W), 255.), m * 255]).clip(0, 255).astype(np.uint8); L.append(soft(over(mist, c), 6, .5))
    save('icep', L, 88)
def iceorb():  # 剑身上聚的冰气：0 一团光 1 一圈冰晶加电光 2 淡下去的圈 3 只剩冰屑
    S = 240; X, Y = grid(S, S); r = np.hypot(X, Y); th = np.arctan2(Y, X); L = []; P = ['#1a6cf0', '#4ab4ff', '#a0e6ff', '#eefcff', '#ffffff']; rs = np.random.RandomState(461); n = noise(rs, 200, 200, 9, 9); I = sm(.72 - r - (look(n, X * .5 + .5, Y * .5 + .5) - .5) * .5, 0, .42) * 1.1; L.append(cell(np.maximum(I, nd.gaussian_filter(I, 14) * .8), P))
    def stars(m, R0, sz): J = np.zeros((S, S)); [J := np.maximum(J, np.exp(-np.abs((X - R1 * np.cos(a)) * c + (Y - R1 * np.sin(a)) * s) / (z * .42) - np.abs(-(X - R1 * np.cos(a)) * s + (Y - R1 * np.sin(a)) * c) / z) * 1.5) for a, R1, z, c, s in [(a, R0 * rs.uniform(.82, 1.12), sz * rs.uniform(.6, 1.3), np.cos(q), np.sin(q)) for a, q in zip(np.arange(m) / m * 6.283 + rs.uniform(-.2, .2, m), rs.uniform(0, 6.28, m))]]; return J
    for f, (a, m, z) in enumerate(((1., 13, .075), (.42, 12, .055), (0., 11, .04))):
        J = (np.exp(-((r - .74) / .016) ** 2) + .55 * np.exp(-((r - .6) / .012) ** 2) * sm(np.sin(th * 2 + 1), -.2, .6)) * a; bolt = np.zeros((S, S))
        if f == 0:
            for q in (-.5, 1.1, 2.4): d = np.abs(-X * np.sin(q) + Y * np.cos(q) + .05 * np.sin((X * np.cos(q) + Y * np.sin(q)) * 17 + q * 9)); bolt = np.maximum(bolt, np.exp(-d / .022) * sm(.66 - r, 0, .2) * 1.2)
        I = np.maximum(np.maximum(J, bolt), stars(m, .76, z)); L.append(cell(np.maximum(I, nd.gaussian_filter(I, 5) * 1.1), P))
    save('iceorb', L, 88)
def icesweep():  # 冰刃出手：0 贴着地扫出去带白雾 1 从地上一直撩到头顶的大月牙 2 只剩剑尖那一截 3 地上一层白霜
    W, H = 560, 460; X, Y = grid(W, H); rs = np.random.RandomState(471); n = sum(look(noise(rs, 200, 200, s, s), X * .35 + .5, Y * .35 + .5) * w for s, w in ((14, .5), (6, .3), (3, .2))); I2 = ['#2a50e0', '#5a9cff', '#a4dcff', '#ecfaff', '#ffffff', '#ffffff']; WH = ['#a8c8f0', '#dceefc', '#ffffff', '#ffffff']; L = []
    puff = lambda cx, cy, rx, ry, a: np.dstack([ramp(np.clip(.4 + n * .7, 0, 1), WH), sm(1.05 - np.hypot((X - cx) / rx, (Y - cy) / ry) - (n - .5) * 2.4, 0, .95) * a * 255]).clip(0, 255).astype(np.uint8)
    gd = lambda a: stack(sweep(X, Y, 472, 186, -14, .3, I2, 1.02, .02, .64, .26, -2, .74, 1.1, a, .9), sweep(X, Y, 473, 176, 0, .12, WH, 1., .02, .62, .26, -2, .74, 1., a, .5))
    L.append(soft(stack(puff(.74, .56, .5, .4, .8), gd(1.)), 8, .6)); L.append(soft(stack(puff(.8, .62, .46, .34, .6), gd(.8), sweep(X, Y, 474, 96, -112, .42, I2, .95, -.06, -.06, 1., 6, .42, 1., 1., .8), sweep(X, Y, 475, 80, -96, .24, WH, .94, -.06, -.06, 1., 6, .42, 1., 1., .5)), 8, .6)); L.append(soft(stack(puff(.84, .72, .34, .18, .4), sweep(X, Y, 476, 20, -112, .2, I2, .95, -.06, -.06, 1., 6, .5, 1.2, .8, 1.1)), 6, .5))
    r = np.hypot(X / 1.12, Y / .3); a = sm(1.02 - r - (n - .5) * .7, 0, .5); L.append(np.dstack([ramp(np.clip(1.15 - r * .8, 0, 1), ['#6a9cf0', '#b8dcff', '#f4fbff', '#ffffff']), a * 236]).clip(0, 255).astype(np.uint8)); save('icesw', L, 86)
WHITE = ['#9aa6b8', '#c8d0dc', '#e8edf4', '#ffffff', '#ffffff']; VIO = ['#2a0a5e', '#5a1fc0', '#8f4dff', '#c49bff', '#f0deff', '#ffffff']; TAN = ['#8a6238', '#c89a62', '#ecd0a4', '#fff0d8', '#ffffff']
ALL = {
 'wu2': dance, 'wuf2': dancef, 'needle': needle, 'draw2': draw2, 'icep': pillars, 'iceorb': iceorb, 'icesw': icesweep, 
 'wu': wu, 'wuf': wuf, 'cut': cut, 'sphere': sphere, 'vcrack': vcrack, 'rift': rift, 'space': space, 'glass': glass, 'lava': lava, 'beng': beng, 'plat': plat, 'crystal': crystal, 'half': half, 'wring': lambda: halo('wring', WHITE, WHITE, 67), 'gmoon': lambda: moon('gmoon', GOLD, GOLD, 47, -130, 104, .9),
 'fmoon': lambda: moon('fmoon', FIRE, FIRE, 11),
 'smoon': lambda: moon('smoon', STEEL, STEEL, 53, -128, 100, .5, 400), 'halo': lambda: halo('halo', CYAN, BLUE, 61), 'flance': lambda: lance('flance', ['#7a0a3c', '#d8285a', '#ff6a5a', '#ffa86a', '#ffe6c0', '#fffdf4'], 73), 'shock': lambda: shock('shock', TAN, 81), 'dive': lambda: dive('dive', WHITE, 91),
}
for k in sys.argv[1:] or ALL: ALL[k]()
