#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""万象进化调淡的地面（12-27，用户嫌太绿、太浓；约 5 秒）：python3 scripts/evo-ground.py
主战场的浅石板 g_stone（用玉龙山的石板 g_jade 调的）、三个偏浓的副本 g_stable2 / g_moon2 / g_deep2（用不带 2 的原图提亮一点点，还是夜里、海里的样子）。四边照样接得上
SET 一行一张：原图、亮度、明暗差留几成、底色（Lab 的 a、b，None 是不变色调）、颜色留几成"""
import os
import numpy as np
from PIL import Image
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/public/sprites/evo/'
SET = {'stone': ('jade', 81, 0.62, (-1, 15), 0.55), 'stable2': ('stable', 41, 0.9, None, 0.9), 'moon2': ('moon', 45, 0.88, None, 0.95), 'deep2': ('deep', 52, 0.85, None, 0.92)}
M = np.array([[.4124564, .3575761, .1804375], [.2126729, .7151522, .0721750], [.0193339, .1191920, .9503041]]); W = np.array([.95047, 1, 1.08883])
def lab(c):
    c = np.einsum('...j,ij->...i', np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92), M) / W; f = np.where(c > .008856, np.cbrt(c), 7.787 * c + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def rgb(l):
    y = (l[..., 0] + 16) / 116; f = np.stack([y + l[..., 1] / 500, y, y - l[..., 2] / 200], -1)
    c = np.einsum('...j,ij->...i', np.where(f > .206893, f ** 3, (f - 16 / 116) / 7.787) * W, np.linalg.inv(M)).clip(0, 1)
    return np.where(c > .0031308, 1.055 * c ** (1 / 2.4) - .055, 12.92 * c)
for n, (src, L, C, AB, K) in SET.items():
    x = lab(np.asarray(Image.open(f'{P}g_{src}.webp').convert('RGB')) / 255.); m = x.reshape(-1, 3).mean(0); ab = AB or m[1:] * K
    y = np.array([L, *ab]) + (x - m) * np.array([C, K, K]); im = Image.fromarray((rgb(y).clip(0, 1) * 255).round().astype('uint8')); im.save(f'{P}g_{n}.webp', quality=84, method=6)
    print(f'g_{n}', os.path.getsize(f'{P}g_{n}.webp') // 1024, 'KB，亮度', m[0].round(), '→', L, '，平均色 #%02x%02x%02x' % tuple(np.asarray(im).reshape(-1, 3).mean(0).round().astype(int)))
