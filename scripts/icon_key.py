#!/usr/bin/env python3
"""把品红幕布出的图标抠成透明 PNG（纯 numpy + PIL，无 scipy 依赖）。

用法:
    python3 scripts/icon_key.py art-inbox/icons/_raw/xxx.png --out art-inbox/icons --name sport_run.png
    python3 scripts/icon_key.py art-inbox/icons/_raw/*.png --out art-inbox/icons

和 art_bg_remove.py 的区别: 这里底色是品红幕布而不是白底，
所以用「品红分」泛洪，不会误伤图标里的白 / 浅色高光；
同时额外清掉右下角平台水印。

思路:
    1. 从四条边界往内泛洪，只侵蚀「像品红」的连通区域 → 真透明
    2. 边缘品红去污（unblend），消掉粉边
    3. 右下角小色块当水印删掉（大块当正文，不动）
    4. 内容裁边 → 补成正方 → 缩到 512
"""
import argparse
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

SIZE = 512          # 最终尺寸
MARGIN = 0.05       # 内容四周留白（占最终画布比例）
SCORE_LO = 100.0    # 品红分低于此 = 一定是主体
SCORE_HI = 165.0    # 品红分高于此 = 一定是背景
MAGENTA = np.array([255.0, 0.0, 255.0], dtype=np.float32)

# 水印区（相对坐标）：右下角，只在这个范围里删小块
WM_X, WM_Y = 0.84, 0.90
WM_MAX = 4000       # 区内小色块面积上限


def magenta_score(rgb: np.ndarray) -> np.ndarray:
    """(R+B)/2 - G：纯品红 255，红色约 60，白/深棕接近 0。"""
    return (rgb[..., 0].astype(np.float32) + rgb[..., 2]) * 0.5 - rgb[..., 1]


def _shift_and(a: np.ndarray, r: int) -> np.ndarray:
    """半径 r 的方形腐蚀（贴边视为 False）。"""
    out = a.copy()
    for _ in range(r):
        g = out.copy()
        g[1:, :] &= out[:-1, :]
        g[:-1, :] &= out[1:, :]
        g[:, 1:] &= out[:, :-1]
        g[:, :-1] &= out[:, 1:]
        g[0, :] = False
        g[-1, :] = False
        g[:, 0] = False
        g[:, -1] = False
        out = g
    return out


def _shift_or(a: np.ndarray, r: int) -> np.ndarray:
    """半径 r 的方形膨胀。"""
    out = a.copy()
    for _ in range(r):
        g = out.copy()
        g[1:, :] |= out[:-1, :]
        g[:-1, :] |= out[1:, :]
        g[:, 1:] |= out[:, :-1]
        g[:, :-1] |= out[:, 1:]
        out = g
    return out


def enclosed_bleed(score: np.ndarray, bg: np.ndarray) -> np.ndarray:
    """被图标围住的幕布色（护目镜内、环形内侧等），泛洪到不了，单独捡出来。

    只认「纯度极高 + 面积够大」的平色块，避免误伤设计里的亮粉。
    """
    flat = score > 200
    hole = flat & ~bg
    if not hole.any():
        return hole
    return _shift_or(_shift_and(hole, 2), 2)


def flood_bg(score: np.ndarray) -> np.ndarray:
    """从四边泛洪，只在「像品红」的区域里传播。"""
    bg_like = score > SCORE_LO
    mask = np.zeros(bg_like.shape, bool)
    mask[0, :] = bg_like[0, :]
    mask[-1, :] = bg_like[-1, :]
    mask[:, 0] = bg_like[:, 0]
    mask[:, -1] = bg_like[:, -1]
    while True:
        grow = mask.copy()
        grow[1:, :] |= mask[:-1, :]
        grow[:-1, :] |= mask[1:, :]
        grow[:, 1:] |= mask[:, :-1]
        grow[:, :-1] |= mask[:, 1:]
        grow &= bg_like
        if grow.sum() == mask.sum():
            return grow
        mask = grow


def drop_watermark(rgb: np.ndarray, subject: np.ndarray) -> np.ndarray:
    """右下角区域里的小连通块整块扔掉（水印），大块保留。"""
    h, w = subject.shape
    y0, x0 = int(h * WM_Y), int(w * WM_X)
    zone = subject[y0:, x0:]
    if not zone.any():
        return subject
    if zone.sum() > WM_MAX:
        print("  ! 右下角有大块内容，跳过水印清理", file=sys.stderr)
        return subject

    sub = zone.copy()
    n_before = int(sub.sum())
    while sub.any():
        # 取一个种子，泛洪出它这一块
        seed = np.zeros_like(sub)
        ys, xs = np.nonzero(sub)
        seed[ys[0], xs[0]] = True
        while True:
            grow = seed.copy()
            grow[1:, :] |= seed[:-1, :]
            grow[:-1, :] |= seed[1:, :]
            grow[:, 1:] |= seed[:, :-1]
            grow[:, :-1] |= seed[:, 1:]
            grow &= zone
            if (grow == seed).all():
                break
            seed = grow
        sub &= ~seed          # 这块清掉
    out = subject.copy()
    out[y0:, x0:] = sub
    print(f"  水印清理: {n_before} px", file=sys.stderr)
    return out


