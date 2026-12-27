# -*- coding: utf-8 -*-
"""花园行动随机探索用的两张图（12-25）：python3 scripts/raid-spot-art.py
池塘 = 岩浆那滩换成蓝色；流星石 = 从流星那张抠出石头。形状都是原画，以后画了新的直接放同名图。"""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'sprites'))
im = Image.open('battle/fx_lava_puddle.webp').convert('RGBA'); a = np.asarray(im).astype(float)
g = (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11) / 255
lo, hi = np.percentile(g[a[..., 3] > 128], [2, 99]); t = np.clip((g - lo) / (hi - lo), 0, 1)[..., None]
d, m, l = np.array([24, 86, 120.]), np.array([70, 168, 205.]), np.array([206, 244, 250.])
c = np.where(t < .55, d + (m - d) * t / .55, m + (l - m) * (t - .55) / .45); al = np.where(a[..., 3] < 90, 0, a[..., 3])
o = Image.fromarray(np.dstack([c, al]).clip(0, 255).astype('uint8')).resize((im.width * 2, im.height * 2), Image.LANCZOS); o.save('raid/pond.webp', quality=88)
im = Image.open('battle/fx_ult_meteor.webp').convert('RGBA'); k = im.width / 768 * 4
mask = Image.new('L', (im.width * 4, im.height * 4), 0)
ImageDraw.Draw(mask).polygon([(x * k, y * k) for x, y in [(160, 387), (235, 322), (290, 332), (385, 320), (431, 374), (444, 460), (412, 548), (330, 640), (285, 669), (190, 676), (122, 632), (66, 568), (70, 478), (95, 405)]], fill=255)
mask = mask.resize(im.size, Image.LANCZOS); im.putalpha(Image.fromarray(np.minimum(np.asarray(mask), np.asarray(im)[..., 3])))
im = im.crop(im.getbbox()); im.save('raid/star_rock.webp', quality=90); print(o.size, im.size)
