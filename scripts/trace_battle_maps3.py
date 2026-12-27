#!/usr/bin/env python3
"""对战地图第 3 版（2026-12-19）：豆包照草图画好底图后，在图上描出真实的路中线，再重新挑坑

  python3 scripts/trace_battle_maps3.py volcano      # 读 art-inbox/battle_maps3/bg3_volcano.png，输出 traced_volcano.json + check_volcano.png
  python3 scripts/trace_battle_maps3.py all          # 7 张都描

做法：
1. 路面颜色：沿草图路线取图上像素的中位数；草地颜色：草图路线两边各偏 0.065 取中位数；离路面颜色比离草地近的算路面（留和草图路线重合最多的那块）
2. 草图路线每隔 0.05 取一个路标，吸到附近（0.045 以内）最靠路中间的路面点；相邻两个路标之间按「越靠路中间越便宜」走最短路，
   一段一段接起来——交叉路口、绕圈都跟着草图走，不会抄近道
3. 抹顺，挑坑（map3_layout 的 pick：两条路合起来算豌豆射程内的路长）
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
import map3_layout as L
import map3_routes as R3
L.CLEAR = float(os.environ.get('CLEAR', 0.05)); L.YMIN = 0.1
D = os.path.join(ROOT, 'art-inbox/battle_maps3')
CHOSEN = {'meadow': None, 'farm': 'farm_B', 'volcano': 'volcano_A', 'orchard': 'orchard_A', 'beach': 'beach_B', 'snow': 'snow_A', 'mushroom': 'mushroom_A'}
sw, sh = 360, 640


# 豆包画的路整体和草稿错开了（走法一样）：照着图手点路标（1080x1920 的像素坐标，按图高 1920 归一）
HAND = {
    'volcano': [[(230, 0), (230, 300), (235, 600), (280, 700), (360, 760), (450, 765), (600, 755), (760, 720), (870, 620), (910, 470), (860, 340), (750, 280),
                 (620, 265), (500, 300), (420, 400), (400, 530), (395, 650), (390, 760), (395, 860), (440, 930), (520, 970), (650, 965), (780, 975), (880, 1040),
                 (920, 1150), (915, 1300), (900, 1430), (840, 1520), (760, 1540), (710, 1525), (600, 1520), (450, 1505), (300, 1460), (220, 1380), (195, 1250),
                 (215, 1130), (300, 1040), (420, 1000), (540, 1010), (620, 1060), (690, 1150), (712, 1300), (712, 1450), (710, 1550), (690, 1640), (620, 1700), (560, 1750), (540, 1790)]],
}
_MU = [(130, 0), (95, 90), (130, 170), (300, 260), (540, 340), (780, 430), (930, 500), (950, 560), (850, 630), (540, 720), (250, 810), (120, 880), (130, 950), (300, 1020),
       (540, 1090), (800, 1180), (950, 1260), (920, 1340), (800, 1400), (540, 1475), (300, 1550), (120, 1620), (110, 1700), (250, 1760), (450, 1790), (535, 1800)]
CLOSE = {'mushroom': 6}
PURE = {'mushroom'}
HAND['mushroom'] = [_MU, [(1080 - x, y) for x, y in _MU]]


def guide(key):
    if key in HAND: return [[(x / 1920, y / 1920) for x, y in P] for P in HAND[key]]
    if key == 'meadow': return [L.variants()['A 横着来回']]
    return R3.routes()[CHOSEN[key]][2]


def trace(key):
    im = Image.open(os.path.join(D, f'bg3_{key}.png')).convert('RGB')
    S_ = np.asarray(im.resize((sw, sh), Image.LANCZOS)).astype(float)
    G = guide(key)
    px = lambda x, y: (min(sw - 1, max(0, int(x * sh))), min(sh - 1, max(0, int(y * sh))))
    road_s, grass_s = [], []
    for P in G:
        Dn = L.dense(P, 0.01)
        for i, (x, y, _) in enumerate(Dn):
            if not 0.02 < y < 0.97: continue
            X, Y = px(x, y); road_s.append(S_[Y, X])
            a, b = Dn[max(0, i - 1)], Dn[min(len(Dn) - 1, i + 1)]; tx, ty = b[0] - a[0], b[1] - a[1]; n = math.hypot(tx, ty) or 1
            for sg in (-1, 1):
                X, Y = px(x - ty / n * 0.065 * sg, y + tx / n * 0.065 * sg); grass_s.append(S_[Y, X])
    road = np.median(road_s, axis=0); grass = np.median(grass_s, axis=0)
    dr = np.sqrt(((S_ - road) ** 2).sum(axis=2)); dg = np.sqrt(((S_ - grass) ** 2).sum(axis=2))
    mask = (dr < dg * 0.8) & (dr < max(30, np.linalg.norm(road - grass) * 0.75))
    mask = ndimage.binary_opening(mask, iterations=1); mask = ndimage.binary_closing(mask, iterations=CLOSE.get(key, 2))  # 石板路缝多，闭合多几圈
    lab, n = ndimage.label(mask)
    hits = np.bincount([lab[px(x, y)[1], px(x, y)[0]] for P in G for x, y, _ in L.dense(P, 0.01)], minlength=n + 1); hits[0] = 0
    mask = lab == np.argmax(hits)
    dt = ndimage.distance_transform_edt(mask)
    ys, xs = np.where(mask); idx = -np.ones(mask.shape, int); idx[ys, xs] = np.arange(len(ys))
    rows, cols, vals = [], [], []
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        y2, x2 = ys + dy, xs + dx; ok = (y2 < sh) & (x2 >= 0) & (x2 < sw); ok[ok] = mask[y2[ok], x2[ok]]
        a_, b_ = idx[ys[ok], xs[ok]], idx[y2[ok], x2[ok]]; c = math.hypot(dy, dx) * (1 / (dt[ys[ok], xs[ok]] + dt[y2[ok], x2[ok]]) ** 2 * 50 + 0.05)
        rows += [a_, b_]; cols += [b_, a_]; vals += [c, c]
    Gr = csr_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), shape=(len(ys), len(ys)))

    def snap(x, y, rad=0.045):
        X, Y = px(x, y); r = int(rad * sh); best = None
        for yy in range(max(0, Y - r), min(sh, Y + r + 1)):
            for xx in range(max(0, X - r), min(sw, X + r + 1)):
                if mask[yy, xx]:
                    d = math.hypot(xx - X, yy - Y)
                    if d <= r:
                        sc = dt[yy, xx] * 2 - d * 0.6
                        if best is None or sc > best[0]: best = (sc, idx[yy, xx])
        return best and best[1]

    out = []; miss = 0
    for P in G:
        Dn = L.dense(P, 0.005); total = 0; wps = []
        for x, y, d in Dn:
            total += d
            if total >= 0.05 or not wps: total = 0; wps.append((x, y))
        wps.append(P[-1][:2])
        nodes = []
        for x, y in wps:
            if y < 0.005 or y > 0.995: continue
            k = snap(x, y)
            if k is None: miss += 1; continue
            if not nodes or nodes[-1] != k: nodes.append(k)
        if key in PURE:  # 交叉多的辫子路：不走最短路（会在路口抄近道），路标吸到路中间后直接连成平滑曲线
            pts = [(P[0][0], P[0][1])] + [(xs[i] / sh, ys[i] / sh) for i in nodes] + [(P[-1][0], P[-1][1])]
            for _ in range(2): pts = [pts[0]] + [((pts[i - 1][0] + pts[i][0] * 2 + pts[i + 1][0]) / 4, (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4) for i in range(1, len(pts) - 1)] + [pts[-1]]
            out.append(pts); continue
        chain = [nodes[0]]
        for a, b in zip(nodes, nodes[1:]):
            _, pred = dijkstra(Gr, indices=a, return_predecessors=True, limit=0.35 * sh * 60)
            seg = [b]
            while seg[-1] != a and pred[seg[-1]] >= 0: seg.append(pred[seg[-1]])
            if seg[-1] != a: miss += 1; seg = [b, a]
            chain += seg[::-1][1:]
        pts = [(xs[i] / sh, ys[i] / sh) for i in chain][::3]
        pts = [(P[0][0], P[0][1])] + pts + ([(P[-1][0], P[-1][1])] if P[-1][1] >= 0.99 else [])
        for _ in range(6): pts = [pts[0]] + [((pts[i - 1][0] + pts[i][0] * 2 + pts[i + 1][0]) / 4, (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4) for i in range(1, len(pts) - 1)] + [pts[-1]]
        out.append(pts)
    Dall = [q for P in out for q in L.dense(P)]
    S = [p for p in L.pick(Dall, n=24, gap=0.1) if L.cover(Dall, *p, L.PEA)[0] >= 0.25][:18]
    cov = [L.cover(Dall, x, y, L.PEA)[0] for x, y in S]
    lens = [sum(d for *_, d in L.dense(P)) for P in out]
    wid = np.median([dt[px(x, y)[1], px(x, y)[0]] * 2 / sh for P in out for x, y in P[5:-5]])
    print(f'{key}：路长 {" / ".join(f"{x:.2f}" for x in lens)}，{miss} 个路标没吸上；路宽中位数 {wid:.3f}；{len(S)} 个坑，射程内路长 平均 {np.mean(cov):.2f} 最少 {min(cov):.2f}')
    json.dump({'paths': [[[round(x / L.W, 4), round(y, 4)] for x, y in P[::2] + [P[-1]]] for P in out], 'slots': [[round(x / L.W, 3), round(y, 3)] for x, y in S], 'lens': lens},
              open(os.path.join(D, f'traced_{key}.json'), 'w'))
    Hh = 1200; ck = im.resize((round(Hh * L.W), Hh)); d = ImageDraw.Draw(ck)
    for P, col in zip(out, [(255, 0, 0), (0, 90, 255)]): d.line([(x * Hh, y * Hh) for x, y in P], fill=col, width=3)
    for x, y in S: r = 0.0275 * Hh; d.ellipse([x * Hh - r, y * Hh - r, x * Hh + r, y * Hh + r], outline=(255, 255, 255), width=3)
    ck.save(os.path.join(D, f'check_{key}.png'))


if __name__ == '__main__':
    ks = list(CHOSEN) if sys.argv[1:] == ['all'] else sys.argv[1:] or ['meadow']
    for k in ks:
        if os.path.exists(os.path.join(D, f'bg3_{k}.png')): trace(k)
        else: print(k, '还没有图')
