#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海特效新旧对比（TAI-96）：python3 -W ignore scripts/foe-fx.py 名字…（约 2 秒，不开浏览器）→ public/_mock/雾海小怪重画/特效对比_<几>.jpg
左边旧图四格，右边新图四格，铺在真的副本背景上，照游戏的画法（普通叠上去、按一格的宽算大小）"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
R = Path(__file__).resolve().parent.parent; D = R / 'public/sprites/dun'; OUT = R / 'public/_mock/雾海小怪重画'
F = ImageFont.truetype('/System/Library/Fonts/Hiragino Sans GB.ttc', 22); W = 230; H = 235
CN = dict(ball='光球', bolt='闪电', burst='爆光', burst2='爆光2', crack='裂缝', evil='邪光', guard='守护', mhit='魔法打中', palm='掌', smash='重击', thrust='突刺', whirl='旋风', laser='激光', slash2='斩（红）', rslash='血斩', spin='旋转', spin2='旋转（红）', rspin='血旋', moon='月牙', quake='地裂', fquake='火地裂', root='树根', sea='水柱', missile='导弹')
def strip(p, n, y, im):
    if not p.exists(): return
    a = Image.open(p).convert('RGBA'); k = 2 if n == 'crack' else 4; cw = a.width / k
    for i in range(k):
        c = a.crop((round(cw * i), 0, round(cw * (i + 1)), a.height)); w = W * (4 / k) * 0.96; s = min(w / c.width, (H - 8) / c.height); c = c.resize((round(c.width * s), round(c.height * s)), Image.LANCZOS); im.alpha_composite(c, (round((i + .5) * W * 4 / k - c.width / 2), y + (H - c.height) // 2))
def bg(z):
    b = Image.new('RGBA', (W * 4, H), (84, 100, 108, 255)); a = Image.open(D / ('soft_bg_cave_mid.webp' if z else 'soft_bg_mid.webp')).convert('RGBA'); a = a.resize((round(a.width * 260 / a.height), 260)); b.alpha_composite(a.crop((0, 0, W * 4, H))); return b
def main(ns, out):
    im = Image.new('RGB', (W * 8 + 20, len(ns) * (H + 6)), (30, 30, 36))
    for j, n in enumerate(ns):
        for k, p in enumerate((D / f'fx_{n}.webp', D / f'fxn_{n}.webp')):
            b = bg(j % 2); strip(p, n, 0, b); d = ImageDraw.Draw(b); d.text((8, 6), f'{CN.get(n, n)}　{"旧" if not k else "新"}', font=F, fill='#fff', stroke_width=3, stroke_fill='#222'); im.paste(b.convert('RGB'), (k * (W * 4 + 20), j * (H + 6)))
    im.save(out, quality=88); print(out, im.size)
if __name__ == '__main__':
    a = sys.argv[1:]; o = OUT / '特效对比.jpg'
    if a and '=' in a[0]: o = OUT / f'特效对比_{a.pop(0).split("=")[1]}.jpg'
    main(a or list(CN), o)
