#!/usr/bin/env python3
"""植物卡出图接入：把 AI 出图（棋盘格假透明 / 纯白底）清成真透明，压成 384 的 webp。

用法:
  python3 scripts/clean-plant.py 原图.png public/sprites/plants/xxx.webp --png1024 存档.png

做四件事：
  1. 只把和图片四边连通的灰白区域判成背景（不误伤角色内部的高光）
  2. 边缘发亮的一圈收 2px，去掉抠图毛边
  3. 只保留和主体连通的那块：散落的星星、抠图残留的小灰点都去掉
  4. 裁到内容边界，按高 297 / 宽 356 缩放，脚底对齐 y=325（和已有图一致），webp q90 且 ≤100KB

改了已有文件名的图，记得把 public/sw.js 里的 SPRITES 版本号加一。
"""
import sys
import numpy as np
from PIL import Image

BG_MAX_RANGE = 26      # max-min 小于这个值算"灰/白"
BG_MIN_LEVEL = 196     # 最暗通道还要够亮
TARGET = 384
MAX_H = 297            # 内容高度上限（和已有图一致）
MAX_W = 356            # 内容宽度上限（双子这种宽一点的也占满一点）
BOTTOM_Y = 325         # 脚底位置，和已有图对齐


def bg_candidate(arr):
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    return ((mx - mn) <= BG_MAX_RANGE) & (mn >= BG_MIN_LEVEL)


def border_connected(cand):
    """从图像四边出发，在候选区里做形态学重建，只保留与边缘连通的背景。"""
    h, w = cand.shape
    seed = np.zeros_like(cand)
    seed[0, :] = cand[0, :]
    seed[-1, :] = cand[-1, :]
    seed[:, 0] = cand[:, 0]
    seed[:, -1] = cand[:, -1]
    cur = seed
    for _ in range(max(h, w) * 2):
        nxt = cur.copy()
        nxt[1:, :] |= cur[:-1, :]
        nxt[:-1, :] |= cur[1:, :]
        nxt[:, 1:] |= cur[:, :-1]
        nxt[:, :-1] |= cur[:, 1:]
        nxt &= cand
        if np.array_equal(nxt, cur):
            break
        cur = nxt
    return cur


def keep_main_blob(alpha, min_cover=0.85):
    """只保留和身体连着的那一块：散落的星星、抠图残留的灰色小点都去掉。"""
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
    cur = np.zeros_like(mask)
    cur[cy, cx] = True
    for _ in range(max(mask.shape) * 2):
        nxt = cur.copy()
        nxt[1:, :] |= cur[:-1, :]
        nxt[:-1, :] |= cur[1:, :]
        nxt[:, 1:] |= cur[:, :-1]
        nxt[:, :-1] |= cur[:, 1:]
        nxt &= mask
        if np.array_equal(nxt, cur):
            break
        cur = nxt
    if cur.sum() / total < min_cover:
        return alpha
    return np.where(cur, alpha, 0).astype(np.uint8)


def main():
    src, dst = sys.argv[1], sys.argv[2]
    png1024 = None
    if "--png1024" in sys.argv:
        png1024 = sys.argv[sys.argv.index("--png1024") + 1]

    im = Image.open(src).convert("RGB")
    arr = np.asarray(im).astype(np.int16)

    bg = border_connected(bg_candidate(arr))
    alpha = np.where(bg, 0, 255).astype(np.uint8)

    # 去掉边缘灰白毛边：紧贴背景、又偏亮的像素再收一圈
    light = (np.minimum(np.minimum(arr[..., 0], arr[..., 1]), arr[..., 2]) > 150)
    grown = bg.copy()
    for _ in range(2):
        g = grown.copy()
        g[1:, :] |= grown[:-1, :]
        g[:-1, :] |= grown[1:, :]
        g[:, 1:] |= grown[:, :-1]
        g[:, :-1] |= grown[:, 1:]
        grown = g
    alpha[(grown & light)] = 0

    alpha = keep_main_blob(alpha)

    rgba = np.dstack([np.asarray(im), alpha])
    out = Image.fromarray(rgba, "RGBA")

    bbox = out.split()[3].getbbox()
    if bbox:
        out = out.crop(bbox)

    w, h = out.size
    scale = min(MAX_H / h, MAX_W / w)
    out = out.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)

    canvas = Image.new("RGBA", (TARGET, TARGET), (0, 0, 0, 0))
    x = (TARGET - out.size[0]) // 2
    y = BOTTOM_Y - out.size[1]
    canvas.paste(out, (x, y), out)

    if png1024:
        canvas.resize((1024, 1024), Image.LANCZOS).save(png1024)

    q = 90
    while q >= 55:
        canvas.save(dst, "WEBP", quality=q, method=6)
        if len(open(dst, "rb").read()) <= 100 * 1024 or q == 55:
            break
        q -= 5

    print(f"{dst}  {canvas.size}  q={q}  {len(open(dst,'rb').read())//1024}KB")


if __name__ == "__main__":
    main()
