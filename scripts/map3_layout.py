#!/usr/bin/env python3
"""对战地图第 3 版（2026-12-19）：先设计路线和坑位，再出草图给豆包照着画

用户 12-19：地图太小、怪还没走就到家了；很多坑只打得到一段路；要「整张地图放大、容量大一点」，手机为主、平板兼容。
做法：
- 底图 9:16 竖版（和手机竖屏一样，不再裁左右）；坐标都按底图高度 = 1 量，宽 = 0.5625
- 路从上往下左右来回走 5 趟（第 2 版林间小道 4 趟、全长 1.89 个图高），这版全长约 3.5 个图高
- 两趟路中心相距 GAP，坑放在两趟中间的草地带上，豌豆射程内上下两段都够得着；U 形弯内侧的坑还能打到弯
- 程序挑坑：草地带上密密取候选点，算射程内的路长（豌豆射程），挑覆盖多、互相不挤的

  python3 scripts/map3_layout.py            # 打印路线、坑位和每个坑的覆盖，出草图 art-inbox/battle_maps3/layout.png
"""
import json, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'art-inbox/battle_maps3'); os.makedirs(OUT, exist_ok=True)
W = 0.5625                      # 底图宽（高 = 1）
# 12-19 用户：图上的东西（路、草丛、房子、坑、植物、怪物）都要等比例小一点，地图才显得装得多 → scale 0.55（第 2 版 0.75×0.88）
SCALE = 0.55                    # maps.js 的 scale：unit = h * 0.55 * scale
RUNIT = 0.55 * SCALE
PEA, MUSH = 0.48 * RUNIT, 0.35 * RUNIT   # 豌豆、蘑菇射程（图高为 1）
YMIN = 0.05                     # 坑最高放到哪（第 3 版图最上面一条是树和栅栏）
CLEAR = 0.06                    # 坑中心离路中线至少这么远（豆包画的两趟路比草图挤，描图时调小）
ROAD = 0.04                     # 路宽（第 2 版约 0.055）
GAP = round(PEA * 0.9, 3)       # 相邻两趟路中心距：坑放中间，射程内上下两段都够得着
HOUSE = (W / 2, 0.99)


class Turtle:
    """画路：从 (x, y) 朝 ang（弧度，0 朝右、pi/2 朝下）走；go 直走，to 走到某个 x / y，turn 带半径转弯（正 = 顺时针 / 右转）"""
    def __init__(self, x, y, ang): self.x, self.y, self.a = x, y, ang; self.pts = [(x, y)]
    def go(self, L):
        self.x += math.cos(self.a) * L; self.y += math.sin(self.a) * L; self.pts.append((self.x, self.y)); return self
    def to(self, x=None, y=None):
        return self.go((x - self.x) / math.cos(self.a) if x is not None else (y - self.y) / math.sin(self.a))
    def turn(self, deg, r):
        da = math.radians(deg); n = max(4, int(abs(deg) / 8)); sg = 1 if deg > 0 else -1
        cx = self.x + math.cos(self.a + sg * math.pi / 2) * r; cy = self.y + math.sin(self.a + sg * math.pi / 2) * r
        a0 = math.atan2(self.y - cy, self.x - cx)
        for k in range(1, n + 1): t = a0 + da * k / n; self.pts.append((cx + math.cos(t) * r, cy + math.sin(t) * r))
        self.x, self.y = self.pts[-1]; self.a += da; return self


def variants():
    V = {}; r = GAP / 2; m = 0.075   # m：弯道外沿离图边

    def rows(t, k, y_end):  # 横着来回，直到下一趟超过 y_end；返回已经走了几趟
        while t.y + GAP < y_end:
            t.to(x=W - m - r) if k % 2 == 0 else t.to(x=m + r); t.turn(180 if k % 2 == 0 else -180, r); k += 1
        return k

    def home(t, k):  # 最后一趟走到中间，拐下去进家
        if k % 2 == 0: t.to(x=W / 2 - r); t.turn(90, r)
        else: t.to(x=W / 2 + r); t.turn(-90, r)
        t.to(y=1.0); return t.pts

    # A 横着来回：一趟一趟往下折
    t = Turtle(0.14, -0.03, math.pi / 2); t.to(y=0.07 - r); t.turn(-90, r); V['A 横着来回'] = home(t, rows(t, 0, 0.88))
    # B 回字形：沿左边下去、底下往右、右边上来、顶上往左走到中间，再从中间一路下去进家（家在图中间偏下）
    L1, R1, T1, B1 = 0.1, W - 0.1, 0.07, 0.93
    t = Turtle(L1, -0.03, math.pi / 2); t.to(y=B1 - r); t.turn(-90, r); t.to(x=R1 - r); t.turn(-90, r); t.to(y=T1 + r); t.turn(-90, r)
    t.to(x=W / 2 + r); t.turn(-90, r); t.to(y=0.72); V['B 回字形'] = t.pts
    return V


