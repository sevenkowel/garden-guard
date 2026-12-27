# -*- coding: utf-8 -*-
"""顶栏木板 ui/topwood.webp + 刻进木板的凹槽 ui/slot_{l,m,r}.webp（长的）、slot_o.webp（圆的）：都从 art-inbox/2026-12-13/seg_groove.png 切（12-25 换掉两头带藤蔓的 bar_top）。
用法：python3 scripts/ship-topbar.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
R = Path(__file__).resolve().parent.parent; OUT = R / 'public/sprites/ui'
im = Image.open(R / 'art-inbox/2026-12-13/seg_groove.png').convert('RGBA'); im = im.crop(im.getbbox()); K = im.width / 1390
box = lambda *b: im.crop(tuple(round(v * K) for v in b))
def save(o, n): o.save(OUT / f'{n}.webp', quality=90, method=6); print(n, o.size, (OUT / f'{n}.webp').stat().st_size)
# 木板：凹槽中间那段横木纹，提亮；上缘一道亮边，下缘一道厚边
W, H, LIP = 1200, 144, 17
wood = box(300, 52, 1090, 122).convert('RGB').resize((W, H), Image.LANCZOS)
wood = ImageEnhance.Brightness(ImageEnhance.Color(wood).enhance(.86)).enhance(1.02)
lip = ImageEnhance.Brightness(wood.crop((0, 30, W, 30 + LIP))).enhance(.62)
wood.paste(lip, (0, H - LIP)); d = ImageDraw.Draw(wood, 'RGBA')
d.rectangle((0, H - LIP - 3, W, H - LIP - 1), fill=(255, 214, 150, 110)); d.rectangle((0, H - LIP, W, H - LIP + 2), fill=(70, 32, 12, 150)); d.rectangle((0, H - 4, W, H), fill=(62, 28, 10, 255))
save(wood, 'topwood')
# 凹槽：连同画好的内阴影一起切，外面按圆头裁掉
x0, y0, x1, y1 = 210, 27, 1185, 140
g = box(x0, y0, x1, y1); h = 96; w = round(g.width * h / g.height); g = g.resize((w, h), Image.LANCZOS)
g = Image.merge('RGBA', (*ImageEnhance.Brightness(g.convert('RGB')).enhance(.8).split(), g.getchannel('A')))
m = Image.new('L', (w * 4, h * 4), 0); ImageDraw.Draw(m).rounded_rectangle((4, 4, w * 4 - 5, h * 4 - 5), h * 2 - 4, fill=255); g.putalpha(m.resize((w, h), Image.LANCZOS))
save(g.crop((0, 0, 48, h)), 'slot_l'); save(g.crop((48, 0, w - 48, h)).resize((240, h), Image.LANCZOS), 'slot_m'); save(g.crop((w - 48, 0, w, h)), 'slot_r')
o = Image.new('RGBA', (96, h)); l = g.crop((0, 0, 48, h)); o.paste(l, (0, 0)); o.paste(l.transpose(Image.FLIP_LEFT_RIGHT), (48, 0)); save(o, 'slot_o')
