"""分段木槽、底栏木搁板：从原图切左 / 中 / 右三段（art.js 的 slice3）。
中段 = 左右两段之间的整条木头压窄，不是从中间挖一块，所以三段颜色和高低天生接得上（12-24 修接缝）。
用法：python3 scripts/ship-woodbars.py"""
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parent.parent
SRC, OUT = R / 'art-inbox/2026-12-13', R / 'public/sprites/ui'
# 原图名: (输出名, 出图高, 左段宽, 中段宽, 右段宽, 底边留到木板的几成；1 = 全留)
BARS = {'seg_groove': ('seg_groove2', 96, 154, 420, 154, 1), 'bar_tab': ('bar_tab', 96, 125, 420, 130, .735)}
for src, (name, h, l, m, r, keep) in BARS.items():
    im = Image.open(SRC / f'{src}.png').convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox())
    im = im.crop((0, 0, im.width, round(im.height * keep)))
    k = im.height / h; a, b = round(l * k), im.width - round(r * k)
    for p, box, w in (('l', (0, 0, a, im.height), l), ('m', (a, 0, b, im.height), m), ('r', (b, 0, im.width, im.height), r)):
        o = im.crop(box).resize((w, h), Image.LANCZOS); f = OUT / f'{name}_{p}.webp'; o.save(f, quality=88, method=6); print(f.name, o.size, f.stat().st_size)
