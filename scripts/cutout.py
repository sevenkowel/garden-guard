#!/usr/bin/env python3
"""把洋红底的角色图抠成透明 PNG。

用法:
    python3 cutout.py in.png out.png [--preview-bg 0x555555] [--solid]

流程: 估底色 -> 距离阈值转 alpha -> 收边 -> 删右下角水印 -> 反预乘去洋红边 -> 存 RGBA。
水印（2026-12-02 改）：只删右下角里「不和主体连着」的块。以前是把右下角整块洗成底色，
土堆伸到右下角的图（彩虹豆、葡萄连发、星座龙等 7 张）会被切掉一角。
--solid：主体内部画成半透明的地方（樱花精灵的翅膀、花瓣，底色透出来）补成不透明，用原图颜色。
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

T_CLEAR = 44.0   # 小于这个距离视为纯底色
T_SOLID = 84.0   # 大于这个距离视为完全不透明
EDGE_SHRINK = 1  # 收边像素


def key_color(a):
    h, w, _ = a.shape
    patches = [a[0:16, 0:16], a[0:16, w - 16:w], a[h - 16:h, 0:16], a[h - 16:h, w - 16:w]]
    px = np.concatenate([p.reshape(-1, 3) for p in patches], axis=0)
    return np.median(px, axis=0)


def scrub_watermark(a, k):
    """水印固定在右下角，浮在纯底色上。把该区域里非底色的像素还原成底色。"""
    h, w, _ = a.shape
    y0, y1 = int(h * 0.86), h
    x0, x1 = int(w * 0.72), w
    reg = a[y0:y1, x0:x1]
    d = np.linalg.norm(reg - k, axis=2)
    bad = d > 45
    # 膨胀一圈，盖住抗锯齿
    m = bad.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            m |= np.roll(np.roll(bad, dy, 0), dx, 1)
    reg[m] = k
    a[y0:y1, x0:x1] = reg
    return a, int(bad.sum())


def drop_watermark(alpha):
    """右下角里整块都在角落、不和最大那块主体相连的东西（水印字）清掉。"""
    h, w = alpha.shape
    m = alpha > 0.3
    lab, n = ndimage.label(m)
    if not n:
        return alpha, 0
    main = 1 + int(np.argmax(ndimage.sum(m, lab, range(1, n + 1))))
    y0, x0 = int(h * 0.86), int(w * 0.72)
    gone = 0
    for i in range(1, n + 1):
        if i == main:
            continue
        ys, xs = np.where(lab == i)
        if ys.min() >= y0 - 4 and xs.min() >= x0 - 4:
            alpha[lab == i] = 0
            gone += len(ys)
    corner = np.zeros_like(m)
    corner[y0:, x0:] = True
    near = ndimage.binary_dilation(lab == main, iterations=3)
    alpha[corner & ~near & (alpha < 0.3)] = 0  # 水印的抗锯齿残渣
    return alpha, gone


def build_alpha(a, k):
    d = np.linalg.norm(a - k, axis=2)
    alpha = (d - T_CLEAR) / (T_SOLID - T_CLEAR)
    return np.clip(alpha, 0.0, 1.0)


def shrink_alpha(alpha, n=1):
    out = alpha.copy()
    for _ in range(n):
        m = out.copy()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                m = np.minimum(m, np.roll(np.roll(out, dy, 0), dx, 1))
        out = m
    return out


def main():
    src, dst = sys.argv[1], sys.argv[2]
    preview = None
    if "--preview-bg" in sys.argv:
        preview = sys.argv[sys.argv.index("--preview-bg") + 1]

    im = Image.open(src).convert("RGB")
    a = np.array(im).astype(np.float64)
    k = key_color(a)

    alpha = shrink_alpha(build_alpha(a, k), EDGE_SHRINK)
    alpha, wm = drop_watermark(alpha)

    # 反预乘：边缘像素 = 前景*a + 底色*(1-a)，反解前景色，去掉洋红边
    al = np.clip(alpha, 1e-6, 1.0)[..., None]
    fg = (a - (1.0 - al) * k) / al
    fg = np.clip(fg, 0, 255)
    # 完全透明的地方颜色无意义，直接填底色避免锯齿噪点
    fg[alpha < 0.02] = k
    if "--solid" in sys.argv:
        inner = ndimage.binary_erosion(ndimage.binary_fill_holes(alpha > 0.1), iterations=3)
        fix = inner & (alpha > 0.12)
        fg[fix] = a[fix]
        alpha[fix] = 1.0

    out = np.dstack([fg, alpha * 255.0]).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(dst, optimize=True)

    cov = (out[..., 3] > 8).mean() * 100
    print(f"{dst}  key=#{int(k[0]):02x}{int(k[1]):02x}{int(k[2]):02x}  "
          f"水印清理像素={wm}  前景占比={cov:.1f}%")

    if preview:
        bgv = int(preview, 16)
        flat = Image.new("RGBA", im.size, (bgv >> 16 & 255, bgv >> 8 & 255, bgv & 255, 255))
        flat.alpha_composite(Image.fromarray(out, "RGBA"))
        flat.convert("RGB").save(dst.replace(".png", "_preview.png"))


if __name__ == "__main__":
    main()
