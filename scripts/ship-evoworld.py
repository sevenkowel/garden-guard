#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""万象进化的地面、摆件、绝招和打中的特效（任务单 63，12-27，约 5 秒）：python3 -W ignore scripts/ship-evoworld.py [名字开头…]
从 art-inbox/2026-12-27-evoworld/ 切到 public/sprites/evo/：地面 g_<哪儿>（四边接得上，一块 400 宽）、摆件 pr_<哪儿><几>、绝招 ult_<线>、打中 ht_<线>。没到的跳过，游戏里用旧图顶着"""
import os, sys
from PIL import Image, ImageEnhance
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; S = R + 'art-inbox/2026-12-27-evoworld/'; O = R + 'public/sprites/evo/'; want = sys.argv[1:]
LINES = 'pea nut fire mush star sun ice blade fam'.split(); BRIGHT = {'grove': 1.28, 'stable': 1.25, 'moon': 1.2, 'deep': 1.15}  # 太暗的提亮一点：怪和主角要跳得出来
def load(n): return Image.open(f'{S}{n}.png') if os.path.exists(f'{S}{n}.png') and (not want or any(n.startswith(w) for w in want)) else print('没有', n)
CUT = {'props_dun1': ((414, 829), (398, 812)), 'props_dun2': ((422, 810), (399, 787)), 'ults': ((408, 829), (380, 783)), 'hits': ((412, 831), (396, 812))}  # 等分会削到边：照报告量好的空白处切
def grid(im, cols, rows, name=''):
    im = im.convert('RGBA'); X, Y = CUT.get(name) or ([im.width * i / cols for i in range(1, cols)], [im.height * i / rows for i in range(1, rows)]); X = [0, *X, im.width]; Y = [0, *Y, im.height]
    for i in range(cols * rows):
        c = im.crop((round(X[i % cols]), round(Y[i // cols]), round(X[i % cols + 1]), round(Y[i // cols + 1]))); yield c.crop(c.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
def small(p, s): q = min(1, s / max(p.size)); return p.resize((max(1, round(p.width * q)), max(1, round(p.height * q))), Image.LANCZOS)
def save(p, n, q=86): p.save(f'{O}{n}.webp', quality=q, method=6); print(n, p.size, os.path.getsize(f'{O}{n}.webp') // 1024, 'KB')
for k in 'grove tomb wreck stable jade moon deep'.split():
    if im := load(f'ground_{k}'): save(ImageEnhance.Brightness(im.convert('RGB').resize((800, 800), Image.LANCZOS)).enhance(BRIGHT.get(k, 1)), f'g_{k}', 74)
if im := load('props_grove'): [save(small(p, 220), f'pr_grove{i}') for i, p in enumerate(grid(im, 4, 2))]
for n, ks in (('props_dun1', ('tomb', 'wreck', 'stable')), ('props_dun2', ('jade', 'moon', 'deep'))):
    if im := load(n): [save(small(p, 220), f'pr_{ks[i // 3]}{i % 3}') for i, p in enumerate(grid(im, 3, 3, n))]
for n, pre, s in (('ults', 'ult', 380), ('hits', 'ht', 120)):
    if im := load(n): [save(small(p, s), f'{pre}_{k}') for k, p in zip(LINES, grid(im, 3, 3, n))]
# 九条线的头像 hd_<线>（从新画风 evoA 第 3 阶段的零件图里取平时的头）
if not want or 'heads' in want:
    import numpy as np; sys.path.insert(0, R + 'scripts'); from evoline_auto import cells
    for k in LINES:
        im = Image.open(f'{R}art-inbox/2026-12-27-evoA/{k}_3.png').convert('RGBA'); m, a = cells(im); im.putalpha(Image.fromarray((a * m['head']).astype('uint8'))); save(small(im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()), 130), f'hd_{k}')
