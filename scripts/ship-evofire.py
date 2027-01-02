#!/usr/bin/env python3
"""万象进化的火（2027-01-02，TAI-117）：python3 -W ignore scripts/ship-evofire.py
原图 art-inbox/2027-01-02-fire/out/，切成 public/sprites/evo/fr_*：橙（不带后缀）、_blue 苍蓝、_jade 金绿、_hot 大王的（更红）
  fr_fl  火苗 8 格一圈 × 5 种样子（一种一排）   fr_sc  地上烧裂的痕 6 种：上一排烧着、下一排快灭了
  fr_bu  炸开 6 格                              fr_ba  飞着的火球 6 格，头朝右                     fr_sm  一缕烟 8 格（不分颜色）
火是画在纯黑底上的：越黑越透，所以火尖自己化开，没有描边"""
import os, sys
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = f'{R}/public/sprites/evo'
SRC = next((p for p in (os.environ.get('SRC', ''), f'{R}/art-inbox/2027-01-02-fire') if p and os.path.isdir(p)), ''); os.path.isdir(SRC) or sys.exit('没有原图文件夹：SRC=…/2027-01-02-fire')
load = lambda n: np.array(Image.open(f'{SRC}/out/{n}.png').convert('RGBA')).astype(float) / 255

def unblack(a):
    """黑底 → 透明：亮的实、暗的透；边上的暗红提亮一点，压在浅石板上不发灰"""
    c = a[..., :3]; m = c.max(2); al = np.clip((m - 0.05) / 0.6, 0, 1) ** 0.9; k = np.maximum(m, 1e-3)[..., None]; c = c / k * np.clip(0.62 + 0.45 * k, 0, 1); return np.dstack([c.clip(0, 1), al])

def unbg(a):
    """石板色底 → 透明：焦痕变成半透明的深色，压在哪种地面上都对；裂缝里的红光留实"""
    c = a[..., :3]; bg = np.median(c[:40].reshape(-1, 3), 0); d = c - bg; al = np.maximum(np.where(d < 0, -d / bg, d / (1 - bg)).max(2) - 0.045, 0) / 0.955; glow = np.clip((c[..., 0] - c[..., 2] - 0.42) / 0.3, 0, 1) * np.clip((c[..., 0] - 0.55) / 0.25, 0, 1)
    al = np.maximum(al, glow); k = np.maximum(al, 1e-3)[..., None]; return np.dstack([((c - (1 - k) * bg) / k).clip(0, 1), al.clip(0, 1)]), glow

def put(cell, w, h, ax, ay, k):
    """一格：把 (ax, ay) 这个点放到 w×h 格子的底边正中（或正中），缩 k 倍"""
    im = Image.fromarray((cell * 255).round().astype(np.uint8)).convert('RGBa'); o = im.transform((w * 4, h * 4), Image.AFFINE, (1 / k / 4, 0, ax, 0, 1 / k / 4, ay), Image.BICUBIC); return o.resize((w, h), Image.LANCZOS).convert('RGBA')

def tint(im, to, soot=False):
    """换颜色。soot：只换裂缝和光，烟熏的褐色不动（不然蓝的像闪电、像冰）"""
    if not to: return im
    a = np.array(im).astype(float); o = a.copy(); r, g, b = a[..., 0].copy(), a[..., 1].copy(), a[..., 2].copy()
    if to == 'blue': a[..., 0], a[..., 1], a[..., 2] = b * 0.75 + g * 0.1, g * 0.85 + b * 0.1 + r * 0.17, r
    elif to == 'jade': # 翠绿的边、金黄的芯（照孔雀羽），不能是一片黄绿，那像草汁
        t = np.clip((g / np.maximum(r, 1) - 0.2) / 0.62, 0, 1); m = np.maximum(r, g); X = (0, 0.28, 0.5, 0.72, 1); S = ((0.03, 0.44, 0.3), (0.1, 0.68, 0.36), (0.72, 0.84, 0.25), (1, 0.84, 0.22), (1, 0.95, 0.58)); a[..., 0], a[..., 1], a[..., 2] = (np.interp(t, X, [q[n] for q in S]) * m for n in range(3))
    else: a[..., 0], a[..., 1], a[..., 2] = r * 0.97, g * 0.62, b * 0.72 + r * 0.05
    if soot: m = o[..., :3].max(2); w = np.clip(((m - o[..., :3].min(2)) / np.maximum(m, 1) - 0.5) / 0.25, 0, 1)[..., None] * np.clip((m - 70) / 70, 0, 1)[..., None]; a = a * w + o * (1 - w)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))

