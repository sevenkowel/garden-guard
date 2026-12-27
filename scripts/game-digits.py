#!/usr/bin/env python3
"""给游戏字体（站酷快乐体，OFL 许可允许修改）换一套圆头数字：0～9 和 L v . / + - × % : ,（还有「Boss」用到的 B o s）

原来的数字是折角笔画，0 和「口」几乎一样，低年级孩子认不出（2026-12-23 用户在三套里选了「乙 圆头」）。中文不动。
做法：每个字写一条骨架线，按笔画粗细往外撑出轮廓（合并成干净的外框，画布描边时里面才不会露线）。
用法：python3 scripts/game-digits.py && python3 scripts/font-subset.py   （重复跑没关系，每次都是整个换掉）"""
import math
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen

SRC = 'public/fonts/kuaile2.woff2'
STROKE, SX, LEFT, BASE, RIGHT = 84, .95, 62, 45, 62  # 笔画粗细、横向缩放、左边距、骨架底线、右边距
STEP = 5  # 描轮廓的格子，越小越细


def arc(cx, cy, rx, ry, a0, a1, n=40, p=1.0):
    r = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n); c, s = math.cos(a), math.sin(a)
        r.append((cx + rx * math.copysign(abs(c) ** p, c), cy + ry * math.copysign(abs(s) ** p, s)))
    return r


def bez(*P, n=24):
    out = []
    for i in range(n + 1):
        t = i / n; q = list(P)
        while len(q) > 1: q = [((1 - t) * a[0] + t * b[0], (1 - t) * a[1] + t * b[1]) for a, b in zip(q, q[1:])]
        out.append(q[0])
    return out


def dot(x, y): return [(x, y), (x + 1, y)]


SHAPES = {
    '0': [arc(200, 310, 185, 310, 0, 360, 72, .9)],
    '1': [[(70, 490), (215, 620), (215, 0)]],
    '2': [arc(195, 440, 170, 180, 165, -18) + bez((357, 384), (320, 270), (120, 130), (30, 0)) + [(385, 0)]],
    '3': [arc(185, 462, 155, 158, 150, -90) + [(150, 304)], [(150, 304)] + arc(190, 155, 185, 155, 75, -155)],
    '4': [[(275, 620), (20, 190), (400, 190)], [(290, 400), (290, 0)]],
    '5': [[(355, 620), (90, 620), (62, 350)] + arc(190, 195, 190, 195, 128, -150)],
    '6': [bez((325, 620), (150, 520), (20, 360), (18, 190)), arc(200, 190, 184, 190, 0, 360, 64)],
    '7': [[(25, 620), (385, 620)] + bez((385, 620), (280, 420), (190, 210), (165, 0))],
    '8': [arc(200, 465, 150, 155, 0, 360, 60), arc(200, 155, 185, 155, 0, 360, 64)],
    '9': [arc(200, 430, 184, 190, 0, 360, 64), bez((382, 430), (380, 260), (250, 100), (75, 0))],
    'L': [[(30, 620), (30, 0), (300, 0)]],
    'v': [[(20, 400), (150, 0), (280, 400)]],
    '.': [dot(20, 12)],
    '/': [[(230, 660), (20, -40)]],
    '+': [[(20, 300), (330, 300)], [(175, 455), (175, 145)]],
    '-': [[(20, 290), (270, 290)]],
    '×': [[(30, 430), (280, 150)], [(280, 430), (30, 150)]],
    ':': [dot(20, 60), dot(20, 380)],
    ',': [[(50, 30), (15, -90)]],
    'B': [[(40, 0), (40, 620), (190, 620)] + arc(190, 470, 140, 150, 90, -90) + [(40, 320)], [(190, 320)] + arc(200, 160, 165, 160, 90, -90) + [(40, 0)]],
    'o': [arc(170, 205, 150, 205, 0, 360, 56)],
    's': [arc(155, 305, 125, 105, 35, 200, 28)[:-3] + bez((44, 270), (70, 215), (255, 215), (270, 115)) + arc(155, 105, 115, 105, 0, -150, 28)],
    '%': [arc(110, 480, 88, 120, 0, 360, 44), arc(400, 140, 88, 120, 0, 360, 44), [(400, 620), (110, 0)]],
}


