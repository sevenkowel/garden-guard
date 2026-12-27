#!/usr/bin/env python3
"""图标接入：把 AI 出图（1024 白底 / 灰白棋盘假透明）清成真透明，缩成 512x512 PNG。

用法:
  python3 scripts/clean-icon.py 原图.png art-inbox/icons/xxx.png

出图工具经常把"透明"画成一圈灰白棋盘格，格子深浅差会把普通的连通判断打断，
所以这里用"能穿过格子的宽松判据"从四边往外扩散，再收掉贴边的浅色毛边。

做四件事：
  1. 从四边扩散，把白 / 灰白 / 棋盘格判成背景（图标内部被棕描边包住的白色不受影响）
  2. 贴着背景的浅色残留收 2px，去掉抠图毛边和浅灰晕
  3. 只保留和主体连通的那块（散落的星星、孤立小点去掉）
  4. 裁到内容边界，长边缩到 462，居中放进 512 透明画布
"""
import sys
import numpy as np
from PIL import Image

NEUTRAL_RANGE = 34     # max-min 小于这个值算"无色"（白、灰白、棋盘格）
LEAK_MIN_LEVEL = 198   # 扩散时可穿过的中性像素：最暗通道下限（要能穿过浅灰格子）
SEED_MIN_LEVEL = 238   # 四边起点的白：要求更严，避免从图标本身起步
FRINGE_LEVEL = 208     # 贴边残留：最暗通道高于这个就收掉
CANVAS = 512
CONTENT = 462          # 长边占满 462，和已有图标一致


def grow(mask, seeds, steps=None, conn8=True):
    cur = seeds & mask
    limit = steps if steps is not None else max(mask.shape) * 2
    for _ in range(limit):
        nxt = cur.copy()
        nxt[1:, :] |= cur[:-1, :]
        nxt[:-1, :] |= cur[1:, :]
        nxt[:, 1:] |= cur[:, :-1]
        nxt[:, :-1] |= cur[:, 1:]
        if conn8:
            nxt[1:, 1:] |= cur[:-1, :-1]
            nxt[:-1, :-1] |= cur[1:, 1:]
            nxt[1:, :-1] |= cur[:-1, 1:]
            nxt[:-1, 1:] |= cur[1:, :-1]
        nxt &= mask
        if np.array_equal(nxt, cur):
            break
        cur = nxt
    return cur


def keep_main_blob(alpha, min_cover=0.80, extra_min=0.0):
    mask = alpha > 127
    total = int(mask.sum())
    if not total:
        return alpha
    ys, xs = np.nonzero(mask)
    cy, cx = int(np.median(ys)), int(np.median(xs))
    if not mask[cy, cx]:
        d = (ys - cy) ** 2 + (xs - cx) ** 2
        i = int(np.argmin(d))
        cy, cx = int(ys[i]), int(xs[i])
    seed = np.zeros_like(mask)
    seed[cy, cx] = True
    main = grow(mask, seed)
    if main.sum() / total < min_cover:
        return alpha

    keep = main
    # 主体之外的小装饰（爱心、闪光、星星）默认会被丢掉。
    # extra_min > 0 时，把面积达到画布该比例的孤立小块也留下。
    if extra_min > 0:
        min_area = extra_min * mask.size
        rest = mask & ~keep
        while rest.any():
            ys2, xs2 = np.nonzero(rest)
            s = np.zeros_like(mask)
            s[ys2[0], xs2[0]] = True
            comp = grow(rest, s)
            if comp.sum() >= min_area:
                keep = keep | comp
            rest = rest & ~comp

    return np.where(keep, alpha, 0).astype(np.uint8)


def build(src, extra_min=0.0):
    im = Image.open(src).convert("RGB")
    if im.size[0] != im.size[1]:
        side = max(im.size)
        sq = Image.new("RGB", (side, side), (255, 255, 255))
        sq.paste(im, ((side - im.size[0]) // 2, (side - im.size[1]) // 2))
        im = sq
    arr = np.asarray(im).astype(np.int16)

    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    neutral = (mx - mn) <= NEUTRAL_RANGE
    leak = neutral & (mn >= LEAK_MIN_LEVEL)
    bright = neutral & (mn >= SEED_MIN_LEVEL)

    seeds = np.zeros_like(leak)
    seeds[0, :] = bright[0, :]
    seeds[-1, :] = bright[-1, :]
    seeds[:, 0] = bright[:, 0]
    seeds[:, -1] = bright[:, -1]
    bg = grow(leak, seeds)

    alpha = np.where(bg, 0, 255).astype(np.uint8)

    # 贴边浅色残留再收 2px
    light = neutral & (mn > FRINGE_LEVEL)
    grown = bg.copy()
    for _ in range(2):
        g = grown.copy()
        g[1:, :] |= grown[:-1, :]
        g[:-1, :] |= grown[1:, :]
        g[:, 1:] |= grown[:, :-1]
        g[:, :-1] |= grown[:, 1:]
        grown = g
    alpha[(grown & light)] = 0

    alpha = keep_main_blob(alpha, extra_min=extra_min)

    rgba = np.dstack([np.asarray(im), alpha])
    out = Image.fromarray(rgba, "RGBA")
    bbox = out.split()[3].getbbox()
    if bbox:
        out = out.crop(bbox)
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    extra_min = 0.0
    for a in sys.argv[1:]:
        if a.startswith("--keep-extras"):
            extra_min = 0.0008  # 约 1024x1024 下 800px，爱心/闪光这个量级
            if "=" in a:
                extra_min = float(a.split("=", 1)[1])
    if len(args) < 2:
        print("usage: clean-icon.py [--keep-extras[=ratio]] src.png dst.png")
        sys.exit(2)
    src, dst = args[0], args[1]
    out = build(src, extra_min=extra_min)

    w, h = out.size
    scale = CONTENT / max(w, h)
    out = out.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)

    canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    canvas.paste(out, ((CANVAS - out.size[0]) // 2, (CANVAS - out.size[1]) // 2), out)
    canvas.save(dst, "PNG", optimize=True)

    a = np.asarray(canvas)[..., 3]
    print(f"{dst}  {canvas.size}  empty={(a == 0).mean() * 100:.1f}%  {len(open(dst, 'rb').read()) // 1024}KB")


if __name__ == "__main__":
    main()
