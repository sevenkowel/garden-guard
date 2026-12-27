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
WHITE = ['#9aa6b8', '#c8d0dc', '#e8edf4', '#ffffff', '#ffffff']; VIO = ['#2a0a5e', '#5a1fc0', '#8f4dff', '#c49bff', '#f0deff', '#ffffff']; TAN = ['#8a6238', '#c89a62', '#ecd0a4', '#fff0d8', '#ffffff']
ALL = {
 'wu': wu, 'wuf': wuf, 'cut': cut, 'sphere': sphere, 'vcrack': vcrack, 'rift': rift, 'space': space, 'glass': glass, 'lava': lava, 'plat': plat, 'crystal': crystal, 'half': half, 'wring': lambda: halo('wring', WHITE, WHITE, 67), 'gmoon': lambda: moon('gmoon', GOLD, GOLD, 47, -130, 104, .9),
 'fmoon': lambda: moon('fmoon', FIRE, FIRE, 11),
 'smoon': lambda: moon('smoon', STEEL, STEEL, 53, -128, 100, .5, 400), 'halo': lambda: halo('halo', CYAN, BLUE, 61), 'flance': lambda: lance('flance', ['#7a0a3c', '#d8285a', '#ff6a5a', '#ffa86a', '#ffe6c0', '#fffdf4'], 73), 'shock': lambda: shock('shock', TAN, 81), 'dive': lambda: dive('dive', WHITE, 91),
}
for k in sys.argv[1:] or ALL: ALL[k]()
