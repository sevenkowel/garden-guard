# 图里的武器拿掉、手上套真家伙（2027-01-01，bare.py 的省事版，不用一格一格量护手）：有剑的那张和空手的那张（out/空_<版>_<几>.png）一减，多出来的就是武器
#   身子 = 空手那张；沿着武器本来该在的那条，还看得见身子的地方 = 挡在武器前面（拳头、胳膊、头），切下来盖在真剑上面；全被挡着的 = 武器在身后
#   看一版：python3 -W ignore scripts/kat/take.py x [格,格] [款] → tmp/套_<版>_<第几页>.png（原图 | 空手 | 套上真家伙，红的是盖在上面的那块）
import sys, json, re; sys.path.insert(0, 'scripts/kat'); import numpy as np; from PIL import Image; from scipy import ndimage as nd
import art; from skel import pr, WP
W = dict(kat=(9, 24), grt=(23, 44), mac=(6, 42), lit=(7, 34))  # 家伙一边有多宽（身子 2.38 倍时的像素）：剑身、连护手锤头
GAP = dict(kat=24, grt=22, lit=30)  # 护手正中离拳头正中多远
# HAND：(版, 格): 拳头正中离骨架的手几个像素（自动认错的才写）
HAND = {('g', 1): (-6, -6), ('l', 8): (25, -17), ('l', 7): (33, -3), ('l', 6): (24, 6), ('l', 0): (52, 21), ('g', 23): (14, -1), ('g', 22): (5, -5), ('mx', 17): (-9, 12), ('mx', 15): (-17, 15), ('gx', 14): (3, 11), ('gx', 13): (-1, 10), ('gx', 12): (-7, 13), ('gx', 7): (34, 19), ('mx', 10): (-52, -41), ('mx', 5): (-20, 14), ('mx', 4): (-36, -5), ('mx', 3): (-55, -13), ('mx', 1): (-23, 21), ('mx', 0): (-38, 19), ('m', 29): (0, 4), ('m', 28): (-16, 9), ('m', 26): (37, 11), ('m', 25): (20, 16), ('m', 14): (36, 47), ('m', 13): (-44, 41), ('gr', 0): (29, 19), ('gr', 1): (29, 20), ('gr', 2): (31, 23), ('gr', 3): (28, 20), ('gr', 4): (25, 16), ('gr', 5): (35, 22), ('gx', 0): (38, 12), ('gx', 1): (20, 25), ('gx', 2): (26, 24), ('gx', 3): (18, 31), ('gx', 4): (2, 25), ('gx', 5): (32, 13), ('mx', 9): (2, -10), ('x', 0): (8, 1), ('x', 2): (13, 7), ('x', 5): (5, 1), ('x', 3): (4, 2), ('x', 4): (4, 6), ('x', 6): (8, 7), ('x', 7): (12, 9), ('x', 8): (3, 3), ('x', 9): (14, -17), ('x', 10): (7, 0)}
BACK = dict(kat=8, grt=0, mac=0, lit=0)  # 真家伙往柄尾方向退几个像素，护手才贴着拳头
CUT = {('g', 5): 10, ('g', 9): None, ('g', 12): None, ('g', 17): None, ('g', 15): None, ('g', 0): None, ('g', 1): None, ('g', 22): 10, ('g', 23): 10} | {('x', n): 4 for n in (6, 8, 9, 10)} | {('x', n): None for n in (3, 4)} | {('x', 7): -3, ('x', 11): 0}  # (版, 格): 握处往后几个像素起就不画了（柄尾被胳膊挡着），None 全画
OCC = dict(kat=.45, grt=.8, mac=.45, lit=.45)
PUT = {('x', 7): (-5, -6)}; HOLD = {('g', 17): 1, ('g', 18): 1, ('m', 6): 1, ('l', 0): 2, ('l', 6): 2, ('l', 7): 2, ('l', 8): 166}  # (版, 格): 真家伙再挪几个像素；(版, 格): 1 整个在身后 / 2 一定在身前，只有拳头和拿家伙的胳膊盖在它上面
KEEPVIS = (); LEN = dict(grt=119.7, mac=54, lit=98)  # 家伙从手到尖多长（身子的单位）
REAR = {('g', 0): (9, 5), ('g', 1): (19, 0)}  # (版, 格): 后面那只拳头离骨架的手多远（自己认错了才写）
TAIL = {('gr', n): 13 for n in range(6)} | {('gx', n): 7 if 0 < n < 5 else 13 for n in range(6)}  # (版, 格): 画里看得见的那只拳头攥在柄尾，前面的握处在它前头几个单位（跑、跳：银胳膊顺着柄往前伸）
AIM = {('g', 9): 160, ('l', 6): 177, ('l', 7): 171, ('l', 8): 166}  # (版, 格): 家伙转到屏幕上这个方向（0 朝右、90 朝下、180 朝左）
CLIP = {('l', 8): (-10, -12)}  # (版, 格): 离骨架的手往左超过这么多、又比它低的地方不算胳膊（衣服的暗块别盖在光刃上）
# SHO：(版, 格): 肩甲的轮廓（空手图那一格里的坐标），和胳膊一起盖在剑前面；只按胳膊的粗细认，肩甲会被剑身压掉一角
SHO = {('gx', 0): [(293.5, 215.6), (296.0, 210.6), (301.6, 206.6), (307.2, 205.6), (312.9, 206.6), (319.1, 210.6), (323.5, 216.2), (324.4, 220.0), (322.9, 228.1), (321.0, 233.1), (300.4, 233.8), (292.6, 233.4), (291.6, 229.4), (292.6, 220.6)], ('gx', 1): [(248.1, 228.9), (251.2, 223.9), (255.6, 219.9), (261.9, 217.4), (268.1, 217.9), (273.1, 220.8), (276.9, 225.8), (279.4, 230.8), (279.4, 239.5), (277.5, 241.4), (277.5, 246.4), (253.8, 247.0), (248.1, 246.4), (246.2, 240.1), (247.5, 232.6)], ('gx', 2): [(269.8, 238.9), (273.5, 232.6), (279.1, 228.6), (285.4, 227.4), (291.6, 228.6), (297.9, 233.2), (301.6, 239.5), (302.9, 246.4), (301.6, 255.1), (299.1, 251.4), (296.6, 257.0), (275.4, 258.2), (271.0, 257.6), (267.6, 253.2), (267.6, 246.4)], ('gx', 3): [(258.1, 259.9), (261.9, 253.6), (266.9, 250.5), (273.1, 249.6), (279.4, 251.8), (284.4, 256.8), (288.1, 263.0), (289.6, 269.9), (287.5, 278.0), (283.8, 276.1), (283.1, 279.9), (261.9, 280.5), (255.9, 278.6), (257.5, 271.1), (257.9, 264.9)], ('gx', 4): [(233.8, 236.1), (237.5, 228.6), (243.1, 224.9), (248.8, 223.9), (254.4, 225.1), (260.6, 229.9), (265.0, 236.1), (266.6, 243.6), (265.6, 251.1), (263.1, 248.6), (262.5, 253.6), (264.4, 262.4), (260.6, 272.4), (255.0, 283.6), (248.8, 277.4), (244.4, 267.4), (240.6, 258.6), (237.1, 254.6), (233.1, 251.1), (232.5, 244.9)], ('gx', 5): [(293.2, 221.9), (296.4, 215.6), (301.4, 212.5), (307.6, 211.2), (315.1, 212.5), (320.1, 216.2), (323.9, 222.5), (324.9, 229.4), (321.4, 234.4), (317.6, 235.6), (316.4, 240.0), (293.2, 240.0), (290.1, 233.1), (292.6, 226.9)], ('gr', 0): [(279.5, 234.1), (282.6, 227.2), (287.6, 223.5), (295.1, 222.2), (302.6, 224.1), (308.2, 229.1), (311.1, 235.4), (312.0, 242.9), (285.1, 250.4), (281.4, 247.9)], ('gr', 1): [(286.4, 236.6), (288.5, 229.1), (292.9, 224.1), (300.4, 222.2), (307.9, 222.9), (314.1, 226.6), (318.5, 232.9), (318.5, 237.9), (320.4, 242.9), (291.6, 250.4), (288.5, 245.4)], ('gr', 2): [(281.5, 243.1), (284.6, 236.2), (290.9, 231.9), (298.4, 230.9), (305.9, 232.5), (311.5, 237.5), (315.6, 245.6), (315.6, 250.0), (288.4, 260.6), (283.4, 256.9), (281.1, 249.4)], ('gr', 3): [(280.8, 239.4), (283.2, 233.1), (288.2, 229.6), (296.4, 228.4), (303.2, 229.4), (308.9, 234.4), (312.6, 241.9), (313.9, 248.1), (286.4, 256.9), (283.2, 251.9), (281.1, 246.9)], ('gr', 4): [(281.4, 237.4), (283.5, 230.5), (288.5, 225.5), (296.6, 223.9), (305.4, 224.9), (311.6, 229.2), (315.4, 236.1), (316.6, 242.4), (290.4, 253.6), (285.4, 249.9), (282.9, 243.6)], ('gr', 5): [(286.1, 246.9), (288.9, 240.0), (295.1, 235.0), (302.6, 233.5), (310.1, 235.0), (315.1, 240.0), (318.9, 246.9), (319.5, 253.1), (295.1, 263.1), (289.5, 259.4), (286.6, 253.1)]}
ARM = {('l', 8): [(295, 211), (293.5, 214), (293.5, 220), (296, 224.5), (299.5, 227), (298.5, 232), (298.5, 240), (296, 245), (297, 249), (299.5, 253), (303, 257), (306, 263), (360, 263), (360, 190), (318, 190), (312, 193.5), (306, 195), (300, 199), (297, 205)]}  # (版, 格): 整条胳膊的轮廓（空手图那一格里的坐标）：家伙从护手到尖都在它后面，只有它盖在上面
FRONT = {('g', 16): [(16, 120, -70, 70)]}  # (版, 格): [(u0, u1, s0, s1)…] 沿着武器量，这一块身子一定盖在上面；写成负的开头 ('不', …) 就是一定不盖
def aim(h, t, a): L = float(np.hypot(*np.subtract(t, h))); return np.asarray(t, float) if a is None else np.array([h[0] + L * np.cos(np.radians(a)), h[1] + L * np.sin(np.radians(a))])
LOW = dict(mac=12.5)  # 锤头的角比锤柄低多少（身子的单位）；剑是尖的，不用
def low(h, t, wp, u): d = np.subtract(t, h).astype(float); return float(t[1] + LOW.get(wp, .6) * u * abs(d[0]) / np.hypot(*d))  # 家伙最低的地方
def ground(h, t, y, wp, u):  # 站在地上时家伙不许戳到脚底线下面：绕着手往水平的方向抬，抬到刚好（u 一个单位几个像素）
    t = np.asarray(t, float); d = t - h; s = 1 if d[0] >= 0 else -1; a = float(np.degrees(np.arctan2(d[1], d[0])))
    for _ in range(240):
        if low(h, t, wp, u) <= y: break
        a -= .5 * s; t = aim(h, t, a)
    return t
