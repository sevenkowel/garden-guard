#!/usr/bin/env python3
"""对战地图第 3 版：周二到周日 6 张图的路线草图，每张两种走法给用户挑（2026-12-19）

  python3 scripts/map3_routes.py          # 出 art-inbox/battle_maps3/routes.png（总览）和 routes.json；打印每种走法的路长、坑数、射程覆盖
  python3 scripts/map3_routes.py farm_A   # 只出这一种的无坑草图 layout_farm_A.png（给豆包照着画）

和周一一样：9:16 竖版、scale 0.55、路宽 0.04；坑自动挑（离路中线 >= CLEAR、豌豆射程内的路越多越好）。
双路图（周六雪原、周日蘑菇林）两条路，坑按两条路合起来算覆盖。
"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import map3_layout as L
from map3_layout import Turtle, W, GAP

L.YMIN = 0.1; L.CLEAR = 0.06
pi = math.pi


def catmull(P, n=24):
    """过这些点的平滑曲线（两头各补一个点）"""
    Q = [P[0]] + P + [P[-1]]; out = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    out.append(P[-1]); return out


def routes():
    R = {}
    # ---- 周二 菜园田埂 ----
    # A 竖着来回：三列田埂，上下来回，家在右下
    t = Turtle(0.1, -0.03, pi / 2); t.to(y=0.8); t.turn(-180, 0.09); t.to(y=0.17); t.turn(180, 0.09); t.to(y=1.0)
    R['farm_A'] = ('周二 菜园', '竖着来回（三列田埂）', [t.pts])
    # B 回字形：方角往里绕两圈，家在中间
    c = 0.045; xl, xr, yt, yb = 0.085, 0.48, 0.1, 0.9
    t = Turtle(xl, -0.03, pi / 2); t.to(y=yb - c); t.turn(-90, c); t.to(x=xr - c); t.turn(-90, c); t.to(y=yt + c); t.turn(-90, c)
    xl2, xr2, yb2 = xl + GAP, xr - GAP, yb - GAP
    t.to(x=xl2 + c); t.turn(-90, c); t.to(y=yb2 - c); t.turn(-90, c); t.to(x=xr2 - c); t.turn(-90, c); t.to(y=0.42)
    R['farm_B'] = ('周二 菜园', '回字形（往里绕，家在中间）', [t.pts])
    # ---- 周三 火山岩地 ----
    # A 绕两个圈：右上一个圆圈、左下一个圆圈，每个圈出来时从自己进圈的那段路上穿过去（12-19 用户选了这个）
    def arc(cx, cy, r, a0, a1, n=18): return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]
    c1 = arc(0.33, 0.24, 0.145, 100, -190); c2 = arc(0.23, 0.66, 0.145, 80, 370)
    P = [(0.07, -0.03), (0.07, 0.25), (0.12, 0.37), (0.22, 0.4)] + c1 + [(0.18, 0.44), (0.25, 0.5), (0.42, 0.5), (0.49, 0.6), (0.47, 0.78), (0.36, 0.82)] + c2 + [(0.37, 0.79), (0.36, 0.89), (W / 2, 0.95), (W / 2, 1.0)]
    R['volcano_A'] = ('周三 火山', '绕两个圈（自己交叉两次）', [catmull(P, 8)])
    # B 斜着之字：一趟往右下、一趟往左下，像岩浆裂缝
    t = Turtle(0.08, -0.03, pi / 2); t.to(y=0.06); t.turn(-75, 0.04)
    for k in range(5):
        t.to(x=W - 0.08) if k % 2 == 0 else t.to(x=0.08)
        t.turn(150 if k % 2 == 0 else -150, 0.05)
    t.to(x=W / 2); t.turn(-75, 0.05); t.to(y=1.0)
    R['volcano_B'] = ('周三 火山', '斜着之字（岩浆裂缝）', [t.pts])
    # ---- 周四 秋日果园 ----
    # A 横着来回、每趟中间拱一个弯绕过一棵大果树（拱的方向一趟上一趟下）
    r = 0.085; m = 0.07; t = Turtle(0.12, -0.03, pi / 2); t.to(y=0.08 - r); t.turn(-90, r); k = 0
    while t.y + 2 * r < 0.86:
        e = k % 2 == 0; s_ = 1 if e else -1
        t.to(x=W / 2 - 0.07) if e else t.to(x=W / 2 + 0.07); t.turn(60 * s_, 0.045); t.turn(-120 * s_, 0.045); t.turn(60 * s_, 0.045)
        t.to(x=W - m - r) if e else t.to(x=m + r); t.turn(180 * s_, r); k += 1
    e = k % 2 == 0; t.to(x=W / 2 - r) if e else t.to(x=W / 2 + r); t.turn(90 if e else -90, r); t.to(y=1.0)
    R['orchard_A'] = ('周四 果园', '横着来回（每趟拱弯绕大树）', [t.pts])
    # B 圆弯波浪：大圆弯左右摆
    P = [(W / 2, -0.03), (W / 2, 0.04)]
    for k in range(7): P.append((0.1 if k % 2 == 0 else W - 0.1, 0.11 + k * 0.118))
    P += [(W / 2, 0.94), (W / 2, 1.0)]
    R['orchard_B'] = ('周四 果园', '圆弯波浪（左右大摆）', [catmull(P)])
    # ---- 周五 海边沙滩 ----
    # A 海螺：圆角大弯往里绕一圈半，家在中间
    c = 0.11; xl, xr, yt, yb = 0.085, 0.48, 0.1, 0.92
    t = Turtle(xl, -0.03, pi / 2); t.to(y=yb - c); t.turn(-90, c); t.to(x=xr - c); t.turn(-90, c); t.to(y=yt + c); t.turn(-90, c)
    xl2, xr2, yb2 = xl + GAP, xr - GAP, yb - GAP; c2 = (xr2 - xl2) / 2
    t.to(x=xl2 + c2); t.turn(-90, c2); t.to(y=yb2 - c2); t.turn(-180, c2); t.to(y=0.4)
    R['beach_A'] = ('周五 沙滩', '海螺（圆弯往里绕，家在中间）', [t.pts])
    # B 斜着来回：每趟都是斜的、互相平行，像一道道海浪
    t = Turtle(0.1, -0.03, pi / 2); t.to(y=0.02); t.turn(-72, 0.05)
    ang = math.radians(18); k = 0
    while t.y < 0.72:
        t.to(x=W - 0.12) if k % 2 == 0 else t.to(x=0.12)
        t.turn(180 if k % 2 == 0 else -180, GAP / 2 / math.cos(ang) * 0.95); k += 1
    e = k % 2 == 0; t.to(x=W / 2 - 0.06) if e else t.to(x=W / 2 + 0.06); t.turn(72 if e else -72 - 36, 0.06); t.to(y=1.0)
    R['beach_B'] = ('周五 沙滩', '斜着来回（一道道海浪）', [t.pts])
    # ---- 周六 雪原（两个入口）----
    # A 两边各自折下来，下面汇合
    a = [(0.07, -0.03)] + [(0.07 if k % 4 in (0, 3) else 0.21, 0.06 + k * 0.07) for k in range(11)] + [(0.13, 0.82), (W / 2, 0.87)]  # 12-19 用户选了这个；拉长到 0.8 才汇合
    b = [(W - x, y) for x, y in a]
    tail = [(W / 2, 0.93), (W / 2, 1.0)]
    R['snow_A'] = ('周六 雪原（两路）', '两边各自折下来，下面汇合', [catmull(a + tail), catmull(b + tail)])
    # B 进场就汇合，再横着来回
    m = 0.075; r = GAP / 2; join = (W / 2, 0.12)
    t = Turtle(*join, pi); t.to(x=m + r); t.turn(-180, r)
    k = 1
    while t.y + GAP < 0.86:
        t.to(x=W - m - r) if k % 2 == 1 else t.to(x=m + r); t.turn(180 if k % 2 == 1 else -180, r); k += 1
    t.to(x=W / 2 + (r if k % 2 == 1 else -r)); t.turn(90 if k % 2 == 1 else -90, r); t.to(y=1.0)
    ea = catmull([(0.12, -0.03), (0.13, 0.04), (0.22, 0.1), join]); eb = catmull([(W - 0.12, -0.03), (W - 0.13, 0.04), (W - 0.22, 0.1), join])
    R['snow_B'] = ('周六 雪原（两路）', '进场就汇合，再横着来回', [ea + t.pts[1:], eb + t.pts[1:]])
    # ---- 周日 月光蘑菇林（两个入口）----
    # A 辫子：两条路左右摆、来回交叉
    P1 = [(0.1, -0.03)]; P2 = [(W - 0.1, -0.03)]
    for k in range(5):
        y = 0.1 + k * 0.19; x = 0.07 if k % 2 == 0 else W - 0.07
        P1.append((x, y)); P2.append((W - x, y))
    P1 += [(W / 2, 0.93), (W / 2, 1.0)]; P2 += [(W / 2, 0.93), (W / 2, 1.0)]
    R['mushroom_A'] = ('周日 蘑菇林（两路）', '辫子（来回交叉）', [catmull(P1), catmull(P2)])
    # B 菱形链：两条路分开—合拢，三个菱形
    P1 = [(0.12, -0.03), (W / 2, 0.08)]; P2 = [(W - 0.12, -0.03), (W / 2, 0.08)]
    for k in range(3):
        y0 = 0.08 + k * 0.29
        P1 += [(0.06, y0 + 0.145), (W / 2, y0 + 0.29)]; P2 += [(W - 0.06, y0 + 0.145), (W / 2, y0 + 0.29)]
    P1 += [(W / 2, 1.0)]; P2 += [(W / 2, 1.0)]
    R['mushroom_B'] = ('周日 蘑菇林（两路）', '菱形链（分开、合拢三次）', [catmull(P1, 30), catmull(P2, 30)])
    return R


def stats(paths):
    D = []
    for P in paths: D += L.dense(P)
    lens = [sum(d for *_, d in L.dense(P)) for P in paths]
    S = [p for p in L.pick(D, n=24, gap=0.1) if L.cover(D, *p, L.PEA)[0] >= 0.25][:18]
    cov = [L.cover(D, x, y, L.PEA)[0] for x, y in S]
    return lens, S, cov, D


def draw(paths, S, size=1000, slots=True):
    from PIL import Image, ImageDraw
    H = size; Wp = int(H * W); im = Image.new('RGB', (Wp, H), (126, 190, 92)); d = ImageDraw.Draw(im)
    for P in paths:
        pp = [(x * H, y * H) for x, y in P]
        d.line(pp, fill=(214, 178, 124), width=int(L.ROAD * H), joint='curve')
        for x, y in pp[::2]: rr = L.ROAD / 2 * H; d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(214, 178, 124))
    hx, hy = paths[0][-1][0] * H, min(paths[0][-1][1], 0.99) * H; d.rectangle([hx - 0.04 * H, hy - 0.05 * H, hx + 0.04 * H, hy + 0.01 * H], fill=(150, 100, 60))
    for P in paths:  # 出怪口
        x, y = P[0][0] * H, max(0, P[0][1]) * H; d.polygon([(x - 14, y), (x + 14, y), (x, y + 22)], fill=(200, 40, 40))
    if slots:
        for x, y in S:
            cx, cy = x * H, y * H; rr = 0.035 * L.SCALE / 0.7 * H; d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=(110, 70, 40), outline=(60, 40, 20), width=3)
    return im


if __name__ == '__main__':
    from PIL import Image, ImageDraw, ImageFont
    R = routes(); only = sys.argv[1] if len(sys.argv) > 1 else None
    if only:
        im = draw(R[only][2], [], 1600, slots=False); im.save(os.path.join(L.OUT, f'layout_{only}.png')); print('草图', os.path.join(L.OUT, f'layout_{only}.png')); sys.exit()
    font = ImageFont.truetype('/System/Library/Fonts/Hiragino Sans GB.ttc', 30); small = ImageFont.truetype('/System/Library/Fonts/Hiragino Sans GB.ttc', 24)
    H = 900; Wp = int(H * W); tiles = []; data = {}
    for key, (day, name, paths) in R.items():
        lens, S, cov, D = stats(paths)
        print(f'{key:11s} {day} {name}：路长 {" / ".join(f"{x:.2f}" for x in lens)}，{len(S)} 个坑，射程内路长 平均 {sum(cov) / max(1, len(cov)):.2f} 最少 {min(cov or [0]):.2f}')
        data[key] = {'day': day, 'name': name, 'paths': [[[round(x / W, 4), round(y, 4)] for x, y in P] for P in paths], 'slots': [[round(x / W, 3), round(y, 3)] for x, y in S]}
        im = draw(paths, S, H); cap = Image.new('RGB', (Wp, 110), (255, 255, 255)); cd = ImageDraw.Draw(cap)
        cd.text((8, 6), f'{day}  {key[-1]}', font=font, fill=(40, 40, 40)); cd.text((8, 46), name, font=small, fill=(60, 60, 60))
        cd.text((8, 78), f'路长 {"+".join(f"{x:.1f}" for x in lens)}  坑 {len(S)}', font=small, fill=(120, 120, 120))
        t = Image.new('RGB', (Wp, H + 110), (255, 255, 255)); t.paste(cap, (0, 0)); t.paste(im, (0, 110)); tiles.append(t)
    cols = 6; gap = 24; th = H + 110; rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * Wp + (cols - 1) * gap, rows * th + (rows - 1) * gap), (255, 255, 255))
    # 每张图的 A、B 上下放：一列一张图
    for i, t in enumerate(tiles): sheet.paste(t, ((i // 2) * (Wp + gap), (i % 2) * (th + gap)))
    sheet.save(os.path.join(L.OUT, 'routes.png')); json.dump(data, open(os.path.join(L.OUT, 'routes.json'), 'w'), ensure_ascii=False)
    print('总览', os.path.join(L.OUT, 'routes.png'))
