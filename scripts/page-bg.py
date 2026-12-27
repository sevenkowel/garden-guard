# -*- coding: utf-8 -*-
# 页面底图「林荫」（2026-12-25 用户选的 B 版）：把草地原图换成深青绿，小花压暗，四边再深一点
# 用法：python3 scripts/page-bg.py → public/sprites/ui/page_shade.webp（竖）、page_shade_wide.webp（横）
# 原来的 page_grass 还留着：花园行动的地面在用。换颜色改 STOPS；再换图要换文件名（手机上存过的同名图不会重下）
import numpy as np
from PIL import Image, ImageFilter
SRC = 'art-inbox/2026-12-13/'
OUT = 'public/sprites/ui/'
STOPS = [(0, (28, 70, 68)), (.5, (50, 108, 96)), (1, (88, 150, 120))]


def blur(x, r):
    return np.asarray(Image.fromarray(np.clip(x, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)


def shade(src, out, size, centre):
    a = np.asarray(Image.open(SRC + src).convert('RGB').resize(size, Image.LANCZOS)).astype(float)
    w, h = size
    lum = a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11
    base, det = blur(lum, 40), lum - blur(lum, 10)
    flower = (blur(np.clip((a.min(2) - 165) / 40, 0, 1) * 255, 1.2) / 255 * .5)[..., None]
    yy, xx = np.mgrid[0:h, 0:w]
    edge = np.clip(np.hypot((xx - w / 2) / (w * .583), (yy - h * centre) / (h * .625)), 0, 1.4)
    t = np.clip((base - base.min()) / np.ptp(base) * .75 + .2 - .38 * np.clip(edge - .45, 0, 1), 0, 1)
    c = np.stack([np.interp(t, [s[0] for s in STOPS], [s[1][i] for s in STOPS]) for i in range(3)], 2) + det[..., None] * .6
    c = c * (1 - flower) + a * np.array([225, 245, 235]) / 255 * flower
    im = Image.fromarray(np.clip(c, 0, 255).astype('uint8'))
    im.save(OUT + out, quality=82, method=6)
    print(out, im.size, '平均色', im.resize((1, 1), Image.BOX).getpixel((0, 0)))


shade('page_grass.png', 'page_shade.webp', (720, 1440), .444)
shade('page_grass_wide.png', 'page_shade_wide.webp', (1440, 720), .444)
