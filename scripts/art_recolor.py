#!/usr/bin/env python3
"""把植物主体色推向目标色相/明度，用于「同一家族颜色分不开」的问题。

出图模型会把提示词里的颜色理解得更暗更灰（例：指定 #FF8C1A，实际画成 rgb(145,64,11)）。
这个脚本做选择性校正：只动暖色（棕橙）区域，跳过描边（过暗）和土堆（底部）。

用法:
    python3 scripts/art_recolor.py in.png out.png --hex FF8C1A --strength 0.8
    python3 scripts/art_recolor.py in.png out.png --hue 25 --sat 0.9 --val 1.25
"""
import argparse

import numpy as np
from PIL import Image


def rgb_to_hsv(rgb):
    """rgb: (...,3) in 0..1 -> hsv (...,3)"""
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    d = mx - mn
    h = np.zeros_like(mx)
    nz = d > 1e-6
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    with np.errstate(invalid="ignore", divide="ignore"):
        hr = ((g - b) / d) % 6
        hg = (b - r) / d + 2
        hb = (r - g) / d + 4
    h = np.where(mx == r, hr, np.where(mx == g, hg, hb))
    h = np.where(nz, h / 6.0, 0.0)
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0.0)
    return np.stack([h, s, mx], -1)


def hsv_to_rgb(hsv):
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    i = np.floor(h * 6.0)
    f = h * 6.0 - i
    p = v * (1 - s)
    q = v * (1 - f * s)
    t = v * (1 - (1 - f) * s)
    i = i.astype(int) % 6
    r = np.select([i == 0, i == 1, i == 2, i == 3, i == 4, i == 5], [v, q, p, p, t, v])
    g = np.select([i == 0, i == 1, i == 2, i == 3, i == 4, i == 5], [t, v, v, q, p, p])
    b = np.select([i == 0, i == 1, i == 2, i == 3, i == 4, i == 5], [p, p, t, v, v, q])
    return np.stack([r, g, b], -1)


def hex_to_hsv(hx):
    hx = hx.lstrip("#")
    r, g, b = (int(hx[i:i + 2], 16) / 255 for i in (0, 2, 4))
    mx, mn = max(r, g, b), min(r, g, b)
    d = mx - mn
    if d < 1e-6:
        h = 0.0
    elif mx == r:
        h = ((g - b) / d) % 6 / 6
    elif mx == g:
        h = ((b - r) / d + 2) / 6
    else:
        h = ((r - g) / d + 4) / 6
    return h, (d / mx if mx > 0 else 0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("dst")
    ap.add_argument("--hex", default="", help="目标色，取其色相与饱和")
    ap.add_argument("--hue", type=float, default=None, help="目标色相（度）")
    ap.add_argument("--sat", type=float, default=None)
    ap.add_argument("--val", type=float, default=1.0, help="明度倍数")
    ap.add_argument("--strength", type=float, default=1.0, help="校正强度 0-1")
    ap.add_argument("--protect-bottom", type=float, default=0.10)
    ap.add_argument("--min-val", type=float, default=0.14, help="过暗视为描边，不动")
    a = ap.parse_args()

    th, ts = None, None
    if a.hex:
        th, ts = hex_to_hsv(a.hex)
        th *= 360
    if a.hue is not None:
        th = a.hue
    if a.sat is not None:
        ts = a.sat

    arr = np.asarray(Image.open(a.src).convert("RGBA")).astype(np.float32)
    H, W = arr.shape[:2]
    rgb = arr[..., :3] / 255.0
    al = arr[..., 3]

    hsv_full = rgb_to_hsv(rgb)
    mx = hsv_full[..., 2]
    s = hsv_full[..., 1]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    warm = (r >= g - 0.03) & (g >= b) & (s > 0.25)
    mask = warm & (mx > a.min_val) & (al > 40)
    if a.protect_bottom > 0:
        mask[int(H * (1 - a.protect_bottom)):, :] = False

    hsv = hsv_full.copy()
    if th is not None:
        old = hsv[..., 0] * 360
        diff = (th - old + 180) % 360 - 180
        hsv[..., 0] = np.where(mask, ((old + diff * a.strength) % 360) / 360.0, hsv[..., 0])
    if ts is not None:
        hsv[..., 1] = np.where(mask, np.clip(hsv[..., 1] + (ts - hsv[..., 1]) * a.strength, 0, 1),
                               hsv[..., 1])
    if a.val != 1.0:
        ratio = 1 + (a.val - 1) * a.strength
        hsv[..., 2] = np.where(mask, np.clip(hsv[..., 2] * ratio, 0, 1), hsv[..., 2])

    out = arr.copy()
    out[..., :3] = hsv_to_rgb(hsv) * 255
    Image.fromarray(out.astype(np.uint8), "RGBA").save(a.dst)
    print(f"{a.src} -> {a.dst}  校正 {100 * mask.mean():.1f}% 像素 "
          f"(hue={th} sat={ts} val×{a.val} str={a.strength})")


if __name__ == "__main__":
    main()
