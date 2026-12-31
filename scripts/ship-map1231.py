#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""每日对战的地图、两边的风景、大字横幅（2026-12-31 Codex 重画）切进游戏

  python3 -W ignore scripts/ship-map1231.py [map_farm map_volcano side_meadow … bn_boss …]   （一张约 5 秒）

原图 art-inbox/2026-12-31-fx/out/。地图 → bg4_<图>.webp（路和坑位没动，map-geo.js 不用改）；两边 → bg4_<图>_side.webp（左右各半张，靠地图那边多出 60 像素、边是透明的，盖在地图边上，接缝弯弯地绕开树）；
横幅 → <名字>_v2.webp。旧图都不动，线上旧版还在用。名字登记在 public/js/maps.js 的 bg / side、redraw.js 的 FX4_ONE。
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = f'{ROOT}/art-inbox/2026-12-31-fx/'; B = f'{ROOT}/public/sprites/battle/'
# 中间的地面调淡一点（只动和地面一个色的，路、菜、房子不动）：地面的颜色 → 调到什么颜色
PALE = {'farm': ((168, 200, 84), (190, 212, 128)), 'volcano': ((237, 163, 118), (240, 184, 146))}

# 边上的菜地、岩浆别比植物和怪还抢眼：太艳的收一点，太深的提一点（一个像素一个像素算，地图和两边用同一条，接缝不会露）：图 → (艳的留几成, 深的提几成)
SOFT = {'farm': (.55, .3), 'volcano': (.75, .12)}

