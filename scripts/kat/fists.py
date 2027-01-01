# 各版握家伙的那只手排一起看（手套、光手要统一）：python3 -W ignore scripts/kat/fists.py m_0_4 m_0_5 … → tmp/拳_<第一个>.jpg
import sys, json; sys.path.insert(0, 'scripts/kat'); import numpy as np; from PIL import Image, ImageDraw; from ship import cells, A, PXV; from skel import pr; import art
L = sys.argv[1:]; o = Image.new('RGB', (6 * 150 + 90, 150 * len(L)), (120, 190, 130)); d = ImageDraw.Draw(o); CC = {}
for r, n in enumerate(L):
    v, s, *_ = n.replace('空_', '').split('_'); s = int(s); CC.setdefault(v, cells(v)); im = Image.open(next(p for p in (A / f'out/版/{n}.png', A / f'out/{n}.png') if p.exists())).convert('RGBA'); d.text((4, r * 150 + 6), n, fill=(160, 0, 0)); PX = PXV.get(v, 2.38)
    for s_, i, t, J, ox, oy, _, _ in CC[v]:
        if s_ != s: continue
        h = pr(J['rw']) * PX; x, y = i % 3 * 512 + ox + h[0], i // 3 * 512 + oy + h[1]; c = im.crop((int(x - 32), int(y - 32), int(x + 32), int(y + 32))).resize((148, 148), Image.LANCZOS); o.paste(c, (90 + i * 150, r * 150), c)
o.save(A / f'tmp/拳_{L[0]}.jpg', quality=92)
