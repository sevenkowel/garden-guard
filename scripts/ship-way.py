#!/usr/bin/env python3
# 三个职业新打法的图（12-31，试手感用）：python3 -W ignore scripts/ship-way.py [marks fxA fxB]，从 art-inbox/2026-12-31-way/out/ 切到 public/sprites/dun/
#   marks 格斗家脚下的小拳头（原图四格里的第二格）；fx 黑底的特效，黑色变透明
import sys, os
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = f'{R}/art-inbox/2026-12-31-way/out'; O = f'{R}/public/sprites/dun'
def save(im, n, q=90): im.save(f'{O}/{n}.webp', quality=q, method=6); print(n, im.size, os.path.getsize(f'{O}/{n}.webp') // 1024, 'KB')
def marks():
    a = np.asarray(Image.open(f'{A}/marks.png').convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    k = np.clip((g - np.maximum(r, b)) / 200, 0, 1); al = np.clip(1 - k * 1.25, 0, 1); g2 = np.minimum(g, np.maximum(r, b) + 6)  # 绿边去掉
    im = Image.fromarray(np.dstack([r, g2, b, al * 255]).astype('uint8'), 'RGBA'); W, H = im.size; C = 96; out = Image.new('RGBA', (C, C))
    for i, (x, y) in enumerate([(1, 0)]):
        q = im.crop((x * W // 2, y * H // 2, (x + 1) * W // 2, (y + 1) * H // 2)); al = q.getchannel('A').point(lambda v: 255 if v > 60 else 0); q = q.crop(al.getbbox()); s = min(90 / q.width, 90 / q.height); q = q.resize((round(q.width * s), round(q.height * s)), Image.LANCZOS); out.alpha_composite(q, (C * i + (C - q.width) // 2, 93 - q.height))
    save(out, 'way_marks')
def fx(src, name, rows, cols, cell, row=None, floor=14, solid=0):
    a = np.asarray(Image.open(f'{A}/{src}.png').convert('RGB')).astype(float); H, W = a.shape[:2]
    if row is not None: a = a[H * row // 2: H * (row + 1) // 2]; H = a.shape[0]
    m = a.max(2); al = np.clip((m - floor) / (solid or 255 - floor), 0, 1) ** (1.3 if solid else 0.8);  # solid：实心的东西（子弹），暗的地方也不透明
    c = np.where(m[..., None] > 0, a / np.maximum(m, 1)[..., None] * np.maximum(m, 0)[..., None] / np.maximum(al, 0.02)[..., None], 0).clip(0, 255)
    im = Image.fromarray(np.dstack([c, al * 255]).astype('uint8'), 'RGBA'); w, h = cell; out = Image.new('RGBA', (w * cols, h * rows)); e = np.zeros((h, w))
    # 每格边上慢慢淡掉，不会有直边
    yy, xx = np.mgrid[0:h, 0:w]; e = np.clip(np.minimum.reduce([xx, yy, w - 1 - xx, h - 1 - yy]) / 7, 0, 1)
    for j in range(rows):
        for i in range(cols):
            q = im.crop((W * i // cols, H * j // rows, W * (i + 1) // cols, H * (j + 1) // rows)).resize((w, h), Image.LANCZOS); z = np.asarray(q).copy(); z[..., 3] = z[..., 3] * e; out.paste(Image.fromarray(z, 'RGBA'), (w * i, h * j))
    save(out, name)
J = {'marks': marks, 'fxA': lambda: (fx('fxA', 'fx_way_parry', 1, 4, (320, 320), 0), fx('fxA', 'fx_way_imp', 1, 4, (320, 320), 1)), 'fxB': lambda: fx('fxB', 'fx_way_ring', 2, 2, (640, 427))}
for n in sys.argv[1:] or J: J[n]() if os.path.exists(f'{A}/{n}.png') else print('还没有', n)
