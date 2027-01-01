#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""格斗家几招里整张画的姿势（12-30 重画，代替零件拼的）：python3 -W ignore scripts/ship-fistpose.py [看]
原图 art-inbox/2026-12-30-fistpose/<名字>.png（透明底，一张一个姿势），切成三张大图 public/sprites/dun/pose_<king|flash|crad>.webp，位置写进 public/js/dun/pose-art.js（别手改）
每个姿势记着：s 放大几倍才和标准像一样大（头、腿对着量）；a 对齐点（踩地的脚，或腾空时的胯）；g 拳头在哪、小臂朝哪（拳套照着套上去）；t 踢人的那只脚底；f 两只脚腕（着火时用）；h 抱东西的圈心；arm 挡在怪前面的那条胳膊（多边形）
12-31 加了抱成团滚的一张 pose_ball（原图 art-inbox/2026-12-31-fist/out/，一张图里几格，box 写切哪一块）；原图不在手边的那几张大图不重切，位置照旧文件留着
加「看」只排一张对比图 /tmp/fr/pose.png：旁边站着标准像，看大小、拳套位置"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = ROOT + '/art-inbox/2026-12-30-fistpose/'; K = 452 / 1506
exec(open(ROOT + '/scripts/fistpose-data.py').read())
def cut(im, k):  # 先乘上透明度再缩，边上不会有白边、黑边
    a = np.asarray(im.convert('RGBA')).astype(np.float32); al = a[..., 3:] / 255; al = np.clip((al - .03) / .94, 0, 1); p = np.dstack([a[..., :3] * al, al * 255]); w, h = round(im.width * k), round(im.height * k)
    q = np.dstack([np.asarray(Image.fromarray(p[..., i]).resize((w, h), Image.LANCZOS)) for i in range(4)]); A = np.clip(q[..., 3:], 0, 255); c = np.where(A > 1, q[..., :3] / np.maximum(A / 255, .004), 0); return Image.fromarray(np.dstack([c, A]).clip(0, 255).astype(np.uint8))