def dense(pts, step=0.004):
    out = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / step))
        for j in range(n): f = (j + 0.5) / n; out.append((x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, L / n))
    return out


def cover(D, x, y, r):
    L = 0; segs = 0; inside = False
    for px, py, d in D:
        ok = math.hypot(px - x, py - y) <= r
        if ok: L += d; segs += (not inside)
        inside = ok
    return L, segs


def pick(D, n=14, gap=0.12):
    road_w = ROAD; cands = []; clear = CLEAR
    for i in range(int((W - 0.12) / 0.015) + 1):
        for j in range(int((0.93 - YMIN) / 0.015) + 1):
            x, y = 0.06 + i * 0.015, YMIN + j * 0.015
            if min(math.hypot(px - x, py - y) for px, py, _ in D) >= clear: cands.append((x, y))
    scored = sorted(((cover(D, x, y, PEA)[0], x, y) for x, y in cands), reverse=True)
    out = []
    for L, x, y in scored:
        if all(math.hypot(x - a, y - b) > gap for a, b in out): out.append((x, y))
        if len(out) >= n: break
    return sorted(out, key=lambda p: (p[1], p[0]))


if __name__ == '__main__':
    from PIL import Image, ImageDraw
    H = 1000; Wp = int(H * W); tiles = []; data = {}
    print(f'scale {SCALE}：豌豆射程 {PEA:.3f}、蘑菇 {MUSH:.3f}、路宽 {ROAD}、两趟路相距 {GAP}（第 2 版林间小道路长 1.89、10 个坑）')
    for name, P in variants().items():
        D = dense(P); total = sum(d for *_, d in D); S = [p for p in pick(D, n=22, gap=0.1) if cover(D, *p, PEA)[0] >= 0.25][:20]
        cov = [cover(D, x, y, PEA)[0] for x, y in S]
        print(f'{name}：路长 {total:.2f}，{len(S)} 个坑，每坑豌豆射程内路长 平均 {sum(cov) / len(cov):.2f} 最少 {min(cov):.2f}')
        data[name] = {'path': [[round(x / W, 4), round(y, 4)] for x, y in P], 'slots': [[round(x / W, 3), round(y, 3)] for x, y in S]}
        im = Image.new('RGB', (Wp, H), (126, 190, 92)); d = ImageDraw.Draw(im); pp = [(x * H, y * H) for x, y in P]
        d.line(pp, fill=(214, 178, 124), width=int(ROAD * H), joint='curve')
        for x, y in pp: rr = ROAD / 2 * H; d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(214, 178, 124))
        hx, hy = P[-1][0] * H, min(P[-1][1], 0.99) * H; d.rectangle([hx - 40, hy - 50, hx + 40, hy + 10], fill=(150, 100, 60))  # 家画在路的尽头
        plain = im.copy()
        for x, y in S:
            cx, cy = x * H, y * H; rr = PEA * H; d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(255, 255, 255), width=1)
            rr = 0.035 * SCALE / 0.7 * H; d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=(110, 70, 40), outline=(60, 40, 20), width=3)
        d.text((10, 8), name, fill=(255, 255, 255)); tiles.append(im)
        plain.save(os.path.join(OUT, 'plain_' + name[0] + '.png'))
    sheet = Image.new('RGB', (Wp * len(tiles) + 20 * (len(tiles) - 1), H), (255, 255, 255))
    for i, t in enumerate(tiles): sheet.paste(t, (i * (Wp + 20), 0))
    sheet.save(os.path.join(OUT, 'variants.png')); json.dump(data, open(os.path.join(OUT, 'variants.json'), 'w'), ensure_ascii=False)
    print('草图', os.path.join(OUT, 'variants.png'))
