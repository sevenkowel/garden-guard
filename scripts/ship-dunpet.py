# 雾海传说的宠物（12-31）：把 Codex 画的零件切出来 → public/sprites/dun/pet_fox.webp + public/js/dun/pet-parts.js（位置表，别手改）
#   python3 -W ignore scripts/ship-dunpet.py [fox|npc|basket|icon…]（不写就全部，约 10 秒）；原图在 art-inbox/2026-12-31-pet/、2026-12-31-petgame/
#   小狐狸原来偏灰，在镇上灰扑扑的：lift 只把暖色的毛提亮、提鲜艳一点，样子一笔没改；围巾、铃铛、鼻子、眼睛不动。RAW=1 切没提过的那份（比较用）
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H); A = f'{R}/art-inbox/2026-12-31-pet/out'; B = f'{R}/art-inbox/2026-12-31-petgame/out'; OUT = f'{R}/public/sprites/dun'; Q = 0.48; RAW = os.environ.get('RAW')
def lift(im):   # 毛亮一档、暖一点点；还是那只灰棕色的小狐狸，别调成橘狐（12-31 试过，样子就变了）
    a = np.array(im.convert('RGBA')).astype(np.float32); c = a[..., :3]; L = c @ np.float32([0.3, 0.59, 0.11]); s = (c.max(-1) - c.min(-1)) / np.maximum(c.max(-1), 1)
    fur = np.clip((c[..., 0] - c[..., 2] + 10) / 14, 0, 1) * np.clip((0.56 - s) / 0.1, 0, 1) * np.clip((L - 38) / 40, 0, 1); fur = nd.gaussian_filter(fur, 1.5)[..., None]   # 青围巾、铃铛、眼睛、描边不动
    L = L[..., None]; o = L + (c - L) * 1.38 + np.float32([9, 2, -7]) * np.clip((225 - L) / 90, 0, 1); o = 255 * (np.clip(o, 0, 255) / 255) ** 0.8; a[..., :3] = c + (o - c) * fur
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
def blobs(n, rows, d=A, up=True):   # 一块一块认出来，先裁小再提亮，快很多
    a = np.array(Image.open(f'{d}/{n}.png').convert('RGBA')); m = nd.binary_dilation(a[..., 3] > 30, iterations=3); lab, k = nd.label(m); L = []; big = np.bincount(lab.ravel())
    for i, s in enumerate(nd.find_objects(lab)):
        if big[i + 1] < 1200: continue
        q = a[s].copy(); q[lab[s] != i + 1] = 0; y, x = s; im = Image.fromarray(q); L.append((x.start, y.start, x.stop, y.stop, lift(im) if up and not RAW else im))
    L.sort(key=lambda b: (min(range(len(rows)), key=lambda r: abs(rows[r] - (b[1] + b[3]) / 2)), b[0])); return [(b[4], b[0], b[1]) for b in L]
def feather(im, y0, y1):  # 腿根慢慢变透明，叠在身子上看不出接缝
    a = np.array(im).astype(float); r = np.arange(a.shape[0])[:, None]; a[..., 3] *= np.clip((r - y0) / (y1 - y0), 0, 1); return Image.fromarray(a.astype('uint8'))
