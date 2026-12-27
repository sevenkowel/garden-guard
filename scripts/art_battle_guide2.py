#!/usr/bin/env python3
"""每日对战第 2 版地图（2026-12-11）：路更长、来回折返；植物、僵尸整体缩小到 0.75（maps.js 的 scale）。

画 7 张路线示意图给出图用，同时算好每张图的路线、10 个坑、开局开放的 3 个坑，写进 layout2.json。
新底图到了以后：照 layout2.json 把 paths / slots / openFirst / scale / walk 写进 maps.js（路线再按新图量一遍微调）。

示意图（和第 1 版一样的画法，见 docs/design/2026-11-19-每日对战地图出图提示词.md）：
  土黄色带子 = 路（照着画）；浅色圆斑 = 坑的位置（底图上只要平地）；两边浅色竖条 = 手机上裁掉的地方，放装饰；
  最下面正中 = 家；最上面一条 = 僵尸出来的地方（树林、海、雪林……）

坐标：x 是底图宽的比例（3:4，手机上只看得到 0.19～0.81），y 是高的比例。

用法：python3 scripts/art_battle_guide2.py [地图…]（不写就全部重画；写了只画这几张，layout2.json 里别的图不动）

2026-12-11 晚：周三「小河木桥」和周一太像（都是绿草地 + S 形土路），改出「火山岩地」volcano：
  一周里第一张红色的图；路先在右边绕一个大圈（和自己交叉一次），再左右兜两趟到家
"""
import sys
import json
import math
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "art-inbox", "_guide", "battle_maps2")
W, H = 1440, 1920
AR = 0.75              # 宽 / 高
SCALE = 0.75           # 植物、僵尸、射程缩到 0.75
UNIT = 0.55 * SCALE    # 以画面高为 1 的尺寸单位（arena.js：unit = h * 0.55 * scale）
ROAD_W = 0.085         # 路宽（占画面宽）
N_SLOTS = 10
R_PEA = 0.48 * UNIT    # 豌豆射程（画面高的比例）
R_FIRE = 0.34 * UNIT   # 喷火射程

