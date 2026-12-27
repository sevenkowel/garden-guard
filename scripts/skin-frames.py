# -*- coding: utf-8 -*-
"""穿上新皮肤后的卡面（2026-12-26）：把卡框窗口里的浅底换成这个主题的风景 → public/sprites/cards/th_<主题>_<n|r|sr|ssr>[_s].webp；详情页舞台也用同一处风景：stage_th_<主题>.webp
风景从六张主题海报里没有人的那一角裁（SCENE）；边框、名牌还是原来的卡框。只出用得到的（主人是什么品质就出什么）。卡框换了要重跑：python3 scripts/skin-frames.py"""
import json, subprocess
from collections import deque
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter
R = Path(__file__).resolve().parent.parent; SRC = R / 'art-inbox/2026-12-26-skin'; OUT = R / 'public/sprites/cards'
SCENE = {'west': (1010, 5, 1374, 372), 'dino': (940, 0, 1374, 398), 'mech': (1040, 552, 1374, 890), 'swat': (0, 130, 380, 520), 'sea': (930, 20, 1374, 480), 'magic': (1000, 0, 1330, 322)}
FRAME = {'普通': ('n', 'card_n'), '稀有': ('r', 'cq_r'), '史诗': ('sr', 'cq_sr'), '传说': ('ssr', 'cq_ssr')}


def window(im, far=78, low=.82):
    """窗口的形状：从中间往外淹，碰到边框（颜色差太多）就停；普通卡框的角上比中间深，放宽一点"""
    w, h = im.size; px = im.convert('RGB').load(); c = px[w // 2, h // 3]; m = Image.new('L', (w, h), 0); q = deque([(w // 2, h // 3)]); mp = m.load(); mp[w // 2, h // 3] = 255
    while q:
        x, y = q.popleft()
        for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= a < w and 0 <= b < h * low and not mp[a, b] and sum(abs(i - j) for i, j in zip(px[a, b], c)) < far: mp[a, b] = 255; q.append((a, b))
    return m.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8))


def scene(t, box):
    w, h = box[2] - box[0], box[3] - box[1]; s = Image.open(SRC / f'poster_{t}.png').convert('RGB').crop(SCENE[t]); k = max(w / s.width, h / s.height)
    s = s.resize((round(s.width * k) + 1, round(s.height * k) + 1), Image.LANCZOS); x = (s.width - w) // 2; s = s.crop((x, 0, x + w, h))
    g = Image.new('L', (w, h), 0); ImageDraw.Draw(g).ellipse((w * .12, h * .2, w * .88, h * 1.02), fill=110)  # 中间亮一点，衬着植物
    return Image.composite(Image.new('RGB', (w, h), (255, 252, 236)), s, g.filter(ImageFilter.GaussianBlur(w * .13)))


for t, b in SCENE.items():
    s = Image.open(SRC / f'poster_{t}.png').convert('RGB').crop(b); s = s.resize((820, round(820 * s.height / s.width)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 60, 2)); s.save(OUT / f'stage_th_{t}.webp', quality=84, method=6)
js = "import('./public/js/data.js').then((D)=>console.log(JSON.stringify([...new Set(D.SKINS.filter((s)=>s.theme).map((s)=>s.theme+' '+s.rarity))])))"
for one in json.loads(subprocess.check_output(['node', '-e', js], cwd=R)):
    t, r = one.split(); k, f = FRAME[r]
    for sf in ('', '_s'):
        im = Image.open(OUT / f'{f}{sf}.webp').convert('RGBA'); m = window(im, 150 if k == 'n' else 78, .94 if k == 'ssr' else .82); box = m.getbbox(); o = Image.new('RGBA', im.size); o.paste(scene(t, box), box[:2]); o.putalpha(255)
        a = im.getchannel('A'); out = Image.composite(o, im, m); out.putalpha(a); p = OUT / f'th_{t}_{k}{sf}.webp'; out.save(p, quality=86, method=6); print(p.name, box, p.stat().st_size // 1024, 'KB')
