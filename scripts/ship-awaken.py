#!/usr/bin/env python3
"""把觉醒新图切好、抠底、转 webp（2026-12-22）。

原图（codex 出，art-inbox/2026-12-22-awaken/）：
  awaken_<植物>.png  白底，左边平时的样子、右边出招的样子
  ult_<植物>.png     黑底，大招用的大图
  skin_goku_fire_pea.png  皮肤试样，只有两个姿势，另外修成三个（skin_goku_fire.py）
原图（art-inbox/2026-12-23-skin/）：
  skin_<皮肤>_<植物>.png  白底，左中右三个姿势：平时、蓄力、出手 → public/sprites/skins/<皮肤>_<植物>_{idle,charge,breath}.webp
大招图的底色自己认：黑底、白底都行
结果（public/sprites/awaken/）：<植物>_a.webp（平时，方图，脚底在 85% 处）、<植物>_b.webp（出招，和平时同一个比例，图可能更大）、ult_<植物>.webp

用法: python3 scripts/ship-awaken.py [植物 或 皮肤_植物 …] [--sheet 预览图.jpg]
"""
import os
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image
from scipy import ndimage

SRC = 'art-inbox/2026-12-22-awaken'
SKIN = 'art-inbox/2026-12-23-skin'
REDO = {'awaken_duo_passion': 'art-inbox/2026-12-25-redo4'}  # 后来重画的：原图在别的文件夹（旧原图留着不动）
OUT = 'public/sprites/awaken'
SIZE = 448          # 平时那张的边长
FOOT = 0.85         # 脚底在图里的高度（和植物图一样）
GLOW = {'archmage'}  # 整张都是光的：按亮度变透明；别的只把外面的黑底去掉
FLY = {'thunder_phoenix'}  # 飞着出招、没有脚的：出招图按身体正中对齐

# 看着像空洞、其实是画上去的白（眼白、牙齿、高光、反应堆）：原图上的中心点，不挖
KEEP = {
    'awaken_duo_haw_stick': [(275, 317)],
    'awaken_duo_passion': [(455, 300), (195, 310), (365, 410), (1405, 325), (1185, 325), (410, 160), (1390, 160)],
    'awaken_fruit_cannon': [(1147, 540)],
    'awaken_grape_gatling': [(1122, 226), (603, 231), (1528, 231), (194, 249), (1056, 389), (1033, 563), (1645, 572), (128, 579), (724, 580), (615, 717), (1530, 719), (217, 721)],
    'skin_fenghuang_phoenix': [(1392, 466)],
    'skin_goku_blue_ice_pea': [(1448, 449)],
    'skin_goku_ssj_sun_pea': [(1434, 536), (794, 573)],
    'skin_hulu2_popcorn': [(1477, 530), (332, 534), (885, 547)],
    'skin_ironman_rocket': [(1217, 589), (215, 636), (795, 636), (1433, 636)],
    'skin_light_eyes_star': [(158, 394), (1328, 396), (733, 390)],
    'skin_mecha_full_tall_nut': [(238, 450), (1448, 513), (773, 518)],
    'skin_orb_space_rocket': [(88, 316)],
    'skin_zeta_focus_star': [(317, 443)],
}
DIG = {'awaken_duo_passion': [(496, 587), (241, 603)]}  # 太小、自动认不出的空隙：点名挖
SOLID = set('cherry rocket wisdom_star pineapple_bomb fruit_cannon volcano_nut duo_pepper'.split())  # 大招图里面全是实心的：只去外面的底
SOFT = set('duo_snow_pear sakura cosmic_gatling space_rocket'.split())  # 碎块、拖影很多的：越暗越透明，不留黑影
OLD6 = set('ice_pea dragon_fire corn archmage sun_god thunder_phoenix butter'.split())  # 第一批样板：里面的黑底按老标准去