# 每张图：主题色、最上面的出兵带颜色、控制点（会被圆滑成曲线；sharp=True 的保留直角，只把拐角磨圆）
MAPS = {
    "meadow": dict(ground=(124, 190, 96), top=(63, 138, 58), road_c=(217, 178, 124), paths=[[
        (0.5, -0.05), (0.5, 0.05), (0.66, 0.1), (0.72, 0.18), (0.64, 0.25), (0.42, 0.28), (0.29, 0.35), (0.31, 0.44),
        (0.5, 0.48), (0.68, 0.52), (0.72, 0.6), (0.62, 0.66), (0.4, 0.68), (0.29, 0.74), (0.32, 0.82), (0.5, 0.86), (0.5, 1.05)]]),
    "farm": dict(ground=(134, 194, 92), top=(122, 138, 46), road_c=(200, 149, 92), sharp=True, paths=[[
        (0.5, -0.05), (0.5, 0.11), (0.72, 0.11), (0.72, 0.28), (0.28, 0.28), (0.28, 0.45), (0.72, 0.45), (0.72, 0.62),
        (0.28, 0.62), (0.28, 0.79), (0.5, 0.79), (0.5, 1.05)]]),
    "river": dict(ground=(124, 190, 96), top=(63, 138, 58), road_c=(217, 178, 124), river=(0.47, 0.54), paths=[[
        (0.3, -0.05), (0.3, 0.06), (0.42, 0.12), (0.66, 0.14), (0.72, 0.22), (0.62, 0.29), (0.38, 0.31), (0.29, 0.38),
        (0.36, 0.45), (0.5, 0.505), (0.64, 0.56), (0.71, 0.63), (0.62, 0.7), (0.4, 0.72), (0.29, 0.78), (0.34, 0.85), (0.5, 0.88), (0.5, 1.05)]]),
    # 火山岩地（周三，替换 river，12-11 晚定）：从左上下来，在右边绕一个大圈（和自己交叉一次），再左右兜两趟到家
    "volcano": dict(ground=(150, 82, 62), top=(70, 40, 40), road_c=(222, 200, 168), paths=[[
        (0.3, -0.05), (0.3, 0.05), (0.33, 0.15), (0.39, 0.25), (0.47, 0.34), (0.57, 0.43), (0.68, 0.43), (0.73, 0.33),
        (0.69, 0.22), (0.58, 0.18), (0.49, 0.24), (0.45, 0.34), (0.37, 0.44), (0.29, 0.53), (0.33, 0.62), (0.48, 0.66),
        (0.64, 0.7), (0.7, 0.76), (0.64, 0.81), (0.54, 0.83), (0.5, 0.86), (0.5, 0.9), (0.5, 1.05)]]),
    "orchard": dict(ground=(165, 184, 78), top=(122, 138, 46), road_c=(214, 168, 104), paths=[[
        (0.32, -0.05), (0.32, 0.06), (0.38, 0.16), (0.5, 0.27), (0.62, 0.36), (0.72, 0.33), (0.74, 0.22), (0.66, 0.13),
        (0.54, 0.14), (0.47, 0.22), (0.48, 0.33), (0.44, 0.45), (0.33, 0.52), (0.27, 0.62), (0.32, 0.72), (0.44, 0.74),
        (0.52, 0.66), (0.5, 0.56), (0.56, 0.5), (0.68, 0.56), (0.72, 0.68), (0.66, 0.8), (0.54, 0.86), (0.5, 1.05)]]),
    "beach": dict(ground=(242, 220, 155), top=(70, 170, 220), road_c=(233, 207, 149), paths=[[
        (0.3, -0.05), (0.3, 0.06), (0.27, 0.18), (0.31, 0.3), (0.27, 0.42), (0.3, 0.55), (0.37, 0.68), (0.5, 0.76),
        (0.64, 0.72), (0.71, 0.6), (0.72, 0.46), (0.7, 0.32), (0.63, 0.2), (0.53, 0.17), (0.46, 0.24), (0.48, 0.36),
        (0.5, 0.5), (0.5, 0.64), (0.5, 0.76), (0.5, 0.88), (0.5, 1.05)]]),
    "snow": dict(ground=(232, 242, 249), top=(127, 165, 154), road_c=(201, 217, 230), paths=[
        [(0.3, -0.05), (0.3, 0.06), (0.4, 0.12), (0.42, 0.2), (0.31, 0.26), (0.28, 0.34), (0.38, 0.41), (0.5, 0.46),
         (0.62, 0.52), (0.71, 0.6), (0.64, 0.68), (0.42, 0.71), (0.3, 0.77), (0.36, 0.84), (0.5, 0.87), (0.5, 1.05)],
        [(0.7, -0.05), (0.7, 0.06), (0.6, 0.12), (0.58, 0.2), (0.69, 0.26), (0.72, 0.34), (0.62, 0.41), (0.5, 0.46),
         (0.62, 0.52), (0.71, 0.6), (0.64, 0.68), (0.42, 0.71), (0.3, 0.77), (0.36, 0.84), (0.5, 0.87), (0.5, 1.05)]]),
    "mushroom": dict(ground=(93, 127, 110), top=(47, 79, 69), road_c=(154, 132, 168), paths=[
        [(0.3, -0.05), (0.3, 0.06), (0.4, 0.13), (0.5, 0.2), (0.62, 0.27), (0.71, 0.33), (0.62, 0.39), (0.5, 0.45),
         (0.38, 0.51), (0.29, 0.58), (0.38, 0.64), (0.5, 0.7), (0.62, 0.76), (0.67, 0.83), (0.57, 0.9), (0.53, 1.05)],
        [(0.7, -0.05), (0.7, 0.06), (0.6, 0.13), (0.5, 0.2), (0.38, 0.27), (0.29, 0.33), (0.38, 0.39), (0.5, 0.45),
         (0.62, 0.51), (0.71, 0.58), (0.62, 0.64), (0.5, 0.7), (0.38, 0.76), (0.33, 0.83), (0.43, 0.9), (0.47, 1.05)]]),
}