def cell(A, v, s, i, ox, oy, J):
    from ship import PXV; PX = art.PXN = PXV.get(v, 2.38); n = f'{v}_{s}'; old = A / f'old/{n}_平脸.png'; plain = old.exists() and not (A / f'old/空_{n}_平脸.png').exists(); a, P = art.raw(A, v, s, i, old if plain else None); b, _ = art.raw(A, f'空_{v}', s, i); C = art.CW; no = s * 6 + i; z = PX / 2.38
    m = art.alpha(a)[P:P + C, P:P + C]; iou, k, dx, dy = art.fit(art.alpha(art.gcell(A, v, s, i)), m, [art.scale(A, v, s)]); px, py = (ox - dx) / k + P, (oy - dy) / k + P; r = lambda p: np.array([px, py]) + pr(p) * PX / k; h0, t0 = r(J['rw']), r(J['tip'])
    fa, fb = (np.asarray(q).astype(float) for q in (a, b)); fb[..., 3] *= nd.binary_dilation(nd.binary_opening(fb[..., 3] > 170), iterations=3);  # 空手图边上有时有一层淡雾
    pm = lambda f: np.concatenate([f[..., :3] * f[..., 3:] / 255, f[..., 3:]], -1); pa, pb = pm(fa), pm(fb); d = t0 - h0; L = np.hypot(*d); yy, xx = np.indices(fa.shape[:2]); hw, gw = (q * z for q in W[J['wp']])
    far = abs(-(xx - h0[0]) * d[1] + (yy - h0[1]) * d[0]) / L > gw + 14; body = (fa[..., 3] > 150) & far; ys, xs = (q[::9] for q in np.nonzero(body)); best = min((float(np.minimum(abs(pa[ys, xs] - np.roll(pb, (sy, sx), (0, 1))[ys, xs]), 60).mean()), sy, sx) for sy in range(-6, 7) for sx in range(-6, 7)) if len(ys) else (0, 0, 0); pb = np.roll(pb, best[1:], (0, 1)); fb = np.roll(fb, best[1:], (0, 1))
    D = np.stack([nd.gaussian_filter(abs(pa - pb)[..., c], .9) for c in range(4)], -1).max(-1); near = lambda h, t: (lambda d, L: (((xx - h[0]) * d[0] + (yy - h[1]) * d[1]) / L, (-(xx - h[0]) * d[1] + (yy - h[1]) * d[0]) / L, L))(t - h, np.hypot(*(t - h)))
    u, q, L = near(h0, t0); M = nd.binary_opening(D > 34, iterations=1) & (u > -40 * z) & (u < L + 34) & (abs(q) < gw + 12 + np.clip(u, 0, None) * .09); lb, c = nd.label(M); sz = nd.sum(M, lb, range(c + 1)); core = nd.maximum(abs(q) < hw + 6 + u.clip(0) * .07, lb, range(c + 1)); M = ((sz > 60) & (core > 0))[lb] & M
    skin = (fb[..., 3] > 200) & (fb[..., 0] > 185) & (fb[..., 0] - fb[..., 2] > 45) & (fb[..., 1] > 105) & (fb[..., 1] < 215); sk, c = nd.label(nd.binary_opening(skin)); l0 = r(J['lw']); two = J['two'] > .9; cand = []; hand = h0; BD = bd = 20 * z
    for j in range(1, c + 1):
        yx = np.nonzero(sk == j)
        if len(yx[0]) > 18: cand.append((round(yx[1].mean() - h0[0]), round(yx[0].mean() - h0[1]), len(yx[0])))
        if not two and np.hypot(yx[1].mean() - l0[0], yx[0].mean() - l0[1]) < np.hypot(yx[1].mean() - h0[0], yx[0].mean() - h0[1]): continue  # 这是空着的那只手
        if 25 < len(yx[0]) < 900 * z * z and (e := np.hypot(yx[1].mean() - h0[0], yx[0].mean() - h0[1])) < bd: bd = e; hand = np.array([yx[1].mean(), yx[0].mean()])
    if M.sum() > 120:  # 真的尖在哪儿：最远的那一小撮；轴从拳头到尖
        uu = u[M]; top = uu > np.percentile(uu, 99.7) - 3; tip = np.array([xx[M][top].mean(), yy[M][top].mean()])
        if J['wp'] == 'mac': hd = uu > uu.max() - 40 * z; c0 = np.array([xx[M][hd].mean(), yy[M][hd].mean()]); e = (c0 - hand) / np.hypot(*(c0 - hand)); tip = hand + e * (np.percentile(((xx[M] - hand[0]) * e[0] + (yy[M] - hand[1]) * e[1]), 99.5))
    else: tip = t0
    gd = None
    if J['wp'] != 'mac' and M.sum() > 120:  # 护手是最宽的那一截：剑身的轴、护手都认得出，手就在护手后面一点
        u, q, L = near(hand, tip); e = M & (u > L * .45) & (u < L * .8); w0 = np.median([(M & (abs(u - x) < 1.5)).sum() / 3 for x in np.linspace(L * .5, L * .8, 8)]) + 1e-6
        if e.sum() > 60: c0 = np.array([xx[e].mean(), yy[e].mean()]); base = tip + (c0 - tip) * 2.2; uu, qq, LL = near(base, tip); prof = nd.gaussian_filter1d(np.bincount(np.clip(uu[M & (abs(qq) < gw + 6)], 0, 2000).astype(int), minlength=2001)[:int(LL * .62)].astype(float), 2 * z + .5); g = int(np.argmax(prof[:])); ok = prof[g] > w0 * 1.45 and bool((M & (abs(uu - g) < 5 * z) & (abs(qq) < gw + 8)).any())
        else: ok = False
        if ok:
            e = M & (abs(uu - g) < 5 * z) & (abs(qq) < gw + 8); gd = np.array([(xx[e].min() + xx[e].max()) / 2, (yy[e].min() + yy[e].max()) / 2]); e = M & (uu > g + 14 * z) & (uu < g + 70 * z) & (abs(qq) < hw + 8); rt = np.array([xx[e].mean(), yy[e].mean()]) if e.sum() > 40 else tip; dr = (rt - gd) / np.hypot(*(rt - gd)); h1 = gd - dr * GAP[J['wp']] * z; cand.insert(0, ('护手推的手', *(round(float(x)) for x in h1 - h0)))
            if np.hypot(*(gd - h0)) < 62 * z and bd >= BD: hand = h1; bd = BD - 1
    if J['wp'] in ('grt', 'mac'):  # 大家伙：拳头常常离骨架的手远一点，直接找皮肤色的那一小块（不是脸、不是空着的那只手）
        sc = solid0 = (fb[..., 3] > 200) & (fb[..., 0] > 150) & (fb[..., 0] - fb[..., 2] > 50) & (fb[..., 0] - fb[..., 1] > 24); lb, c = nd.label(nd.binary_opening(sc)); hdp = r(J['hd']); bl = []
        for j in range(1, c + 1):
            y_, x_ = np.nonzero(lb == j); p = np.array([x_.mean(), y_.mean()]); e = np.hypot(*(p - h0)); 
            if len(x_) < 45 * z * z or len(x_) > 420 * z * z or np.hypot(*(p - hdp)) < 24 * z and J['rw'][1] < J['hd'][1] - 8: continue
            if not two and np.hypot(*(p - l0)) < e: continue
            bl.append((e - min(len(x_), 200 * z * z) / (20 * z), p, len(x_)))
        if bl and (q_ := min(bl, key=lambda b: b[0]))[0] < 46 * z: hand = q_[1]; bd = 0
    if (v, no) in HAND: hand = h0 + np.array(HAND[v, no]); bd = 0
    u, q, L = near(hand, tip); solid = fb[..., 3] > 120; mm = nd.binary_dilation(M, iterations=1); mac = J['wp'] == 'mac'; head = L - 34 * z if mac else 1e9; half = np.where(u > head, 24 * z, 4 * z) if mac else np.full(u.shape, hw)
    ub = np.clip(u, 0, 1999).astype(int); cnt = lambda m: nd.uniform_filter1d(np.bincount(ub[m & (u >= 0)], minlength=2000).astype(float), 5); pr_ = cnt(M & (abs(q) < half + 12 * z)); seg = pr_[int(L * .5):int(L * .85)] if not mac else pr_[int(L * .3):int(max(L * .3 + 4, head - 4))]; w0 = np.percentile(seg, 70); hide = pr_ < np.where(np.arange(2000) > head, 30 * z, w0 * OCC[J['wp']])  # 沿着家伙每一截：看得见的宽度不够，就是被身子挡住了
    vis = solid & (fa[..., 3] > 120) & ~mm & (abs(q) < half * .8 + 2) & (u > 12 * z) & (u < L - 6 * z) & hide[ub]; vis = nd.binary_opening(vis, iterations=max(1, round(hw * .2))); lb, c = nd.label(vis); sz = nd.sum(vis, lb, range(c + 1)); vis = (sz > 40 * z)[lb] & vis; nv = vis.sum(); cov = ((u > 12 * z) & (u < L - 6 * z) & (abs(q) < half) & solid).sum(); f = nv / max(1, cov)
    warm = solid & (fb[..., 0] > 118) & (fb[..., 0] - fb[..., 2] > 38) & (fb[..., 1] < 218) & (np.hypot(u - 1, q) < 14 * z); lb, c = nd.label(nd.binary_opening(warm)); nn = [nd.sum(lb == j) - 3 * np.hypot(*(np.subtract(nd.center_of_mass(lb == j)[::-1], hand))) for j in range(1, c + 1)]; skin1 = nd.binary_fill_holes(nd.binary_dilation(lb == 1 + int(np.argmax(nn)), iterations=3)) if nn and max(nn) > 90 * z * z else np.ones(u.shape, bool); fist = (np.hypot(u - 1, q) < 15 * z) & solid & skin1 if bd < BD and max(nn or [0]) > 90 * z * z else (np.hypot(u - 1, q) < 13.5 * z) & solid if bd < BD else np.zeros(u.shape, bool); tail = (M & (u < -13 * z) & (abs(q) < 14 * z)).sum(); over = (nd.binary_dilation(vis, iterations=round(5 + hw * .3)) & (fb[..., 3] > 0) & ~mm) | fist
    if J['wp'] != 'kat':  # 握处往后（剑柄、柄尾）：原图看得见柄的地方画柄，看不见的地方胳膊在前面
        hv = M & (u < -11 * z); lb, c = nd.label(nd.binary_opening(hv, iterations=max(2, round(3 * z)))); sz = nd.sum(hv, lb, range(c + 1)); import os; os.environ.get('HV') and print('柄块', [(round(float(x / z / z)), round(float(nd.mean(u, lb, j) / z)), round(float(nd.mean(q, lb, j) / z))) for j, x in enumerate(sz) if j and x > 20]); hv = nd.binary_dilation((sz > 200 * z * z)[lb] & (lb > 0), iterations=max(2, round(3 * z))) & hv; over = over | ((u < 9 * z) & (u > -130 * z) & (abs(q) < 30 * z) & (fb[..., 3] > 0) & ~nd.binary_dilation(hv, iterations=2)); tail = 1e9 if hv.any() else 0; over = nd.binary_closing(over, iterations=3) & (fb[..., 3] > 0) | over; two = two and tail > 0
    m2 = None; hold = HOLD.get((v, no), 0)
    if (J['wp'] in ('grt', 'mac') or hold == 2) and bd < BD:  # 穿银甲的那条胳膊：从拳头到肩膀，整条盖在柄和剑身前面
        sh, el = r(J['rs']), r(J['re']); seg_ = lambda a_, b_: (lambda d_, n_: (lambda t_: np.hypot(xx - a_[0] - t_ * d_[0], yy - a_[1] - t_ * d_[1]))(np.clip(((xx - a_[0]) * d_[0] + (yy - a_[1]) * d_[1]) / n_, 0, 1)))(b_ - a_, max(1, float(((b_ - a_) ** 2).sum())))
        zone = np.minimum(np.minimum(seg_(hand, el), seg_(el, sh)), seg_(hand, sh)) < 17 * z; rg = fb[..., :3].max(-1) - fb[..., :3].min(-1); mt = solid & zone & (((rg < 42) & (fb[..., :3].max(-1) > 84)) | (fb[..., 0] - fb[..., 1] > 24) & (fb[..., 0] > 150) & (fb[..., 0] - fb[..., 2] > 50) & (np.hypot(xx - hand[0], yy - hand[1]) < (30 if (v, no) in TAIL else 17) * z)); mt = nd.binary_closing(mt, iterations=round(4 * z)); lb, c = nd.label(mt); w = nd.sum(mt, lb, range(c + 1)); mt = (w > 90 * z * z)[lb] & mt; arm = nd.binary_dilation(nd.binary_fill_holes(nd.binary_opening(mt, iterations=2)), iterations=round(2.4 * z)) & solid
        over = arm | (vis if v in KEEPVIS else np.zeros(arm.shape, bool))
        if J['wp'] == 'grt':  # 后面那只拳头：在前面那只后头大约 13 个单位，手指也要盖在柄前面
            P_ = PX / k; e_ = (np.asarray(tip) - hand) / np.hypot(*(np.asarray(tip) - hand)); lb, c = nd.label(nd.binary_opening(solid0 & (np.hypot(xx - hand[0], yy - hand[1]) > 6.2 * P_), iterations=1)); best_ = None
            for j in range(1, c + 1):
                y_, x_ = np.nonzero(lb == j); p = np.array([x_.mean(), y_.mean()]); g_ = p - hand; al_ = -float(g_ @ e_) / P_; pe = abs(float(g_[0] * e_[1] - g_[1] * e_[0])) / P_
                if len(x_) > 40 * z * z and len(x_) < 460 * z * z and 8 < al_ < 22 and pe < 9 and (best_ is None or abs(al_ - 13) + pe < best_[0]): best_ = (abs(al_ - 13) + pe, p, j)
            if (v, no) in REAR: m2 = h0 + np.array(REAR[v, no]); ball = np.hypot(xx - m2[0], yy - m2[1]) < 6 * P_; over = over | nd.binary_dilation(ball & solid0, iterations=2) & solid
            elif best_: m2 = best_[1]; over = over | nd.binary_dilation(nd.binary_fill_holes(lb == best_[2]), iterations=3) & solid
            if m2 is not None:  # 两只拳头连成的线和剑差几度：转到后面那只离柄的正中不超过 1.5 个单位
                g_ = hand - m2; da = float(np.degrees(np.arctan2(e_[0] * g_[1] - e_[1] * g_[0], e_ @ g_))); D_ = np.hypot(*g_) / P_; ok_ = np.degrees(np.arcsin(min(1, 1.5 / D_))); turn = float(np.clip(da, -24, 24)); turn = np.sign(turn) * max(0, abs(turn) - ok_); t_ = aim(hand, tip, float(np.degrees(np.arctan2(*(np.asarray(tip) - hand)[::-1]))) + turn); e_ = (t_ - hand) / np.hypot(*(t_ - hand)); m2, tip = (m2, t_) if abs(g_[0] * e_[1] - g_[1] * e_[0]) < 2.6 * P_ else (None, tip)  # 转了还差得远：那只手是松开的，不算
    if (v, no) in ARM or (v, no) in SHO:
        from PIL import ImageDraw; Z = 4; pm_ = Image.new('L', (u.shape[1] * Z, u.shape[0] * Z), 0); ImageDraw.Draw(pm_).polygon([((x + P + best[2]) * Z, (y + P + best[1]) * Z) for x, y in (ARM if (v, no) in ARM else SHO)[v, no]], fill=255); w = (np.asarray(pm_.resize(u.shape[::-1], Image.LANCZOS)) > 127) & (fb[..., 3] > 0); over = w if (v, no) in ARM else over | w
    if (v, no) in CLIP: over = over & ~((xx - h0[0] < CLIP[v, no][0]) & (yy - h0[1] > CLIP[v, no][1]))
    for w in FRONT.get((v, no), []): no_ = w[0] == '不'; u0, u1, s0, s1 = w[1:] if no_ else w; box = (u > u0) & (u < u1) & (q > s0) & (q < s1) & (fb[..., 3] > 0); over = over & ~box if no_ else over | box
    back = hold == 1; cut = CUT.get((v, no), 13 - BACK[J['wp']] if tail < 90 * z and not two else None); w = nd.gaussian_filter(over.astype(float), .7) ** .8; h = fb.copy(); h[..., 3] *= np.clip(w * 1.15, 0, 1); body = Image.fromarray(np.clip(fb, 0, 255).astype(np.uint8)); ov = None if back else Image.fromarray(np.clip(h, 0, 255).astype(np.uint8))
    if (v, no) in TAIL: m2 = hand; hand = hand + (tip - hand) / np.hypot(*(tip - hand)) * TAIL[v, no] * PX / k; cut = None
    fc = hand; rear = m2; hand = hand - (tip - hand) / np.hypot(*(tip - hand)) * BACK[J['wp']] * z
    bot, bo = art.boots(np.asarray(body), np.zeros(fb.shape[:2], bool), px, py)
    if J['up'] < 2 and bo and abs(bot - py) < 34: py = float(bot + 1 - art.SOLE * z / k)
    if J['wp'] in LEN:  # 同一把家伙每一格一样长，只有朝着镜头、背着镜头的才短（照骨架算）
        d3 = np.asarray(J['tip']) - np.asarray(J['rw']); rt_ = float(np.hypot(*(pr(J['tip']) - pr(J['rw']))) / np.linalg.norm(d3)); rt_ = 1. if rt_ > .9 else rt_ / .9; e = (np.asarray(tip) - hand) / np.hypot(*(np.asarray(tip) - hand)); tip = hand + e * LEN[J['wp']] * rt_ * PX / k
    hand = hand + np.array(PUT.get((v, no), (0, 0))); tip = np.asarray(tip) + np.array(PUT.get((v, no), (0, 0))); tip = aim(hand, tip, AIM.get((v, no))); tip = tip if J['up'] > 2 else ground(hand, tip, py, J['wp'], PX / k); I = dict(fist=fc, h0=h0, cut=cut, cand=cand, 尾=int(tail), iou=iou, k=k, 脚=bo, bot=bot, hand=hand, tip=tip, rear=rear, 差=round(best[0], 1), 武器=int(M.sum()), 看见=round(f, 2), 拳=round(bd, 1) if bd < BD else None, 长=round(float(np.hypot(*(tip - hand)) * k / PX), 1)); return body, ov, (px, py), I, a
