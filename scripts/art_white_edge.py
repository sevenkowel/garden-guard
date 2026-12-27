#!/usr/bin/env python3
"""检测「贴纸白边」：轮廓一圈比身体内部明显更亮、更白。

成因：出图时画了 outer glow，抠白底时光晕外沿被保留，变成实心奶白描边。
用绝对白度判断会漏（奶白约 rgb(230,215,195)，不满足 min>195）；
用「边缘 vs 内部」的亮度差才可靠——白边是一圈厚亮环。

判据（实测校准）：
    旧版太阳炮  边缘亮度 212、向内 12px 仍 190  → 亮度差 +50 以上，白边
    新版太阳炮  边缘 148、向内 6px 掉到 102      → 亮度差 +46 但迅速衰减
    以「边缘亮度 - 内部亮度 > 45」且「边缘亮+低饱和占比 > 45%」判白边

用法:
    python3 scripts/art_white_edge.py art-inbox/plants/*.png
"""
import sys

import numpy as np
from PIL import Image


def silhouette(al):
    solid = al > 128
    edge = np.zeros_like(solid)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            edge |= (np.roll(np.roll(solid, dy, 0), dx, 1) != solid)
    return solid, edge & solid


def grow(m, solid, n):
    cur = m.copy()
    for _ in range(n):
        e = cur.copy()
        e[1:, :] |= cur[:-1, :]
        e[:-1, :] |= cur[1:, :]
        e[:, 1:] |= cur[:, :-1]
        e[:, :-1] |= cur[:, 1:]
        cur = e & solid
    return cur


def stats(a, mask):
    px = a[..., :3][mask]
    if px.size == 0:
        return None
    lum = 0.299 * px[:, 0] + 0.587 * px[:, 1] + 0.114 * px[:, 2]
    mx, mn = px.max(1), px.min(1)
    sat = (mx - mn) / (mx + 1e-6)
    pale = ((lum > 165) & (sat < 0.30)).mean()
    return float(lum.mean()), float(sat.mean()), float(100 * pale), mask.sum()


def measure(p):
    a = np.asarray(Image.open(p).convert("RGBA")).astype(np.float32)
    al = a[..., 3]
    solid, edge = silhouette(al)
    if edge.sum() < 100:
        return None
    inner = grow(edge, solid, 40) & ~grow(edge, solid, 22)   # 22~40px 深处
    se, si = stats(a, edge), stats(a, inner)
    if se is None or si is None:
        return None
    delta = se[0] - si[0]
    border = delta > 45 and se[2] > 45
    return {"edge_lum": se[0], "inside_lum": si[0], "delta": delta,
            "edge_pale": se[2], "border": border, "n": int(si[3])}


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        print("用法: art_white_edge.py <png...>")
        return
    print(f"{'file':<32}{'边缘亮':>7}{'内部亮':>7}{'差':>6}{'边缘白占比':>10}  判定")
    bad = []
    for p in args:
        r = measure(p)
        n = p.split("/")[-1]
        if r is None:
            print(f"{n:<32}{'—':>7}")
            continue
        v = "白边 ✗" if r["border"] else ("偏亮?" if r["delta"] > 35 else "ok")
        if r["border"]:
            bad.append(n)
        print(f"{n:<32}{r['edge_lum']:>7.0f}{r['inside_lum']:>7.0f}"
              f"{r['delta']:>+6.0f}{r['edge_pale']:>9.0f}%  {v}")
    if bad:
        print(f"\n{len(bad)} 张有白边：{', '.join(bad)}")


if __name__ == "__main__":
    main()