def outline(paths):
    """离骨架线正好半个笔画远的那一圈（走格子描出来），返回若干条闭合的线，里面在左手边"""
    segs = [(a, b) for p in paths for a, b in zip(p, p[1:])]; r = STROKE / 2
    pts = np.array([q for s in segs for q in s]); x0, y0 = pts.min(0) - r - 3 * STEP; x1, y1 = pts.max(0) + r + 3 * STEP
    xs = np.arange(x0, x1 + STEP, STEP); ys = np.arange(y0, y1 + STEP, STEP); X, Y = np.meshgrid(xs, ys); D = np.full(X.shape, 1e9)
    for (ax, ay), (bx, by) in segs:
        dx, dy = bx - ax, by - ay; t = np.clip(((X - ax) * dx + (Y - ay) * dy) / max(dx * dx + dy * dy, 1e-9), 0, 1)
        D = np.minimum(D, np.hypot(X - ax - t * dx, Y - ay - t * dy))
    V = r - D; link = {}  # V > 0 在笔画里
    def cut(i, j, k, l):  # 格子边上正好等于 0 的点
        a, b = V[i, j], V[k, l]; t = a / (a - b); return (xs[j] + (xs[l] - xs[j]) * t, ys[i] + (ys[k] - ys[i]) * t)
    for i in range(len(ys) - 1):
        for j in range(len(xs) - 1):
            c = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; s = [V[q] > 0 for q in c]
            if all(s) or not any(s): continue
            out = [k for k in range(4) if s[k] and not s[(k + 1) % 4]]; inn = [k for k in range(4) if not s[k] and s[(k + 1) % 4]]
            for k in out:  # 从出去的边连到前面最近的进来的边
                m = min(inn, key=lambda e: (k - e) % 4); a, b = (c[k], c[(k + 1) % 4]), (c[m], c[(m + 1) % 4])
                link[tuple(sorted(a))] = (tuple(sorted(b)), cut(*a[0], *a[1]))
    loops = []
    while link:
        k0 = k = next(iter(link)); loop = []
        while k in link: n, p = link.pop(k); loop.append(p); k = n
        assert k == k0, '轮廓没有闭合'; loops.append(loop)
    return loops


def thin(loop, tol=.7):
    """去掉几乎在一条直线上的点"""
    def rdp(p):
        a, b = np.array(p[0]), np.array(p[-1]); d = b - a; q = np.array(p); n = np.hypot(*d)
        h = np.abs(d[0] * (q[:, 1] - a[1]) - d[1] * (q[:, 0] - a[0])) / n if n > 1e-6 else np.hypot(*(q - a).T); i = int(h.argmax())
        return [p[0], p[-1]] if h[i] <= tol else rdp(p[:i + 1])[:-1] + rdp(p[i:])
    m = len(loop) // 2; return rdp(loop[:m + 1])[:-1] + rdp(loop[m:] + loop[:1])[:-1]


def main():
    f = TTFont(SRC); cm = f.getBestCmap(); gs = f.getGlyphSet(); n = 0
    for ch, paths in SHAPES.items():
        if ord(ch) not in cm: print('字体里没有', ch); continue
        loops = [thin(l) for l in outline([[(x * SX + LEFT, y + BASE) for x, y in p] for p in paths])]; pen = TTGlyphPen(gs)
        area = lambda l: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(l, l[1:] + l[:1]))
        big = max(loops, key=lambda l: abs(area(l))); flip = area(big) > 0  # TrueType：外圈顺时针，里圈反过来
        for l in loops:
            l = l[::-1] if flip else l; pen.moveTo(tuple(map(round, l[0]))); [pen.lineTo(tuple(map(round, p))) for p in l[1:]]; pen.closePath()
        g = pen.glyph(); f['glyf'][cm[ord(ch)]] = g; g.recalcBounds(f['glyf']); f['hmtx'][cm[ord(ch)]] = (g.xMax + RIGHT, g.xMin); n += 1
    f.flavor = 'woff2'; f.save(SRC); print(f'✓ 换了 {n} 个字')


if __name__ == '__main__': main()
