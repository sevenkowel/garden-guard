#!/usr/bin/env python3
"""选人页（花园门口）的图：art-inbox/picker/*.png → public/sprites/picker/*.webp

    python3 scripts/art_picker.py

做的事：
    背景 pk_bg_<时段>_tall / _wide   缩到 828×1656 / 1600×900，不透明 webp
    舞台 pk_stage                    已是透明图：裁边 → 宽 480
    光圈 pk_stage_glow               纯黑底 → 按亮度变成透明发光图（黑 = 全透明）→ 宽 480
    标题牌 / 按钮 / 家长木牌          已是透明图：裁边
    前景叶子 pk_front_leaves          白底：从四边往里抠掉近白色 → 宽 1200
最后打印每张图的尺寸（页面里按这个比例给图片定高度，小程序里图片不能等加载完再算高度）
和每张背景最上面一行的平均颜色（背景图贴着页面底部放，上面露出来的部分用这个颜色补）。
"""
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "art-inbox", "picker")
OUT = os.path.join(ROOT, "public", "sprites", "picker")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from art_bg_remove import bg_mask  # noqa: E402


def trim(im, pad=4):
    box = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    if not box:
        return im
    w, h = im.size
    return im.crop((max(0, box[0] - pad), max(0, box[1] - pad), min(w, box[2] + pad), min(h, box[3] + pad)))


def width(im, w):
    return im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def save(im, name, q=82):
    path = os.path.join(OUT, name)
    im.save(path, "WEBP", quality=q, method=6)
    print(f"{name:22s} {im.width}x{im.height}  {os.path.getsize(path) // 1024}KB")


def glow_to_alpha(im):
    """纯黑底的发光图 → 透明：亮度当透明度，颜色除回去（叠在任何底色上都和「滤色叠加」一样亮）"""
    rgb = np.asarray(im.convert("RGB")).astype(np.float32)
    a = rgb.max(axis=2)
    a = np.clip((a - 10) * (255 / 245), 0, 255)  # 压掉黑底上的噪点
    col = np.where(a[..., None] > 0, np.clip(rgb * 255 / np.maximum(a, 1)[..., None], 0, 255), 0)
    return Image.fromarray(np.dstack([col, a]).astype(np.uint8))


def white_cutout(im):
    rgb = np.asarray(im.convert("RGB"))
    alpha = np.where(bg_mask(rgb), 0, 255).astype(np.uint8)
    return Image.merge("RGBA", (*im.convert("RGB").split(), Image.fromarray(alpha)))


def main():
    os.makedirs(OUT, exist_ok=True)
    src = lambda n: Image.open(os.path.join(SRC, n))  # noqa: E731
    tops = {}
    for tod in ("morning", "day", "dusk", "night"):
        for kind, size in (("tall", (828, 1656)), ("wide", (1600, 900))):
            im = src(f"pk_bg_{tod}_{kind}.png").convert("RGB").resize(size, Image.LANCZOS)
            save(im, f"bg_{tod}_{kind}.webp", q=78)
            top = np.asarray(im)[:6].reshape(-1, 3).mean(axis=0)
            tops[f"{tod}_{kind}"] = "#%02x%02x%02x" % tuple(int(c) for c in top)
    save(width(trim(src("pk_stage.png").convert("RGBA")), 480), "stage.webp")
    save(width(trim(glow_to_alpha(src("pk_stage_glow.png"))), 480), "glow.webp")
    save(width(trim(src("pk_title_plate.png").convert("RGBA")), 720), "title.webp")
    save(width(trim(src("pk_btn_go.png").convert("RGBA")), 480), "btn_go.webp")
    save(width(trim(src("pk_parent_plaque.png").convert("RGBA")), 420), "parent.webp")
    save(width(trim(white_cutout(src("pk_front_leaves.png")), pad=0), 1200), "front.webp")
    print("背景最上面一行的颜色：", tops)


if __name__ == "__main__":
    main()
