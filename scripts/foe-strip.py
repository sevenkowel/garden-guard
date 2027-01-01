#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海小怪逐帧拼图（不开浏览器，1 秒一只）：python3 -W ignore scripts/foe-strip.py f_grunt [别的怪…]
→ public/_mock/雾海小怪重画/逐帧_<怪>.jpg：一行一个动作，按先后排，大小是手机上的两倍，背景是它自己的地方；脚按踩住的那只对齐，走路看得出滑不滑"""
import sys, json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
R = Path(__file__).resolve().parent.parent; S = 2; HT = {'grunt': 104, 'stump': 136, 'shaman': 132, 'bee': 131}; BG = {'f': 'bg_', 's': 's1_', 'w': 'w1_', 'i': 'i1_', 'z': 'z1_'}
SP = {'grunt': 'g2 g0 g1 g0', 'stump': 'b0 b1 b2 b1', 'shaman': 'c0 c1 c2 a4'}
ROW = lambda k: [('站着、转身', 'i0 i1 i2 t0 t1 -t0 -i0'), ('走路', 'w0 w1 w2 w3 w4 w5 w0'), ('出招', 'i0 a0 a1 a2 a3 a4 i0'), ('本事', 'i0 ' + SP[k] + ' i0'), ('挨打、晕', 'i0 o0 i2 x0 u3 v0 d2'), ('击飞到爬起来', 'o1 u0 u1 u2 d0 d1 i2')] if k != 'bee' else [('飞着', 'h0 h1 h2 h3 h0 t0 t1'), ('扑咬', 'h0 a0 a1 a2 h2 h3'), ('挨打', 'h0 o0 u0 d0')]
UP = {'u0': 95, 'u1': 125, 'u2': 95, 'u3': 115, 'v0': 40, 'd2': 40}
def one(w):
    T = json.loads((R / f'scripts/dunfoe/{w}.json').read_text()); P = T['P']; im = Image.open(R / f'public/sprites/dun/mp_{w}.webp').convert('RGBA'); k = w.split('_')[1]; z = HT[k] * S / T['H']; rows = ROW(k); CW, CH = 300, 400
    mid, road = (Image.open(R / f'public/sprites/dun/soft_{BG[w[0]]}{q}.webp').convert('RGBA') for q in ('mid', 'road')); can = Image.new('RGB', (CW * 7, CH * len(rows)), (143, 168, 176)); d = ImageDraw.Draw(can); F = ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', 22)
    for r, (t, l) in enumerate(rows):
        lay = Image.new('RGBA', (CW * 7, CH), (143, 168, 176, 255))
        for x in range(0, CW * 7, mid.width): lay.paste(mid, (x, 330 - mid.height), mid)
        for x in range(0, CW * 7, road.width): lay.paste(road, (x, 285), road)
        can.paste(lay.convert('RGB'), (0, r * CH))
        for i, n in enumerate(l.split()):
            fl = n[0] == '-'; n = n.lstrip('-')
            if n not in P: continue
            _, x, y, ww, h, ax, ay, b, f, cx, cy, bx = P[n]; q = im.crop((x, y, x + ww, y + h)).resize((round(ww * z), round(h * z)), Image.LANCZOS); ax, ay = ax + (bx if n[0] == 'w' else 0), ay
            if fl: q = q.transpose(Image.FLIP_LEFT_RIGHT); ax = ww - ax
            X, Y = i * CW + CW // 2 - round(ax * z), r * CH + 375 - round(ay * z) - (UP.get(n, 95 if k == 'bee' and n != 'd0' else 0)) * S // (1 if k != 'bee' else 1) // (1 if n not in UP else 1)
            can.paste(q, (X, Y), q)
        d.rectangle((0, r * CH, 200, r * CH + 32), fill=(30, 30, 38)); d.text((10, r * CH + 4), t, font=F, fill=(255, 243, 207))
    o = R / f'public/_mock/雾海小怪重画/逐帧_{w}.jpg'; can.save(o, quality=88); print(o)
if __name__ == '__main__': [one(w) for w in sys.argv[1:]]
