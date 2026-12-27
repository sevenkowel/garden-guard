#!/usr/bin/env python3
"""对战大字横幅「金色怪物！」：旧图 bn_gold_zombie.webp 上写的是旧名字，用游戏字体现画一张 bn_gold_foe.webp 顶着。
画好的正式图到了（art-inbox/2026-12-28-own/bn_gold_foe.png），用 scripts/ship-own.py 切，会直接盖掉这张。
用法：python3 scripts/gold-banner.py   需要 pillow、fonttools、brotli
"""
import io
from pathlib import Path
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
W, H, K = 768, 256, 2
f = TTFont(ROOT / 'public/fonts/kuaile2.woff2'); f.flavor = None
buf = io.BytesIO(); f.save(buf)
out = Image.new('RGBA', (W * K, H * K))
SET = [('金', -7, 6), ('色', -3, -4), ('怪', 2, 4), ('物', 5, -4), ('！', 10, 0)]
x = 40 * K
for ch, rot, dy in SET:
    size = 172 * K if ch != '！' else 164 * K
    font = ImageFont.truetype(io.BytesIO(buf.getvalue()), size)
    t = Image.new('L', (220 * K, 240 * K)); d = ImageDraw.Draw(t); d.text((110 * K, 120 * K), ch, 255, font=font, anchor='mm', stroke_width=3 * K, stroke_fill=255)
    t = t.rotate(rot, resample=Image.BICUBIC)
    big = lambda n: t.filter(ImageFilter.MaxFilter(n * K + 1))
    g = Image.new('RGBA', t.size)
    for y in range(t.height):  # 上亮下深的金色
        q = min(1, max(0, (y / K - 30) / 175)); c = tuple(round(a + (b - a) * q) for a, b in zip((255, 236, 130), (226, 138, 22)))
        ImageDraw.Draw(g).line([(0, y), (t.width, y)], fill=c + (255,))
    pos = (round(x - (110 * K - size / 2)), 8 * K + dy * K)
    layer = Image.new('RGBA', out.size); layer.paste((84, 42, 12, 255), (pos[0], pos[1] + 5 * K), big(18)); out.alpha_composite(layer)
    layer = Image.new('RGBA', out.size); layer.paste((255, 247, 200, 255), pos, big(6)); out.alpha_composite(layer)
    layer = Image.new('RGBA', out.size); layer.paste(g, pos, t); out.alpha_composite(layer)
    x += (146 if ch != '物' else 118) * K
out.resize((W, H), Image.LANCZOS).save(ROOT / 'public/sprites/battle/bn_gold_foe.webp', quality=88, method=6)
print('好了：public/sprites/battle/bn_gold_foe.webp')
