# -*- coding: utf-8 -*-
"""窗口镂空的卡框（2026-12-27）→ public/sprites/cards/fo_<n|r|sr|ssr|ur>[_s].webp：植物专属皮肤的卡面用，场景图垫在后面从窗口露出来（kit.js 的 cardFrame），
看着和六个老主题整张画死的 th_* 一样。窗口的认法、中间那点亮光都照 skin-frames.py。卡框换了要重跑：python3 scripts/skin-frames-open.py（约 5 秒）"""
import ast
from collections import deque
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter
R = Path(__file__).resolve().parent.parent; OUT = R / 'public/sprites/cards'
# window() 只有一份，从 skin-frames.py 里取（那个文件一 import 就会开始出图，不能直接引）
exec(compile(ast.Module([n for n in ast.parse((R / 'scripts/skin-frames.py').read_text('utf-8')).body if isinstance(n, ast.FunctionDef) and n.name == 'window'], []), 'skin-frames.py', 'exec'))
for k, f, far, low in (('n', 'card_n', 150, .82), ('r', 'cq_r', 78, .82), ('sr', 'cq_sr', 78, .82), ('ssr', 'cq_ssr', 78, .94), ('ur', 'cq_ur', 130, .82)):
    for sf in ('', '_s'):
        im = Image.open(OUT / f'{f}{sf}.webp').convert('RGBA'); m = window(im, far, low); x0, y0, x1, y1 = m.getbbox(); w, h = x1 - x0, y1 - y0
        g = Image.new('L', (w, h), 0); ImageDraw.Draw(g).ellipse((w * .12, h * .2, w * .88, h * 1.02), fill=110)
        glow = Image.new('RGBA', im.size, (255, 252, 236, 0)); a = Image.new('L', im.size, 0); a.paste(g.filter(ImageFilter.GaussianBlur(w * .13)), (x0, y0)); glow.putalpha(a)
        fr = im.copy(); fr.putalpha(ImageChops.multiply(im.getchannel('A'), ImageChops.invert(m)))
        o = Image.alpha_composite(glow, fr); o.putalpha(ImageChops.multiply(o.getchannel('A'), im.getchannel('A'))); p = OUT / f'fo_{k}{sf}.webp'
        o.save(p, quality=88, method=6); print(p.name, [round(v / s, 3) for v, s in zip((x0, y0, x1, y1), im.size * 2)], p.stat().st_size // 1024, 'KB')
