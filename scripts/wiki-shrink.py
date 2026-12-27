# -*- coding: utf-8 -*-
"""发布 Wiki 前把截图压小（服务器带宽小，每秒约 360KB）：python3 scripts/wiki-shrink.py <整理好的文件夹>
截图最宽 900、转成 webp；动图最宽 640。data.js 里的文件名一起改。deploy/wiki.sh 会自动跑。"""
import os, sys
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote
from PIL import Image, ImageSequence

D = sys.argv[1]; S = os.path.join(D, 'shots')
CROP = {'ui_settings.jpg': .855}  # 只留上面这么高：设置页最底下的「体验包」是测试专用的，不公开

def one(f):
    p = os.path.join(S, f); n = os.path.splitext(f)[0] + '.webp'; q = os.path.join(S, n)
    im = Image.open(p); a = os.path.getsize(p)
    if getattr(im, 'n_frames', 1) > 1:
        k = min(1, 640 / im.width); fr = []; ms = []
        for x in ImageSequence.Iterator(im):
            fr.append(x.convert('RGB').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)); ms.append(x.info.get('duration', 60))
        fr[0].save(q, save_all=True, append_images=fr[1:], duration=ms, loop=0, quality=55, method=4)
    else:
        im = im.convert('RGB'); k = min(1, 900 / im.width)
        if f in CROP: im = im.crop((0, 0, im.width, round(im.height * CROP[f])))
        if k < 1: im = im.resize((900, round(im.height * k)), Image.LANCZOS)
        im.save(q, quality=78, method=4)
    if f not in CROP and os.path.getsize(q) >= a: os.remove(q); return f, f, a, a
    os.remove(p); return f, n, a, os.path.getsize(q)

fs = [f for f in sorted(os.listdir(S)) if not f.endswith('.webp')]
with ThreadPoolExecutor(6) as ex: r = list(ex.map(one, fs))
p = os.path.join(D, 'data.js'); s = open(p, encoding='utf8').read()
for a, b, _, _ in r:
    if a != b: s = s.replace(a, b).replace(quote(a), quote(b))
open(p, 'w', encoding='utf8').write(s)
print(f'截图 {len(r)} 张：{sum(x[2] for x in r) / 1e6:.1f}MB → {sum(x[3] for x in r) / 1e6:.1f}MB')
