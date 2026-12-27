#!/usr/bin/env python3
"""把 art-inbox 里的成品 PNG 归一化成固定画布并压成 webp。

规则（按美术说明第 2 节）：
    角色 plant_* / zombie_*   512x512，内容底边对齐到 y=85%，宽度不超过 80%
    物件 slot_* / ui_* / fx_* 512x512，内容居中，不超过 90%
    场景 bg_*                 720x1280（竖屏 9:16），质量优先，超 160KB 再降

输出到 art-inbox/webp/，并写 manifest.json 供游戏读取。
原始 PNG 保留不动。
"""
import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INBOX = os.path.join(ROOT, "art-inbox")
OUT = os.path.join(INBOX, "webp")

BUDGET_KB = 100
BG_BUDGET_KB = 240       # 1440x1920 的 3:4 底图，保证平板清晰
BG_MAX_EDGE = 1920       # 底图长边上限，不额外放大


def fit(im, box_w, box_h):
    w, h = im.size
    k = min(box_w / w, box_h / h)
    return im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)


def norm_char(im, size=512, bottom=0.85, max_w=0.80, max_h=0.78):
    c = fit(im, size * max_w, size * max_h)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    x = (size - c.width) // 2
    y = int(size * bottom) - c.height
    canvas.alpha_composite(c, (x, max(0, y)))
    return canvas


def norm_item(im, size=512, max_ratio=0.90):
    c = fit(im, size * max_ratio, size * max_ratio)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(c, ((size - c.width) // 2, (size - c.height) // 2))
    return canvas


def encode(im, dst, budget_kb):
    """从高质量往下试，命中预算即停（顺序试，不做二分，省 CPU）。"""
    for q in (95, 90, 85, 80, 72, 64, 55, 45):
        im.save(dst, "WEBP", quality=q, method=4)
        kb = os.path.getsize(dst) / 1024
        if kb <= budget_kb:
            return q, kb
    return 45, os.path.getsize(dst) / 1024


def main():
    os.makedirs(OUT, exist_ok=True)
    files = sorted(f for f in os.listdir(INBOX) if f.endswith(".png"))
    manifest, over = {}, []
    for f in files:
        im = Image.open(os.path.join(INBOX, f))
        name = os.path.splitext(f)[0]
        if name.startswith("bg_"):
            im = im.convert("RGB")
            if max(im.size) > BG_MAX_EDGE:
                k = BG_MAX_EDGE / max(im.size)
                im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            budget = BG_BUDGET_KB
        elif name.startswith(("plant_", "zombie_")):
            im = norm_char(im.convert("RGBA"))
            budget = BUDGET_KB
        else:
            im = norm_item(im.convert("RGBA"))
            budget = BUDGET_KB

        dst = os.path.join(OUT, name + ".webp")
        q, kb = encode(im, dst, budget)
        manifest[name] = {"file": f"webp/{name}.webp", "w": im.width, "h": im.height,
                          "origin": f, "q": q, "kb": round(kb, 1)}
        flag = "" if kb <= budget else f"  ⚠ 超预算({budget}KB)"
        if kb > budget:
            over.append(name)
        print(f"{name:<18} {im.width:>4}x{im.height:<4} q={q:<3} {kb:6.1f}KB{flag}", flush=True)

    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as fp:
        json.dump(manifest, fp, ensure_ascii=False, indent=2)

    total = sum(v["kb"] for v in manifest.values())
    print(f"\n共 {len(manifest)} 张，合计 {total/1024:.2f}MB，均 {total/len(manifest):.0f}KB")
    if over:
        print(f"超预算 {len(over)} 张: {', '.join(over)}")
    print(f"manifest -> {os.path.join(OUT, 'manifest.json')}")


if __name__ == "__main__":
    sys.exit(main())
