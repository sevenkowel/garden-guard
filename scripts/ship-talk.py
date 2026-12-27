# -*- coding: utf-8 -*-
"""悄悄话「只是想说说」的小图：抠掉白底，出成 public/sprites/ui/wh_talk.webp（160×160）。用法：python3 scripts/ship-talk.py
只去掉和图边连着的白，气泡里、爱心上的高光都留着；描边外沿按深浅算半透明，没有白边。"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = Path(__file__).resolve().parent.parent
m = Image.open(R / 'art-inbox/2026-12-28-kid/wh_talk.png').convert('RGB')
f = Image.new('RGB', (m.width + 2, m.height + 2), 'white'); f.paste(m, (1, 1))
ImageDraw.floodfill(f, (0, 0), (0, 0, 255), thresh=60)
out = Image.fromarray((np.array(f.crop((1, 1, m.width + 1, m.height + 1))) == (0, 0, 255)).all(-1).astype('uint8') * 255)
a = np.array(m).astype(float); outside = np.array(out) > 0; near = (np.array(out.filter(ImageFilter.MaxFilter(9))) > 0) & ~outside
line = np.array([92, 30, 10.]); al = np.where(outside, 0, 255.)
al[near] = np.clip((250 - a[near][:, 0]) / (250 - 110), 0, 1) * 255; a[near | outside] = line
o = Image.fromarray(np.dstack([a, al]).astype('uint8'), 'RGBA'); o = o.crop(o.getchannel('A').getbbox())
s = max(o.size); q = Image.new('RGBA', (s, s), (92, 30, 10, 0)); q.paste(o, ((s - o.width) // 2, (s - o.height) // 2))
p = R / 'public/sprites/ui/wh_talk.webp'; q.resize((160, 160), Image.LANCZOS).save(p, quality=90, method=6); print(p.name, p.stat().st_size)
