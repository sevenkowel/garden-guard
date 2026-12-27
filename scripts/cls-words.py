# -*- coding: utf-8 -*-
# 小节课里的小图（水果、动物头像）：从小游戏的拼图里一格一格剪出来 → public/sprites/cls/w_<名字>.webp。python3 scripts/cls-words.py（约 1 秒）
#   以后画了单独的，放 art-inbox/2026-12-28-cls/w_<名字>.png 再跑，就用画好的
import os
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SP = os.path.join(R, 'public/sprites'); IN = os.path.join(R, 'art-inbox/2026-12-28-cls')
SHEET = {'play/fruit_a': (4, 2, 'watermelon orange apple kiwi banana strawberry pineapple peach'.split()), 'play/jungle_ani': (4, 2, 'elephant lion tiger leopard wolf dog cat mouse'.split())}
os.makedirs(os.path.join(SP, 'cls'), exist_ok=True)
for src, (n, m, names) in SHEET.items():
    im = Image.open(os.path.join(SP, src + '.webp')).convert('RGBA'); w, h = im.width // n, im.height // m
    for i, k in enumerate(names):
        new = os.path.join(IN, f'w_{k}.png'); c = Image.open(new).convert('RGBA') if os.path.exists(new) else im.crop((i % n * w, i // n * h, (i % n + 1) * w, (i // n + 1) * h))
        c = c.crop(c.getbbox()); c.thumbnail((128, 128), Image.LANCZOS); c.save(os.path.join(SP, 'cls', f'w_{k}.webp'), quality=88, method=6)
print('w_*.webp', sum(len(x[2]) for x in SHEET.values()), '张')
