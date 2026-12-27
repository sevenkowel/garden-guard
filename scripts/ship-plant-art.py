#!/usr/bin/env python3
"""换外形 / 新植物立绘接入：豆包出的图 → clean-plant.py 抠图压成 384 webp → 量头的位置写进 art.js 的 PLANT_HEAD。

用法: python3 scripts/ship-plant-art.py <出图目录> key1 key2 ...（不写 key 就是目录里所有 png）
头的口径和 art.js 里说的一样：头顶 = 从上往下第一行够宽（≥ 上半身最宽那行的一半）的；头宽 = 看得见的头宽 × 0.62。
接完记得把 public/sw.js 的 SPRITES 版本号加一。
"""
import os, re, subprocess, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def measure(webp):
    a = np.array(Image.open(webp).convert('RGBA'))[..., 3] > 40
    rows = np.where(a.any(1))[0]
    top, bot = rows[0], rows[-1]
    H = bot - top
    widths = []
    for y in range(top, bot + 1):
        xs = np.where(a[y])[0]
        widths.append((y, xs[0], xs[-1]) if len(xs) else (y, 0, -1))
    upper = [w for w in widths if w[0] <= top + H * 0.6]
    maxw = max(r - l for _, l, r in upper)
    head_top = next(y for y, l, r in upper if r - l >= maxw * 0.5)
    band = [w for w in widths if head_top <= w[0] <= head_top + H * 0.35]
    hw = max(r - l for _, l, r in band)
    cx = np.mean([(l + r) / 2 for _, l, r in band])
    return int(round(cx)), int(round(hw * 0.62)), int(head_top)


def main():
    src = sys.argv[1]
    keys = sys.argv[2:] or [f[:-4] for f in sorted(os.listdir(src)) if f.endswith('.png')]
    art = os.path.join(ROOT, 'public/js/art.js')
    s = open(art).read()
    os.makedirs(os.path.join(src, 'clean'), exist_ok=True)
    for k in keys:
        png = os.path.join(src, f'{k}.png')
        if not os.path.exists(png): print(k, '没有图'); continue
        out = os.path.join(ROOT, f'public/sprites/plants/{k}.webp')
        subprocess.run([sys.executable, os.path.join(ROOT, 'scripts/clean-plant.py'), png, out, '--png1024', os.path.join(src, 'clean', f'{k}.png')], check=True, capture_output=True)
        hx, hw, ht = measure(out)
        ent = f'{k}:{hx},{hw},{ht}'
        if re.search(rf"(?<=['\s]){k}:\d+,\d+,\d+", s): s = re.sub(rf"(?<=['\s]){k}:\d+,\d+,\d+", ent, s, count=1)
        else: s = s.replace("const PLANT_HEAD = Object.fromEntries(('", f"const PLANT_HEAD = Object.fromEntries(('{ent} ", 1)
        print(k, os.path.getsize(out), ent)
    open(art, 'w').write(s)


main()
