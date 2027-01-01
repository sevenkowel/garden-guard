#!/usr/bin/env python3
"""一行看一株：旧图两张（平时、出手）、六格动作、出手那格放大带 10% 格线（用来点嘴的位置，写进 scripts/plant-mouth.json）
  python3 -W ignore scripts/plant-look.py 输出.jpg 名字…      觉醒写「醒_名字」。只看，不写进游戏。一张图最多 7 行"""
import importlib.util, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); sp = importlib.util.spec_from_file_location('sf', H + '/ship-foe.py'); sf = importlib.util.module_from_spec(sp); sp.loader.exec_module(sf)
out, L = sys.argv[1], sys.argv[2:]; C = 230; G = 330; got = {}
sf.sheet = lambda n, res, old: got.update({n: (res, old)})
F = ImageFont.truetype('/System/Library/Fonts/PingFang.ttc', 20) if os.path.exists('/System/Library/Fonts/PingFang.ttc') else ImageFont.load_default()
rows = []
for n in L:
    try: (sf.awake(n[2:], False) if n.startswith('醒_') else sf.skin(n[2:], False) if n.startswith('皮_') else sf.plant(n, False))
    except (SystemExit, Exception) as e: print('✗', n, e); continue
    rows.append((n, got[n if n[:2] in ('醒_', '皮_') else '株_' + n]))
W = Image.new('RGB', (C * 8 + G, G * len(rows)), (142, 186, 120)); d = ImageDraw.Draw(W)
for r, (n, (res, old)) in enumerate(rows):
    k0 = C / 1.35 / old.width
    q0 = f'awaken/{n[2:]}_b' if n.startswith('醒_') else f'skins/{n[2:]}_{sf.SKINQ[n[2:]]}_breath' if n.startswith('皮_') else f'plants/{n}_b'; q0 = sf.S + q0 + '.webp'; ob = [('旧b', Image.open(q0).convert('RGBA'))] if os.path.exists(q0) else []
    for i, (k, im) in enumerate([('旧', old)] + ob + list(res.items())):
        g = im.resize((round(im.width * k0), round(im.height * k0)), Image.LANCZOS); x = i * C + C // 2 - g.width // 2; y = r * G + round(G * .86 - g.height * .85); W.paste(g, (x, y), g)
    d.line((0, r * G + G * .86, C * 8, r * G + G * .86), fill=(70, 110, 60)); [d.line((i * C + C // 2, r * G + G * .86, i * C + C // 2, r * G + G * .9), fill=(160, 40, 40)) for i in range(8)]
    im = res['b' if n.startswith('醒_') else 'p3']; g = im.resize((G, G), Image.LANCZOS); W.paste((236, 240, 244), (C * 8, r * G, C * 8 + G, r * G + G)); W.paste(g, (C * 8, r * G), g)
    for q in range(1, 10): v = round(q * G / 10); c = (200, 30, 30) if q == 5 else (150, 160, 190); d.line((C * 8 + v, r * G, C * 8 + v, r * G + G), fill=c); d.line((C * 8, r * G + v, C * 8 + G, r * G + v), fill=c)
    m = sf.MOUTH.get(n); m and d.ellipse((C * 8 + m[0] * G - 5, r * G + m[1] * G - 5, C * 8 + m[0] * G + 5, r * G + m[1] * G + 5), outline=(255, 0, 200), width=3)
    d.text((6, r * G + 4), n, font=F, fill=(20, 40, 20)); d.line((0, r * G, W.width, r * G), fill=(90, 120, 80))
W.save(out, quality=88)
