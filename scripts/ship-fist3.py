#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""格斗家三招（地狱摇篮、烈焰焚步、极武霸皇踢）的特效切图：python3 -W ignore scripts/ship-fist3.py [名字…]
原图 art-inbox/2026-12-29-fist3/（跑动的花瓣光 petal_* 在 2026-12-29-petal/）。黑底的光按亮度转透明，绿底的抠绿；几格排成一行。
默认写到 public/sprites/dun/，尺寸表写成 public/js/dun/fist3-art.js；想先看看不动游戏里的：FX_OUT=别的文件夹/（尺寸表写成那里的 art.json）
每张裁掉四边的空，尺寸表记着：几格、格子原来多宽、裁了哪一块、脚踩的点在哪（都是原来一格的几分之几）"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = ROOT + '/art-inbox/2026-12-29-fist3/'; OUT = os.environ.get('FX_OUT') or ROOT + '/public/sprites/dun/'
# 名字: (列, 行, 切出来一格多宽, 对齐点 x, y, 绿底)
L = {
 'cradle_ring': (2, 2, 560, .5, .5, 0), 'cradle_pillar': (2, 2, 420, .5, .88, 0), 'cradle_kick': (2, 2, 440, .13, .8, 0),
 'foot_flame': (3, 2, 200, .55, .75, 0), 'foot_print': (2, 2, 320, .5, .58, 0), 'stomp': (2, 2, 560, .5, .72, 0), 'kick_arc': (2, 2, 420, .5, .5, 0), 'kick_thrust': (2, 2, 480, .5, .5, 0),
 'king_crescent': (2, 2, 460, .5, .5, 0), 'king_trail': (1, 4, 760, .5, .8, 0), 'king_ribbon': (3, 2, 420, .5, .9, 0), 'king_slash': (1, 4, 900, .5, .5, 0), 'king_ember': (2, 2, 420, .5, .5, 0), 'king_front': (1, 3, 844, .5, 1, 0),
 'petal_run': (3, 2, 300, .83, .8, 0), 'petal_bit': (3, 2, 96, .5, .5, 0),  # 跑起来脚后的花瓣光（petal.js）
 'king_boom': (3, 2, 520, .5, .88, 1), 'king_words': (2, 1, 440, .5, .5, 1), 'king_cutin': (1, 1, 1000, .5, .5, 1),
 # 12-30 重画的（原图 2026-12-30-fistpose/）：x_ 霸皇踢的脚下弧光、蹬中的火、最后的火浪；q_ 闪电连环踢每脚的火，三种轮着用
 'x_arc': (2, 2, 400, .44, .44, 0), 'x_jab': (2, 2, 360, .44, .5, 0), 'x_boom': (2, 2, 560, .5, .81, 0), 'q_burst': (2, 2, 330, .11, .52, 0), 'q_burst2': (2, 2, 330, .25, .78, 0), 'q_last': (2, 2, 440, .4, .53, 0),
 # 12-31（原图 2026-12-31-fist/）：蓄满的老虎、蓄力时身后的虎影（透明底，第六个数写 2）；腿上的火、开招的火柱、大火弧、踢中的火；抱成团滚的旋风和撞击
 'tiger_roar': (2, 2, 700, .5, .5, 2), 'tiger_soul': (2, 2, 460, .5, .96, 2), 'leg_flame': (3, 2, 300, .5, .87, 0), 'ignite': (3, 2, 420, .5, .9, 0), 'fire_arc': (2, 2, 500, .5, .5, 0), 'fire_burst': (2, 2, 460, .27, .48, 0), 'ball_wind': (2, 2, 440, .58, .52, 0), 'ball_hit': (2, 2, 460, .65, .5, 0),
}
NEW = {'tiger_roar', 'tiger_soul', 'leg_flame', 'ignite', 'fire_arc', 'fire_burst', 'ball_wind', 'ball_hit'}
OFFX = {'q_burst': [-.2], 'q_burst2': [-.1], 'leg_flame': [-.042, 0, .03, -.045, 0, .032]}  # 头一格左右画偏了，挪回来
ROW = {'king_slash': [(0, 280, 158), (280, 580, 450), (580, 853, 738), (853, 1254, 1045)], 'king_trail': [(0, 300, 270), (300, 635, 596), (635, 920, 877), (920, 1254, 1159)]}
OFF = {'cradle_ring': [0, 0, .06, .06]}  # 哪一格画高了，往下挪一格高的几分之几
def light(im):  # 黑底的光：亮度当透明度，颜色除回去
    g = np.asarray(im.convert('RGB')).astype(float); a = np.clip((g.max(-1) - 9) / 236, 0, 1); c = np.clip(g / np.maximum(g.max(-1, keepdims=True) / 255, .06), 0, 255)
    c = c * (1 - a[..., None] ** 2) + g * a[..., None] ** 2; return np.dstack([c, np.clip(a ** .8, 0, 1) * 255]).clip(0, 255).astype(np.uint8)
