#!/usr/bin/env python3
"""对照 bg_day_slots.json 逐坑位检查：坑内是否比周边暗（即坑还在）。

用法: python3 scripts/art_slot_check.py art-inbox/bg_night.png [slots.json]
"""
import json
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SLOTS = os.path.join(ROOT, "art-inbox", "_guide", "bg_day_slots.json")


def lum(im):
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    return 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]


def main():
    img_path = sys.argv[1]
    slots_path = sys.argv[2] if len(sys.argv) > 2 else DEFAULT_SLOTS
    L = lum(Image.open(img_path))
    H, W = L.shape
    data = json.load(open(slots_path, encoding="utf-8"))
    yy, xx = np.mgrid[0:H, 0:W]
    print(f"{os.path.basename(img_path)}  {W}x{H}  对照 {os.path.basename(slots_path)}")
    ok = 0
    for s in data["slots"]:
        cx, cy, r = s["x"] * W, s["y"] * H, s["r"] * W
        d = np.hypot(xx - cx, yy - cy)
        inner = L[d < r * 0.75]
        ring = L[(d > r * 1.5) & (d < r * 2.6)]
        if inner.size == 0 or ring.size == 0:
            print(f"  pit{s['i']+1} 越界，跳过")
            continue
        diff = ring.mean() - inner.mean()
        flag = "OK 坑存在" if diff > 12 else ("偏弱" if diff > 4 else "没坑？")
        ok += diff > 12
        print(f"  pit{s['i']+1} {s['side']:<5} 坑内 {inner.mean():5.1f} 周边 {ring.mean():5.1f} "
              f"暗 {diff:+5.1f}  {flag}")
    print(f"\n  通过 {ok}/{len(data['slots'])}")


if __name__ == "__main__":
    main()
