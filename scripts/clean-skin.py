#!/usr/bin/env python3
"""皮肤和攻击特效出图 → webp（public/sprites/skins/）。需要 numpy、Pillow、scipy。

用法（在仓库根目录）:
  python3 scripts/clean-skin.py ../garden-guard/art-inbox/skins public/sprites/skins [只处理的名字，比如 dyna hulu1]
重出了已有的图（文件名不变），记得把 public/sw.js 里的 SPRITES 版本号加一，平板才会重新下载。
新增的装饰皮肤 / 角色皮肤还要在 art.js 的 ACC_SKINS / CHAR_SKINS 里登记。

- 角色皮肤：和植物新图一样的构图——384 方图，内容高 ≤297、左右各 ≤178（以土堆中心为准），土堆底边 y=325
- 装饰皮肤 / 攻击特效：裁到内容边界，长边 ≤360（特效 ≤256），记下宽高比
- 清理：花环 / 剑客中间的灰白格子、披风中间的白圆、三张魂环光圈里的格子、盖亚两腿之间的格子；四边的小杂点
"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ACC = ['mini_crown', 'shades', 'bowtie', 'headphones', 'flower_crown', 'santa', 'pirate', 'ninja', 'dino', 'bamboo_hat',
       'cape', 'astronaut', 'swordsman', 'ice', 'shadow', 'gold', 'rainbow']
CLEAN = {  # 名字: (种子方式, 可穿过的浅色下限, 允许的色差)
    'flower_crown': ('checker', 205, 22), 'swordsman': ('checker', 205, 22),
    'ring100': ('checker', 212, 16, 6), 'ring1000': ('checker', 212, 16, 6), 'ring10000': ('checker', 212, 16, 6),
    'cape': ('center', 232, 14),
    'gaia': ('checker', 205, 22),  # 第 10 批重出的盖亚：两腿之间一小块格子
}


def neutral(a, lo, rng):
    rgb = a[..., :3].astype(np.int16)
    return ((rgb.max(-1) - rgb.min(-1)) <= rng) & (rgb.min(-1) >= lo) & (a[..., 3] > 0)


def checker_seeds(a):
    rgb = a[..., :3].astype(np.int16)
    L = rgb.mean(-1)
    nl = neutral(a, 150, 26) & (a[..., 3] >= 60)
    out = np.zeros(L.shape, bool)
    for s in range(6, 41, 2):
        hx = nl[:, :-2*s] & nl[:, s:-s] & nl[:, 2*s:] & (np.abs(L[:, :-2*s] - L[:, 2*s:]) <= 6) & (np.abs(L[:, :-2*s] - L[:, s:-s]) >= 10)
        hy = nl[:-2*s] & nl[s:-s] & nl[2*s:] & (np.abs(L[:-2*s] - L[2*s:]) <= 6) & (np.abs(L[:-2*s] - L[s:-s]) >= 10)
        m1 = np.zeros(L.shape, bool); m1[:, :-2*s] = hx
        m2 = np.zeros(L.shape, bool); m2[:-2*s] = hy
        out |= m1 & m2
    return out


def clean_region(a, how, lo, rng, min_seeds=40):
    passable = neutral(a, lo, rng)
    if how == 'checker':
        seeds = checker_seeds(a)
    else:
        h, w = passable.shape
        seeds = np.zeros_like(passable); seeds[h // 2 - 20:h // 2 + 20, w // 2 - 20:w // 2 + 20] = True
    lab, n = ndi.label(passable)
    # 只认格子种子够多的块：白色花瓣里偶尔会误判出几个种子
    cnt = ndi.sum(seeds & passable, lab, range(1, n + 1)); size = ndi.sum(passable, lab, range(1, n + 1))
    ids = [i + 1 for i in range(n) if cnt[i] >= max(min_seeds, (0.05 if min_seeds >= 40 else 0.01) * size[i]) or (how == 'center' and cnt[i] > 0)]
    region = np.isin(lab, ids)
    # 白色花瓣这类和格子连着的地方：先用开运算断开细连接，只留有种子的大块，再往回长 4px 补上贴边的格子
    opened = ndi.binary_opening(region, structure=np.ones((7, 7)))
    lab2, _ = ndi.label(opened)
    ids2 = np.unique(lab2[seeds & opened]); ids2 = ids2[ids2 > 0]
    if min_seeds < 40: ids2 = np.unique(lab2[region & opened]); ids2 = ids2[ids2 > 0]
    region = ndi.binary_dilation(np.isin(lab2, ids2), iterations=4) & region
    # 再收一圈：贴着清掉区域的浅色、低饱和像素（格子边缘的过渡色）
    near = ndi.binary_dilation(region, iterations=2) & ~region
    rgb = a[..., :3].astype(np.int16)
    soft = ((rgb.max(-1) - rgb.min(-1)) <= 30) & (rgb.min(-1) >= 200)
    region |= near & soft
    a[region, 3] = 0
    return int(region.sum())


def drop_specks(a, min_px=40):
    a[a[..., 3] < 6, 3] = 0
    m = a[..., 3] > 0
    lab, n = ndi.label(m, structure=np.ones((3, 3)))
    if n:
        sizes = ndi.sum(m, lab, range(1, n + 1))
        small = np.isin(lab, np.where(sizes < min_px)[0] + 1)
        a[small, 3] = 0


def bbox(al, t):
    ys, xs = np.where(al > t)
    return ys.min(), ys.max(), xs.min(), xs.max()


def to_webp(img, path, q=90):
    img.save(path, 'WEBP', quality=q, method=6)
    return os.path.getsize(path)


def char_skin(a):
    al = a[..., 3]
    top, bot, left, right = bbox(al, 40)
    band = al[bot - max(8, int((bot - top) * 0.10)):bot + 1] > 40
    cols = np.where(band.any(0))[0]
    cx = (cols.min() + cols.max()) / 2
    t2, _, l2, r2 = bbox(al, 8)
    t2 = min(t2, top)
    scale = min(297 / (bot - t2 + 1), 178 / max(cx - l2 + 1, r2 - cx + 1))
    crop = Image.fromarray(a).crop((l2, t2, r2 + 1, bot + 1))
    cw, ch = crop.size
    crop = crop.resize((max(1, round(cw * scale)), max(1, round(ch * scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (384, 384), (0, 0, 0, 0))
    x = round(192 - (cx - l2) * scale)
    y = round(326 - ch * scale)
    canvas.alpha_composite(crop, (max(0, x), max(0, y)))
    return canvas, round(scale, 3)


def cropped(a, max_side):
    al = a[..., 3]
    t, b, l, r = bbox(al, 8)
    crop = Image.fromarray(a).crop((l, t, r + 1, b + 1))
    w, h = crop.size
    k = min(1, max_side / max(w, h))
    if k < 1: crop = crop.resize((round(w * k), round(h * k)), Image.LANCZOS)
    return crop


def main():
    src, out = sys.argv[1], sys.argv[2]
    only = set(sys.argv[3:])
    os.makedirs(out, exist_ok=True)
    review = os.environ.get('SKIN_REVIEW_DIR')  # 想看处理后的 png：设这个环境变量
    if review: os.makedirs(review, exist_ok=True)
    meta = {}
    for name in sorted(os.listdir(src)):
        if not name.endswith('.png'): continue
        base = name[:-4]
        key = base[5:] if base.startswith('skin_') else base
        if only and key not in only and base not in only: continue
        a = np.asarray(Image.open(os.path.join(src, name)).convert('RGBA')).copy()
        cleaned = 0
        if key in CLEAN: cleaned = clean_region(a, *CLEAN[key])
        drop_specks(a)
        if base.startswith('fx_'):
            img = cropped(a, 256); kind = 'fx'
        elif key in ACC:
            img = cropped(a, 360); kind = 'acc'
        else:
            img, sc = char_skin(a); kind = 'char'
        if review: img.save(os.path.join(review, f'{key}.png'))
        size = to_webp(img, os.path.join(out, f'{key}.webp'))
        meta[key] = {'kind': kind, 'w': img.size[0], 'h': img.size[1], 'kb': round(size / 1024, 1), **({'cleaned': cleaned} if cleaned else {})}
        print(f"{key:<16} {kind:<4} {img.size[0]}x{img.size[1]} {size/1024:6.1f}KB{f'  cleaned={cleaned}' if cleaned else ''}")
    if review: json.dump(meta, open(os.path.join(review, 'meta.json'), 'w'), ensure_ascii=False, indent=1)


main()