def soft(im, n):
    p = SOFT.get(n)
    if not p: return im
    a = np.asarray(im.convert('RGB')).astype(np.float32); mx = a.max(2, keepdims=True); sa = (mx - a.min(2, keepdims=True)) / np.maximum(mx, 1); s2 = np.where(sa > .46, .46 + (sa - .46) * p[0], sa)
    a = mx - (mx - a) * s2 / np.maximum(sa, 1e-3); v = a.max(2, keepdims=True); t = 165; a *= np.where(v < t, v + (t - v) * p[1] * np.clip(v / 70, 0, 1), v) / np.maximum(v, 1)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def tomap(n):
    im = Image.open(f'{D}out/map_{n}.png').convert('RGB').resize((1080, 1920), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 55, 2)); p = PALE.get(n)
    if p:
        a = np.asarray(im).astype(np.float32); g, t = np.array(p[0], np.float32), np.array(p[1], np.float32); d = np.abs(nd.gaussian_filter(a, (2, 2, 0)) - g).max(2); m = nd.gaussian_filter(np.clip((58 - d) / 24, 0, 1), 1.2)[..., None]
        im = Image.fromarray(np.clip(a + (t - g) * m, 0, 255).astype(np.uint8))
    im = soft(im, n); im.save(f'{D}out/map_{n}_ok.png'); im.save(f'{B}bg4_{n}.webp', quality=86, method=6); print(n, os.path.getsize(f'{B}bg4_{n}.webp') // 1024, 'KB')

def fixmap(n, lr, box):
    """旧地图边上有半个画坏的东西：用画两边时一起画出来的那个完整的补上（box：720×1280 尺寸里的左上右下），存成 bg4_"""
    m = Image.open(f'{B}bg3_{n}.webp').convert('RGB'); k = m.width / 720; g = Image.open(f'{D}out/side_{n}_{lr}.png').convert('RGB').resize((round(1920 * k), m.height), Image.LANCZOS); x0, y0, x1, y1 = [round(v * k) for v in box]
    ox = round((375 - 720) * k) if lr == 'R' else round((1545) * k); q = np.zeros((m.height, m.width), np.float32); q[y0:y1, x0:x1] = 1; q = nd.gaussian_filter(q, 5, mode='nearest')[..., None]
    a = np.asarray(m).astype(np.float32); b = np.asarray(g.crop((ox, 0, ox + m.width, m.height))).astype(np.float32); im = Image.fromarray(np.clip(a * (1 - q) + b * q, 0, 255).astype(np.uint8)); im.save(f'{D}out/map_{n}_ok.png'); im.save(f'{B}bg4_{n}.webp', quality=86, method=6); print('补了', n)

def shift(a, b):
    """b 要挪多少才和 a 对上（相位相关，灰度小块）"""
    w = np.outer(np.hanning(a.shape[0]), np.hanning(a.shape[1])); fa, fb = np.fft.rfft2((a - a.mean()) * w), np.fft.rfft2((b - b.mean()) * w); c = fa * np.conj(fb); r = np.fft.irfft2(c / (np.abs(c) + 1e-3), a.shape)
    r = nd.gaussian_filter(r, 1.2, mode='wrap'); lim = 26; m = np.full_like(r, -1); ix = np.r_[0:lim, -lim:0]; m[np.ix_(ix, ix)] = r[np.ix_(ix, ix)]; y, x = np.unravel_index(m.argmax(), r.shape)
    return (y if y < lim else y - a.shape[0]), (x if x < lim else x - a.shape[1]), m.max()

HAND = {'beachR': [(40, 7)]}  # 图 + 左右：[(哪一行, 往下挪几像素)]
OV = 60; LIM = {'mushroom': 34, 'snow': 50}  # 往地图里多伸的一条（地图宽 720 时的像素，arena.js 的 SIDE_OV 要一样）；接缝最多走进去多深，不许碰到路

def side(n):
    """左右各 1200 宽。画的时候连着地图自己的边一起画的，那一条和真的边一段一段对齐，对出来的偏差往外慢慢收掉；颜色差也一样"""
    H, W = 1280, 1200; mp = Image.open(f'{D}out/map_{n}_ok.png' if os.path.exists(f'{D}out/map_{n}_ok.png') else f'{B}bg3_{n}.webp').convert('RGB').resize((720, H), Image.LANCZOS); M = np.asarray(mp).astype(np.float32); out = np.zeros((H, (W + OV) * 2, 4), np.float32)
    for lr in 'LR':
        a = np.asarray(soft(Image.open(f'{D}out/side_{n}_{lr}.png'), n).resize((1920, H), Image.LANCZOS)).astype(np.float32); m = M
        if lr == 'R': a, m = a[:, ::-1], M[:, ::-1]  # 右边翻过来当左边算
        X = 1545; g, gm = a.mean(2), m.mean(2); ys = np.arange(90, H - 60, 100); dv = []
        for y in ys:
            y0, y1 = max(0, y - 110), min(H, y + 110); dv.append(shift(gm[y0:y1, :200], g[y0:y1, X:X + 200]))
        dv = np.array(dv, float); ok = dv[:, 2] > np.median(dv[:, 2]) * .4; dy, dx = [np.interp(np.arange(H), ys[ok], nd.median_filter(dv[ok, i], 3, mode='nearest')) for i in (0, 1)]; dy, dx = nd.gaussian_filter1d(dy, 50), nd.gaussian_filter1d(dx, 50)
        for y0, v in HAND.get(n + lr, []): dy = dy + v * np.exp(-((np.arange(H) - y0) / 60) ** 2)  # 自动没对准的，手工挪
        gy, gx = np.mgrid[0:H, 0:X + 60].astype(np.float32); k = np.clip(1 - (X - gx) / 420, 0, 1); k = k * k * (3 - 2 * k)
        b = np.stack([nd.map_coordinates(a[..., c], [gy - dy[:, None] * k, gx - dx[:, None] * k], order=1, mode='nearest') for c in range(3)], 2)
        lo = lambda z: nd.gaussian_filter1d(np.median(z, 1), 16 if n + lr == 'beachR' else 40, axis=0); diff = lo(m[:, :60]) - lo(b[:, X:X + 60]); q = np.clip(1 - (X - gx) / 500, 0, 1)[..., None]; b = b + diff[:, None] * q
        if n + lr == 'farmL':  # 地图最边上、栅栏外面那一条草地偏灰：调成和外面一样，接缝走到栅栏里面去
            z = b[:, X - 1:X + 16]; g0 = np.median(b[:, X + 1:X + 7], 1); g0 = nd.median_filter(g0, (61, 1)); g1 = nd.median_filter(np.median(b[:, X - 14:X - 2], 1), (61, 1)); k0 = nd.gaussian_filter(np.clip((46 - np.abs(z - g0[:, None]).max(2)) / 16, 0, 1), (.8, .5)); k0[:, 0] = 0; b[:, X - 1:X + 16] = z + (g1 - g0)[:, None] * k0[..., None]
        # 接缝不走直线：在多伸进地图的那一条里找两张最像的地方弯弯地走，绕开树和影子；线两边 10 像素里化过去
        o = b[:, X:X + OV]; t = m[:, :OV]; L = LIM.get(n, 40); c = np.abs(nd.gaussian_filter(o - t, (1, 1, 0))).sum(2) + np.abs(np.gradient(gm[:, :OV], axis=1)) * .5; c[:, :26 if n + lr == 'farmL' else 8] += 60; c[:, L:] = 1e6; f = c.copy()
        for y in range(1, H): f[y] += nd.minimum_filter1d(f[y - 1], 5, mode='nearest')
        q = np.zeros(H); q[-1] = f[-1].argmin()
        for y in range(H - 2, -1, -1): x0 = int(max(0, q[y + 1] - 2)); q[y] = x0 + f[y, x0:x0 + 5].argmin()
        q = nd.gaussian_filter1d(q, 1.5); al = np.clip((q[:, None] + 5 - np.arange(OV)[None]) / 10, 0, 1); al = al * al * (3 - 2 * al); s = np.concatenate([b[:, X - W:X + OV], np.concatenate([np.ones((H, W)), al], 1)[..., None] * 255], 2)
        if lr == 'L': out[:, :W + OV] = s
        else: out[:, W + OV:] = s[:, ::-1]
        print('  接缝两边差', round(float(c[np.arange(H), np.round(q).astype(int)].mean()), 1), '走进地图', int(q.min()), '～', int(q.max()))
        print(n, lr, '挪了', np.round([dx.min(), dx.max(), dy.min(), dy.max()]).astype(int), '颜色差', np.abs(diff).max().round(1))
    rgb = Image.fromarray(np.clip(out[..., :3], 0, 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.0, 40, 2)); im = rgb.convert('RGBA'); im.putalpha(Image.fromarray(np.clip(out[..., 3], 0, 255).astype(np.uint8))); im.save(f'{B}bg4_{n}_side.webp', quality=82, method=6); print(n, os.path.getsize(f'{B}bg4_{n}_side.webp') // 1024, 'KB')
    see = Image.new('RGB', (W * 2 + 720, H)); see.paste(mp, (W, 0)); l, r = im.crop((0, 0, W + OV, H)), im.crop((W + OV, 0, (W + OV) * 2, H)); see.paste(l, (0, 0), l); see.paste(r, (W + 720 - OV, 0), r); os.makedirs(D + '看', exist_ok=True); see.save(f'{D}看/side_{n}.jpg', quality=92)

def banner(n):
    """字外面那圈奶油色的边去掉（别的横幅都没有）：从外面往里，奶油色的一层层吃掉，碰到深色描边就停"""
    im = Image.open(f'{D}out/{n}.png').convert('RGBA'); a = np.asarray(im).copy(); f = a.astype(int); lum = f[..., :3] @ [.3, .59, .11]; sat = f[..., :3].max(2) - f[..., :3].min(2)
    out = f[..., 3] < 60; pale = ((lum > 118) & (sat < 95) & (f[..., 0] >= f[..., 2] - 4)) | (f[..., 3] < 200)
    grow = nd.binary_propagation(nd.binary_dilation(out, iterations=2) & (pale | out), mask=pale | out); lab, k = nd.label(~grow); sz = nd.sum(~grow, lab, np.arange(1, k + 1)); keep = np.r_[False, sz > 90][lab]
    kl, kn = nd.label(keep); main = kl == 1 + nd.sum(keep, kl, np.arange(1, kn + 1)).argmax()  # 只动连着字的那一大块，旁边的小灰尘不动
    cr = main & (f[..., 0] > 205) & (f[..., 1] > 180) & (f[..., 2] > 135) & (f[..., 0] - f[..., 2] > 18) & (f[..., 0] - f[..., 2] < 100); lb, k = nd.label(nd.binary_opening(cr)); dark = lum < 75  # 夹在两个字中间的小块奶油色：填成描边的颜色
    for i, o in enumerate(nd.find_objects(lb), 1):
        o2 = tuple(slice(max(0, q.start - 9), q.stop + 9) for q in o); m = lb[o2] == i; ring = nd.binary_dilation(m, iterations=7) & ~nd.binary_dilation(m, iterations=4)
        if m.sum() < 1600 and dark[o2][ring].mean() > .7: a[o2][nd.binary_dilation(m, iterations=4) & ~dark[o2]] = np.r_[np.median(a[o2][ring & dark[o2]][:, :3], 0), 255].astype(np.uint8)
    al = nd.gaussian_filter(keep.astype(float), .8); al = np.clip((al - .35) / .5, 0, 1); a[..., 3] = np.minimum(a[..., 3] * (keep | (al > 0)), al * 255).astype(np.uint8); im = Image.fromarray(a); im = im.crop(im.getbbox()); w = min(768, im.width); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'{B}{n}_v2.webp', quality=90, method=6); print(n, im.size, os.path.getsize(f'{B}{n}_v2.webp') // 1024, 'KB')

if __name__ == '__main__':
    for a in sys.argv[1:]:
        if a.startswith('map_'): tomap(a[4:])
        elif a.startswith('side_'):
            if a == 'side_mushroom': fixmap('mushroom', 'R', (668, 1080, 721, 1166))
            side(a[5:])
        else: banner(a)
