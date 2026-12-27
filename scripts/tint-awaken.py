#!/usr/bin/env python3
"""觉醒台、觉醒登场的爆光按元素换色：aw_pedestal.webp / aw_burst.webp（紫）→ 同名加 _{fire,ice,earth,light}，只动紫色的地方，石头、草不动。python3 scripts/tint-awaken.py"""
import numpy as np
from PIL import Image
TO = {'fire': [(120, 18, 0), (255, 96, 20), (255, 236, 150)], 'ice': [(14, 70, 140), (70, 180, 255), (235, 250, 255)], 'earth': [(12, 84, 40), (60, 200, 110), (225, 255, 215)], 'light': [(150, 96, 0), (255, 200, 60), (255, 250, 215)]}
for name in ('aw_pedestal', 'aw_burst'):
    a = np.array(Image.open(f'public/sprites/cards/{name}.webp').convert('RGBA')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    k = np.clip((b - g - 14) / 40, 0, 1)[..., None]; v = np.clip((r * 0.35 + g * 0.45 + b * 0.2) / 235, 0, 1)[..., None]  # 有多紫、多亮
    for el, c in TO.items():
        c = np.array(c, np.float32); q = np.where(v < 0.5, c[0] + (c[1] - c[0]) * v * 2, c[1] + (c[2] - c[1]) * (v - 0.5) * 2)
        o = a.copy(); o[..., :3] = a[..., :3] * (1 - k) + q * k; Image.fromarray(o.astype(np.uint8)).save(f'public/sprites/cards/{name}_{el}.webp', quality=84, method=6)