KN = dict(kat='katana', grt='great', mac='mace', lit='beam')
def wear(body, ov, hand, tip, wp, z, reg='b', cut=None):  # 套上真家伙（和游戏里同一个摆法）
    from ship import R; kh = wp == 'grt'; q = json.loads((R / 'scripts/kat/柄.json').read_text())[reg]['q'] if kh else json.loads(re.search(rf'"{reg}_{KN[wp]}":(\[.*?\])', (R / 'public/js/dun/wk-art.js').read_text())[1]); g = Image.open(R / f'public/sprites/dun/{"kh" if kh else "wd"}_{reg}_{KN[wp]}.webp').convert('RGBA').crop((int(q[0]), int(q[1]), int(q[0] + q[2]), int(q[1] + q[3])))
    g = g if cut is None else Image.fromarray(np.where((np.arange(g.width) < q[4] - cut / z)[None, :, None], 0, np.asarray(g)).astype(np.uint8)); d = np.subtract(tip, hand).astype(float); L = np.hypot(*d); lx, ly = q[6] - q[4], q[10] - q[5]; f = -1 if d[0] < 0 else 1; a = np.arctan2(d[1], d[0]) - f * np.arctan2(ly, lx); S = float(np.clip(L / (np.hypot(lx, ly) * z), .35, 1.35)); ex = np.array([np.cos(a), np.sin(a)]) * z * S; ey = np.array([-np.sin(a), np.cos(a)]) * z * f; M = np.linalg.inv(np.array([ex, ey]).T); o = np.array([q[4], q[5]]) - M @ np.array(hand, float); g = g.transform(body.size, Image.AFFINE, (M[0, 0], M[0, 1], o[0], M[1, 0], M[1, 1], o[1]), Image.BICUBIC); im = Image.new('RGBA', body.size)
    for x in ((g, body) if ov is None else (body, g, ov)): im.alpha_composite(x)
    return im, S
