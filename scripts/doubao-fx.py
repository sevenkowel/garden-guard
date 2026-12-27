#!/usr/bin/env python3
"""对战子弹 / 打中效果小图：清单和接入（2026-12-19）

  python3 scripts/doubao-fx.py [批次] list            # 哪些已经放进 art-inbox/2026-12-19-<批次>/
  python3 scripts/doubao-fx.py [批次] ship [名字...]   # 抠白底、裁边、缩到 256，存 public/sprites/battle/*.webp
  批次：shot（子弹，默认，docs/design/2026-12-19-子弹出图提示词.md）、mush（蘑菇打法，2026-12-19-蘑菇打法出图提示词.md）

图在豆包的同一个会话里按 docs/design/2026-12-19-子弹出图提示词.md 出（不要一张开一个会话，会触发风控）。
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BATCH = {'duo': '植物外形差异化和融合植物方案', 'rfx': '换外形子弹出图提示词', 'shot': '子弹出图提示词', 'mush': '蘑菇打法出图提示词', 'knock': '击退出图提示词', 'bolt': '闪电出图提示词', 'ltn': '闪电出图提示词', 'gl': '激光星星出图提示词', 'psn': '毒系出图提示词', 'elem': '土冰火出图提示词'}
B = sys.argv.pop(1) if len(sys.argv) > 1 and sys.argv[1] in BATCH else 'shot'
DOC = os.path.join(ROOT, 'docs/design/2026-12-19-' + BATCH[B] + '.md')
OUT = os.path.join(ROOT, 'art-inbox/2026-12-19-' + B)
SP = os.path.join(ROOT, 'public/sprites/battle')

def tasks():
    return re.findall(r'文件名 (fx_\w+)\.png', open(DOC, encoding='utf-8').read())

def ship(keys):
    sys.path.insert(0, os.path.join(ROOT, 'scripts'))
    import numpy as np
    from PIL import Image
    from art_bg_remove import bg_mask
    for k in keys:
        im = Image.open(os.path.join(OUT, k + '.png')).convert('RGBA')
        if B == 'gl' or (B == 'ltn' and k not in ('fx_ltn_cloud', 'fx_ltn_scorch')):  # 黑底发光图：不抠，裁掉四周纯黑，长边缩到 512（方图 256），游戏里叠加发光画
            rgb = im.convert('RGB'); m = rgb.convert('L').point(lambda v: 255 if v > 18 else 0); rgb = rgb.crop(m.getbbox())
            L = 256 if abs(rgb.width - rgb.height) < min(rgb.size) * 0.3 else 512; f = L / max(rgb.size)
            rgb = rgb.resize((max(8, round(rgb.width * f)), max(8, round(rgb.height * f))), Image.LANCZOS); dst = os.path.join(SP, k + '.webp'); rgb.save(dst, 'WEBP', quality=88)
            print(k, rgb.size, os.path.getsize(dst)); continue
        a = np.asarray(im.getchannel('A')); h, w = a.shape
        if min(a[2, 2], a[2, w - 3], a[h - 3, 2], a[h - 3, w - 3]) > 200:  # 白底：四边泛洪抠掉
            m = bg_mask(np.asarray(im.convert('RGB'))); arr = np.asarray(im).copy(); arr[m, 3] = 0; im = Image.fromarray(arr)
        im = im.crop(im.getbbox())
        if B == 'bolt':  # 闪电是横长条，保持比例（游戏里拉伸到两点之间），宽 512
            im = im.resize((512, max(8, round(im.height * 512 / im.width))), Image.LANCZOS); dst = os.path.join(SP, k + '.webp'); im.save(dst, 'WEBP', quality=88)
            print(k, im.size, os.path.getsize(dst)); continue
        s = max(im.size); sq = Image.new('RGBA', (s, s)); sq.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
        sq = sq.resize((256, 256), Image.LANCZOS); dst = os.path.join(SP, k + '.webp'); sq.save(dst, 'WEBP', quality=88)
        print(k, os.path.getsize(dst))

if __name__ == '__main__':
    a = sys.argv[1:]; T = tasks()
    if not a or a[0] == 'list':
        for k in T: print(k, 'done' if os.path.exists(os.path.join(OUT, k + '.png')) else '')
    elif a[0] == 'ship': ship(a[1:] or [k for k in T if os.path.exists(os.path.join(OUT, k + '.png'))])
