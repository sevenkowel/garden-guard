#!/usr/bin/env python3
"""12-20 第 3 版招式 / 大招 / 觉醒 / 宝箱的图：art-inbox/2026-12-20-moves/*.png → public/sprites/battle/*.webp

  python3 scripts/ship-moves.py              # 全部（已做过的也重做）
  python3 scripts/ship-moves.py fx_icicle    # 指定几张

抠白底（doubao-ship.py 的 to_rgba / despeckle / trim）→ 按形状缩放：细长的（矛、签子、麦芒）宽 ≤ 384，
扁的法阵 / 光阵宽 ≤ 512，大陨石 / 暴风雪 ≤ 384，其余 ≤ 256。拼一张预览 art-inbox/2026-12-20-moves/_ship_preview.png
"""
import importlib.util, os, sys, glob
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('ds', os.path.join(ROOT, 'scripts/doubao-ship.py')); ds = importlib.util.module_from_spec(spec)
sys.argv, argv = sys.argv[:1], sys.argv[1:]; spec.loader.exec_module(ds)
INBOX = os.path.join(ROOT, 'art-inbox/2026-12-20-moves'); OUT = os.path.join(ROOT, 'public/sprites/battle')
names = argv or sorted(os.path.basename(f)[:-4] for f in glob.glob(os.path.join(INBOX, '*.png')) if not os.path.basename(f).startswith('_'))
done = []
for n in names:
    im = ds.trim(ds.despeckle(ds.to_rgba(os.path.join(INBOX, n + '.png'))))
    r = im.width / im.height
    if n in ('fx_ult_holy_seal', 'fx_aw_rune'): mw, mh = 512, 256
    elif r > 2.2: mw, mh = 384, 128
    elif n in ('fx_ult_meteor', 'fx_blizzard', 'fx_ult_vines'): mw, mh = 384, 384
    elif n == 'fx_elec_pillar': mw, mh = 128, 384
    else: mw, mh = 256, 256
    im = ds.fit(im, mw, mh)
    dst = os.path.join(OUT, n + '.webp'); im.save(dst, 'WEBP', quality=86, method=6); done.append((n, im))
    print(n, im.size, os.path.getsize(dst))
if done:
    W = 200; sheet = Image.new('RGBA', (W * 5, W * ((len(done) + 4) // 5)), (60, 120, 60, 255))
    for i, (n, im) in enumerate(done):
        t = im.copy(); t.thumbnail((W - 10, W - 10)); sheet.alpha_composite(t, ((i % 5) * W + 5, (i // 5) * W + 5))
    sheet.save(os.path.join(INBOX, '_ship_preview.png'))