NEW = ROOT + '/art-inbox/2026-12-31-fist/out/'; OLD = json.loads(open(ROOT + '/public/js/dun/pose-art.js').read().split('POSE = ', 1)[1].rsplit(';', 1)[0]); J = {}; look = []
def path(n, q): return (f"{ROOT}/art-inbox/{q['dir']}/out/" if 'dir' in q else NEW) + q['src'] + '.png' if 'box' in q else SRC + q.get('src', n) + '.png'
for sh, names in SHEET.items():
    if not all(os.path.exists(path(n, P[n])) for n in names if n in P): J.update({n: v for n, v in OLD.items() if v['s'] == sh}); print('原图不在，照旧', sh); continue
    cells = []
    for n in names:
        if n not in P: continue
        q = P[n]; im = Image.open(path(n, q)).convert('RGBA')
        if 'box' in q: x0, y0, x1, y1 = q['box']; im = im.crop(q['box']); mv = lambda p: (p[0] - x0, p[1] - y0, *p[2:]); q = {**q, **{e: mv(q[e]) for e in ('a', 't') if e in q}, **{e: [mv(p) for p in q[e]] for e in ('g', 'f') if e in q}}
        k = q['s'] * K; ims = [im]
        if q.get('arm'):
            m = Image.new('L', im.size, 0); d = ImageDraw.Draw(m)
            for pl in q['arm']: d.polygon(pl, fill=255)
            z = np.asarray(im).copy(); z[..., 3] = np.minimum(z[..., 3], np.asarray(m)); ims.append(Image.fromarray(z))
        r = []
        for x in ims:
            c = cut(x, k); b = c.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox(); b = (max(0, b[0] - 1), max(0, b[1] - 1), min(c.width, b[2] + 1), min(c.height, b[3] + 1)); r.append((c.crop(b), b))
        cells.append((n, r, k, q))
    if sh == 'ball':
        def low(c, b, k, q):  # 转 -60～60 度（15 度一档）时，身子最低点离球心几个像素：画的时候让它一直贴着地
            z = np.asarray(c).astype(int); m = (z[..., 3] > 120) & ~((z[..., 0] > 150) & (z[..., 1] < 66) & (z[..., 2] < 72)); ys, xs = np.nonzero(m); X = xs + b[0] - q['a'][0] * k; Y = ys + b[1] - q['a'][1] * k
            return [round(float(np.percentile(X * np.sin(np.radians(d)) + Y * np.cos(np.radians(d)), 99.7)), 1) for d in range(-60, 61, 15)]
        cells = [(n, r, k, {**q, 'z': [q['an'], *low(*r[0], k, q)]} if 'an' in q else q) for n, r, k, q in cells]
    x = y = hh = 0; W = 2040; at = []
    for n, r, k, q in sorted(cells, key=lambda c: -c[1][0][0].height):
        for j, (c, b) in enumerate(r):
            if x + c.width > W: x = 0; y += hh + 2; hh = 0
            at.append((n, j, c, b, k, q, x, y)); x += c.width + 2; hh = max(hh, c.height)
    if not at: continue
    S = Image.new('RGBA', (max(a[6] + a[2].width for a in at), y + hh))
    for n, j, c, b, k, q, x, y in at:
        S.paste(c, (x, y)); ax, ay = q['a']; R = lambda p: [round((p[0] - ax) * k, 1), round((p[1] - ay) * k, 1)] + list(p[2:])
        box = [x, y, c.width, c.height, round(ax * k - b[0], 1), round(ay * k - b[1], 1)]
        if j: J[n]['arm'] = box
        else: J[n] = {'s': sh, 'r': box, 'g': [R(p) for p in q.get('g', [])], 't': R(q['t']) if 't' in q else None, 'f': [R(p) for p in q.get('f', [])], **({'h': R(q['h'])} if 'h' in q else {}), **({'z': q['z']} if 'z' in q else {})}
    o = ROOT + f'/public/sprites/dun/pose_{sh}.webp'
    if len(sys.argv) < 2: S.save(o, quality=90, method=6, alpha_quality=95); print(sh, S.size, os.path.getsize(o) // 1024, 'KB')
    look += [(n, S.crop((x, y, x + c.width, y + c.height)), J[n]) for n, j, c, b, k, q, x, y in at if not j]
if len(sys.argv) < 2: open(ROOT + '/public/js/dun/pose-art.js', 'w').write('// scripts/ship-fistpose.py 写的，别手改：一个姿势 = { s 哪张大图, r [x, y, 宽, 高, 对齐点 x, y], g 拳套 [x, y, 朝哪], t 踢人的脚底, f 两只脚腕, h 抱东西的圈心, arm 盖在怪前面的胳膊 }，都是图上的像素，从对齐点量起\nexport const POSE = ' + json.dumps(J, separators=(',', ':')) + ';\n')
if len(sys.argv) > 1:
    from PIL import Image as I
    fist = I.open(ROOT + '/public/sprites/dun/fist.webp').convert('RGBA').crop((0, 335, 112, 394)); u = 452 / HU; only = sys.argv[2:]; L = [l for l in look if not only or l[0] in only]
    cw, ch, n = 600, 480, 4; o = I.new('RGBA', (cw * n, ch * -(-len(L) // n)), (110, 130, 120, 255)); d = ImageDraw.Draw(o)
    for i, (nm, c, q) in enumerate(L):
        T = I.new('RGBA', (1200, 1200), (110, 130, 120, 255)); e = ImageDraw.Draw(T); gx, gy = 600, 700; T.alpha_composite(c, (round(gx - q['r'][4]), round(gy - q['r'][5])))
        for a, b, an in q['g']:
            g = fist if abs(an) <= 90 else fist.transpose(I.FLIP_TOP_BOTTOM); g = g.resize((round(112 * u), round(59 * u)), I.LANCZOS); big = I.new('RGBA', (300, 300)); big.paste(g, (round(150 - 100.8 * u), round(150 - 29.2 * u))); T.alpha_composite(big.rotate(-an, I.BICUBIC), (round(gx + a - 150), round(gy + b - 150)))
        for p, col in [(q['t'], (255, 0, 0)), *[(p, (0, 255, 255)) for p in q['f']], (q.get('h'), (255, 255, 0))]:
            if p: e.ellipse((gx + p[0] - 4, gy + p[1] - 4, gx + p[0] + 4, gy + p[1] + 4), fill=col)
        e.line((0, gy, 1200, gy), fill=(255, 255, 255, 90)); top = gy - q['r'][5] - 12; lx = gx - q['r'][4] + q['r'][2] / 2 - cw / 2; o.paste(T.crop((round(lx), round(top), round(lx) + cw, round(top) + ch)), (i % n * cw, i // n * ch)); d.text((i % n * cw + 6, i // n * ch + 4), nm, fill=(255, 255, 0))
    o.convert('RGB').save('/tmp/fr/pose.png'); print(o.size)
