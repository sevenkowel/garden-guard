# -*- coding: utf-8 -*-
"""小卡用的卡框（12-25）：卡只有六七十像素宽时，原来的名牌里面只有 11 像素高，字会顶出框。
从大卡框出一张同尺寸的：中间窗口压矮 32 行，省下来的给名牌，四边和花纹都不动。
用法：python3 scripts/mini-frames.py → public/sprites/cards/<卡框>_s.webp（换了大卡框要重跑）。名牌位置写在 styles.css 的「小卡的名牌」"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
C = 'public/sprites/cards/'; D = 32
ROWS = [0, 150, 380 - D, 472 - D, 503, 559]; FROM = [0, 150, 380, 472, 503, 559]  # 新图第几行取原图第几行，中间按比例
for n in ('card_n', 'cq_r', 'cq_sr', 'cq_ssr', 'cq_ur'):
    a = np.asarray(Image.open(f'{C}{n}.webp').convert('RGBA'), 'float32').copy(); assert a.shape[:2] == (560, 420), n
    a[..., :3] *= a[..., 3:] / 255
    y = np.interp(np.arange(560), ROWS, FROM); i = np.minimum(y.astype(int), 558); f = (y - i)[:, None, None]
    b = a[i] * (1 - f) + a[i + 1] * f; al = b[..., 3:]
    b[..., :3] = np.where(al > 1, b[..., :3] * 255 / np.maximum(al, 1), 0)
    Image.fromarray(b.clip(0, 255).astype('uint8')).save(f'{C}{n}_s.webp', quality=90, method=6); print(n)
