#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海小怪的身子主干有多宽（TAI-96）：python3 -W ignore scripts/foe-trunk.py（约 2 秒）→ scripts/mini-test/out/trunk.jpg
站着那张，先去掉细的（手臂、武器、触手），再看胸口到胯那一段，每一行从正中连出去多远，取中间值。帽檐、裙边在这一段外面，不算。绿线是主干，黄线是规则现在的半宽"""
import json
from pathlib import Path
import numpy as np, scipy.ndimage as nd
from PIL import Image, ImageDraw, ImageFont
R = Path(__file__).resolve().parent.parent; F = ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', 18); HT = dict(grunt=104, stump=136, shaman=132); RW = dict(grunt=24, stump=32, shaman=24); Z = 0.9
can = Image.new('RGB', (5 * 300, 3 * 330), (118, 134, 124)); d = ImageDraw.Draw(can)
for j, a in enumerate('fswiz'):
    for i, k in enumerate(HT):
        J = json.loads((R / f'scripts/dunfoe/{a}_{k}.json').read_text()); z = HT[k] / J['H']; L = []
        im = Image.open(R / f'public/sprites/dun/mp_{a}_{k}.webp').convert('RGBA')
        for n in ('i0', 'i1', 'i2'):
            _, x, y, w, h, ax, ay, *q = J['P'][n]; A = np.asarray(im.crop((x, y, x + w, y + h)))[..., 3] > 128; r = round(J['H'] * 0.11); yy, xx = np.ogrid[-r:r + 1, -r:r + 1]; B = nd.binary_opening(np.pad(A, r), xx * xx + yy * yy <= r * r)[r:-r, r:-r]; cx = ax + q[4]; l = []
            for t in range(int(ay - J['H'] * 0.56), int(ay - J['H'] * 0.24)):
                row = np.where(B[t])[0]
                if not len(row): continue
                g = np.split(row, np.where(np.diff(row) > 1)[0] + 1); g = min(g, key=lambda s: 0 if s[0] <= cx <= s[-1] else min(abs(s[0] - cx), abs(s[-1] - cx))); l.append((ax - g[0], g[-1] - ax))
            if l: L.append(np.median(l, 0))
            if n == 'i0': X, Y = j * 300 + 150, i * 330 + 318; c = im.crop((x, y, x + w, y + h)); c = c.resize((round(w * Z), round(h * Z))); can.paste(c, (round(X - ax * Z), round(Y - ay * Z)), c)
        b, f = np.median(L, 0) * z; half = RW[k] * 0.6; mid = (b + f) / 2
        for v, col in ((-b, '#30ff60'), (f, '#30ff60'), (-half, '#ffd23f'), (half, '#ffd23f')): d.line((X + v / z * Z, Y - J['H'] * 0.56 * Z, X + v / z * Z, Y - J['H'] * 0.24 * Z), fill=col, width=3)
        d.text((j * 300 + 6, i * 330 + 4), f'{a}_{k} 后{b:.0f} 前{f:.0f} 规则{half:.0f}', font=F, fill='#fff'); print(f'{a}_{k:7} 主干 后 {b:4.0f} 前 {f:4.0f}，半宽 {mid:4.0f}；规则 {half:4.0f}；多 {mid - half:4.0f}，单边最多多 {max(b, f) - half:4.0f}')
can.save(R / 'scripts/mini-test/out/trunk.jpg', quality=88)
