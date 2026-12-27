#!/usr/bin/env python3
"""裁掉生成工具强制的右下角水印（本机工具关不掉，只能裁）。

水印实测位置（相对图幅，1024 基准测得）：
    x 88.2% ~ 98.9%   y 94.0% ~ 98.9%   距底右边各 1%

做法：底部裁掉 6%，再左右各裁等比例把宽高比还原，最后缩放回目标尺寸。
因为左右各裁 3%、底部裁 6%，比例一致，所以 3:4 不会变形。

用法:
    python3 scripts/art_crop_watermark.py in.png out.png --size 1440x1920
    python3 scripts/art_crop_watermark.py art-inbox/_raw/*.png --out-dir art-inbox
"""
import argparse
import os
import sys

from PIL import Image

CROP_BOTTOM = 0.06
CROP_SIDE = 0.03


def crop_watermark(im: Image.Image) -> Image.Image:
    w, h = im.size
    top_h = round(h * (1 - CROP_BOTTOM))
    new_w = round(top_h * (w / h))
    if new_w > w:
        new_w = w
    x0 = (w - new_w) // 2
    return im.crop((x0, 0, x0 + new_w, top_h))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("--size", default="1440x1920", help="目标尺寸，留空则保持裁后尺寸")
    ap.add_argument("--out-dir", default="")
    a = ap.parse_args()

    tw, th = (None, None)
    if a.size:
        tw, th = (int(v) for v in a.size.lower().split("x"))

    for src in a.inputs:
        if not os.path.exists(src):
            print(f"skip missing {src}", file=sys.stderr)
            continue
        im = Image.open(src).convert("RGB")
        before = im.size
        im = crop_watermark(im)
        cropped = im.size
        if tw:
            im = im.resize((tw, th), Image.LANCZOS)
        dst = os.path.join(a.out_dir or os.path.dirname(src), os.path.basename(src))
        im.save(dst)
        print(f"{os.path.basename(src)}  {before[0]}x{before[1]} → 裁后 {cropped[0]}x{cropped[1]}"
              f" → {im.width}x{im.height}")

    # 自检：水印几何位置是固定的，验证它是否被完全排除
    # 水印实测 y 94.0%~98.9%、x 88.2%~98.9%
    removed_to = 1 - CROP_BOTTOM
    verdict = "OK 水印已完全裁掉" if removed_to <= 0.940 else "⚠ 裁切不足，水印可能残留"
    print(f"  自检：保留至 y={removed_to:.1%}，水印起于 y=94.0% → {verdict}")
    print(f"        裁掉底部 {CROP_BOTTOM:.0%}、左右各 {CROP_SIDE:.0%}，比例守恒不变形")


if __name__ == "__main__":
    main()