def done(s, n, tints=('', 'blue', 'jade', 'hot'), soot=False):
    for t in tints: p = f'{OUT}/{n}{t and "_" + t}.webp'; tint(s, t, soot).save(p, quality=84, method=6, alpha_quality=90); print(os.path.basename(p), s.size, os.path.getsize(p) // 1024, 'KB')

def sheet(a, cols, rows): H, W = a.shape[:2]; return [a[i // cols * H // rows:(i // cols + 1) * H // rows, i % cols * W // cols:(i % cols + 1) * W // cols] for i in range(cols * rows)]
def box(c, t=0.35): ys, xs = np.where(c[..., 3] > t); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

def flames():
    w, h = 112, 136; s = Image.new('RGBA', (w * 8, h * 5))
    for r, n in enumerate(('flA_b', 'flB_a', 'flB_b', 'flC_b', 'flD_b')):
        cs = sheet(unblack(load(n)), 4, 2); B = [box(c) for c in cs]; bot = [b[3] for b in B]; root = []
        for c, b in zip(cs, B): y = b[3]; band = c[y - 34:y - 4, :, 3].sum(0); root.append(float((band * np.arange(len(band))).sum() / band.sum()) if n != 'flC_b' else (b[0] + b[2]) / 2)
        L = max(max(q - b[0], b[2] - q) for q, b in zip(root, B)); T = max(b[3] - b[1] for b in B); k = min((w / 2 - 2) / L, (h - 6) / (T + 6)); print(n, '缩', round(k, 3), '高', round(T * k))
        for i, c in enumerate(cs): s.paste(put(c, w, h, root[i] - w / 2 / k, bot[i] + 5 - h / k, k), (i * w, r * h))
    done(s, 'fr_fl')

def scars():
    scar(0.62, ('', 'blue', 'jade')); scar(0.16, ('hot',)) # 大王的底下已经有红圈了，暖光少一点，别红成一片
def scar(LIT, tints):
    w, h = 220, 104; a, glow = unbg(load('gr_b')); s = Image.new('RGBA', (w * 6, h * 2)); H, W = glow.shape; g3 = sheet(np.dstack([glow] * 4), 2, 3)
    for i, c in enumerate(sheet(a, 2, 3)):
        x0, y0, x1, y1 = box(c, 0.12); k = (w - 4) / (x1 - x0); g = g3[i][..., :1]; ys = np.where(g[..., 0].sum(1) > 4)[0]; cy = (g[..., 0].sum(1) * np.arange(len(g))).sum() / g.sum() # 裂缝正中放到格子正中
        yy, xx = np.mgrid[:c.shape[0], :c.shape[1]]; u = (xx - (x0 + x1) / 2) / ((x1 - x0) / 2); v = (yy - cy) / ((x1 - x0) / 2 * h / w); rr = np.sqrt(u * u + v * v); lit = np.clip(1 - rr, 0, 1) ** 1.1 * LIT # 底下一圈暖光
        soot = c[..., :3].mean(2, keepdims=True) * np.array([1.12, 0.94, 0.8]); c[..., :3] = c[..., :3] * g + (c[..., :3] * 0.25 + soot * 0.75) * (1 - g) # 焦痕是烟熏的深褐色，别发红（像血）
        al = c[..., 3] + lit * (1 - c[..., 3]); hot = np.dstack([(c[..., :3] * c[..., 3:] + np.array([1, 0.56, 0.16]) * (lit * (1 - c[..., 3]))[..., None]) / np.maximum(al, 1e-3)[..., None], al])
        em = c.copy(); em[..., :3] = soot * 0.8 * (1 - g) + g * em[..., :3] * np.array([0.82, 0.36, 0.24]); em[..., 3] *= 0.8 # 只剩裂缝里一点红
        for r, q in enumerate((hot, em)): s.paste(put(q, w, h, (x0 + x1) / 2 - w / 2 / k, cy - h / 2 / k, k), (i * w, r * h))
    done(s, 'fr_sc', tints, soot=True)

def burst():
    w, h = 200, 168; cs = sheet(unblack(load('bu_a')), 3, 2); H, W = cs[0].shape[:2]; b = [box(c, 0.2) for c in cs]; X = max(max(W / 2 - q[0], q[2] - W / 2) for q in b); k = (w / 2 - 2) / X; s = Image.new('RGBA', (w * 6, h)); q = b[2]; cy = (q[1] + q[3]) / 2 + 14
    for i, c in enumerate(cs): s.paste(put(c, w, h, W / 2 - w / 2 / k, (b[i][1] + b[i][3]) / 2 - h / 2 / k if i == 0 else cy - h / 2 / k, k), (i * w, 0))
    done(s, 'fr_bu')

def ball():
    w, h = 176, 56; cs = sheet(unblack(load('ba_a')), 2, 3); s = Image.new('RGBA', (w * 6, h))
    for i, c in enumerate(cs): x0, y0, x1, y1 = box(c, 0.3); hd = c[:, x1 - 60:x1, 3]; ys = np.where(hd.max(1) > 0.5)[0]; k = (h - 4) / (ys.max() - ys.min() + 24); s.paste(put(c, w, h, x1 + 4 - w / k, (ys.min() + ys.max()) / 2 - h / 2 / k, k), (i * w, 0))
    done(s, 'fr_ba')

def smoke(src='sm_a', name='fr_sm'):
    w, h = 72, 104; cs = sheet(load(src), 4, 2); B = [box(c, 0.15) for c in cs]; T = max(b[3] for b in B) - min(b[1] for b in B); X = max(max(c.shape[1] / 2 - b[0], b[2] - c.shape[1] / 2) for c, b in zip(cs, B)); k = min((h - 4) / T, (w / 2 - 2) / X); bot = max(b[3] for b in B); s = Image.new('RGBA', (w * 8, h))
    for i, c in enumerate(cs): s.paste(put(c, w, h, c.shape[1] / 2 - w / 2 / k, bot + 2 - h / k, k), (i * w, 0))
    done(s, name, ('',))

def bird():
    """金绿火的火凤：翠绿边、金黄芯，和火一个颜色。由 gb_fire 的第一排（橙的）换"""
    im = Image.open(f'{OUT}/gb_fire.webp').convert('RGBA'); im = tint(im.crop((0, 0, im.width, im.height // 3)), 'jade'); im.save(f'{OUT}/gb_fire_jade.webp', quality=90, method=6); print('gb_fire_jade', im.size)

def wet():
    """水面上用的：fr_wa 映在水里的火光 6 种（格 220×104）、fr_st 白汽 8 格"""
    w, h = 220, 104; cs = sheet(unblack(load(PICK['wa'])), 2, 3); s = Image.new('RGBA', (w * 6, h)); b = [box(c, 0.1) for c in cs]
    for i, c in enumerate(cs): x0, y0, x1, y1 = b[i]; k = min((w - 4) / (x1 - x0), (h - 4) / (y1 - y0)); s.paste(put(c, w, h, (x0 + x1) / 2 - w / 2 / k, (y0 + y1) / 2 - h / 2 / k, k), (i * w, 0))
    done(s, 'fr_wa'); smoke(PICK['st'], 'fr_st')

def many():
    """大王的绿黏液 4 种形状 gp_goo（格 256×136）；蘑菇的雷云 cl_mush3：一排一个颜色（紫、蓝、玫红），三种形状（格 256×176，平底对齐）"""
    for n, c, r, w, h, o, foot in (('go', 2, 2, 256, 136, 'gp_goo', 0), ('cl', 3, 3, 256, 176, 'cl_mush3', 1)):
        cs = sheet(load(PICK[n]), c, r); cs = [clean(q) for q in cs]; b = [box(q, 0.3) for q in cs]; cols = 4 if n == 'go' else 3; s = Image.new('RGBA', (w * cols, h * (len(cs) // cols)))
        for i, q in enumerate(cs): x0, y0, x1, y1 = b[i]; k = min((w - 6) / (x1 - x0), (h - 6) / (y1 - y0)); s.paste(put(q, w, h, (x0 + x1) / 2 - w / 2 / k, (y1 + 3 / k - h / k) if foot else (y0 + y1) / 2 - h / 2 / k, k), (i % cols * w, i // cols * h))
        done(s, o, ('',))

def clean(c):
    """透明底上残留的淡灰点去掉"""
    c = c.copy(); c[..., 3] = np.where(c[..., 3] < 0.04, 0, c[..., 3]); return c

PICK = {'wa': 'wa_a', 'st': 'st_a', 'go': 'go_a', 'cl': 'cl_a'} # 每样画了两版，用哪版
todo = dict(flames=flames, scars=scars, burst=burst, ball=ball, smoke=smoke, bird=bird, wet=wet, many=many)
for n in sys.argv[1:] or todo: todo[n]()
