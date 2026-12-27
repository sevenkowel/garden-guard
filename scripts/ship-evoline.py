#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""万象进化主角的零件（12-27，九条线一起约 90 秒）：python3 -W ignore scripts/ship-evoline.py [哪条线]
从 art-inbox/2026-12-27-evoA/<线>_<阶段>.png 切零件，拼成一张小图 sprites/evo/rig_<线><阶段>.webp，位置和关节写进 public/js/evo/rig-parts.js（别手改）。
还从 <线>_base.png 切四张站着的整图 evo/<线><阶段>.webp，图鉴、翻牌用。
关节自动认，在 evoline_auto.py；换了图先跑 python3 scripts/evo-heads.py（约 20 秒，照标准像量头和裙甲多大）"""
import json, os, sys
from collections import deque
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from evoline_auto import auto, spin, SPIN, HUE, L as AUTO; from evo_dye import DYE, paint
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; SRC = R + 'art-inbox/2026-12-27-evoA/'; OUT = R + 'public/sprites/evo/'; src = lambda line, n: f"{R + 'art-inbox/2026-12-27-evoA2/' if line == 'seed' else SRC}{line}_{n}.png"
# 每个阶段：y 两条横线，x 三排各自的竖线；fig 是整体放大多少；parts：名字 → (第几排, 第几个, k, 关节 a, 关节 b, 别的点…)
LINE = {}
FAT = {'thigh': 1.04, 'shin': 1.04, 'uarm': 1.04, 'farm': 1.04}  # 四肢照零件图拼起来偏瘦：放粗一点，关节往里收一点（INSET），两节叠着，圆球不露出来
INSET = {'thigh': .13, 'shin': .1, 'uarm': .13, 'farm': .08}
ANKLE = {1: (.31, .73), 2: (.35, .765), 3: (.345, .765), 4: (.34, .74)}  # 小腿那件在脚踝的金箍这里分成小腿和脚两件，脚才能自己放平、踮起来
def stand(line, n):  # 标准像里从左数第几个人：按连着的整块抠，不按固定的列（每张图人站的位置不一样）
    import numpy as np; from scipy import ndimage as nd
    im = Image.open(f'{SRC}{line}_base.png').convert('RGBA'); a = np.asarray(im).copy(); lab, k = nd.label(nd.binary_dilation(a[..., 3] > 40, iterations=2)); ob = nd.find_objects(lab); s = nd.sum(a[..., 3] > 40, lab, range(1, k + 1)); i = sorted(np.argsort(-s)[:4], key=lambda i: ob[i][1].start)[n - 1]
    m = nd.binary_dilation(lab == i + 1, iterations=3) & ((lab == 0) | (lab == i + 1)); a[~m] = 0; return Image.fromarray(a[ob[i]])
def big(im):  # 只留最大的一块（旁边的碎点、别的零件伸过来的角不要），光晕跟着留
    s = 4; a = im.getchannel('A').resize((max(1, im.width // s), max(1, im.height // s)), Image.BOX).point(lambda v: 255 if v > 24 else 0); w, h = a.size; px = a.load(); seen = {}; best = []
    for y in range(h):
        for x in range(w):
            if px[x, y] and (x, y) not in seen:
                q = deque([(x, y)]); seen[(x, y)] = 1; l = []
                while q:
                    c = q.popleft(); l.append(c)
                    for d in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
                        n = (c[0] + d[0], c[1] + d[1])
                        if 0 <= n[0] < w and 0 <= n[1] < h and px[n] and n not in seen: seen[n] = 1; q.append(n)
                if len(l) > len(best): best = l
    m = Image.new('L', (w, h)); mp = m.load()
    for c in best: mp[c] = 255
    from PIL import ImageFilter, ImageChops
    m = m.filter(ImageFilter.MaxFilter(3)).resize(im.size, Image.BILINEAR); im.putalpha(ImageChops.multiply(im.getchannel('A'), m)); return im
def cut(im, m, k, pts, off=None):  # 自动认的那几条线：按遮罩抠出来，关节换成小图里的坐标
    from PIL import ImageChops; p = Image.new('RGBA', im.size); p.paste(im, (0, 0)); p.putalpha(ImageChops.multiply(im.getchannel('A'), Image.fromarray((m * 255).astype('uint8')))); bb = p.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox(); p = p.crop(bb)
    return p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS), [[round((x - bb[0]) * k, 1), round((y - bb[1]) * k, 1)] for x, y in pts[:2 if off else None]] + ([list(off)] if off else [])
def look(line, n, im, A):  # 看关节认得准不准：out/rig/pts_<线><阶段>.jpg，红绿蓝黄是第 1～4 个点
    o = Image.new('RGB', im.size, '#6a8f5a'); o.paste(im, (0, 0), im); d = ImageDraw.Draw(o)
    for m, k, pts, off in A.values():
        for (x, y), c in zip(pts[:2 if off else None], ('red', 'lime', 'blue', 'yellow')): d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=c, outline='white', width=2)
    os.makedirs(R + 'scripts/mini-test/out/rig', exist_ok=True); o.resize((700, 700)).save(f'{R}scripts/mini-test/out/rig/pts_{line}{n}.jpg')
def skin(im, boxes=None):  # 脸和手的肤色在哪（0～1）：暖色、不太艳、够亮，再把中间的小缝填上；boxes 只在这几块里找（零件图里只有头和拳头有皮肤）
    import numpy as np; from scipy import ndimage as nd
    h, s, v = [np.asarray(q).astype(float) for q in im.convert('RGB').convert('HSV').split()]; h = h * 360 / 255; a = np.asarray(im.getchannel('A')); core = (a > 60) & (h > 6) & (h < 36) & (s > 48) & (s < 165) & (v > 150)
    lab, n = nd.label(nd.binary_opening(core, iterations=1)); z = nd.sum(core, lab, range(1, n + 1)); core = np.isin(lab, [i + 1 for i in range(n) if z[i] > 60]); m = nd.binary_closing(core, iterations=3) | core; m = nd.binary_dilation(m) & (h > 2) & (h < 42); m |= nd.binary_erosion(nd.binary_fill_holes(nd.binary_dilation(m, iterations=3)), iterations=3); r = np.zeros(m.shape, bool)  # 嘴、眼睛围在脸里面，也留原色
    for x, y, w, q in boxes or [(0, 0, im.width, im.height)]: r[y:y + q, x:x + w] = True
    m &= r; near = nd.binary_dilation(m, iterations=7)
    for x, y, w, q in (boxes or [])[:3]:  # 张开的嘴：脸右下角、挨着皮肤的红色
        z = np.zeros(m.shape, bool); z[y + round(q * .6):y + q, x + round(w * .64):x + w] = True; m |= z & near & ((h < 16) | (h > 335)) & (s > 60) & (a > 60)
    return nd.gaussian_filter(m.astype(float), .7)
def recolor(im, line, t, parts=None, sk=None):  # 变异的样子：豆豆、坚果、火焰、刀剑、家人按材料分开配色（evo_dye.py），别的线还是转色相
    return paint(im, f'{line}4{t}', skin(im, sk), parts) if f'{line}4{t}' in DYE else dye(im, HUE[line]['ab'.index(t)], sk)
def dye(im, deg, boxes=None):  # 换色：只转色相，黑线、白光、灰的不动，脸和手的肤色也不动
    import numpy as np; r, g, b, a = im.split(); h, s, v = Image.merge('RGB', (r, g, b)).convert('HSV').split(); h = Image.fromarray(((np.asarray(h).astype(int) + round(deg * 256 / 360)) % 256).astype('uint8')); o = np.asarray(Image.merge('HSV', (h, s, v)).convert('RGB')).astype(float); k = skin(im, boxes)[..., None]
    o = Image.fromarray((o * (1 - k) + np.asarray(im.convert('RGB')) * k).astype('uint8')); o.putalpha(a); return o
    import numpy as np; r, g, b, a = im.split(); h, s, v = Image.merge('RGB', (r, g, b)).convert('HSV').split(); h = Image.fromarray(((np.asarray(h).astype(int) + round(deg * 256 / 360)) % 256).astype('uint8')); o = Image.merge('HSV', (h, s, v)).convert('RGB'); o.putalpha(a); return o
def run(line):
    data = {}
    for n in (1, 2, 3, 4):
        if not os.path.exists(src(line, n)): n == 1 and print('缺', line, n); continue
        im = Image.open(src(line, n)).convert('RGBA'); im = spin(im, SPIN[f'{line}{n}']) if f'{line}{n}' in SPIN else im; u = im.width / 1000; got = {}
        if line in LINE:
            S = LINE[line][n]; ys = (0, *S['y'], im.height)
            for name, (r, c, k, *pts) in S['parts'].items():
                xs = (0, *S['x'][r], im.width); x0, y0 = xs[c], ys[r]; p = im.crop((x0, y0, xs[c + 1], ys[r + 1])); p = p if name == 'wing' else big(p); bb = p.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox(); p = p.crop(bb); z = k * S['fig'] * FAT.get(name, 1)
                got[name] = (p.resize((max(1, round(p.width * z)), max(1, round(p.height * z))), Image.LANCZOS), [[round((x * u - x0 - bb[0]) * z, 1), round((y * u - y0 - bb[1]) * z, 1)] for x, y in pts])
        else:
            A = auto(line, n, im); look(line, n, im, A); got = {q: cut(im, m, k * FAT.get(q, 1), p, off) for q, (m, k, p, off) in A.items()}; sl = AUTO[line].get('slim', 1)
            for q in ('uarm', 'farm', 'thigh', 'shin'): p, pts = got[q]; got[q] = (p.resize((max(1, round(p.width * sl)), p.height), Image.LANCZOS), [[round(x * sl, 1), y] for x, y in pts])
        for name, q in INSET.items():
            a, b = got[name][1][:2]; got[name][1][:2] = [[round(a[i] + (b[i] - a[i]) * q, 1) for i in (0, 1)], [round(b[i] - (b[i] - a[i]) * (q if name != 'farm' else .02), 1) for i in (0, 1)]]
        p, pts = got.pop('shin'); X, Y = p.width * ANKLE[n][0], p.height * ANKLE[n][1]; up = round(p.height * .11)
        got['calf'] = (p.crop((0, 0, p.width, round(Y) + 3)), [pts[0], [round(X, 1), round(Y, 1)]]); got['foot'] = (p.crop((0, round(Y) - up, p.width, p.height)), [[round(X, 1), up], [p.width - 4, p.height - round(Y) + up]])
        W = 760; x = y = h = 0; at = {}
        for name in sorted(got, key=lambda q: -got[q][0].height):
            p = got[name][0]
            if x + p.width > W: x = 0; y += h + 4; h = 0
            at[name] = (x, y); x += p.width + 4; h = max(h, p.height)
        sheet = Image.new('RGBA', (W, y + h))
        for name, (x, y) in at.items(): sheet.alpha_composite(got[name][0], (x, y))
        sheet.save(f'{OUT}rig_{line}{n}.webp', quality=88, method=6); sk = [(*at[q], *got[q][0].size) for q in ('head', 'head2', 'head3', 'fist')]; [recolor(sheet, line, t, {q: (*at[q], *got[q][0].size) for q in got}, sk).save(f'{OUT}rig_{line}4{t}.webp', quality=86, method=6) for t in 'ab' if n == 4]; data[f'{line}{n}'] = {q: [*at[q], *got[q][0].size, *[v for p in got[q][1] for v in p]] for q in got}
        if line == 'seed': print('小芽的站姿整图另跑 rig-still.mjs'); continue
        b = stand(line, n); b = b.crop(b.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()); s = min((430 if n > 1 else 390) / b.height, 505 / b.width); b = b.resize((round(b.width * s), round(b.height * s)), Image.LANCZOS)
        q = Image.new('RGBA', (512, 512)); q.alpha_composite(b, ((512 - b.width) // 2, 435 - b.height)); q.save(f'{OUT}{line}{n}.webp', quality=88, method=6); [recolor(q, line, t).save(f'{OUT}{line}4{t}.webp', quality=86, method=6) for t in 'ab' if n == 4]; print(line, n, sheet.size, os.path.getsize(f'{OUT}rig_{line}{n}.webp') // 1024, 'KB', os.path.getsize(f'{OUT}{line}{n}.webp') // 1024, 'KB')
    return data
if __name__ == '__main__':  # 几条线分头切，关节表最后一次写（别同时开几个这个脚本，会互相覆盖）
    from multiprocessing import Pool; todo = sys.argv[1:] or [*LINE, *AUTO]
    with Pool(min(5, len(todo))) as q: new = q.map(run, todo)
    f = R + 'public/js/evo/rig-parts.js'; old = json.loads(open(f, encoding='utf8').read().split('RIG = ')[1].rstrip().rstrip(';')) if os.path.exists(f) else {}
    for d in new: old.update(d)
    open(f, 'w', encoding='utf8').write('// 自动生成（scripts/ship-evoline.py），别手改。每件：在小图里的 x y 宽 高，再接着是关节点（一对一对，离这件左上角多远）\nexport const RIG = ' + json.dumps(old, separators=(',', ':')) + ';\n')