def unwhite(rgb, keep=(), solid=False, dig=()):
    """白底变透明：和边界连着的白、以及角色里面围起来的纯白洞。"""
    a = rgb.astype(np.float32); mn = a.min(2); ch = a.max(2) - mn
    lab, _ = ndimage.label((mn > 236) & (ch < 14))
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); bg = np.isin(lab, edge[edge > 0])
    base = np.median(a[bg], axis=0)
    # 洞：和底色几乎一样、一大片都没有深浅变化，而且外面一圈是深色描边（白色高光外面是浅色，不能挖）
    hl, n = ndimage.label((np.abs(a - base).max(2) <= 3) & ~bg)
    if n and not solid:
        sz = ndimage.sum(np.ones_like(hl), hl, range(1, n + 1))
        box = ndimage.find_objects(hl)
        for i, s in enumerate(sz, 1):
            if s < 260: continue
            y, x = box[i - 1]
            if any(abs((x.start + x.stop) / 2 - kx) < 7 and abs((y.start + y.stop) / 2 - ky) < 7 for kx, ky in keep): continue
            y = slice(max(0, y.start - 8), y.stop + 8); x = slice(max(0, x.start - 8), x.stop + 8); one = hl[y, x] == i
            ring = ndimage.binary_dilation(one, iterations=7) & ~ndimage.binary_dilation(one, iterations=3)
            if np.median(mn[y, x][ring]) < 90: bg |= ndimage.binary_dilation(hl == i, iterations=2) & (mn > 236)
    if dig:  # 点名要挖的空隙（茎和叶子中间那种，外面不全是深色描边，自动认不出）
        dl, _ = ndimage.label(mn > 222); bg |= np.isin(dl, [dl[y, x] for x, y in dig if dl[y, x]])
    al = np.where(bg, 0.0, 1.0)
    band = ndimage.binary_dilation(bg, iterations=3) & ~bg
    inner = ndimage.minimum_filter(mn, 7)
    k = np.clip((base.min() - mn) / np.maximum(20, base.min() - inner), 0, 1)
    al[band] = k[band]
    col = np.where(al[..., None] > 0.02, (a - base * (1 - al[..., None])) / np.maximum(al[..., None], 0.02), 0)
    return np.dstack([np.clip(col, 0, 255), al * 255]).astype(np.uint8)


def unblack(rgb, glow, key=''):
    a = rgb.astype(np.float32); mx = a.max(2)
    lum = np.clip((mx - 10) / 150, 0, 1)
    if glow: al = np.clip((mx - 12) / 200, 0, 1)
    elif key in SOFT: al = np.clip((mx - 14) / 110, 0, 1); glow = True
    else:
        lab, _ = ndimage.label(mx < 40); edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
        out = np.isin(lab, edge[edge > 0]); 
        if key in OLD6: sz = np.bincount(lab.ravel()); sz[0] = 0; out |= (sz > 900)[lab]  # 里面围起来的黑底也去掉
        elif key not in SOLID: l2, _ = ndimage.label(mx < 12); sz = np.bincount(l2.ravel()); sz[0] = 0; out |= (sz > 1200)[l2]  # 要够黑、够大：深色描边不算
        near = ndimage.binary_dilation(out, iterations=14)
        al = np.where(out, 0, np.where(near, lum, 1.0))
    col = np.where(al[..., None] > 0.02, a / np.maximum(al[..., None], 0.02), 0) if glow else a
    return np.dstack([np.clip(col, 0, 255), al * 255]).astype(np.uint8)


def halves(im, n=2):
    """按连着的块分成 n 个姿势（从左到右）：每一块归到离它最近的那个大块。"""
    al = im[..., 3] > 40; lab, cnt = ndimage.label(ndimage.binary_dilation(al, iterations=3))
    sz = ndimage.sum(al, lab, range(1, cnt + 1)); com = ndimage.center_of_mass(al, lab, range(1, cnt + 1)); box = ndimage.find_objects(lab)
    big = sorted(np.argsort(-sz)[:n], key=lambda i: com[i][1])
    if len(big) < n or min(sz[i] for i in big) < sz.max() * 0.3: raise ValueError('姿势连在一起了')
    res = [np.zeros_like(im) for _ in range(n)]
    for i in range(cnt):
        if sz[i] < 30: continue
        c0, c1 = box[i][1].start, box[i][1].stop
        side = big.index(i) if i in big else int(np.argmin([max(box[b][1].start - c1, c0 - box[b][1].stop, 0) * 10 + abs((c0 + c1) / 2 - com[b][1]) * 0.1 for b in big]))
        m = lab == i + 1; res[side][m] = im[m]
    return res


def frame(im, scale, side, fly=False, foot=None):
    al = im[..., 3] > 40; ys, xs = np.where(al); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    low = (xs[ys > y1 - (y1 - y0) * 0.2]); cx = (x0 + x1) / 2 if fly else (np.percentile(low, 2) + np.percentile(low, 98)) / 2
    p = Image.fromarray(im[y0:y1, x0:x1]); w, h = round((x1 - x0) * scale), round((y1 - y0) * scale); p = p.resize((w, h), Image.LANCZOS)
    need = side
    if side is None:  # 出招那张：图放大到装得下
        need = max(SIZE, h / FOOT + 6, h / (1 - 0.15) + 6, 2 * max(cx - x0, x1 - cx) * scale + 8)
        need = int(np.ceil(need / 8) * 8)
    c = Image.new('RGBA', (need, need)); y = need * FOOT - h if not fly else (need * FOOT - SIZE * 0.42 - h / 2)
    x = need / 2 - (cx - x0) * scale; x = max(1, min(need - w - 1, x)) if side else x  # 平时那张：翅膀太宽就挪一挪，别裁掉
    c.paste(p, (round(x), round(y)), p); return c