def bleed_edges(rgb: np.ndarray, alpha: np.ndarray, iters: int = 3) -> np.ndarray:
    """把主体颜色往半透明边缘外延，彻底盖掉幕布色渗色。

    比「反解品红」稳：边缘像素直接继承相邻内部色，不会出现紫粉描边。
    """
    col = rgb.astype(np.float32).copy()
    a = alpha.astype(np.float32).copy()
    weak = a < 180
    for _ in range(iters):
        if not weak.any():
            break
        strong = (~weak).astype(np.float32)
        acc = np.zeros_like(col)
        cnt = np.zeros(a.shape, np.float32)

        def add(src_col, src_c, dy, dx):
            sl_dst = (slice(max(0, dy), acc.shape[0] + min(0, dy)),
                      slice(max(0, dx), acc.shape[1] + min(0, dx)))
            sl_src = (slice(max(0, -dy), acc.shape[0] + min(0, -dy)),
                      slice(max(0, -dx), acc.shape[1] + min(0, -dx)))
            acc[sl_dst] += src_col[sl_src] * src_c[sl_src][..., None]
            cnt[sl_dst] += src_c[sl_src]

        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            add(col, strong, dy, dx)

        ok = weak & (cnt > 0)
        col[ok] = acc[ok] / cnt[ok][..., None]
        weak = weak & ~ok
    col[alpha == 0] = 0
    return np.clip(col, 0, 255)


def normalize(rgba: Image.Image) -> Image.Image:
    bbox = rgba.getbbox()
    if not bbox:
        raise SystemExit("抠完是空的，检查底图")
    crop = rgba.crop(bbox)
    cw, ch = crop.size
    side = int(round(max(cw, ch) / (1.0 - 2 * MARGIN)))
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(crop, ((side - cw) // 2, (side - ch) // 2), crop)
    return canvas.resize((SIZE, SIZE), Image.LANCZOS)


def process(path: str, out_dir: str, name: str, feather: float) -> str:
    im = Image.open(path).convert("RGB")
    rgba_src = np.asarray(im)
    score = magenta_score(rgba_src)

    bg = flood_bg(score)
    hole = enclosed_bleed(score, bg)
    if hole.any():
        print(f"  封口幕布: {int(hole.sum())} px", file=sys.stderr)
    bg = bg | hole
    subject = drop_watermark(rgba_src, ~bg)
    bg = ~subject

    # 硬边界会在描边处留一圈「描边色+幕布色」的混色像素，
    # 所以背景外 3px 的过渡带按品红分给软 alpha，带外面一律实心。
    ring = _shift_or(bg, 3) & ~bg
    ramp = np.clip((SCORE_HI - score) / (SCORE_HI - SCORE_LO), 0.0, 1.0) * 255.0
    alpha = np.full(score.shape, 255.0, np.float32)
    alpha[ring] = ramp[ring]
    alpha[bg] = 0.0
    # 兜底：任何一处极纯的幕布色都不该实心（正常设计里没有这种荧光紫红）
    alpha = np.minimum(alpha, np.where(score > 135.0, ramp, 255.0))

    if feather > 0:
        a_img = Image.fromarray(alpha.astype(np.uint8), "L").filter(
            ImageFilter.GaussianBlur(feather)
        )
        a = np.asarray(a_img).astype(np.float32)
        a = np.where(alpha >= 254.5, np.maximum(a, 210), a)
        a = np.where(alpha <= 0.5, np.minimum(a, 20), a)
        alpha = a

    fg = bleed_edges(rgba_src, alpha)
    rgba = Image.fromarray(
        np.dstack([fg, alpha[..., None]]).astype(np.uint8), "RGBA"
    )
    rgba = normalize(rgba)

    dst = os.path.join(out_dir, name) if out_dir else path
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    rgba.save(dst, "PNG", optimize=True)
    print(f"{os.path.basename(path)} -> {name}  bg={100.0 * bg.mean():.1f}%")
    return dst


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("--out", default="", help="输出目录")
    ap.add_argument("--name", default="", help="只处理单张时指定输出文件名")
    ap.add_argument("--feather", type=float, default=0.8, help="边缘柔化半径，0 关闭")
    a = ap.parse_args()
    for p in a.inputs:
        if not os.path.exists(p):
            print(f"skip missing: {p}", file=sys.stderr)
            continue
        name = a.name or (os.path.splitext(os.path.basename(p))[0] + ".png")
        process(p, a.out, name, a.feather)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
