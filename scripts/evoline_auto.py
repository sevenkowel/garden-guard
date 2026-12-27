# -*- coding: utf-8 -*-
"""万象进化另外八条线的零件表（ship-evoline.py 用）：任务单 61、62 的零件图格子一样（3 排 4 个），关节自动认：
伸出来的一头是个圆球，球心就是关节。认不准的写进 FIX（原图宽度按 1000 算的坐标）。大小照同一阶段的豌豆，头照标准像量的宽度"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
NAMES = ['head', 'head2', 'head3', 'back', 'torso', 'hip', 'uarm', 'farm', 'fist', 'thigh', 'shin', 'gun']
# 12-27 换成真人少年画风（任务单在 art-inbox/2026-12-27-evoA/）；头、裙甲的比例由 evo-heads.py 照标准像量好，存在 evo-heads.json
# 每个阶段的骨头长度（小图里的像素）：大臂 小臂 大腿 小腿到鞋底 身子 裙甲 拳头宽
LEN = {1: dict(uarm=74, farm=66, thigh=80, shin=104, torso=84, hip=44, fist=62), 2: dict(uarm=85, farm=76, thigh=107, shin=132, torso=124, hip=66, fist=63),
       3: dict(uarm=90, farm=86, thigh=117, shin=136, torso=125, hip=78, fist=62), 4: dict(uarm=84, farm=84, thigh=125, shin=138, torso=134, hip=112, fist=70)}
# long 袍子、裙甲比平常长几倍（遮住大腿）。每条线：背后挂的是什么、头多宽、武器多长、背后那件多高（都是小图里的像素）、tail 挂在脖子的哪里
BK = ['tail', 'tail', 'cape', 'wing']; HW = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/evo-heads.json')) if os.path.exists(os.path.dirname(os.path.abspath(__file__)) + '/evo-heads.json') else {}
L = {
  'seed': dict(gun=[132]),  # 小芽：每局开头的样子，只有一个阶段
  'pea': dict(gun=[170, 190, 270, 300]), 'nut': dict(gun=[135, 165, 205, 225], slim=.84), 'fire': dict(gun=[84, 100, 122, 140]), 'mush': dict(gun=[230, 300, 390, 430]), 'star': dict(gun=[84, 100, 118, 136]),
  'sun': dict(gun=[230, 300, 390, 430]), 'ice': dict(gun=[140, 180, 225, 250]), 'blade': dict(gun=[170, 250, 320, 370]), 'fam': dict(gun=[215, 250, 370, 410]),
}
for q in L.values(): q.update(back=BK, bh=[95, 130, 360, 300], at=[(-16, 4), (-20, 6)])
ERASE = {}; KEEP = {f'{l}{n}' for l in L for n in (1, 2, 3, 4)}
FIX = {}
NECK = {'nut4': {'head': (0, .625, .81), 'head2': (0, .615, .8), 'head3': (0, .61, .8)}, 'nut3': {'torso': (1, .578, .135)}}  # 脖子的接点（第几个点、占这个零件宽高的几成）：鬃毛尖、毛领比脖子还低还高，自动会认错，头就往前栽（12-27 用户：「头都掉了」）
# 两种变异换的颜色：色相转多少度（觉醒那套换色，A / B 一眼分得开）
HUE = {'seed': (0, 0), 'star': (120, -110), 'mush': (110, -90), 'sun': (170, -45), 'ice': (75, 150)}
def ball(m, dt, d):  # 往 d 这个方向最突出的那一头，贴着头的最大的圆：圆心和半径
    ys, xs = np.nonzero(m); p = xs * d[0] + ys * d[1]; e = np.percentile(p, 99.97); r = dt[ys, xs]; ok = np.abs(e - p - r) < 3
    i = np.argmax(np.where(ok, r, -1)); return (float(xs[i]), float(ys[i])), float(r[i])
def cells(im):  # 整张图 → 12 件：(遮罩, 外框)。底上留着一层淡淡的底色、几件连在一起时，把门槛一档档提高
    a = np.asarray(im.getchannel('A')); H, W = a.shape
    for th in (30, 90, 160, 225, 250):
        lab, n = nd.label(nd.binary_dilation(a > th, iterations=2 if th < 90 else 1)); ob = nd.find_objects(lab); area = nd.sum(a > th, lab, range(1, n + 1)); big = [i for i in range(n) if area[i] > W * H * .0022]
        if len(big) >= 12 and all(ob[i][1].stop - ob[i][1].start < W * .42 for i in big): break
    else: raise SystemExit(f'只认出 {len(big)} 件')
    cen = {i: ((ob[i][1].start + ob[i][1].stop) / 2, (ob[i][0].start + ob[i][0].stop) / 2) for i in range(n) if area[i] > 30}
    tw = [i for i in big if cen[i][0] > W * .72 and cen[i][1] < H * .3]  # 右上角两条分开的飘带算一件
    if len(tw) > 1: big = [i for i in big if i not in tw[1:]]
    rows = sorted(sorted(big, key=lambda i: -area[i])[:12], key=lambda i: cen[i][1]); grid = [i for r in range(3) for i in sorted(rows[r * 4:r * 4 + 4], key=lambda i: cen[i][0])]
    own = {i: ([*tw] if tw and i == tw[0] else [i]) for i in grid}
    for i, c in cen.items():
        if i in own or i in tw or area[i] < (60 if th < 90 else 900): continue
        j = min(grid, key=lambda g: max(ob[g][1].start - c[0], c[0] - ob[g][1].stop, 0) + max(ob[g][0].start - c[1], c[1] - ob[g][0].stop, 0)); own[j].append(i)
    if th > 30: print('  底没抠干净，门槛', th)
    return {name: np.isin(lab, [i + 1 for i in own[g]]) for name, g in zip(NAMES, grid)}, a
SPIN = {'fam1': 'fist'}  # 拳头画成朝下的：先转成朝右
def spin(im, name):
    m = cells(im)[0][name]; m = nd.binary_dilation(m, iterations=3); ys, xs = np.nonzero(m); bx = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1); a = np.asarray(im).copy(); q = a[bx[1]:bx[3], bx[0]:bx[2]].copy(); q[~m[bx[1]:bx[3], bx[0]:bx[2]]] = 0; a[m] = 0; o = Image.fromarray(a); r = Image.fromarray(q).rotate(90, expand=True)
    x = max(4, (bx[0] + bx[2] - r.width) // 2); y = (bx[1] + bx[3] - r.height) // 2; o.paste(r, (x, y), r); return o
def tall(line, n): T = LEN[n]; return (T['thigh'] * .74 + T['shin'] * .9 + T['hip'] * .7 + T['torso']) / (1 - .9 * HW.get(f'{line}{n}', [.3, .27])[1])
def skirt(p, w, k, hip): x, y = p[0]; f = hip / k; return k, [(x, y), (x, y + f), (x - w * .15, y + f * .85), (x + w * .13, y + f * .85)]  # 裙甲照标准像的宽度，腿从腰带下面一点长出来
def auto(line, n, im):
    if f'{line}{n}' in ERASE:
        from PIL import ImageDraw; d = ImageDraw.Draw(im); q = im.width / 1000; [d.ellipse(((x - r) * q, (y - r) * q, (x + r) * q, (y + r) * q), fill=(0, 0, 0, 0)) for x, y, r in ERASE[f'{line}{n}']]
    C, a = cells(im); S = L[line]; T = LEN[n]; u = im.width / 1000; res = {}; fx = FIX.get(f'{line}{n}', {})
    for name, m in C.items():
        s = m & (a > 128); dt = nd.distance_transform_edt(s); ys, xs = np.nonzero(s); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); w, h = x1 - x0, y1 - y0; B = lambda fx_, fy: (x0 + w * fx_, y0 + h * fy); d2 = lambda p, q: float(np.hypot(p[0] - q[0], p[1] - q[1]))
        if name.startswith('head'): p = [ball(s, dt, (0, 1))[0], B(.92, .6)]; hr = HW.get(f'{line}{n}', [.3, .27]); k = hr[0] * (T['thigh'] * .74 + T['shin'] * .9 + T['hip'] * .7 + T['torso']) / (1 - .9 * hr[1]) / w  # 头多宽：照标准像上量的比例
        elif name == 'torso':
            q, r = ball(s, dt, (0, -1)); v, r2 = ball(s, dt, (0, 1)); nk = q if r < w * .16 else B(.5, .12); wa = v if r2 < w * .16 else B(.52, .9); p = [wa, nk, B(.2, .36), B(.88, .34)]; k = T['torso'] / d2(nk, wa)
        elif name == 'hip': q2 = S.get('long', (1, 1, 1, 1))[n - 1]; q, r = ball(s, dt, (0, -1)); p = [q if r < w * .13 else B(.5, .12), B(.5, .84 / q2), B(.27 + (q2 - 1) * .2, .74 / q2), B(.74 - (q2 - 1) * .2, .74 / q2)]; k = T['hip'] / d2(p[0], p[1]); hw = HW.get(f'{line}{n}', []); k, p = skirt(p, w, hw[2] * tall(line, n) / w, T['hip']) if len(hw) > 2 else (k, p)
        elif name in ('uarm', 'farm', 'thigh'):
            pts = np.stack([xs, ys], 1).astype(float); c = pts.mean(0); ev, V = np.linalg.eigh(np.cov((pts - c).T)); ax = V[:, 1]; ax = ax if ax[1] < 0 else -ax; A = ball(s, dt, ax)[0]; Z = ball(s, dt, -ax)[0]; ax = np.subtract(A, Z); ax = ax / np.hypot(*ax); A = ball(s, dt, ax)[0]; Z = ball(s, dt, -ax)[0]; p = [A, Z]; k = T[name] / d2(A, Z)
        elif name == 'shin': A = ball(s, dt, (0, -1))[0]; p = [A, (A[0] - w * .02, y1)]; k = T['shin'] / d2(*p)
        elif name == 'fist': p = [ball(s, dt, (-1, 0))[0], B(.72, .5)]; k = T['fist'] / w
        elif name == 'gun': p = [B(.5, .5), B(1, .5)] if line in ('star', 'nut', 'fire') else None; k = S['gun'][n - 1] / max(w, h); p = p or ([(x0 + w * .11, float(ys[xs < x0 + w * .1].mean())), (x1, float(ys[xs > x1 - w * .02].mean()))] if line == 'blade' else [B(.14, .62), B(1, .55)] if 0 else [B(.5, .62), B(.5, 0)] if line in ('mush', 'sun', 'fam') else [B(.28, .8), B(1, .4), B(.6, .6)])
        else:
            kind = S['back'][n - 1]
            if not kind: continue  # 头上已经画了的，不再挂一份
            k = S['bh'][n - 1] / h
            if kind == 'wing': p = [ball(s, dt, (.8, .6))[0], (x0, y0)]
            elif kind == 'wings': p = [B(.5, .66), B(.5, 1)]
            elif kind == 'cape': p = [B(.62, .06), B(.4, .95)]
            else: q, r = ball(s, dt, (1, -.35)); p = [q, B(.2, 1), (0, 0)]
            name = kind
        if name in fx: q = fx[name]; p = [((q[i][0] * u, q[i][1] * u) if i < len(q) and q[i] else v) for i, v in enumerate(p)]
        if name in fx and name in ('uarm', 'farm', 'thigh', 'torso', 'hip', 'shin'): k = T[name] / d2(p[0], p[1])
        off = S['at'][n - 1] if name == 'tail' and n <= len(S['at']) else None
        if name == 'uarm' and f'{line}{n}' not in KEEP:  # 肩头那颗球只是用来认关节的，擦掉，不然肩甲上多一颗珠子
            A = ball(s, dt, np.subtract(p[0], p[1]) / d2(p[0], p[1]))[0] if name not in fx else p[0]; r = float(dt[int(A[1]), int(A[0])]); Y, X = np.ogrid[:s.shape[0], :s.shape[1]]; m = m & ~((X - A[0]) ** 2 + (Y - A[1]) ** 2 < (r + im.width * .007) ** 2)
            lab, q = nd.label(m); m = lab == 1 + int(np.argmax(nd.sum(m, lab, range(1, q + 1))))
        if name in NECK.get(f'{line}{n}', {}): i, fx_, fy = NECK[f'{line}{n}'][name]; p[i] = B(fx_, fy)  # 只挪接点，零件大小不变
        res[name] = (m, k, p, off)
    return res
