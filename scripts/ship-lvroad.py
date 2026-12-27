#!/usr/bin/env python3
"""等级之路改版的图（2026-12-19，提示词 docs/design/2026-12-19-等级之路出图提示词.md）：接入 public/sprites/ui/

  python3 scripts/ship-lvroad.py [名字...]     # 默认全部；图在 art-inbox/2026-12-19-lvroad/

- lv_road_tile：用重画的 lv_road_tile2（第 1 版草地有方块色块）。上下两条平草地和中间有分界线，只留 Y0～Y1 这段（两头的路都在正中间），
  上下接缝羽化（最后一行接回下一张的第一行），量出每 1/32 高度土路的中心写进 learn/lvroad.js 的 PATH，高宽比写进 ASPECT
- 其他：抠白底、裁边、按长边缩放存 webp
"""
import os, re, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IN = os.path.join(ROOT, 'art-inbox/2026-12-19-lvroad')
UI = os.path.join(ROOT, 'public/sprites/ui')
JS = os.path.join(ROOT, 'public/js/learn/lvroad.js')
SIZE = {'lv_stone': 160, 'lv_stage': 320, 'lv_flag': 128, 'lv_check': 64, 'lv_head_board': 900}
TW = 720; SRC, Y0, Y1 = 'lv_road_tile2.png', 0.152, 0.832


def path_centers(rgb):
    """土路：偏棕黄、不太绿（r > g ≥ b，r - b 够大）。每行取离上一行中心最近的那段土路的中点"""
    a = rgb.astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    dirt = (r > g + 6) & (g >= b) & (r - b > 40) & (r > 120)
    h, w = dirt.shape; prev = w / 2; out = []
    for y in range(h):
        xs = np.flatnonzero(dirt[y])
        if len(xs) < w * 0.04: out.append(prev); continue
        runs = np.split(xs, np.flatnonzero(np.diff(xs) > 6) + 1)
        runs = [q for q in runs if len(q) >= w * 0.04] or runs
        best = min(runs, key=lambda q: abs((q[0] + q[-1]) / 2 - prev))
        prev = (best[0] + best[-1]) / 2; out.append(prev)
    return np.array(out) / w


def tile():
    im = Image.open(os.path.join(IN, SRC)).convert('RGB')
    W, H = im.size; im = im.crop((0, round(H * Y0), W, round(H * Y1)))
    a = np.asarray(im).astype(float); h = a.shape[0]; band = int(h * 0.08)
    # 底下 band 行慢慢混成最上面 band 行，再把最上面 band 行裁掉：最后一行 ≈ 原图第 band-1 行，下一张从第 band 行接上
    t = (np.arange(band) / band)[:, None, None]
    a[h - band:] = a[h - band:] * (1 - t) + a[:band] * t
    a = a[band:]
    out = Image.fromarray(a.clip(0, 255).astype('uint8')); TH = round(TW * out.height / out.width); out = out.resize((TW, TH), Image.LANCZOS)
    dst = os.path.join(UI, 'lv_road_tile.webp'); out.save(dst, 'WEBP', quality=82)
    c = path_centers(np.asarray(out)); pts = [round(float(np.median(c[max(0, int(i * TH / 32) - 6):int(i * TH / 32) + 7])), 3) for i in range(33)]
    js = open(JS, encoding='utf-8').read()
    js = re.sub(r'const PATH = \[[^\]]*\];', 'const PATH = [' + ', '.join(str(p) for p in pts) + '];', js)
    js = re.sub(r'const ASPECT = [0-9.]+;', f'const ASPECT = {TH / TW * 100:.2f};', js)
    open(JS, 'w', encoding='utf-8').write(js)
    print('lv_road_tile', out.size, os.path.getsize(dst), 'PATH', pts)


def cut(k):
    sys.path.insert(0, os.path.join(ROOT, 'scripts'))
    from art_bg_remove import bg_mask
    im = Image.open(os.path.join(IN, k + '.png')).convert('RGBA')
    m = bg_mask(np.asarray(im.convert('RGB'))); arr = np.asarray(im).copy(); arr[m, 3] = 0; im = Image.fromarray(arr)
    im = im.crop(im.getbbox()); f = SIZE[k] / max(im.size)
    im = im.resize((max(8, round(im.width * f)), max(8, round(im.height * f))), Image.LANCZOS)
    dst = os.path.join(UI, k + '.webp'); im.save(dst, 'WEBP', quality=88); print(k, im.size, os.path.getsize(dst))


if __name__ == '__main__':
    ks = sys.argv[1:] or ['lv_road_tile', *SIZE]
    for k in ks:
        if not os.path.exists(os.path.join(IN, k + '.png')): print(k, '还没有'); continue
        tile() if k == 'lv_road_tile' else cut(k)