def catmull(pts, n=10):
    """Catmull-Rom 曲线过每个控制点。"""
    out = []
    p = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    out.append(pts[-1])
    return out


def rounded(pts, r=0.04, n=6):
    """直角路线：拐角磨成半径 r 的圆角（r 按画面高算）。"""
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        a, b, c = pts[i - 1], pts[i], pts[i + 1]
        def towards(p, q, d):
            dx, dy = (q[0] - p[0]) * AR, q[1] - p[1]
            L = math.hypot(dx, dy) or 1
            return (p[0] + (q[0] - p[0]) * d / L, p[1] + (q[1] - p[1]) * d / L)
        s, e = towards(b, a, r), towards(b, c, r)
        for k in range(n + 1):
            t = k / n
            out.append(((1 - t) ** 2 * s[0] + 2 * (1 - t) * t * b[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * (1 - t) * t * b[1] + t * t * e[1]))
    out.append(pts[-1])
    return out


def length(pl):
    return sum(math.hypot((pl[i + 1][0] - pl[i][0]) * AR, pl[i + 1][1] - pl[i][1]) for i in range(len(pl) - 1))


def sample(pl, step=0.005):
    out = []
    for i in range(len(pl) - 1):
        a, b = pl[i], pl[i + 1]
        L = math.hypot((b[0] - a[0]) * AR, b[1] - a[1])
        n = max(1, math.ceil(L / step))
        for j in range(n):
            t = j / n
            out.append(((a[0] + (b[0] - a[0]) * t) * AR, a[1] + (b[1] - a[1]) * t))
    return out


def thin(pl, d=0.03):
    """给程序用的折线：每隔 d（画面高）留一个点。"""
    out = [pl[0]]
    for p in pl[1:-1]:
        if math.hypot((p[0] - out[-1][0]) * AR, p[1] - out[-1][1]) >= d:
            out.append(p)
    out.append(pl[-1])
    return [[round(x, 3), round(y, 3)] for x, y in out]


def plan(key, m):
    curves = [rounded(p, m.get("corner", 0.04)) if m.get("sharp") else catmull(p) for p in m["paths"]]
    pts = []
    for c in curves:
        for q in sample(c):
            if not any(abs(q[0] - u[0]) < 0.003 and abs(q[1] - u[1]) < 0.003 for u in pts[-400:]):
                pts.append(q)
    vis = [q for q in pts if 0.1 < q[1] < 0.97 and 0.19 < q[0] / AR < 0.81]

    def cov(x, y, r):
        return sum(1 for px, py in vis if math.hypot(px - x, py - y) <= r) * 0.005

    def near(x, y):
        return min(math.hypot(px - x, py - y) for px, py in pts)

    half = ROAD_W * AR / 2
    cands = []
    gx = 0.21
    while gx <= 0.791:
        gy = 0.1
        while gy <= 0.86:
            x, y = gx * AR, gy
            d = near(x, y)
            if half + 0.04 <= d <= half + 0.085 and not (gy > 0.82 and abs(gx - 0.5) < 0.18):
                cands.append(dict(gx=round(gx, 2), gy=round(gy, 2), x=x, y=y, s=cov(x, y, R_PEA) + 1.3 * cov(x, y, R_FIRE)))
            gy += 0.02
        gx += 0.02
    cands.sort(key=lambda c: -c["s"])
    pick = []
    for c in cands:
        if len(pick) >= N_SLOTS:
            break
        if any(math.hypot(p["x"] - c["x"], p["y"] - c["y"]) < 0.13 for p in pick):
            continue
        pick.append(c)
    pick.sort(key=lambda c: c["gy"])
    open3 = sorted(sorted(range(len(pick)), key=lambda i: -pick[i]["s"] if pick[i]["gy"] >= 0.2 else 0)[:3])
    lens = [length(c) for c in curves]
    return curves, pick, open3, lens, cov, vis


def draw(key, m, curves, pick):
    img = Image.new("RGB", (W, H), m["ground"])
    d = ImageDraw.Draw(img, "RGBA")
    # 最上面：僵尸出来的地方
    d.rectangle([0, 0, W, int(H * 0.06)], fill=m["top"])
    if m.get("river"):
        a, b = m["river"]
        d.rectangle([0, int(H * a), W, int(H * b)], fill=(70, 160, 225))
    rw = ROAD_W * W
    edge = tuple(max(0, c - 60) for c in m["road_c"])
    for col, wd in ((edge, rw + 14), (m["road_c"], rw)):
        for c in curves:
            xy = [(x * W, y * H) for x, y in c]
            d.line(xy, fill=col, width=int(wd), joint="curve")
            for x, y in xy:  # 每个点补一个圆：折线接头处不留细缝
                d.ellipse([x - wd / 2, y - wd / 2, x + wd / 2, y + wd / 2], fill=col)
    # 桥：路过河的地方画两条木板边
    if m.get("river"):
        a, b = m["river"]
        for c in curves:
            for (x1, y1), (x2, y2) in zip(c, c[1:]):
                if a <= y1 <= b:
                    d.line([(x1 * W - rw * 0.6, y1 * H), (x1 * W + rw * 0.6, y1 * H)], fill=(150, 100, 50), width=8)
    # 坑：浅色圆斑（没有描边）
    pr = 0.058 * W * SCALE / 0.75 * 0.75
    for p in pick:
        x, y = p["gx"] * W, p["gy"] * H
        d.ellipse([x - pr, y - pr * 0.8, x + pr, y + pr * 0.8], fill=(255, 255, 190, 200))
    # 家
    hx, hy = W * 0.5, H * 0.9
    d.polygon([(hx - 200, hy), (hx, hy - 110), (hx + 200, hy)], fill=(148, 78, 58))
    d.rectangle([hx - 165, hy, hx + 165, H], fill=(170, 112, 74))
    d.rectangle([hx - 32, hy + 40, hx + 32, H], fill=(92, 58, 40))
    # 两边：手机上裁掉的地方（盖一层浅色）
    for x0, x1 in ((0, 0.19 * W), (0.81 * W, W)):
        d.rectangle([x0, 0, x1, H], fill=(255, 255, 255, 70))
    img.save(os.path.join(OUT, f"guide2_{key}.png"))


def main():
    os.makedirs(OUT, exist_ok=True)
    only = sys.argv[1:]
    lp = os.path.join(OUT, "layout2.json")
    layout = json.load(open(lp)) if only and os.path.exists(lp) else {}
    for key, m in MAPS.items():
        if only and key not in only:
            continue
        curves, pick, open3, lens, cov, vis = plan(key, m)
        draw(key, m, curves, pick)
        layout[key] = dict(
            scale=SCALE,
            paths=[thin(c) for c in curves],
            slots=[[p["gx"], p["gy"]] for p in pick],
            openFirst=open3,
            len=[round(x, 2) for x in lens],
        )
        cv = [f"{cov(p['x'], p['y'], R_PEA):.2f}/{cov(p['x'], p['y'], R_FIRE):.2f}" for p in pick]
        print(f"{key:9s} 路长 {'/'.join(f'{x:.2f}' for x in lens)}  坑 {len(pick)}  开局 {open3}  覆盖(豌豆/喷火) {' '.join(cv)}")
    with open(os.path.join(OUT, "layout2.json"), "w") as f:
        json.dump(layout, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
