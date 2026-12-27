# -*- coding: utf-8 -*-
"""登山越野车、冰火兄弟（12-26，任务单 49）：art-inbox/2026-12-26-hill/<名字>.png → public/sprites/play/，切完把名字写进 play2-real.txt，再跑 ship-play.py 登记
python3 -W ignore scripts/ship-hill.py [名字…]（全部约 6 秒）
  车身按两根轮轴对齐：五辆车的轴距在格子里一样长、一样高（BASE、AXLE），游戏里轮子才正好落进轮拱；换了原图要重量 CAR
  墙自己就接得上：一张 = 4×4 格，游戏里连着铺，砖是整面连起来的；土、地皮、池水的接缝在这里补"""
import os, sys, importlib.util
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageFilter
from scipy import ndimage
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); LAN = Image.LANCZOS; SRC = f'{R}/art-inbox/2026-12-26-hill'
_s = importlib.util.spec_from_file_location('play3', f'{R}/scripts/ship-play3.py'); P = importlib.util.module_from_spec(_s); _s.loader.exec_module(P); P.SRC = P.RD.SRC = SRC
RD, REAL, raw, box, sc, cells, sheet, foot, mid, save = P.RD, P.REAL, P.raw, P.box, P.sc, P.cells, P.sheet, P.foot, P.mid, P.save
RD.DROP['duo_item'] = [(731, 494), (782, 493), (829, 493), (866, 494), (866, 588), (777, 383)]  # 铁栅栏的缝
CAR = [(281, 864, 735), (272, 831, 753), (281, 845, 736), (289, 881, 743), (282, 863, 741)]  # 后轴 x、前轴 x、轴心 y（原图）
CW, CH, BASE, AXLE = 400, 300, 182, 276  # 车身一格多大、轴距多长、轴心在第几行；hill.js 的 CARW = CW / BASE * L


def hill_car():
    body, wheel, full = [], [], []
    for i, (a, b, y) in enumerate(CAR):
        im = RD.clear(f'hill_car{i + 1}'); k = BASE / (b - a); c = im.crop((0, 0, 1230, im.height)); x, t, r, d = c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox(); c = c.crop((x, t, r, d)); px, py = CW / 2 - ((a + b) / 2 - x) * k, AXLE - (y - t) * k; c = sc(c, k); assert px > -3 and py > -3 and px + c.width < CW + 3, (i, px, py, c.size)
        w = box(im.crop((1230, 0, im.width, im.height))); o = Image.new('RGBA', (CW, CH)); o.alpha_composite(c, (max(0, round(px)), max(0, round(py)))); body.append((o, 0, 0)); wheel.append((w.resize((156, 156), LAN), 2, 2))
        f = Image.new('RGBA', (CW, 340)); f.paste(o, (0, 0)); m = w.resize((116, 116), LAN); [f.alpha_composite(m, (round(CW / 2 + s * BASE / 2 - 58), AXLE - 58)) for s in (-1, 1)]; full.append((f.resize((282, 240), LAN), 0, 0))
    S = [Image.new('RGBA', (282, 282)) for _ in full]; [s.paste(f[0], (0, 40)) for s, f in zip(S, full)]
    return '　'.join((sheet(body, 5, CW, CH, 'hill_car'), sheet(wheel, 5, 160, 160, 'hill_wheels'), sheet([(s, 0, 0) for s in S], 5, 282, 282, 'hill_full'), save(wheel[0][0], 'hill_wheel')))


def hill_far(): return '　'.join(save(raw(f'hill_far{i}').resize((1500, 500), LAN), f'hill_far{i}', 80) for i in range(1, 6))


def seam(a, ov):  # 左右接起来：右边多出来的一条，沿着差别最小的弯线盖到左边（石头不会被切出直线）
    a = a.astype(float); W = a.shape[1]; o = a[:, :W - ov].copy(); e = ((a[:, :ov] - a[:, W - ov:]) ** 2).sum(-1); e[:, :8] = e[:, -8:] = 1e9; c = e.copy()
    for y in range(1, len(c)): p = np.pad(c[y - 1], 1, constant_values=1e12); c[y] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
    x = int(c[-1].argmin()); cut = np.zeros(len(c))
    for y in range(len(c) - 1, -1, -1):
        cut[y] = x
        if y: lo = max(0, x - 1); x = lo + int(c[y - 1][lo:x + 2].argmin())
    t = np.clip((np.arange(ov)[None] - cut[:, None]) / 3 + .5, 0, 1)[..., None]; o[:, :ov] = a[:, W - ov:] * (1 - t) + a[:, :ov] * t; return o


