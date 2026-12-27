#!/usr/bin/env python3
"""木剑传说切图修补（12-26）：python3 scripts/tale-art-fix.py。从 art-inbox/2026-12-26-tale/切图原样/ 读，写到 sprites/tale/，重跑多少次都一样
· 麦子、风车、茅草屋：周围一层很淡的雾去掉
· 走路图背影：两步迈的是同一只脚，第二步用第一步的身子左右翻过来，帽子不翻（叶子不会跳边）"""
import os, shutil
from PIL import Image, ImageOps
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); S = f'{R}/public/sprites/tale/'; K = f'{R}/art-inbox/2026-12-26-tale/切图原样/'; os.makedirs(K, exist_ok=True)
def src(n):
    if not os.path.exists(K + n): shutil.copy2(S + n, K + n)
    return Image.open(K + n).convert('RGBA')
for n in ('wheat', 'windmill', 'thatch'):
    im = src(n + '.webp'); a = im.getchannel('A').point((lambda v: max(0, min(255, round((v - 90) * 1.7)))) if n == 'wheat' else (lambda v: 0 if v < 20 else v)); im.putalpha(a); im.save(S + n + '.webp', quality=92)
C = 192; HAT = {'walk_boy': 84, 'walk_girl': 82} # 帽檐底下从这一行开始翻
for n, y in HAT.items():
    im = src(n + '.webp'); one = im.crop((C, C * 2, C * 2, C * 3)); new = one.copy(); body = ImageOps.mirror(one).crop((0, y, C, C)); new.paste(body, (0, y)); im.paste(new, (C * 2, C * 2)); im.save(S + n + '.webp', quality=92)
print('✓ 修好 5 张')
