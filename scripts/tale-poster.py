#!/usr/bin/env python3
"""木剑传说的大厅海报（12-26）：用现成素材拼成一条长的 sprites/lobby/tale.webp。主角都在右半边，左边留给标题。
有整张画好的（2400×600，左边 40% 留空）放 art-inbox/2026-12-26-tale/poster.png 再跑就换上"""
import os
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..'); S = f'{R}/public/sprites/'; W, H = 1200, 300; own = f'{R}/art-inbox/2026-12-26-tale/poster.png'
if os.path.exists(own): im = Image.open(own).convert('RGB').resize((W, H), Image.LANCZOS)
else:
    bg = Image.open(S + 'base/bg_landscape.webp').convert('RGBA'); z = W / bg.width; bg = bg.resize((W, round(bg.height * z)), Image.LANCZOS); y = int((bg.height - H) * .7); im = bg.crop((0, y, W, y + H))
    def put(f, x, foot, h, flip=False):
        p = Image.open(S + f + '.webp').convert('RGBA'); p = p.crop(p.getbbox()); p = p.resize((round(p.width * h / p.height), h), Image.LANCZOS)
        if flip: p = p.transpose(Image.FLIP_LEFT_RIGHT)
        im.alpha_composite(p, (x - p.width // 2, foot - h))
    put('dungeon/mob_meadow_stump', 1000, 262, 205); put('dungeon/hero/hero_boy_sword_idle', 655, 262, 185); put('plants/sakura', 770, 264, 100); put('plants/thunder_bunny', 862, 266, 96)
    im = im.convert('RGB')
im.save(S + 'lobby/tale.webp', quality=88); print('lobby/tale.webp', im.size)
