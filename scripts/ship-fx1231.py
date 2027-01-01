#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""每日对战的子弹、招式特效（2026-12-31 Codex 重画，一张大图四格）切进游戏

  python3 -W ignore scripts/ship-fx1231.py [名字…]     不写名字就全切（约 30 秒）；加 看 只出一张检查图，不写进游戏

原图 art-inbox/2026-12-31-fx/out/<名字>.png，四格按先后：起手（离手）→ 最满（飞）→ 炸开 → 散掉；01-01 又补了 12 样，在 art-inbox/2027-01-01-foe/out/特_<名字>.png。
出四张：<名字>_v2.webp（最满的那格，别处当单张用的）和 <名字>_f0、_f2、_f3.webp，再把名字登记进 public/js/redraw.js 的 FX4。旧图 <名字>.webp 不动，线上旧版还在用。
画布的长宽比、东西在画布里占多大，都照旧图来，所以画的代码不用改大小。
"""
import json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = f'{ROOT}/art-inbox/2026-12-31-fx/'; B = f'{ROOT}/public/sprites/battle/'
# 对齐：c 每格按自己的中心；b 底边对齐、左右按中心；k 照原图在格子里的位置（几格之间不能挪的，如一直站着的）；l 左边对齐（枪口火）；r 右边对齐（长条子弹的头）
D2 = f'{ROOT}/art-inbox/2027-01-01-foe/out/'  # 01-01 重画的 12 样：特_<名字>.png，都是 2×2
def pic(n): return f'{D2}特_{n}.png' if os.path.exists(f'{D2}特_{n}.png') else f'{D}out/{n}.png'
ALIGN = {'c': '', 'b': 'dust dirt_mound earth_spike lightning_rod ult_vines sun_beam elec_pillar fa_tornado fire_tornado cskin_water_boom sun_hit sk_earthwall mf_lamp', 'l': 'muzzle_flash mf_spray', 'r': 'ice_lance haw_needle wheat_dart cskin_laser_shot', 'k': 'nut_wings wisp slow ult_meteor icicle route_arrow'}
AL = {n if n.startswith('cskin') else 'fx_' + n: k for k, v in ALIGN.items() for n in v.split()}
FULL = {}  # 画布比旧图要宽 / 高的：名字 → (宽, 高)
try: FIX = json.load(open(D + 'cut.json'))  # 单张的例外：{名字: {"al": "c", "size": [w,h], "k": 1.1, "min": 60}}
except FileNotFoundError: FIX = {}

def grid(lay): return {'G': (2, 2), 'T': (4, 1), 'L': (1, 4)}[lay]

def cells(im, lay):  # 一块一块归格：哪块的中心在哪格就算哪格的，伸出格子的尖也不会被切断
    a = np.asarray(im).copy(); a[a[..., 3] < 14] = 0; a[(a[..., 3] < 170) & ~nd.binary_dilation(a[..., 3] > 215, iterations=4)] = 0  # 离实心的地方远的半透明 = 一层雾，去掉
    al = a[..., 3]; H, W = al.shape; c, r = grid(lay); out = []
    lab, n = nd.label(al > 0, np.ones((3, 3))); ix = np.arange(1, n + 1)
    size = nd.sum(al > 0, lab, ix); cen = nd.center_of_mass(al > 0, lab, ix); own = np.full(n + 1, -1)
    for i in range(n):
        if size[i] >= 26: own[i + 1] = min(r - 1, int(cen[i][0] * r / H)) * c + min(c - 1, int(cen[i][1] * c / W))
    big = int((size > H * W * .12).sum())
    for k in range(4):
        m = own[lab] == k; f = a.copy(); f[~m] = 0; ys, xs = np.nonzero(m)
        if not len(ys): raise SystemExit(f'第 {k + 1} 格是空的')
        box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); cx, cy = (k % c + .5) * W / c, (k // c + .5) * H / r
        out.append(dict(im=Image.fromarray(f).crop(box), box=box, off=((box[0] + box[2]) / 2 - cx, (box[1] + box[3]) / 2 - cy), bot=box[3] - (k // c) * H / r, left=box[0] - (k % c) * W / c, right=box[2] - (k % c) * W / c))
    return out, big

def ship(n, write=True):
    lay = {'n': 'G'}; P = json.load(open(D + '提示词.json')).get(n, {}).get('p', ''); lay = 'T' if '4 columns x 1 row' in P else 'L' if '1 column x 4 rows' in P else 'G'
    X = FIX.get(n, {}); lay = X.get('lay', lay); F, big = cells(Image.open(pic(n)).convert('RGBA'), lay); al = X.get('al', AL.get(n, 'c'))
    old = Image.open(f'{B}{n}.webp').convert('RGBA'); ob = Image.fromarray((np.asarray(old)[..., 3] > 20).astype(np.uint8)).getbbox(); ow, oh = old.size
    up = max(1, (480 if max(ow, oh) >= 384 else 300 if max(ow, oh) > 170 else 200) / max(ow, oh)); W, H = X.get('size') or (round(ow * up), round(oh * up)); u = W / ow if not X.get('size') else min(W / ow, H / oh)
    bw, bh = (ob[2] - ob[0]) * u, (ob[3] - ob[1]) * u; bcx, bbot = ((ob[0] + ob[2]) / 2 * u, ob[3] * u) if not X.get('size') else (W / 2, H * .98); bcy = (ob[1] + ob[3]) / 2 * u if not X.get('size') else H / 2
    m = F[1]['im']; s = min(bw / m.width, bh / m.height) * X.get('k', 1); res = []; note = []
    hold = al in 'k' or X.get('hold')
    for i, f in enumerate(F):
        a = f['im']; k = s
        lim = min((W - 2) / a.width, (H - 2) / a.height)
        if k > lim: note.append(f'第{i + 1}格缩到{lim / k:.2f}'); k = lim
        g = a.resize((max(1, round(a.width * k)), max(1, round(a.height * k))), Image.LANCZOS); cx = bcx; cy = bcy
        if al == 'k': cx = bcx + (f['off'][0] - F[1]['off'][0]) * s; cy = bcy + (f['off'][1] - F[1]['off'][1]) * s
        x = cx - g.width / 2; y = cy - g.height / 2
        if al == 'b': y = bbot - g.height - (F[1]['bot'] - f['bot']) * s * (abs(F[1]['bot'] - f['bot']) < 60)
        if al == 'l': x = bcx - m.width * s / 2 + (f['left'] - F[1]['left']) * s
        if al == 'r': x = bcx + m.width * s / 2 - g.width
        x = min(max(1, x), W - 1 - g.width); y = min(max(1, y), H - 1 - g.height)
        c = Image.new('RGBA', (W, H)); c.alpha_composite(g, (round(x), round(y))); res.append(c)
    print(f'{n} {W}×{H} 旧{ow}×{oh} 主格占宽{m.width * s / W:.2f}/旧{bw / W:.2f} 高{m.height * s / H:.2f}/旧{bh / H:.2f}', ' '.join(note), '（有大块底，要看）' if big else '')
    if write:
        for i, c in enumerate(res):  # 起手、散掉两格东西小、一闪就过，存小一号省内存
            if i in (0, 3): c = c.resize((round(W * .6), round(H * .6)), Image.LANCZOS)
            c.save(f'{B}{n}_v2.webp' if i == 1 else f'{B}{n}_f{i}.webp', quality=86, method=6)
    return old, res

def core():
    """打中的：最亮那格中间是满的、炸开那格中间一下空了，连着看像闪一下。量出来是哪几样，写进 FX4_CORE，对战里在中间补一点慢慢暗下去的余光"""
    p = f'{ROOT}/public/js/redraw.js'; t = open(p).read(); L = []
    for n in re.search(r"FX4 = new Set\('([^']*)'", t)[1].split():
        if not re.search(r'_hit|_boom|_burst|shatter|flash|firework|breaker|whirl|_slow', n) or AL.get(n, 'c') != 'c': continue
        v = []
        for q in ('_v2', '_f2'):
            a = np.asarray(Image.open(f'{B}{n}{q}.webp').convert('RGBA'))[..., 3] / 255; h, w = a.shape; y, x = np.mgrid[0:h, 0:w]; v.append(a[np.hypot(x - w / 2, y - h / 2) < min(w, h) * .13].mean())
        if v[0] > .7 and v[1] < .4: L.append(n)
    open(p, 'w').write(re.sub(r"FX4_CORE = new Set\('[^']*'", f"FX4_CORE = new Set('{' '.join(L)}'", t)); print('中间补余光', len(L), '样：', ' '.join(L))

if __name__ == '__main__':
    A = sys.argv[1:]; look = '看' in A; A = [x for x in A if x != '看'] or sorted([*json.load(open(D + '提示词.json')), *(f[2:-4] for f in os.listdir(D2) if f.startswith('特_'))]); rows = []
    for n in A:
        if not os.path.exists(pic(n)): print('还没画', n); continue
        rows.append((n, *ship(n, not look)))
    if rows and not look:
        p = f'{ROOT}/public/js/redraw.js'; t = open(p).read(); m = re.search(r"FX4 = new Set\(('([^']*)'\.split\(' '\)|\[\])\)", t); have = set((m[2] or '').split()) | {r[0] for r in rows}
        open(p, 'w').write(t[:m.start()] + f"FX4 = new Set('{' '.join(sorted(have))}'.split(' '))" + t[m.end():]); print('登记', len(have), '样'); core()
    if rows and look:
        S = 190; im = Image.new('RGB', (S * 5 + 4 * 60, S * len(rows)), (120, 165, 82)); y = 0
        for n, old, res in rows:
            for i, a in enumerate([old] + res):
                k = min(S / a.width, S / a.height); b = a.resize((max(1, round(a.width * k)), max(1, round(a.height * k))), Image.LANCZOS); im.paste(b, (i * S + (S - b.width) // 2, y + (S - b.height) // 2), b)
                if i: k2 = 56 / max(a.size); b = a.resize((max(1, round(a.width * k2)), max(1, round(a.height * k2))), Image.LANCZOS); im.paste(b, (S * 5 + (i - 1) * 60 + 2, y + S // 2 - b.height // 2), b)
            y += S
        im.save(D + '看/切.png')
