#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""万象进化四个小跟班的零件（12-27 换成真人小孩战士，约 5 秒）：python3 -W ignore scripts/ship-evopals.py
从 art-inbox/2026-12-27-evoA2/pal_0…3.png 切（花生木剑、石榴拳套、草莓平底锅、蓝莓弹弓），十二件的排法和主角一样，关节用 evoline_auto.py 自动认。
拼成 evo/rig_pal0…3.webp，关节写进 public/js/evo/rig-parts.js 的 pal0…3（别和 ship-evoline.py 同时跑，会互相盖掉）。sling 是弹弓（四个人都带一把，弹弓小屋用）：手握的地方、叉子中间、左右两个叉头。
认得对不对看 scripts/mini-test/out/rig/pts_pal<几>.jpg。整图 pl_0…3 另跑 rig-still.mjs pal0…3"""
import json, os, sys
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; O = R + 'public/sprites/evo/'; sys.path.insert(0, R + 'scripts')
import importlib.util; _s = importlib.util.spec_from_file_location('line', R + 'scripts/ship-evoline.py'); LN = importlib.util.module_from_spec(_s); _s.loader.exec_module(LN); import evoline_auto as E
HEAD = [(.40, .37), (.40, .37), (.40, .37), (.40, .37)]; HIP = .30  # 头宽、头高、裙摆宽占全身几成
GUN = [150, 74, 150, 104]; SLIM = .9  # 手里的东西多长（小图里的像素）；四肢收窄一点
NECK = {2: (.57, .93)}  # 脖子底在头那张图的哪儿：草莓的辫子比脖子还低，自动认会认到辫子尖上，头就整个往前错开（12-27）
ims = [Image.open(f'{R}art-inbox/2026-12-27-evoA2/pal_{i}.png').convert('RGBA') for i in range(4)]
def raw(i):
    E.HW['pal1'] = [*HEAD[i], HIP]; E.L['pal'] = dict(gun=[GUN[i]], back=['tail'], bh=[78], at=[(-14, 4)]); E.KEEP.add('pal1'); A = E.auto('pal', 1, ims[i]); LN.look('pal', i, ims[i], A)
    got = {q: LN.cut(ims[i], m, k * LN.FAT.get(q, 1), p, off) for q, (m, k, p, off) in A.items()}
    if i in NECK:
        for q in ('head', 'head2', 'head3'): got[q][1][0] = [round(got[q][0].width * NECK[i][0], 1), round(got[q][0].height * NECK[i][1], 1)]
    for q in ('uarm', 'farm', 'thigh', 'shin'): p, pts = got[q]; got[q] = (p.resize((max(1, round(p.width * SLIM)), p.height), Image.LANCZOS), [[round(x * SLIM, 1), y] for x, y in pts])
    for q, v in LN.INSET.items(): a, b = got[q][1][:2]; got[q][1][:2] = [[round(a[j] + (b[j] - a[j]) * v, 1) for j in (0, 1)], [round(b[j] - (b[j] - a[j]) * (v if q != 'farm' else .02), 1) for j in (0, 1)]]
    p, pts = got.pop('shin'); X, Y = p.width * LN.ANKLE[1][0], p.height * LN.ANKLE[1][1]; up = round(p.height * .11)
    got['calf'] = (p.crop((0, 0, p.width, round(Y) + 3)), [pts[0], [round(X, 1), round(Y, 1)]]); got['foot'] = (p.crop((0, round(Y) - up, p.width, p.height)), [[round(X, 1), up], [p.width - 4, p.height - round(Y) + up]]); return got
def tool(i, got):  # 手里的东西：手握哪儿、尖头在哪儿
    p, _ = got.pop('gun'); w, h = p.size
    if i == 0: got['gun'] = (p, [[round(w / 2, 1), round(h * .87, 1)], [round(w / 2, 1), 0]])
    if i == 1: k = 74 / w; got['fist'] = (p, [[round(w * .16, 1), round(h * .55, 1)], [round(w * .7, 1), round(h * .5, 1)]])
    if i == 2: got['gun'] = (p, [[round(w / 2, 1), round(h * .82, 1)], [round(w / 2, 1), round(h * .3, 1)]])
    if i == 3:
        a = np.asarray(p.getchannel('A')) > 90; row = a[round(h * .06):round(h * .16)].any(0); xs = np.nonzero(row)[0]; mid = (xs.min() + xs.max()) / 2; l = xs[xs < mid].mean(); r = xs[xs > mid].mean(); y = round(h * .1, 1)
        got['sling'] = (p, [[round(w / 2, 1), round(h * .8, 1)], [round((l + r) / 2, 1), y], [round(float(l), 1), y], [round(float(r), 1), y]])
    return got
ALL = [tool(i, raw(i)) for i in range(4)]; out = {}
for i, got in enumerate(ALL):
    got['sling'] = ALL[3]['sling']; W0 = 700; x = y = h = 0; at = {}
    for name in sorted(got, key=lambda q: -got[q][0].height):
        p = got[name][0]
        if x + p.width > W0: x = 0; y += h + 4; h = 0
        at[name] = (x, y); x += p.width + 4; h = max(h, p.height)
    s = Image.new('RGBA', (W0, y + h)); [s.paste(got[n][0], at[n]) for n in at]; s = s.crop((0, 0, s.getbbox()[2], y + h)); s.save(f'{O}rig_pal{i}.webp', quality=88, method=6); print(i, s.size, os.path.getsize(f'{O}rig_pal{i}.webp') // 1024, 'KB')
    out[f'pal{i}'] = {n: [*at[n], *got[n][0].size, *[v for p in got[n][1] for v in p]] for n in got}
f = R + 'public/js/evo/rig-parts.js'; t = open(f, encoding='utf8').read(); head, old = t.split('RIG = '); old = json.loads(old.rstrip().rstrip(';')); old.update(out); open(f, 'w', encoding='utf8').write(head + 'RIG = ' + json.dumps(old, separators=(',', ':')) + ';\n')