def one(f):
    kind, _, key = f[:-4].partition('_'); p = f'{REDO[f[:-4]]}/{f}' if f[:-4] in REDO else f'{SRC}/{f}' if os.path.exists(f'{SRC}/{f}') else f'{SKIN}/{f}'; rgb = np.array(Image.open(p).convert('RGB'))
    if kind == 'ult':
        white = np.median(rgb[:12, :12]) > 200; im = Image.fromarray(unwhite(rgb, solid=key in SOLID) if white else unblack(rgb, key in GLOW, key)); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()); im.thumbnail((512, 512) if key in GLOW else (640, 640), Image.LANCZOS)
        p = f'{OUT}/ult_{key}.webp'; im.save(p, quality=78, method=6, alpha_quality=80); res = [(p, im)]
        if key == 'corn':  # 大火箭旁边有几颗小的：右上角那颗单独存一张，当 16 连发的小火箭
            s = Image.fromarray(unblack(rgb, False)).crop((int(rgb.shape[1] * 0.63), 0, rgb.shape[1], int(rgb.shape[0] * 0.33))); a = np.array(s); lab, n = ndimage.label(a[..., 3] > 30)
            a[lab != 1 + int(np.argmax(ndimage.sum(a[..., 3] > 30, lab, range(1, n + 1))))] = 0; s = Image.fromarray(a); s = s.crop(s.getbbox()); s.thumbnail((200, 200), Image.LANCZOS)
            q = f'{OUT}/ult_corn_s.webp'; s.save(q, quality=82, method=6); res.append((q, s))
        return res
    if kind == 'skin' and key != 'goku_fire_pea':
        try: ps = halves(unwhite(rgb, KEEP.get(f[:-4], ())), 3)
        except ValueError as e: print('!!', f, e); return []
        ys, xs = np.where(ps[0][..., 3] > 40); s = min(SIZE * 0.8 / (ys.max() - ys.min() + 1), SIZE * 0.94 / (xs.max() - xs.min() + 1)); res = []
        for im, t in zip(ps, ('idle', 'charge', 'breath')): q = frame(im, s, SIZE if t == 'idle' else None); q.save(f'public/sprites/skins/{key}_{t}.webp', quality=84, method=6); res.append((f'public/sprites/skins/{key}_{t}.webp', q))
        return res
    a, b = halves(unwhite(rgb, KEEP.get(f[:-4], ()), dig=DIG.get(f[:-4], ()))); ys, xs = np.where(a[..., 3] > 40)
    s = min(SIZE * 0.8 / (ys.max() - ys.min() + 1), SIZE * 0.94 / (xs.max() - xs.min() + 1))
    pre = f'{OUT}/{key}' if kind == 'awaken' else f'public/sprites/skins/{key}'; res = []
    if key == 'goku_fire_pea':  # 皮肤是三个姿势：_idle 平时、_charge 蓄力、_breath 出手张嘴（修图见 skin_goku_fire.py）
        from skin_goku_fire import poses
        qs = poses(frame(a, s, SIZE, False), frame(b, s, None, False))
        for t, q in zip(('idle', 'charge', 'breath'), qs): q.save(f'{pre}_{t}.webp', quality=86, method=6); res.append((f'{pre}_{t}.webp', q))
        return res
    for im, t, side in ((a, 'a', SIZE), (b, 'b', None)):
        q = frame(im, s, side, key in FLY and t == 'b'); q.save(f'{pre}_{t}.webp', quality=84, method=6); res.append((f'{pre}_{t}.webp', q))
    return res


def main():
    args = sys.argv[1:]; sheet = None
    if '--sheet' in args: i = args.index('--sheet'); sheet = args[i + 1]; del args[i:i + 2]
    fs = [f for f in sorted(os.listdir(SRC)) + (sorted(os.listdir(SKIN)) if os.path.isdir(SKIN) else []) if f.endswith('.png') and f.split('_')[0] in ('awaken', 'ult', 'skin') and (not args or f[:-4].partition('_')[2] in args)]
    with Pool(6) as pool: out = [x for r in pool.map(one, fs) for x in r]
    for p, im in out: print(p, im.size, f'{os.path.getsize(p) // 1024}KB')
    if sheet and out:
        n = 4; W = 330; c = Image.new('RGB', (W * n, W * ((len(out) + n - 1) // n)), (70, 120, 80))
        for i, (_, im) in enumerate(out): m = im.copy(); m.thumbnail((W, W)); c.paste(m, ((i % n) * W, (i // n) * W), m)
        c.save(sheet, quality=88)


if __name__ == '__main__': main()
