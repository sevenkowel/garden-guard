# -*- coding: utf-8 -*-
"""飞机大战的图（12-26）：python3 scripts/ship-plane.py [sky|me|elite|shot|ball …]（不写全做，约 20 秒），做完再跑一次 scripts/ship-play.py 登记
sky_<地图>：冒险的长地图改成上下接得上的（找一条最不显眼的缝，别用上下翻转，树会倒过来）
plane_me1～5：五架新飞机，一行三个样子。codex 的图到了（art-inbox/2026-12-26-plane/play_plane_me<几>.png）就切它，没到先拿叶子号换颜色
plane_elite：五种敌机的精英版；plane_shot：十二种主炮的子弹，机头朝上、外面一圈亮边；plane_ball：敌人的子弹，一律红的带白边"""
import os, sys, importlib.util
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{R}/public/sprites/play'; OLD = f'{R}/art-inbox/2026-12-25-play'; NEW = f'{R}/art-inbox/2026-12-26-plane'
MAPS = 'day pool tomb night kaiju hard_day hard_pool hard_tomb hard_night hard_kaiju nm_day nm_pool nm_tomb nm_night nm_kaiju'.split()


def load(name):
    s = importlib.util.spec_from_file_location(name, f'{R}/scripts/{name}.py'); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m


def save(im, n, q=86):
    p = f'{OUT}/{n}.webp'; im.save(p, quality=q, method=6); os.chmod(p, 0o644); print(n, im.size, os.path.getsize(p) // 1024, 'KB')


def path(cost):  # 从左到右走一条最省的路，每列一个高度
    h, w = cost.shape; c = cost.copy(); back = np.zeros((h, w), int)
    for x in range(1, w):
        p = np.pad(c[:, x - 1], 1, constant_values=1e18); k = np.argmin([p[:-2], p[1:-1], p[2:]], axis=0); back[:, x] = k - 1; c[:, x] += np.min([p[:-2], p[1:-1], p[2:]], axis=0)
    y = int(np.argmin(c[:, -1])); best = c[y, -1]; ys = [y]
    for x in range(w - 1, 0, -1): y = y + back[y, x]; ys.append(y)
    return best / w, np.array(ys[::-1])


def calm(a, R=46):  # 原图拼接的地方有一道一道的横线：把线两边的明暗差摊到上下几十行里，线就没了
    a = a.copy(); H = len(a); d = np.roll(a, -1, 0) - a; e = np.abs(np.median(d, axis=1)).max(1); rows = [int(r) for r in np.argsort(e)[::-1][:14] if e[r] > 3.2]
    for r in rows:
        d = np.roll(a, -1, 0)[r] - a[r]; low = nd.median_filter(d, size=(121, 1), mode='nearest'); low = nd.gaussian_filter1d(low, 20, axis=0)
        for j in range(R): w = 0.5 * (1 - j / R) ** 1.5; a[(r - j) % H] += low * w; a[(r + 1 + j) % H] -= low * w
    y = np.median(a[:, W0(a):-W0(a)], axis=1).mean(1); dip = nd.gaussian_filter1d(y, 14, mode='wrap') - y; r = int(np.argmax(dip))
    if dip[r] > 4:  # 一条细细的深色线：拿上面 34 行的地面盖住，明暗对齐，两边的树不动
        x = np.arange(a.shape[1]); wx = np.clip(np.minimum(x - 96, a.shape[1] - 97 - x) / 40, 0, 1)[None, :, None]; lo = nd.gaussian_filter1d(a, 16, axis=0, mode='wrap')
        for j in range(-15, 16): k = (r + j) % H; s = (r + j - 34) % H; w = np.clip((16 - abs(j)) / 7, 0, 1) * wx[0]; a[k] = a[k] * (1 - w) + np.clip(a[s] - lo[s] + (lo[(r - 22) % H] * (15 - j) + lo[(r + 22) % H] * (15 + j)) / 30, 0, 255) * w
    return a


W0 = lambda a: a.shape[1] // 4


def sky(k):
    im = Image.open(f'{R}/public/sprites/adventure/{k}_tall.webp').convert('RGB'); a = np.asarray(im).astype(float); s = 4; q = np.asarray(im.resize((im.width // s, im.height // s), Image.BOX)).astype(float); H = q.shape[0]; best = None
    for t in range(0, 81, 5):
        for b in range(0, 81, 5):
            z = q[t:H - b]; n = len(z)
            for ov in (28, 36, 44, 56):
                if n - ov < H * 0.68: continue
                c, _ = path(((z[:ov] - z[n - ov:]) ** 2).sum(2)[2:-2]); c *= 1 + (t + b) / 500
                if best is None or c < best[0]: best = (c, t, b, ov)
    c, t, b, ov = best; z = a[t * s:len(a) - b * s]; n = len(z); ov *= s; e = ((z[:ov] - z[n - ov:]) ** 2).sum(2); e = nd.uniform_filter(e, 9); e[:12] = e[-12:] = 1e9; _, ys = path(e); yy = np.arange(ov)[:, None]; m = np.clip((yy - ys[None]) / 18 + 0.5, 0, 1)[..., None]
    out = z[:n - ov].copy(); out[:ov] = z[n - ov:] * (1 - m) + z[:ov] * m; out = calm(out); o = Image.fromarray(np.clip(out, 0, 255).astype('uint8')); save(o, f'sky_{k}', 82); return o


def cells(f, per, S):
    AW = load('ship-awaken'); SH = load('ship-sport'); a = np.asarray(AW.unwhite(np.asarray(Image.open(f).convert('RGB')), solid=True)).copy(); al = a[..., 3] > 30; lab, k = nd.label(nd.binary_dilation(al, iterations=3)); sz = np.bincount(lab.ravel()); cen = nd.center_of_mass(al, lab, range(1, k + 1)); H = al.shape[0]
    big = [i for i in range(1, k + 1) if sz[i] > al.size * 0.004]; big.sort(key=lambda i: (int(cen[i - 1][0] * len(per) / H), cen[i - 1][1])); assert len(big) == sum(per), (f, len(big)); dist = [nd.distance_transform_edt(lab != i) for i in big]; own = {i: [i] for i in big}
    for i in range(1, k + 1):
        if sz[i] >= 60 and i not in own: own[big[int(np.argmin([d[int(cen[i - 1][0]), int(cen[i - 1][1])] for d in dist]))]].append(i)
    cut = []
    for i in big: m = np.isin(lab, own[i]) & al; ys, xs = np.nonzero(m); b = a.copy(); b[~m] = 0; cut.append(Image.fromarray(b[ys.min():ys.max() + 1, xs.min():xs.max() + 1]))
    z = (S - 6) / max(max(c.size) for c in cut); return [SH.shrink(c, (round(c.width * z), round(c.height * z))) for c in cut]


def grid(f, cols, rows, S):  # 一个图标分成好几块的（音波、尾巴），按格子归堆：每一块看重心在哪一格
    AW = load('ship-awaken'); SH = load('ship-sport'); a = np.asarray(AW.unwhite(np.asarray(Image.open(f).convert('RGB')), solid=True)).copy(); al = a[..., 3] > 24; lab, k = nd.label(al); H, W = al.shape; cen = nd.center_of_mass(al, lab, range(1, k + 1)); sz = np.bincount(lab.ravel()); to = np.full(k + 1, -1)
    for i, (y, x) in enumerate(cen, 1):
        if sz[i] >= 40: to[i] = int(y * rows / H) * cols + int(x * cols / W)
    cell = to[lab]; cut = []
    for n in range(cols * rows): m = cell == n; ys, xs = np.nonzero(m); b = a.copy(); b[~m] = 0; cut.append(Image.fromarray(b[ys.min():ys.max() + 1, xs.min():xs.max() + 1]))
    z = (S - 6) / max(max(c.size) for c in cut); return [SH.shrink(c, (round(c.width * z), round(c.height * z))) for c in cut]


def strip(l, S):
    o = Image.new('RGBA', (S * len(l), S))
    for i, c in enumerate(l): o.alpha_composite(c, (i * S + (S - c.width) // 2, (S - c.height) // 2))
    return o


def tint(im, hue, sat=1.0, val=1.0, lo=50, hi=170):  # 只换绿色的部分
    a = np.asarray(im.convert('RGBA')); h = np.asarray(Image.fromarray(a[..., :3]).convert('HSV')).astype(float).copy(); d = h[..., 0] * 360 / 255; m = np.clip(np.minimum(d - lo, hi - d) / 14, 0, 1) * (h[..., 1] > 50); k = h.copy()
    k[..., 0] = ((hue + (d - 95) * 0.3) % 360) * 255 / 360; k[..., 1] = np.clip(h[..., 1] * sat, 0, 255); k[..., 2] = np.clip(h[..., 2] * val, 0, 255); f = lambda x: np.asarray(Image.fromarray(x.astype('uint8'), 'HSV').convert('RGB')).astype(float); m = m[..., None]
    return Image.fromarray(np.dstack([f(h) * (1 - m) + f(k) * m, a[..., 3]]).astype('uint8'))


def halo(c, S, px, color=(255, 255, 255)):  # 外面包一圈亮边，再软软地散开一点
    c = c.copy(); c.thumbnail((S - px * 4, S - px * 4), Image.LANCZOS); o = Image.new('RGBA', (S, S)); o.alpha_composite(c, ((S - c.width) // 2, (S - c.height) // 2)); al = np.asarray(o)[..., 3].astype(float) / 255; d = nd.distance_transform_edt(al < 0.5); ring = np.clip(px + 0.5 - d, 0, 1); soft = np.exp(-np.maximum(0, d - px) / (px * 0.8)) * 0.5; g = np.maximum(ring, soft * (d < px * 2.4)); e = np.dstack([np.full((S, S), v) for v in color] + [g * 255]).astype('uint8'); b = Image.fromarray(e); b.alpha_composite(o); return b


def me():
    base = cells(f'{OLD}/play_plane_me.png', [3], 210); save(strip(base, 210), 'plane_me')
    for i, (h, s, v) in enumerate([(8, 1.05, 1.0), (28, 0.8, 0.8), (202, 0.85, 1.12), (276, 0.8, 0.95), (332, 0.72, 1.12)], 1):
        f = f'{NEW}/play_plane_me{i}.png'; save(strip(cells(f, [3], 210) if os.path.exists(f) else [tint(c, h, s, v) for c in base], 210), f'plane_me{i}')


def elite():
    f = f'{NEW}/play_plane_elite.png'; new = os.path.exists(f); l = cells(f if new else f'{OLD}/play_plane_foe.png', [3, 2], 320); save(strip(l, 320), 'plane_elite')


B = f'{R}/public/sprites/battle'; SHOT = ['fx_el_fire_shot', 'fx_el_ice_shot', 'fx_el_electric_shot', 'fx_star_shot', 'fx_mini_rocket', 'fx_moonwitch_shot', 'fx_grape_shot', 'fx_banana', 'fx_sound_shot']


def shot():  # 前 10 格是飞出去的，11、12 格（激光、太阳炮）只给机库当图标
    f = f'{NEW}/play_plane_shot.png'; up = lambda n: (lambda i: i.crop(i.getbbox()))(Image.open(f'{B}/{n}.webp').convert('RGBA').rotate(90, expand=True))
    if os.path.exists(f): l = grid(f, 4, 3, 160)
    else:
        l = [cells(f'{OLD}/play_plane_item.png', [5], 200)[0]] + [up(n) for n in SHOT]; z = up('cskin_laser_shot'); l.append(z.resize((round(z.width * 0.9), z.height // 2)).crop((0, 0, round(z.width * 0.9), z.height // 2))); l.append(Image.open(f'{B}/fx_sun_beam.webp').convert('RGBA').resize((128, 300)))
    save(strip([halo(c, 120, 5, (255, 255, 235)) for c in l], 120), 'plane_shot')


def ball():  # 圆的和尖的两种，都是红粉色
    b = cells(f'{OLD}/play_plane_item.png', [5], 200)[1]; r = tint(b, 345, 1.25, 1.05, 5, 60); d = Image.open(f'{B}/fx_el_earth_shot.webp').convert('RGBA').rotate(-90, expand=True); d = tint(d.crop(d.getbbox()), 345, 1.6, 1.15, 5, 75); save(strip([halo(r, 110, 7), halo(d, 110, 6)], 110), 'plane_ball')


def bot():  # 六架飞机变成的机器人：一张三格（变到一半、站好、开火）。三格照原图的位置切，换姿势时头和脚不会跳
    AW = load('ship-awaken'); SH = load('ship-sport')
    for i in range(6):
        f = f'{NEW}/play_plane_bot{i}.png'
        if not os.path.exists(f): continue
        rgb = np.asarray(Image.open(f).convert('RGB')); a = np.asarray(AW.unwhite(rgb, solid=True)).copy(); w = rgb.min(2) > 246; lab, k = nd.label(nd.binary_erosion(w, iterations=2) & (a[..., 3] > 200)); sz = np.bincount(lab.ravel()); hole = [q for q in range(1, k + 1) if sz[q] >= 20]
        if '--holes' in sys.argv: print(f'bot{i}', [(int(y), int(x), int(sz[q])) for q in hole for y, x in [nd.center_of_mass(lab == q)]])
        at = {q: nd.center_of_mass(lab == q) for q in hole} if i in DIG else {}; dig = np.isin(lab, [q for q in at if any(abs(at[q][0] - y) < 9 and abs(at[q][1] - x) < 9 for y, x in DIG[i])]); near = nd.binary_dilation(dig, iterations=8); mn = rgb.min(2).astype(float); al = np.clip((215 - mn) / 140, 0, 1); a[..., :3] = np.where((near & (mn > 70))[..., None], (58, 26, 12), a[..., :3]); a[..., 3] = np.where(near, np.minimum(a[..., 3], al * 255), a[..., 3]).astype('uint8'); W = a.shape[1] // 3; im = Image.fromarray(a)
        save(strip([SH.shrink(im.crop((c * W, 0, c * W + W, a.shape[0])), (300, 300)) for c in range(3)], 300), f'plane_bot{i}')


DIG = {2: [(448, 1692), (446, 1929), (508, 1668), (508, 1952)], 4: [(290, 1731), (291, 1887), (452, 1700), (453, 1918)], 5: [(301, 839), (303, 1570), (301, 1333), (303, 2050)]}  # 胳膊、腿围起来的白底：点名挖掉（图上的 y, x），眼白和白靴子不能挖；--holes 会列出来


def wing():
    f = f'{NEW}/play_plane_wing.png'
    if os.path.exists(f): save(strip(cells(f, [3, 3], 130), 130), 'plane_wing')


if __name__ == '__main__':
    todo = sys.argv[1:] or ['sky', 'me', 'elite', 'shot', 'ball', 'bot', 'wing']
    if 'sky' in todo:
        from concurrent.futures import ProcessPoolExecutor
        with ProcessPoolExecutor(4) as ex: list(ex.map(sky, MAPS))
    for k in ('me', 'elite', 'shot', 'ball', 'bot', 'wing'):
        if k in todo: globals()[k]()