COST = []  # 每条接缝切坏了多少，find 时用来挑种子
def quilt(a, N=560, S=200, G=4, seed=1):  # 从 a 里挑小块拼成一大张，四边都接得上；每两块之间沿差别最小的弯线接，花纹不会一排排重复
    rnd = np.random.default_rng(seed); step = N // G; ov = S - step; C = np.zeros((N, N, 3)); M = np.zeros((N, N), bool); used = []; pos = [(y, x) for y in range(0, a.shape[0] - S + 1, 7) for x in range(0, a.shape[1] - S + 1, 7)]; small = np.stack([a[y:y + S:5, x:x + S:5] for y, x in pos])
    def line(e):  # e：高 × ov 的差别；返回每一行切在哪
        e = e ** 1.5 / 1e3; e[:, :3] = e[:, -3:] = 1e9
        for y in range(1, len(e)): p = np.pad(e[y - 1], 1, constant_values=1e12); e[y] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
        x = int(e[-1].argmin()); COST.append(float(e[-1][x])); cut = [x]
        for y in range(len(e) - 2, -1, -1): lo = max(0, x - 1); x = lo + int(e[y][lo:x + 2].argmin()); cut.append(x)
        return np.clip((np.arange(ov)[None] - np.array(cut[::-1])[:, None]) / 3 + .5, 0, 1)
    for gy in range(G):
        for gx in range(G):
            ix = np.ix_((gy * step + np.arange(S)) % N, (gx * step + np.arange(S)) % N); old, m = C[ix], M[ix]; ms = m[::5, ::5]; err = (((small - old[::5, ::5][None]) ** 2).sum(-1) * ms[None]).sum((1, 2)) / max(1, ms.sum())
            err = err + np.array([sum(1500 * max(0, 1 - np.hypot(y - v, x - u) / 90) for v, u in used) for y, x in pos]) + rnd.random(len(pos)) * 60; y, x = pos[int(err.argmin())]; used.append((y, x)); P_ = a[y:y + S, x:x + S].astype(float); d = ((P_ - old) ** 2).sum(-1); k = np.ones((S, S)); mid_ = S // 2
            if m[mid_, 5]: k[:, :ov] = np.minimum(k[:, :ov], line(d[:, :ov]))
            if m[mid_, -5]: k[:, -ov:] = np.minimum(k[:, -ov:], line(d[:, ::-1][:, :ov])[:, ::-1])
            if m[5, mid_]: k[:ov] = np.minimum(k[:ov], line(d[:ov].T).T)
            if m[-5, mid_]: k[-ov:] = np.minimum(k[-ov:], line(d[::-1][:ov].T).T[::-1])
            k = np.where(m, k, 1)[..., None]; C[ix] = old * (1 - k) + P_ * k; M[ix] = True
    return C


def soil(i): x = (13, 447, 881, 1315, 1749)[i - 1]; j = quilt(np.asarray(raw('hill_soil'))[140:550, x:x + 410].astype(float), seed=SEED.get(i, 1)); v = j.mean((0, 1)); return save(Image.fromarray(np.clip((v + (j - v) * .62) * .96, 0, 255).astype('uint8')), f'hill_soil{i}', 80)  # 压淡一点，别和车抢眼
SEED = {1: 36, 2: 34, 3: 3, 4: 8, 5: 36}  # 各试了 40 种，挑切坏最少的
def hill_soil1(): return soil(1)
def hill_soil2(): return soil(2)
def hill_soil3(): return soil(3)
def hill_soil4(): return soil(4)
def hill_soil5(): return soil(5)


TURF = [(0, 181, 64, 1194), (181, 329, 222, 1032), (329, 473, 150, 1150), (473, 632, 178, 1105), (632, 779, 208, 1116), (779, 924, 90, 1203), (924, 1071, 162, 1163), (1071, 1254, 146, 1100)]  # 每条的上下、左右（两头长得像的地方）
def hill_turf():
    im = np.asarray(RD.clear('hill_turf')).astype(float); out = []
    for n, (t, b, l, r) in enumerate(TURF):
        a = im[t:b, l:r].copy(); a[..., :3] *= a[..., 3:] / 255; ov = 24; u = (np.arange(ov) / ov)[None, :, None]; o = a[:, :-ov].copy(); o[:, :ov] = a[:, -ov:] * (1 - u) + a[:, :ov] * u; k = 512 / o.shape[1]; k = min(k, .52); al = np.maximum(o[..., 3:], 1e-6); j = Image.fromarray(np.dstack([np.clip(o[..., :3] * 255 / al, 0, 255), o[..., 3]]).astype('uint8')).resize((512, round((b - t) * k)), LAN)
        q = np.asarray(j).astype(float); top = int(np.median([np.nonzero(q[:, x, 3] > 128)[0][0] for x in range(0, 512, 4)])); y = 27 - top; c = np.zeros((90, 512, 4)); h = min(90 - max(0, y), len(q) - max(0, -y)); c[max(0, y):max(0, y) + h] = q[max(0, -y):max(0, -y) + h]
        if n < 7: end = max(np.nonzero((c[..., 3] > 128).sum(1) > 300)[0]); c[..., 3] *= np.clip((end - 3 - np.arange(90)) / 20, 0, 1)[:, None]  # 底边慢慢化进土里，不留一圈描边；木板桥要整条
        out.append((Image.fromarray(c.astype('uint8')), 0, 0))
    return sheet(out, 1, 512, 90, 'hill_turf')


