#!/usr/bin/env python3
"""地下城技能特效、掉落的光、旋转的人（2026-12-23，codex 画）：art-inbox/2026-12-23-dungeon/ → public/sprites/dungeon/{fx,hero}/
python3 scripts/ship-dgfx.py [名字…]（不写就切文件夹里全部）
特效切成一行几格（每格中心就是原来那格的中心）；人是正面、背面两格（中心是两脚中间，脚踩在底边上 4%）"""
import sys, glob, os, importlib.util
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{ROOT}/art-inbox/2026-12-23-dungeon'; OUT = f'{ROOT}/public/sprites/dungeon'
ROW = {'fx_sunbeam', 'fx_thunder'}                                          # 一行 4 格，其余 2×2
SOLID = {'fx_seedbomb': (0, 1), 'fx_seedshield': (0, 3), 'fx_earthwall': (0, 1, 2, 3), 'fx_breaker': (0,), 'fx_smash': (0, 1, 2), 'fx_comet': (0, 1), 'fx_vine': (0, 1, 2, 3), 'fx_frost': (0, 1, 2)}  # 哪几格里有深颜色的实物，不能整个半透明（护盾中间两格是透亮的，不算实物）
WIDE = {'fx_whirl': 420, 'fx_whirl_end': 420}                                # 每格多宽（像素），其余 320
def alpha(a, solid):
    a = a.astype(np.float32); mx = a.max(2); lum = np.clip((mx - 12) / 120, 0, 1)
    if solid:
        lab, _ = ndimage.label(mx < 26); edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); out = np.isin(lab, edge[edge > 0])
        l2, _ = ndimage.label(mx < 12); sz = np.bincount(l2.ravel()); sz[0] = 0; out |= (sz > 140)[l2]       # 围在里面的黑底，小块的也要去掉，不然边上一坨黑
        near = ndimage.binary_dilation(out, iterations=9); al = np.where(out, 0, np.where(near, lum, 1.0))
    else: al = lum
    col = np.where(al[..., None] > 0.02, np.minimum(255, a / np.maximum(al[..., None], 0.02)), 0) if not solid else np.where(near[..., None] & (al[..., None] > 0.02), np.minimum(255, a / np.maximum(al[..., None], 0.35)), a)
    return np.dstack([col, al * 255]).astype(np.uint8)
def shrink(im, w):
    p = np.asarray(im).astype(np.float32); p[..., :3] *= p[..., 3:] / 255; h = round(im.height * w / im.width)
    q = np.dstack([np.asarray(Image.fromarray(p[..., k]).resize((w, h), Image.LANCZOS)) for k in range(4)]); q[..., :3] = q[..., :3] / np.maximum(q[..., 3:], 1) * 255
    return Image.fromarray(np.clip(q, 0, 255).astype(np.uint8))
def fx(key, rgb):
    H, W = rgb.shape[:2]; c, r = (4, 1) if key in ROW else (2, 2); cw, ch = W // c, H // r
    cells = [alpha(rgb[j * ch:(j + 1) * ch, i * cw:(i + 1) * cw], j * c + i in SOLID.get(key, ())) for j in range(r) for i in range(c)]
    m = np.max([x[..., 3] for x in cells], 0) > 14; ys, xs = np.nonzero(m); hx = min(cw // 2, max(cw / 2 - xs.min(), xs.max() - cw / 2) + 3); hy = min(ch // 2, max(ch / 2 - ys.min(), ys.max() - ch / 2) + 3); hx, hy = int(hx), int(hy)
    ims = [shrink(Image.fromarray(x[ch // 2 - hy:ch // 2 + hy, cw // 2 - hx:cw // 2 + hx]), WIDE.get(key, 320)) for x in cells]
    o = Image.new('RGBA', (sum(i.width for i in ims), ims[0].height)); [o.paste(i, (k * ims[0].width, 0)) for k, i in enumerate(ims)]
    save(o, f'fx/{key[3:]}.webp', f'每格 {ims[0].size}，占原来那格的 {hx * 2 / cw:.2f}×{hy * 2 / ch:.2f}')
def loot(key, rgb):  # 纯光：颜色提到最亮，明暗全放进透明度，叠在草地上才不发褐
    a = rgb.astype(np.float32); mx = a.max(2); al = np.clip((mx - 12) / 225, 0, 1); col = a / np.maximum(mx[..., None], 1) * 255
    save(shrink(Image.fromarray(np.dstack([col, al * 255]).astype(np.uint8)), 260), f'{key}.webp', '')
def spin(key, rgb):
    sp = importlib.util.spec_from_file_location('sa', f'{ROOT}/scripts/ship-awaken.py'); sa = importlib.util.module_from_spec(sp); sp.loader.exec_module(sa); a = np.asarray(sa.unwhite(rgb))
    W = a.shape[1]; col = (a[..., 3] > 40).any(0); mid = [x for x in range(int(W * .4), int(W * .7)) if not col[x]]; cut = mid[len(mid) // 2]; hs = []
    for part in (a[:, :cut], a[:, cut:]):
        ys, xs = np.nonzero(part[..., 3] > 40); y0, y1 = ys.min(), ys.max(); foot = xs[ys > y1 - (y1 - y0) * .1]; hs.append((part, y0, y1, xs.min(), xs.max(), (foot.min() + foot.max()) / 2))
    hh = max(h[2] - h[1] for h in hs); hw = int(max(max(h[5] - h[3], h[4] - h[5]) for h in hs)) + 4; o = Image.new('RGBA', (hw * 4, int(hh * 1.04)))
    for k, (p, y0, y1, x0, x1, fxx) in enumerate(hs): o.alpha_composite(Image.fromarray(p[y0:y1 + 1, x0:x1 + 1]), (int(k * 2 * hw + hw - (fxx - x0)), hh - (y1 - y0) - 1))
    save(shrink(o, round(o.width * 300 / o.height)), f'hero/{key}.webp', '')
def save(im, name, more):
    p = f'{OUT}/{name}'; os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p, quality=86, method=6); print(f'✓ {name} {im.size} {os.path.getsize(p) // 1024}KB {more}')
if __name__ == '__main__':
    for f in sorted(glob.glob(f'{SRC}/*.png')):
        k = os.path.basename(f)[:-4]
        if sys.argv[1:] and k not in sys.argv[1:] : continue
        rgb = np.asarray(Image.open(f).convert('RGB')); (fx if k.startswith('fx_') else loot if k.startswith('loot_') else spin)(k, rgb)
