#!/usr/bin/env python3
"""对战大字横幅的美术字：清单和接入（2026-12-19）

  python3 scripts/doubao-banner.py list                 # 哪些已经放进 art-inbox/2026-12-19-banner/
  python3 scripts/doubao-banner.py ship                 # 把放进来的全部抠底、裁边、缩到宽 768，存 public/sprites/battle/bn_*.webp
  python3 scripts/doubao-banner.py ship bn_perfect ...  # 只接这几张

图由用户在豆包的同一个会话里按 docs/design/2026-12-19-对战大字横幅出图提示词.md 出，存进 art-inbox/2026-12-19-banner/。
不要用 CLI 自动出图（一张图开一个会话会触发豆包风控）。
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOC = os.path.join(ROOT, 'docs/design/2026-12-19-对战大字横幅出图提示词.md')
OUT = os.path.join(ROOT, 'art-inbox/2026-12-19-banner')
SP = os.path.join(ROOT, 'public/sprites')
REFS = ['plants/bamboo_rocket.webp', 'plants/angel_star.webp']

def tasks():
    md = open(DOC, encoding='utf-8').read()
    out = [{'key': m.group(2), 'text': m.group(1)} for m in re.finditer(r'字「(.+?)」.*?文件名 (bn_\w+)\.png', md)]
    return [{'key': 'bn_giant', 'text': '巨大化！'}] + out

def ship(keys):
    sys.path.insert(0, os.path.join(ROOT, 'scripts'))
    import numpy as np
    from PIL import Image
    from art_bg_remove import bg_mask
    for k in keys:
        im = Image.open(os.path.join(OUT, k + '.png')).convert('RGBA')
        a = np.asarray(im.getchannel('A'))
        h, w = a.shape
        if min(a[2, 2], a[2, w - 3], a[h - 3, 2], a[h - 3, w - 3]) > 200:  # 白底：四边泛洪抠掉
            rgb = np.asarray(im.convert('RGB'))
            m = bg_mask(rgb)
            arr = np.asarray(im).copy(); arr[m, 3] = 0; im = Image.fromarray(arr)
        im = im.crop(im.getbbox())
        if im.width > 768: im = im.resize((768, round(im.height * 768 / im.width)), Image.LANCZOS)
        dst = os.path.join(SP, 'battle', k + '.webp'); im.save(dst, 'WEBP', quality=88)
        print(k, im.size, os.path.getsize(dst))

if __name__ == '__main__':
    a = sys.argv[1:]
    T = tasks()
    if not a or a[0] == 'list':
        for t in T: print(t['key'], t['text'], 'done' if os.path.exists(os.path.join(OUT, t['key'] + '.png')) else '')
        sys.exit()
    if a[0] == 'ship': ship([x for x in a[1:]] or [t['key'] for t in T if os.path.exists(os.path.join(OUT, t['key'] + '.png'))]); sys.exit()
    print('只有 list / ship：图请在豆包的一个会话里按文档出（2026-12-19 起不再用 CLI 一张开一个会话，会触发风控）')
