#!/usr/bin/env python3
"""木剑传说战斗图标（任务单 47）：python3 scripts/tale-icons.py。从 art-inbox/2026-12-26-tale-icons/ 切，一张 2×2 四个，
到了几张切几张，切好的自动写进 js/tale/icons.js 的 HAVE；没到的继续用现成图顶着。试切：OUT=<目录> 只切不登记"""
import os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = os.environ.get('SRC') or f'{R}/art-inbox/2026-12-26-tale-icons'; OUT = os.environ.get('OUT'); S = OUT or f'{R}/public/sprites/tale'; J = f'{R}/public/js/tale/icons.js'
# 左上、右上、左下、右下
SHEETS = {'tale_ic1': 'sword fly charm wave', 'tale_ic2': 'petal spring twin fix', 'tale_ic3': 'knife smoke steal bugs', 'tale_ic4': 'shot multi roll guard', 'tale_ic5': 'dew warm bub daze', 'tale_ic6': 'team qi bag back'}
SIZE = 208
bad = []; done = []
for sh, ks in SHEETS.items():
    p = f'{A}/{sh}.png'
    if not os.path.exists(p): continue
    im = Image.open(p).convert('RGBA'); w, h = im.size
    if im.getchannel('A').getextrema()[0] > 0: bad.append(f'{sh}：背景不是透明的'); continue
    for i, k in enumerate(ks.split()):
        x, y = i % 2 * w // 2, i // 2 * h // 2; q = np.array(im.crop((x, y, x + w // 2, y + h // 2))); q[q[..., 3] < 20] = 0
        a = q[..., 3] > 60
        if not a.any(): bad.append(f'{sh} 的 {k}：这一格是空的'); continue
        if a[0].any() or a[-1].any() or a[:, 0].any() or a[:, -1].any(): bad.append(f'{sh} 的 {k}：碰到格子边，可能被切掉')
        lb, n = ndimage.label(q[..., 3] > 0) # 飘在外面的小碎点去掉
        if n > 1: sz = ndimage.sum_labels(np.ones_like(lb), lb, range(1, n + 1)); q[np.isin(lb, [j + 1 for j, v in enumerate(sz) if v < 60])] = 0
        c = Image.fromarray(q); c = c.crop(c.getchannel('A').getbbox()); s = max(c.size); o = Image.new('RGBA', (s, s)); o.paste(c, ((s - c.width) // 2, (s - c.height) // 2)); o.resize((SIZE, SIZE), Image.LANCZOS).save(f'{S}/mv_{k}.webp', quality=90, method=6); done.append(k)
if not OUT:
    s = open(J).read(); s2 = re.sub(r"new Set\('[^']*'\.split", f"new Set('{' '.join(done)}'.split", s, count=1)
    if s2 != s: open(J, 'w').write(s2)
print(f'✓ 切了 {len(done)} / 24 个图标'); [print('✗', b) for b in bad]; sys.exit(1 if bad else 0)