def hill_item():  # 会滚的大 Boss（石头、雪球、木头）放正中间转；蜗牛、月亮怪脚踩在第 214 行
    c = cells('hill_item', 5, 2); fit = lambda j, m: sc(j, m / max(j.size)); o = []
    for i, j in enumerate(c): o.append(foot(fit(j, 234), 240, 4) if i == 1 else foot(sc(j, min(226 / j.width, 208 / j.height)), 240, 26) if i in (3, 6) else mid(fit(j, 206 if i in (2, 4, 5) else 230), 240))
    return sheet(o, 5, 240, 240, 'hill_item')


def hill_part(): return sheet([mid(sc(j, 124 / max(j.size)), 130) for j in cells('hill_parts', 4, 1)], 4, 130, 130, 'hill_part')


def poster():  # 原图是 16∶9，要 6∶5：左右裁掉空的，上面不够的补一截（天空接着渐变，石头拱门照镜子）
    def up(j, x, w, sky):
        a = np.asarray(j)[:, x:x + w].astype(float); n = round(w / 1.2) - len(a)
        if sky: e = np.asarray(Image.fromarray(a[:8].astype('uint8')).filter(ImageFilter.GaussianBlur(6))).astype(float).mean(0); s = np.stack([ndimage.gaussian_filter1d(e[:, i], 130, mode='nearest') for i in range(3)], -1); u = np.clip(np.arange(n)[::-1] / 200, 0, 1)[:, None, None]; u = u * u * (3 - 2 * u); t = e[None] * (1 - u) + s[None] * u
        else: t = np.asarray(Image.fromarray(a[:104].astype('uint8')).resize((w, n), LAN))[::-1].astype(float)
        return Image.fromarray(np.clip(np.vstack([t, a]), 0, 255).astype('uint8')).resize((640, 533), LAN)
    return save(up(raw('hill_poster'), 272, 1400, 1), 'hill', 84) + '　' + save(up(raw('duo_poster'), 345, 1290, 0), 'duo', 84)


def duo_wall():
    out = []
    for i in range(1, 5): j = raw(f'duo_wall{i}'); out.append(save(j.resize((640, 640), LAN), f'duo_wall{i}', 82)); b = np.asarray(j.resize((512, 512), LAN)).astype(float); g = b.mean(-1, keepdims=True); out.append(save(Image.fromarray(np.clip((g + (b - g) * .7) * (.3 if i < 4 else .26) + (14, 13, 22), 0, 255).astype('uint8')), f'duo_back{i}', 76))
    return '　'.join(out)


def duo_liq():  # 每种一条：256 像素 = 两格，自己接得上，后面多带一格；游戏里连着流
    im = np.asarray(raw('duo_liq')); o = np.zeros((80, 1152, 3), 'uint8')
    for i, (x, y) in enumerate(((40, 60), (764, 60), (1488, 60))): a = np.clip(seam(im[y:y + 180, x:x + 644], 90), 0, 255).astype('uint8'); j = np.asarray(Image.fromarray(a).resize((256, 80), LAN)); o[:, i * 384:i * 384 + 384] = np.hstack([j, j[:, :128]])
    return save(Image.fromarray(o), 'duo_liq', 86)


def duo_item():
    c = cells('duo_item', 5, 3); D = 160; w = lambda j, n: sc(j, n / j.width); h = lambda j, n: sc(j, n / j.height); full = lambda j, a, b: j.resize((a, b), LAN); at = lambda j, y: (j, (D - j.width) / 2, y)
    bars = c[7]; fan = box(Image.open(f'{R}/public/sprites/play/jump_plat.webp').convert('RGBA').crop((180, 0, 360, 170)))  # 风口：借「一路往上跳」带螺旋桨的板子，冰板看不出会吹风
    o = [foot(h(c[0], 154), D, 0), foot(h(c[1], 154), D, 0), foot(w(c[2], 140), D, 0), foot(w(c[3], 140), D, 0), foot(w(c[4], 140), D, 0), foot(w(c[5], 140), D, 0), mid(full(c[6], 156, 156), D), mid(full(bars, 118, 158), D), at(full(c[8], 158, 52), 20), foot(w(fan, 150), D, 0), mid(sc(c[10], 156 / max(c[10].size)), D), mid(full(c[11], 152, 156), D), foot(sc(c[12], min(156 / c[12].width, 156 / c[12].height)), D, 0), mid(h(c[13], 148), D), mid(h(c[14], 148), D)]
    return sheet(o, 5, D, D, 'duo_item')


JOBS = [hill_car, hill_far, hill_soil1, hill_soil2, hill_soil3, hill_soil4, hill_soil5, hill_turf, hill_item, hill_part, poster, duo_wall, duo_liq, duo_item]


def one(n): RD.done.clear(); return globals()[n](), list(RD.done)


if __name__ == '__main__':
    todo = [f.__name__ for f in JOBS if not sys.argv[1:] or f.__name__ in sys.argv[1:]]; got = []
    with ProcessPoolExecutor(5) as ex:
        for t, d in ex.map(one, todo): got += d; print(t)
    have = set(open(REAL).read().split()); open(REAL, 'w').write('\n'.join(sorted(have | set(got))) + '\n')
