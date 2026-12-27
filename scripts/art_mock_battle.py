#!/usr/bin/env python3
"""按 bg_slots.json 合成一张模拟对战画面，验证锚点、坑位贴图与缩放。

底图不含坑，坑由 slot_empty / slot_locked 贴图在运行时绘制——本脚本就是这套做法的预演。

用法: python3 scripts/art_mock_battle.py [bg_day|bg_night] [--locked 3]
输出: art-inbox/_guide/mock_<bg>.png（3:4）
"""
import argparse
import json
import math
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INBOX = os.path.join(ROOT, "art-inbox")
WEBP = os.path.join(INBOX, "webp")
GUIDE = os.path.join(INBOX, "_guide")

PLANTS = ["plant_pea", "plant_nut", "plant_sunflower", "plant_star",
          "plant_broom", "plant_cherry", "plant_dragon", "plant_rocket"]


def load(name):
    for p in (os.path.join(WEBP, name + ".webp"), os.path.join(INBOX, name + ".png")):
        if os.path.exists(p):
            return Image.open(p).convert("RGBA")
    raise FileNotFoundError(name)


def blit(canvas, sprite, cx, base_y, height, anchor_bottom=0.85):
    """把 sprite 缩到 height 高，底部锚点放在 base_y。"""
    k = height / sprite.height
    s = sprite.resize((max(1, round(sprite.width * k)), max(1, round(height))), Image.LANCZOS)
    foot = anchor_bottom * s.height
    canvas.alpha_composite(s, (round(cx - s.width / 2), round(base_y - foot)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("bg", nargs="?", default="bg_day")
    ap.add_argument("--locked", type=int, default=3, help="第几个坑画成锁定态（1 起）")
    a = ap.parse_args()

    bg = load(a.bg).convert("RGBA")
    W, H = bg.size
    data = json.load(open(os.path.join(GUIDE, "bg_slots.json"), encoding="utf-8"))
    slots = data["slots"]
    pit_d = 2 * slots[0]["r"] * W          # 坑直径（像素）

    # 1) 先画坑（贴图），锁定坑盖木板
    for s in slots:
        name = "slot_locked" if s["i"] + 1 == a.locked else "slot_empty"
        blit(bg, load(name), s["final"]["x"] * W, s["final"]["y"] * H,
             pit_d * 1.18, anchor_bottom=0.5)

    # 2) 再画植物，落在坑里
    pi = 0
    for s in slots:
        if s["i"] + 1 == a.locked:
            continue
        blit(bg, load(PLANTS[pi % len(PLANTS)]), s["final"]["x"] * W,
             s["final"]["y"] * H + pit_d * 0.10, pit_d * 2.15)
        pi += 1

    # 3) 僵尸沿小路推进（用正弦近似路径中线）
    zs = ["zombie_normal", "zombie_cone", "zombie_bucket", "zombie_boss"]
    for i, z in enumerate(zs):
        t = 0.05 + i * 0.05
        cx = W * (0.5 + 0.165 * math.sin(3 * math.pi * t))
        blit(bg, load(z), cx, t * H + pit_d * 0.35, pit_d * 1.9)

    dst = os.path.join(GUIDE, f"mock_{a.bg}.png")
    bg.convert("RGB").save(dst, quality=92)
    print(f"written {dst}  {W}x{H}  坑径 {pit_d:.0f}px  植物高 {pit_d*2.15:.0f}px")


if __name__ == "__main__":
    main()
