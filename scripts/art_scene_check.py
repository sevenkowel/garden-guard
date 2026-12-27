#!/usr/bin/env python3
"""粗查场景图布局：路径弯曲幅度 + 土坑数量/位置（纯 numpy，无 scipy）。

用法: python3 scripts/art_scene_check.py art-inbox/bg_day.png
"""
import sys
from collections import deque

import numpy as np
from PIL import Image


def classify(path, w=135):
    im = Image.open(path).convert("RGB")
    h = int(im.height * w / im.width)
    im = im.resize((w, h), Image.LANCZOS)
    a = np.asarray(im).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = a.max(2)
    mn = a.min(2)
    grass = (g > r + 8) & (g > 60)
    brown = (r >= g + 6) & (g >= b)
    path = brown & (mx > 150) & (mx - mn > 25)     # 浅土黄的路面
    soil = brown & (mx < 120)                       # 深棕的坑
    return im, a, grass, path, soil


def label(mask, min_px):
    h, w = mask.shape
    seen = np.zeros_like(mask, bool)
    blobs = []
    for y0 in range(h):
        for x0 in range(w):
            if not mask[y0, x0] or seen[y0, x0]:
                continue
            q = deque([(y0, x0)])
            seen[y0, x0] = True
            pts = []
            while q:
                y, x = q.popleft()
                pts.append((y, x))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        q.append((ny, nx))
            if len(pts) >= min_px:
                ys = [p[0] for p in pts]
                xs = [p[1] for p in pts]
                blobs.append({
                    "n": len(pts),
                    "cx": sum(xs) / len(xs),
                    "cy": sum(ys) / len(ys),
                    "w": max(xs) - min(xs) + 1,
                    "h": max(ys) - min(ys) + 1,
                })
    return blobs


def main():
    p = sys.argv[1]
    im, a, grass, path, soil = classify(p)
    h, w = path.shape
    print(f"{p} 分析尺寸 {w}x{h}")
    print(f"  草地 {grass.mean():.0%}  路面 {path.mean():.0%}  深色土壤 {soil.mean():.1%}")

    print("\n  路径走向（每 6% 高度一行，看质心 x 的摆动）：")
    track = []
    for i in range(16):
        y0 = int(h * i / 16)
        y1 = max(y0 + 1, int(h * (i + 1) / 16))
        band = path[y0:y1]
        if band.sum() < 20:
            track.append(None)
            print(f"    y {i*6:>3}%  -")
            continue
        xs = np.where(band.any(0))[0]
        cx = (band.sum(0) * np.arange(w)).sum() / band.sum()
        track.append(cx)
        bar = " " * int(cx / w * 46) + "|"
        print(f"    y {i*6:>3}%  cx={cx/w:5.2f}  {bar}")
    vals = [t for t in track if t is not None]
    if len(vals) > 2:
        amp = (max(vals) - min(vals)) / w
        turns = sum(1 for i in range(1, len(vals) - 1)
                    if (vals[i] - vals[i - 1]) * (vals[i + 1] - vals[i]) < 0)
        print(f"\n  横向摆幅 {amp:.2f} 屏宽，方向反转 {turns} 次 "
              f"→ {'S 形弯曲 OK' if amp > 0.15 and turns >= 2 else '弯曲不足/偏直'}")

    blobs = label(soil, min_px=int(w * h * 0.0012))
    blobs.sort(key=lambda d: d["cy"])
    print(f"\n  深色土块候选 {len(blobs)} 个（可能是坑位，也可能是树干阴影）：")
    for i, d in enumerate(blobs, 1):
        side = "左" if d["cx"] < w / 2 else "右"
        print(f"    {i}. 中心 ({d['cx']/w:.2f}, {d['cy']/h:.2f}) "
              f"{d['w']}x{d['h']}px 面积{d['n']}  {side}")


if __name__ == "__main__":
    main()
