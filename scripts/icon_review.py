#!/usr/bin/env python3
"""图标出图质检 + 验收拼图。

用法:
    python3 scripts/icon_review.py art-inbox/icons 批次名

检查: 尺寸 / 透明通道 / 幕布色残留 / 内容占位 / 空白边
产出: art-inbox/icons/_review_<批次名>.png
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

SIZE = 512
CJK = "/System/Library/Fonts/PingFang.ttc"


def load_font(size: int):
    for p in (CJK, "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"):
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size, index=1)
            except OSError:
                try:
                    return ImageFont.truetype(p, size)
                except OSError:
                    pass
    return ImageFont.load_default()


def qa(path: str) -> dict:
    im = Image.open(path).convert("RGBA")
    a = np.asarray(im).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3]
    score = (rgb[..., 0] + rgb[..., 2]) * 0.5 - rgb[..., 1]
    # 只看「贴着透明边缘」的紫红，设计本身的粉/红不算残留
    edge = np.zeros(al.shape, bool)
    edge[1:, :] |= al[:-1, :] < 8
    edge[:-1, :] |= al[1:, :] < 8
    edge[:, 1:] |= al[:, :-1] < 8
    edge[:, :-1] |= al[:, 1:] < 8
    edge |= al < 8
    magenta = int(((al > 10) & (score > 120) & edge).sum())
    cover = float((al > 128).mean())
    ys, xs = np.nonzero(al > 8)
    bbox = (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())) if len(xs) else None
    return {
        "size": im.size,
        "has_alpha": bool(al.min() < 10 and al.max() > 245),
        "magenta_px": magenta,
        "cover": cover,
        "bbox": bbox,
    }


def main() -> int:
    if len(sys.argv) < 2:
        raise SystemExit("usage: icon_review.py <icons_dir> [batch_name]")
    d = sys.argv[1]
    batch = sys.argv[2] if len(sys.argv) > 2 else "batch1"

    names = sorted(
        f for f in os.listdir(d)
        if f.lower().endswith(".png") and not f.startswith("_") and not f.startswith("move_jack_alt")
    )
    print(f"共 {len(names)} 张\n")
    bad = []
    for n in names:
        r = qa(os.path.join(d, n))
        flags = []
        if r["size"] != (SIZE, SIZE):
            flags.append(f"尺寸{r['size']}")
        if not r["has_alpha"]:
            flags.append("无透明通道")
        if r["magenta_px"] > 25:
            flags.append(f"边缘紫红{r['magenta_px']}px")
        if r["cover"] < 0.12:
            flags.append(f"内容过小{r['cover']:.0%}")
        if r["cover"] > 0.72:
            flags.append(f"内容过满{r['cover']:.0%}")
        status = "OK" if not flags else " | ".join(flags)
        print(f"  {n:<24} cover={r['cover']:.0%}  {status}")
        if flags:
            bad.append((n, flags))
    print(f"\n问题 {len(bad)} 张")

    # ---- 验收拼图 ----
    cols = 6
    cell, pad, cap = 150, 14, 26
    rows = (len(names) + cols - 1) // cols
    W = cols * (cell + pad) + pad
    H_head = 46
    H = H_head + rows * (cell + cap + pad) + 90
    sheet = Image.new("RGB", (W, H), (24, 27, 33))
    dr = ImageDraw.Draw(sheet)
    f_title = load_font(20)
    f_cap = load_font(13)
    dr.text((pad, 14), f"garden-guard icons · {batch} · {len(names)} pcs · 512x512 transparent",
            font=f_title, fill=(232, 236, 244))

    for i, n in enumerate(names):
        r, c = divmod(i, cols)
        x = pad + c * (cell + pad)
        y = H_head + r * (cell + cap + pad)
        im = Image.open(os.path.join(d, n)).resize((cell, cell), Image.LANCZOS)
        sheet.paste(im, (x, y), im)
        dr.text((x, y + cell + 4), n[:-4], font=f_cap, fill=(150, 158, 172))

    # 底部: 56px 真实尺寸条
    y0 = H_head + rows * (cell + cap + pad) + 8
    dr.text((pad, y0 - 2), "actual size 56px", font=f_cap, fill=(120, 128, 142))
    x = pad
    for n in names:
        im = Image.open(os.path.join(d, n)).resize((56, 56), Image.LANCZOS)
        sheet.paste(im, (x, y0 + 18), im)
        x += 66

    out = os.path.join(d, f"_review_{batch}.png")
    sheet.save(out)
    print(f"\n验收图: {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