if __name__ == '__main__':
    from ship import cells, A, PXV; v = sys.argv[1]; ids = None if len(sys.argv) < 3 or sys.argv[2] == '全' else [int(x) for x in sys.argv[2].split(',')]; regs = sys.argv[3] if len(sys.argv) > 3 else 'b'; O = []
    from concurrent.futures import ThreadPoolExecutor as TP
    for s, i, t, J, ox, oy, _, _ in cells(v):
        no = s * 6 + i
        if ids and no not in ids or not (A / f'out/空_{v}_{s}.png').exists(): continue
        b, ov, (px, py), I, a = cell(A, v, s, i, ox, oy, J); z = .74 * PXV.get(v, 2.38) * 118 / 400 / I['k']; l = [a, b]
        for r in regs: im, S = wear(b, ov, I['hand'], I['tip'], J['wp'], z, r, I['cut']); l.append(im)
        red = b.copy(); red = Image.fromarray(np.where((np.asarray(ov)[..., 3:] > 90) & (np.array([1, 1, 1, 0]) > 0), np.array([230, 30, 30, 255]), np.asarray(red)).astype(np.uint8)) if ov else red; l[1] = red; print(no, f'剑长 {S:.2f}', '身后' if ov is None else '', ' '.join(f'{q} {float(I[q]):.2f}' if I[q] is not None else f'{q} 无' for q in ('iou', '差', '看见', '拳', '长', '尾')), I['cand'][:1]); bb = a.getbbox(); o = Image.new('RGB', (sum(bb[2] - bb[0] + 6 for _ in l), bb[3] - bb[1]), (150, 176, 150)); x = 0
        for q in l: c = q.crop(bb); o.paste(c, (x, 0), c); x += c.width + 6
        O.append(o)
    W_ = 2000; x = y = h = k = 0; S = Image.new('RGB', (W_, 2000), (60, 60, 60))
    for o in O:
        if x + o.width > W_: x = 0; y += h + 6; h = 0
        if y + o.height > 2000: S.save(A / f'tmp/套_{v}_{k}.png'); k += 1; S = Image.new('RGB', (W_, 2000), (60, 60, 60)); x = y = h = 0
        S.paste(o, (x, y)); x += o.width + 10; h = max(h, o.height)
    S.crop((0, 0, W_, y + h)).save(A / f'tmp/套_{v}_{k}.png'); print(k + 1, '页')
