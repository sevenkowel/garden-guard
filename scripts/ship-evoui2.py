#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""万象进化补漏的图（任务单 64，12-27，约 3 秒）：python3 -W ignore scripts/ship-evoui2.py [名字开头…]
从 art-inbox/2026-12-27-evoui2/ 切到 public/sprites/evo/：海报 poster2 / poster_w、入口图标 hi_*、翻牌卡框 cd_0…2、宝贝 item2（一排四格）、传送门 gate_<副本>（漩涡按副本换色）、按键 btn_ult / btn_dash。小芽的零件归 ship-evoline.py seed"""
import os, sys
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; S = R + 'art-inbox/2026-12-27-evoui2/'; O = R + 'public/sprites/evo/'; want = sys.argv[1:]
def load(n): return Image.open(f'{S}{n}.png') if os.path.exists(f'{S}{n}.png') and (not want or any(n.startswith(w) for w in want)) else print('没有', n)
def bb(p): return p.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
def gaps(im, cols, rows):  # 找空白处切：等分线附近挑最干净的一条
    a = np.asarray(im.getchannel('A')).astype(float); H, W = a.shape
    def cut(sumv, n, L): return [0, *[max(1, (lambda c, r: c - r + int(np.argmin(sumv[c - r:c + r])))(round(L * i / n), round(L / n * .22))) for i in range(1, n)], L]
    return cut(a.sum(0), cols, W), cut(a.sum(1), rows, H)
def grid(im, cols, rows):
    im = im.convert('RGBA'); X, Y = gaps(im, cols, rows); return [im.crop((X[i % cols], Y[i // cols], X[i % cols + 1], Y[i // cols + 1])) for i in range(cols * rows)]
def box(p, s, pad=2): p = p.crop(bb(p)); q = (s - pad * 2) / max(p.size); p = p.resize((round(p.width * q), round(p.height * q)), Image.LANCZOS); o = Image.new('RGBA', (s, s)); o.alpha_composite(p, ((s - p.width) // 2, (s - p.height) // 2)); return o
def save(p, n, q=88): p.save(f'{O}{n}.webp', quality=q, method=6); print(n, p.size, os.path.getsize(f'{O}{n}.webp') // 1024, 'KB')
for n, o, w in (('poster', 'poster2', 760), ('poster_wide', 'poster_w', 1200)):
    f = f'{R}art-inbox/2026-12-27-evoA2/{n}.png'  # 海报是新画风那一批
    if im := (Image.open(f) if not want or n in want or 'poster' in want else None): save(im.convert('RGB').resize((w, round(im.height * w / im.width)), Image.LANCZOS), o, 80)
if im := load('home_icon'): [save(box(p, 128), f'hi_{k}') for k, p in zip(('book', 'ach', 'stat', 'gear'), grid(im, 2, 2))]
if im := load('card'):
    for i, p in enumerate(grid(im, 3, 1)): p = p.crop(bb(p)); save(p.resize((300, 400), Image.LANCZOS), f'cd_{i}')
if im := load('item'):
    G = grid(im, 2, 2); o = Image.new('RGBA', (512, 128)); [o.alpha_composite(box(p, 128), (i * 128, 0)) for i, p in enumerate(G)]; save(o, 'item2')
    b = Image.open(f'{O}cd_0.webp').convert('RGBA'); b.alpha_composite(box(G[3], 200), (50, 66)); save(b, 'cd_back')  # 牌背：普通框 + 金色星牌
TINT = {'tomb': 38, 'wreck': 198, 'stable': 275, 'jade': 155, 'moon': 222, 'deep': 238}  # 漩涡的颜色（色相）
if im := load('gate'):
    im = im.convert('RGBA'); im = im.crop(bb(im)); s = 300 / im.height; im = im.resize((round(im.width * s), 300), Image.LANCZOS); a = np.asarray(im).astype(float) / 255; H, W = a.shape[:2]; yy, xx = np.mgrid[:H, :W]
    mx = a[..., :3].max(-1); mn = a[..., :3].min(-1); sat = (mx - mn) / (mx + 1e-6); inside = np.clip((1 - np.hypot((xx - W / 2) / (W * .30), (yy - H * .47) / (H * .37))) * 9, 0, 1) * np.clip((.42 - sat) * 6, 0, 1); lum = a[..., :3].mean(-1)
    import colorsys
    for k, h in TINT.items():
        c = np.array(colorsys.hsv_to_rgb(h / 360, .78, 1)); t = np.clip(lum, 0, 1)[..., None]; col = np.where(t < .72, c * t / .72, c + (1 - c) * (t - .72) / .28); o = a.copy(); o[..., :3] = a[..., :3] * (1 - inside[..., None]) + col * inside[..., None]; save(Image.fromarray((o * 255).round().astype('uint8')), f'gate_{k}')
if im := load('btn'): [save(box(p, 200, 1), n) for p, n in zip(grid(im, 2, 1), ('btn_ult', 'btn_dash'))]