def alpha(im): return np.asarray(im.convert('RGBA')).copy()
def degreen(im):  # 绿底抠掉，边上的绿收回来
    g = np.asarray(im.convert('RGB')).astype(float); bg = np.median(g[:12].reshape(-1, 3), 0); k = g[..., 1] - np.maximum(g[..., 0], g[..., 2]); K = max(40, bg[1] - max(bg[0], bg[2])); a = np.clip(1.06 - k / (K * .82), 0, 1); a[a < .04] = 0
    c = g.copy(); m = np.maximum(c[..., 0], c[..., 2]); c[..., 1] = np.minimum(c[..., 1], m * 1.02 + 2); c = np.clip((c - bg * 0) / 1, 0, 255); return np.dstack([c, a * 255]).clip(0, 255).astype(np.uint8)
os.makedirs(OUT, exist_ok=True); JS = ROOT + '/public/js/dun/fist3-art.js'; IN = 'public/sprites' in OUT; T = JS if IN else OUT + 'art.json'
J = json.loads(open(T).read().split('ART3 = ')[-1].rstrip(' ;\n')) if os.path.exists(T) else {}  # 只切几张时，别的留着
for n in sys.argv[1:] or L:
    S = (ROOT + '/art-inbox/2026-12-31-fist/out/' if n in NEW else ROOT + '/art-inbox/2026-12-30-fistpose/' if n[:2] in ('x_', 'q_') else SRC if n[:5] != 'petal' else ROOT + '/art-inbox/2026-12-29-petal/') + n + '.png'
    if not os.path.exists(S): print('还没到', n); continue
    nx, ny, w, ax, ay, gr = L[n]; im = Image.open(S); W, H = im.width / nx, im.height / ny; a = (alpha if gr == 2 else degreen if gr else light)(im); C = [a[round(H * (i // nx)):round(H * (i // nx)) + int(H), round(W * (i % nx)):round(W * (i % nx)) + int(W)] for i in range(nx * ny)]
    if n in ROW:  # 几行不一样高的：每行 [上边, 下边, 光的中线或地面线]，按这条线对齐
        hh = max(max(c - t, b - c) for t, b, c in ROW[n]); C = []
        for t, b, c in ROW[n]: q = np.zeros((hh * 2, a.shape[1], 4), np.uint8); q[hh - (c - t):hh + (b - c)] = a[t:b]; C.append(q)
        H = hh * 2; ay = .5
    for i, d in enumerate(OFF.get(n, [])): C[i] = np.roll(C[i], round(d * H), 0)
    for i, d in enumerate(OFFX.get(n, [])): C[i] = np.roll(C[i], round(d * W), 1)
    if n == 'king_boom':  # 后几格的烟透着绿底，收回成土褐色
        for c in C[3:]: c[..., 1] = np.minimum(c[..., 1], c[..., 0] * .8).astype(np.uint8)
    if n == 'cradle_ring': C[0][:, 690:] = 0  # 第二格的光越过了中线
    al = np.max([c[..., 3] for c in C], 0); ys, xs = np.where(al > 14); p = 4; x0, x1, y0, y1 = max(0, xs.min() - p), min(al.shape[1], xs.max() + p), max(0, ys.min() - p), min(al.shape[0], ys.max() + p); s = w / W; cw, ch = round((x1 - x0) * s), round((y1 - y0) * s)
    if cw * len(C) > 4090: cw, ch = 4090 // len(C), round(ch * (4090 // len(C)) / cw)
    o = Image.new('RGBA', (cw * len(C), ch))
    for i, c in enumerate(C): o.paste(Image.fromarray(c[y0:y1, x0:x1]).resize((cw, ch), Image.LANCZOS), (i * cw, 0))
    o.save(OUT + f'fx_k_{n}.webp', quality=86, method=6, alpha_quality=90); J[n] = [len(C), round((x1 - x0) / W, 4), round((ax - x0 / W), 4), round((ay * H - y0) / (y1 - y0), 4)]; print(n, o.size, os.path.getsize(OUT + f'fx_k_{n}.webp') // 1024, 'KB', J[n])
if IN: open(JS, 'w').write('// scripts/ship-fist3.py 写的，别手改：[几格, 一格裁剩几成宽, 对齐点 x, y]\nexport const ART3 = ' + json.dumps(J) + ';\n')
else: json.dump(J, open(OUT + 'art.json', 'w'))
