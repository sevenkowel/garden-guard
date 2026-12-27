#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""万象进化界面图（任务单 59，12-27，约 5 秒）：python3 -W ignore scripts/ship-evoui.py [名字开头…]
从 art-inbox/2026-12-27-evoui/ 切到 public/sprites/evo/：装备 eq_<套>_<件>、奖章 md_<成就>、属性图标 stats（5×5 一张）、底座 ui_*、板子 ui_board、大厅 bg_hall*。没到的跳过，游戏里用旧图顶着（pages.js 的 HAVE）"""
import os, sys
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; S = R + 'art-inbox/2026-12-27-evoui/'; O = R + 'public/sprites/evo/'; want = sys.argv[1:]
MD = 'k1 k5 k20 o3 o5 f10 f30 f72 z1 z5 z18 c1 c5 w1 w10 w30 l3 l5 l7 l10 d1 d6 d20 s1'.split()
def load(n): return Image.open(f'{S}{n}.png') if os.path.exists(f'{S}{n}.png') and (not want or any(n.startswith(w) for w in want)) else print('没有', n)
CUT = {'medal_1': ((506, 1020), (485,)), 'medal_2': ((513, 1040), (497,)), 'medal_3': ((532, 1002), (495,)), 'medal_4': ((513, 1024), (482,)), 'stat_icon': ((255, 496, 751, 1004), (247, 494, 739, 978)), 'ui_base': ((528, 988), (469,))}  # 等分会削到冠尖、翅膀、光效：照空白处切
def grid(im, cols, rows, name=''):
    im = im.convert('RGBA'); X, Y = CUT.get(name) or ([im.width * i / cols for i in range(1, cols)], [im.height * i / rows for i in range(1, rows)]); X = [0, *X, im.width]; Y = [0, *Y, im.height]
    for i in range(cols * rows):
        c = im.crop((round(X[i % cols]), round(Y[i // cols]), round(X[i % cols + 1]), round(Y[i // cols + 1]))); yield c.crop(c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
def box(p, s, pad=2): q = (s - pad * 2) / max(p.size); p = p.resize((round(p.width * q), round(p.height * q)), Image.LANCZOS); o = Image.new('RGBA', (s, s)); o.alpha_composite(p, ((s - p.width) // 2, (s - p.height) // 2)); return o
def save(p, n, q=88): p.save(f'{O}{n}.webp', quality=q, method=6); print(n, p.size, os.path.getsize(f'{O}{n}.webp') // 1024, 'KB')
for s in 'pharaoh captain night jade wolf beacon'.split():
    if im := load(f'set_{s}'): [save(box(p, 200), f'eq_{s}_{k}') for k, p in zip(('cap', 'shell', 'boot', 'badge'), grid(im, 2, 2))]
for n in range(4):
    if im := load(f'medal_{n + 1}'): [save(box(p, 220), f'md_{k}') for k, p in zip(MD[n * 6:], grid(im, 3, 2, f'medal_{n + 1}'))]
SH = R + 'art-inbox/2026-12-27-evoline/evo_shots.png'  # 任务单 61 的十种子弹，头都朝右
if os.path.exists(SH) and (not want or 'shots' in want):
    shs = list(grid(Image.open(SH).crop((0, 0, 1672, 900)), 5, 2)); save(shs[0], 'sh_bean')  # 大招「巨豆天降」用的大豆子，原尺寸
    for k, p in zip('pea star fire ltn dart ice slash nut stone sun'.split(), shs): save(p.resize((130, round(p.height * 130 / p.width)), Image.LANCZOS), f'sh_{k}')
if im := load('stat_icon'):
    o = Image.new('RGBA', (480, 480)); [o.alpha_composite(box(p, 96, 4), (i % 5 * 96, i // 5 * 96)) for i, p in enumerate(grid(im, 5, 5, 'stat_icon'))]; save(o, 'stats')
if im := load('ui_base'):
    for k, p, w in zip(('stage', 'node', 'node2', 'lock', 'slot', 'slot_on'), grid(im, 3, 2, 'ui_base'), (520, 150, 150, 96, 220, 220)): save(p.resize((w, round(p.height * w / p.width)), Image.LANCZOS), f'ui_{k}')
if im := load('ui_board'): p = next(grid(im, 1, 1)); save(p.resize((720, round(p.height * 720 / p.width)), Image.LANCZOS), 'ui_board')
for n, w in (('bg_hall', 760), ('bg_hall_wide', 1400)):
    if im := load(n): save(im.convert('RGB').resize((w, round(im.height * w / im.width)), Image.LANCZOS), n, 82)
