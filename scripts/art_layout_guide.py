#!/usr/bin/env python3
"""生成 3:4 底图的布局底稿（不给 AI 画坑，坑由代码画）。

画布 1200x1600（3:4）：
    中间 75% 宽 = 9:16 安全区，放 S 形小路 + 小木屋
    左右各 12.5% = 装饰边（树、灌木、栅栏）
    顶部树林出口，底部小木屋
    不画任何坑位

同时输出 bg_slots.json：8 个坑位坐标（预裁切坐标 + 终图坐标两套）。

用法: python3 scripts/art_layout_guide.py
"""
import json
import math
import os

from PIL import Image, ImageDraw

W, H = 1200, 1600
STRIP = 0.75            # 中间安全区占宽比例（3:4 画布里的 9:16 竖条）
AMP = 0.22              # 小路在安全区内的横向摆幅
K = 3.0                 # 弯道周期
PATH_W = 0.26           # 路宽（占安全区宽度）
PITS = 8
PIT_R_STRIP = 0.058     # 坑半径（占安全区宽度）
GAP = 8                 # 坑与路沿间隙(px)
Y0, Y1 = 0.10, 0.79     # 坑位纵向范围（guide 坐标；0.79 → 终图 0.84，避开小木屋）

# 水印裁切参数（见 art_crop_watermark.py）：底部裁掉 6%，左右各裁 3%
CROP_BOTTOM = 0.06
CROP_SIDE = 0.03

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GUIDE = os.path.join(ROOT, "art-inbox", "_guide")


def strip_x(t):
    """t 0..1，返回安全区内的归一化 x（0..1）。"""
    return 0.5 + AMP * math.sin(K * math.pi * t)


def to_canvas(x_strip):
    """安全区坐标 → 整张画布归一化坐标。"""
    return (1 - STRIP) / 2 + STRIP * x_strip


def post_crop(u, v):
    """预裁切坐标 → 终图坐标。"""
    return (u - CROP_SIDE) / (1 - 2 * CROP_SIDE), v / (1 - CROP_BOTTOM)


def main():
    os.makedirs(GUIDE, exist_ok=True)
    img = Image.new("RGB", (W, H), (124, 190, 96))
    d = ImageDraw.Draw(img)

    mx = (1 - STRIP) / 2 * W

    # 左右装饰边：略深的草绿 + 栅栏条纹，告诉模型这里只放装饰
    for x0, x1 in ((0, mx), (W - mx, W)):
        d.rectangle([x0, 0, x1, H], fill=(106, 168, 86))
        for y in range(0, H, 90):
            d.rectangle([x0 + 10, y + 30, x1 - 10, y + 46], fill=(150, 104, 66))

    # 顶部树林
    d.rectangle([0, 0, W, int(H * 0.075)], fill=(60, 102, 58))
    for cx in range(60, W, 130):
        d.ellipse([cx - 46, -30, cx + 46, 96], fill=(50, 92, 50))

    # S 形小路（只在安全区内）
    half = STRIP * PATH_W * W / 2
    for y in range(H):
        t = y / H
        cx = to_canvas(strip_x(t)) * W
        d.line([(cx - half, y), (cx + half, y)], fill=(214, 180, 130), width=1)

    # 底部小木屋 + 门口
    cw, ch = int(W * 0.30), int(H * 0.085)
    cx0 = (W - cw) // 2
    cy0 = H - ch
    d.rectangle([cx0, cy0, cx0 + cw, H], fill=(168, 118, 74))
    d.polygon([(cx0 - 16, cy0), (cx0 + cw + 16, cy0), (W // 2, cy0 - int(ch * 0.75))],
              fill=(150, 84, 60))
    d.rectangle([W // 2 - 22, cy0 + 14, W // 2 + 22, H], fill=(96, 62, 40))

    # 8 个坑位（只算坐标，不画）
    slots = []
    for i in range(PITS):
        t = Y0 + i * (Y1 - Y0) / (PITS - 1)
        side = -1 if i % 2 == 0 else 1
        r_strip = PIT_R_STRIP
        xs = strip_x(t) + side * (PATH_W / 2 + r_strip + GAP / (STRIP * W))
        xs = min(max(xs, r_strip + 0.02), 1 - r_strip - 0.02)
        u_g, v_g = to_canvas(xs), t
        u_f, v_f = post_crop(u_g, v_g)
        slots.append({
            "i": i,
            "side": "left" if side < 0 else "right",
            "guide": {"x": round(u_g, 4), "y": round(v_g, 4)},
            "final": {"x": round(u_f, 4), "y": round(v_f, 4)},
            "r": round(r_strip * STRIP, 4),
        })

    img.save(os.path.join(GUIDE, "layout_guide.png"))
    data = {
        "canvas": [1440, 1920],
        "aspect": "3:4",
        "strip_9_16": {"x0": round((1 - STRIP) / 2, 4), "x1": round((1 + STRIP) / 2, 4)},
        "path_width_strip": PATH_W,
        "crop": {"bottom": CROP_BOTTOM, "side": CROP_SIDE},
        "slots": slots,
    }
    with open(os.path.join(GUIDE, "bg_slots.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    print(f"written {GUIDE}/layout_guide.png {W}x{H}")
    print(f"slots -> {GUIDE}/bg_slots.json")
    for s in slots:
        print(f"  pit{s['i']+1} {s['side']:<5} guide({s['guide']['x']:.3f},{s['guide']['y']:.3f})"
              f" → final({s['final']['x']:.3f},{s['final']['y']:.3f})")


if __name__ == "__main__":
    main()
