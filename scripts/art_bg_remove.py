#!/usr/bin/env python3
"""把 AI 出的近白底角色图抠成透明 PNG（纯 numpy + PIL，无 scipy 依赖）。

用法:
    python3 scripts/art_bg_remove.py art-inbox/plant_pea.png [...]
    python3 scripts/art_bg_remove.py art-inbox/*.png --trim --out art-out

思路:
    从四条边界往内泛洪，只侵蚀「接近白色 / 中性灰」的连通区域，
    所以角色内部的白色高光不会被吃掉（不与边界连通）。
"""
import argparse
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

LO = 195      # 背景亮度的宽松下限（AI 白底常有 225~250 的渐变）
CHROMA = 32   # max-min 小于该值才算"中性色"，避免吃掉浅绿浅黄


def bg_mask(rgb: np.ndarray) -> np.ndarray:
    mn = rgb.min(axis=2).astype(np.int16)
    mx = rgb.max(axis=2).astype(np.int16)
    bg_like = (mn > LO) & ((mx - mn) < CHROMA)

    mask = np.zeros(bg_like.shape, bool)
    mask[0, :] = bg_like[0, :]
    mask[-1, :] = bg_like[-1, :]
    mask[:, 0] = bg_like[:, 0]
    mask[:, -1] = bg_like[:, -1]

    # 迭代膨胀，只在 bg_like 内传播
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


def process(path: str, out_dir: str, trim: bool, feather: float) -> str:
    im = Image.open(path).convert("RGB")
    rgb = np.asarray(im)
    mask = bg_mask(rgb)

    alpha = np.where(mask, 0, 255).astype(np.uint8)
    a_img = Image.fromarray(alpha, "L")
    if feather > 0:
        # 只柔化边界：先抹掉纯内部，再模糊，避免整体发虚
        edge = a_img.filter(ImageFilter.GaussianBlur(feather))
        a = np.asarray(edge).astype(np.int16)
        a = np.where(alpha == 255, np.maximum(a, 200), a)
        a = np.where(alpha == 0, np.minimum(a, 30), a)
        alpha = a.astype(np.uint8)

    out = Image.merge("RGBA", (*im.split(), Image.fromarray(alpha, "L")))
    if trim:
        bbox = out.getbbox()
        if bbox:
            pad = 6
            w, h = out.size
            box = (max(0, bbox[0] - pad), max(0, bbox[1] - pad),
                   min(w, bbox[2] + pad), min(h, bbox[3] + pad))
            out = out.crop(box)

    name = os.path.splitext(os.path.basename(path))[0] + ".png"
    dst = os.path.join(out_dir, name) if out_dir else path
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    out.save(dst)
    removed = 100.0 * mask.sum() / mask.size
    print(f"{os.path.basename(path)} -> {dst}  bg_removed={removed:.1f}%  size={out.size}")
    return dst


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("--out", default="", help="输出目录，留空则原地覆盖")
    ap.add_argument("--trim", action="store_true", help="裁掉四周空白")
    ap.add_argument("--feather", type=float, default=1.2, help="边缘柔化半径，0 关闭")
    a = ap.parse_args()
    for p in a.inputs:
        if not os.path.exists(p):
            print(f"skip missing: {p}", file=sys.stderr)
            continue
        process(p, a.out, a.trim, a.feather)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
