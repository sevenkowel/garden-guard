# -*- coding: utf-8 -*-
"""榜单页的图（12-26）：python3 scripts/ship-rank.py
有画好的（任务单 39，art-inbox/2026-12-26-rank/ 的 rank_podium / rank_bg / team_bg / arena_bg 和各自的 _wide .png）就用画好的，
没有就先用现成的顶着：台子从 ui/arena_stage 抠下来、加高、染成金银铜；背景是 ui/ob_bg。
台面高度写在 js/podium.js 的 SPOT，换了台子要量一遍。"""
import os
import numpy as np
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{R}/art-inbox/2026-12-26-rank'; UI = f'{R}/public/sprites/ui'; OUT = f'{R}/public/sprites/rank'
os.makedirs(OUT, exist_ok=True)
Z = 2  # 放大几倍再剪，边才光滑


def tint(im, rgb, k):
    a = np.asarray(im).astype(float); l = a[..., :3].mean(-1, keepdims=True) / 178; c = np.array(rgb, float)
    t = np.where(l < 1, c * l, c + (255 - c) * (l - 1) * 2.2); a[..., :3] = a[..., :3] * (1 - k) + t * k; return Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA')


def podium():
    s = Image.open(f'{UI}/arena_stage.webp').convert('RGB').crop((100, 170, 880, 540)).resize((1500, 711), Image.LANCZOS)
    # 左边台子上靠着一把尺子：用旁边干净的木纹盖掉
    s.paste(s.crop((215, 384, 311, 524)).transpose(Image.FLIP_LEFT_RIGHT), (104, 384)); s.paste(s.crop((86, 374, 106, 410)).resize((20, 143), Image.LANCZOS), (86, 374))
    # 每级：轮廓、盖子到哪、正面拉到多高、染什么色
    P = [([(84, 346), (206, 312), (480, 318), (480, 520), (100, 517), (96, 374), (85, 368)], 380, 320, (222, 233, 244), .86),
         ([(953, 398), (992, 362), (1318, 370), (1379, 406), (1377, 436), (1368, 441), (1366, 552), (1350, 557), (955, 539)], 440, 236, (222, 146, 94), .62),
         ([(470, 290), (552, 265), (992, 273), (998, 300), (991, 312), (991, 370), (955, 402), (953, 541), (482, 524), (478, 327), (470, 320)], 332, 450, (255, 204, 70), .62)]
    W, H = 1294, 520; out = Image.new('RGBA', (W, H))
    for pts, cut, face, rgb, k in P:
        m = Image.new('L', (1500 * Z, 711 * Z)); ImageDraw.Draw(m).polygon([(x * Z, y * Z) for x, y in pts], fill=255); t = s.convert('RGBA'); t.putalpha(m.resize(s.size, Image.LANCZOS))
        x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts); y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts); t = tint(t, rgb, k)
        lid = t.crop((x0, y0, x1, cut)); f = t.crop((x0, cut, x1, y1)).resize((x1 - x0, face), Image.LANCZOS); y = H - face
        out.alpha_composite(f, (x0 - 84, y)); out.alpha_composite(lid, (x0 - 84, y - lid.height)); print(round((y - lid.height + 24) / H * 100, 1), '台面高度 %')
    return out


def save(im, n, w): im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS) if im.width > w else im; im.save(f'{OUT}/{n}.webp', quality=88, method=6); print(n, im.size, os.path.getsize(f'{OUT}/{n}.webp') // 1024, 'KB')


def mine(n): f = f'{SRC}/{n}.png'; return Image.open(f) if os.path.exists(f) else None


new = mine('rank_podium')
if new:  # 画好的台子：从四边往里抠白底，只留最大一块，边缩一点去白边，再裁
    from scipy import ndimage as nd
    new = new.convert('RGB'); a = np.asarray(new).astype(int); l, _ = nd.label(a.min(-1) > 236); edge = (set(l[0]) | set(l[-1]) | set(l[:, 0]) | set(l[:, -1])) - {0}
    o, _ = nd.label(~np.isin(l, list(edge))); k = np.bincount(o.ravel()); k[0] = 0; o = nd.binary_fill_holes(o == k.argmax()); o = nd.binary_erosion(o, iterations=2)
    al = Image.fromarray((nd.gaussian_filter(o.astype(float), .8) * 255).astype('uint8')); new.putalpha(al); new = new.crop(al.point(lambda v: 255 if v > 40 else 0).getbbox())
save(new or podium(), 'podium', 1100)
for n, old in (('bg', f'{UI}/ob_bg.webp'), ('bg_wide', f'{R}/public/sprites/base/bg_landscape.webp')): save((mine(f'rank_{n}') or Image.open(old)).convert('RGB'), n, 1600 if 'wide' in n else 860)
for n in ('team', 'team_wide', 'arena', 'arena_wide'):  # 全家宝箱、知识擂台的背景：到了再切，切完把 cls/pages.js 的 TEAM_BG 改成 'team'、study.js 的 ARENA_BG 改成 'arena'
    im = mine(n.replace('_wide', '') + '_bg' + ('_wide' if 'wide' in n else ''))
    if im: save(im.convert('RGB'), n, 1600 if 'wide' in n else 860)