parts = {}
def add(n, im, ox, oy, px, py, s=1): parts[n] = (im, px - ox, py - oy, s)  # px py：转动的中心（原图上的位置）；s：画的时候再放大几倍
def fox():
    global parts; parts = {}
    t, tail, scarf, fl, hl, st = blobs('A1', [340, 810])
    add('body', *t, 307, 596)                       # 身子：地面中点当原点
    add('tail', *tail, 876, 500, 0.9)
    def mask(im, poly, keep=True):
        m = Image.new('L', (im.width * 4, im.height * 4), 0 if keep else 255); ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in poly], fill=255 if keep else 0); a = np.array(im); a[..., 3] = (a[..., 3].astype(float) * np.array(m.resize(im.size, Image.LANCZOS)) / 255).astype('uint8'); return Image.fromarray(a)
    add('scarf', *scarf, 1290, 300, 0.8)
    F9 = [(1190, 258), (1203, 262), (1212, 274), (1240, 286), (1290, 297), (1340, 308), (1380, 322), (1404, 322), (1416, 304), (1440, 300), (1440, 430), (1190, 430)]
    add('band', mask(scarf[0], [(x - scarf[1], y - scarf[2]) for x, y in F9]), scarf[1], scarf[2], 1290, 300, 0.8)  # 围巾前面那一段，盖在脖子前面
    def legs(n, b, jx, jy, top, an, dark):            # 腿切成两块：上面一截会弯，脚掌单独转
        im = b[0]
        if dark < 1: a = np.array(im).astype(float); a[..., :3] *= dark; im = Image.fromarray(a.astype('uint8'))
        if top: im = feather(im, 4, top)
        w, h = im.size; c = an - b[2]; add(n, im.crop((0, 0, w, c + 3)), b[1], b[2], jx, jy)
        p = im.crop((0, c - 26, w, h)); a = np.array(p).astype(float); r = np.arange(p.height)[:, None]; a[..., 3] *= np.clip(r / 16, 0, 1); add(n + 'p', Image.fromarray(a.astype('uint8')), b[1], an - 26, jx - (8 if n[0] == 'f' else 30), an)
    def hind(n, dark, soft):                          # 后腿三块：大腿（整块转）、小腿、脚掌
        im, ox, oy = hl
        if dark < 1: a = np.array(im).astype(float); a[..., :3] *= dark; im = Image.fromarray(a.astype('uint8'))
        q = lambda l: [(x - ox, y - oy) for x, y in l]
        lo = mask(im, q([(660, 838), (700, 838), (752, 858), (775, 862), (775, 903), (660, 903)])); add(n + 'l', lo.crop((0, 838 - oy, 105, 904 - oy)), ox, 838, 712, 848)
        p = im.crop((0, 874 - oy, im.width, im.height)); a = np.array(p).astype(float); a[..., 3] *= np.clip(np.arange(p.height)[:, None] / 14, 0, 1); add(n + 'p', Image.fromarray(a.astype('uint8')), ox, 874, 720, 899)
        th = mask(im, q([(600, 600), (950, 600), (950, 870), (770, 870), (752, 860), (722, 852), (704, 846), (690, 838), (600, 838)])); th = feather(th, 4, 100) if soft else th; add(n, th.crop((0, 0, im.width, 872 - oy)), ox, oy, 750, 745)
    legs('f', fl, 297, 710, 92, 899, 1); legs('f2', fl, 297, 710, 0, 899, 0.68); hind('h', 1, 1); hind('h2', 0.68, 0)
    add('knot', *st, 1375, 795, 0.72)
    for n, h in zip(['side', 'blink', 'bark', 'look', 'smile', 'yawn'], blobs('A2', [256, 768])): add(n, h[0], 0, 0, 196 if n in ('side', 'blink', 'bark') else 200, 318)
    sb, sl, _ = blobs('A3', [500])
    add('sit', *sb, 385, 638, 1.06); add('sleep', *sl, 965, 652, 1.12)
    hb, _, d1, d2, d3, _ = blobs('A5', [500])
    add('heart', *hb, 275, 360, 0.55); add('dirt', *d1, 1307, 382, 0.42); add('peb', *d2, 1432, 282, 0.42)
    l1, l2, l3 = blobs('A6', [500])
    add('lie1', *l1, 503, 598, 1.36); add('lie2', *l2, 1083, 598, 1.36); add('lie3', *l3, 1728, 604, 1.36)
    W = 1024; x = y = rh = 0; T = {}; pos = []
    for n, (im, px, py, s) in sorted(parts.items(), key=lambda t: -t[1][0].height):
        q = Q * s; w, h = max(1, round(im.width * q)), max(1, round(im.height * q))
        if x + w + 4 > W: x = 0; y += rh + 4; rh = 0
        pos.append((im.resize((w, h), Image.LANCZOS), x + 2, y + 2)); T[n] = [x + 2, y + 2, w, h, round(px * q, 1), round(py * q, 1)]; x += w + 4; rh = max(rh, h)
    at = Image.new('RGBA', (W, y + rh + 4)); [at.paste(i, (a, b)) for i, a, b in pos]; save(at, 'pet_fox' + ('_raw' if RAW else ''))
    if not RAW: open(f'{R}/public/js/dun/pet-parts.js', 'w').write('// scripts/ship-dunpet.py 出的，别手改：小狐狸的零件 [图上 x, y, 宽, 高, 转动中心 x, y]\nexport const Q = %s; export const P = %s;\n' % (Q, json.dumps(T)))
def save(im, n): p = f'{OUT}/{n}.webp'; im.save(p, quality=90, method=6); print(n, im.size, os.path.getsize(p) // 1024, 'KB')
def row(n, src, k, hh, rows, foot):   # 几个样子排成一行，一格一样宽；foot 每格脚底正中在哪儿（原图 x），不写就按底边那一截的正中
    L = blobs(src, rows, B, False)[:k]; cells = []
    for i, (im, ox, oy) in enumerate(L):
        a = np.array(im)[..., 3]; q = a[int(im.height * 0.94):] > 60; xs = np.where(q.any(0))[0]; cells.append((im, foot[i] - ox if foot else (xs[0] + xs[-1]) / 2))
    z = hh / max(im.height for im, _ in cells); half = max(max(f, im.width - f) for im, f in cells) * z + 3; W = int(half * 2 + 1) // 2 * 2; o = Image.new('RGBA', (W * k, hh + 4)); b0 = max(b[2] + b[0].height for b in L)
    for i, (im, f) in enumerate(cells): t = im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS); o.paste(t, (round(W * i + W / 2 - f * z), round(hh + 2 - (b0 - L[i][2]) * z)))
    save(o, n)
def npc(): row('npc_granny', 'N2', 2, 540, [500], None)
def basket(): row('pet_basket', 'B1', 3, 230, [500], None)
def icon():  # 设置里那一行的小图标：正脸
    im = blobs('A2', [256, 768])[3][0]; s = 88 / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); o = Image.new('RGBA', (92, 92)); o.paste(im, ((92 - im.width) // 2, (92 - im.height) // 2)); save(o, 'pet_icon')
if __name__ == '__main__':
    for k in sys.argv[1:] or ['fox', 'npc', 'basket', 'icon']: globals()[k]()
