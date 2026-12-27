#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""新地下城的枪手少女、术士少年（12-27）：python3 -W ignore scripts/ship-duncls.py [fig|wp|fx|icon|ult …] [gun|mage]，不写就全做（约 40 秒）
从 art-inbox/2026-12-27-dgcls（任务单 67、68）切成 public/sprites/dun/*.webp，坐标写进 parts.js（和 ship-dun.py、ship-dunall.py 写同一个文件，**别同时跑**）。
零件排法和剑客的三张一样：第几格就是哪一件，关节按剑客那一件「在框里的几成」搬过去，再缩到骨头一样长，所以三个人能用同一套腿和骨架"""
import importlib.util, json, math, os, sys
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
sp = importlib.util.spec_from_file_location('dunall', R + 'scripts/ship-dunall.py'); D = importlib.util.module_from_spec(sp); sp.loader.exec_module(D); S = D.S; A = S.ART + '/2026-12-27-dgcls/'
P0 = S.FIG['sword']; ORDER = {'_head': (3, 2, ['head', 'head2', 'head3', 'head4', 'head5', 'head6']), '_body': (4, 2, ['torso', 'hip', 'scarf', 'cape', 'skirt', 'skirtb', 'ribbon', 'extra']), '_limb': (3, 3, ['uarm', 'farm', 'fist', 'uarmf', 'farmf', 'hand', 'thigh', 'calf', 'foot'])}
# 每人自己的：p 关节在框里几成（不写就照剑客的），k 再放大几倍，rot 转几度；extra：枪手是马尾，术士是书
FIX = {
 'gun': {'torso': dict(p=[(.60, .97), (.52, .17), (.22, .36), (.84, .38)], k=.95), 'hip': dict(k=1.04), 'scarf': dict(k=.86), 'cape': dict(k=.62, rot=32, p=[(.86, .05), (.18, .92)]), 'ribbon': dict(k=.9), 'skirt': dict(p=[(.58, .04), (.58, .96)], k=.86), 'skirtb': dict(k=.8), 'fist': dict(p=[(.2, .22), (.74, .5)], k=.84), 'extra': dict(name='tail', p=[(.9, .19), (.42, .97)], len=205, rot=24)},
 'mage': {'torso': dict(p=[(.66, .97), (.60, .16), (.30, .34), (.88, .36)], k=1.0), 'cape': dict(k=.86, rot=38, p=[(.93, .06), (.52, .96)]), 'ribbon': dict(p=[(.42, .05), (.62, .97)], rot=0, k=.72), 'extra': dict(name='book', p=[(.5, .5)], w=78), 'scarf': dict(k=1.05)},
}
def op(n):
    p = f'{A}{n}.png'; return Image.open(p).convert('RGBA') if os.path.exists(p) else None
def fig(k):
    got = {}
    for sheet, (c, r, names) in ORDER.items():
        im = op(k + sheet)
        if not im: print('  缺', k + sheet); return None
        l = D.pieces(im, c, r)
        if len(l) != c * r: print('  ✗', k + sheet, '件数', len(l))
        for n, p in zip(names, l):
            F = FIX[k].get(n, {})
            if n == 'extra':
                w, h = p.size; P = [(x * w, y * h) for x, y in F['p']]; z = F['w'] / w if 'w' in F else F['len'] / math.dist(*P); rot = F.get('rot', 0); n = F['name']
            else:
                _, box, pts, kk, *m = P0['parts'][n]; im0, x0, y0 = S.crop(S.load(P0['parts'][n][0]), box); b = im0.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); W0, H0 = b[2] - b[0], b[3] - b[1]; rel = [((x - x0 - b[0]) / W0, (y - y0 - b[1]) / H0) for x, y in pts]; pos = F.get('p', rel); w, h = p.size; P = [(x * w, y * h) for x, y in pos]; k0 = kk * P0['fig']; rot = F.get('rot', (m[0] if m else {}).get('rot', 0))
                z = k0 * (math.dist(pts[0], pts[1]) / math.dist(P[0], P[1]) if n in ('uarm', 'farm', 'uarmf', 'farmf', 'thigh', 'calf', 'torso', 'cape', 'ribbon', 'skirt', 'skirtb', 'fist', 'hand') else H0 / h if n.startswith('head') else W0 / w) * F.get('k', 1)
            if rot:
                Q = p.rotate(rot, Image.BICUBIC, expand=True); c1, s1 = math.cos(math.radians(rot)), math.sin(math.radians(rot)); P = [((x - w / 2) * c1 + (y - h / 2) * s1 + Q.width / 2, -(x - w / 2) * s1 + (y - h / 2) * c1 + Q.height / 2) for x, y in P]; p = Q; b = p.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); p = p.crop(b); P = [(x - b[0], y - b[1]) for x, y in P]
            p = p.resize((max(1, round(p.width * z)), max(1, round(p.height * z))), Image.LANCZOS); got[n] = (p, [round(v * z, 1) for q in P for v in q])
    im = op(k + '_weapon')
    if im: got['blade'] = gunlike(im, *WP[k][0])
    else: print('  缺', k + '_weapon，先用剑客的剑顶着'); sh, box, pts, kk = P0['parts']['blade']; got['blade'] = S.piece(S.load(sh), box, pts, kk * P0['fig'])
    return S.pack(got, k, 1100, 88)
# 武器：成品多长、手握在横着几成、竖着几成（枪柄在下面）；一张大图五行 = f s w i z
WP = {'gun': [(190, .15, .62), {'revolver': (190, .15, .62), 'auto': (170, .2, .6), 'rifle': (300, .3, .62), 'cannon': (235, .3, .66)}], 'mage': [(430, .40, None), {'staff': (430, .40, None), 'wand': (250, .14, None), 'spear': (450, .40, None), 'orb': (330, .22, None)}]}
def gunlike(p, L, gx, gy):
    p = p.crop(p.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox()); h = round(p.height * L / p.width); p = p.resize((L, h), Image.LANCZOS)
    if gy is None: a = np.array(p.getchannel('A')).astype(float)[:, int(L * (gx - .04)):int(L * (gx + .04))].sum(1); y = float((a * np.arange(len(a))).sum() / a.sum())
    else: y = h * gy
    return p, [round(L * gx, 1), round(y, 1), L - 1.2, round(y, 1), round(L * .5, 1), round(y, 1)]
def rows5(im):  # 五件一行一件：先找五条「身子」的中线，每两条中间找一条最空的缝（可以弯着走），挨在一起的也切得开
    a = np.array(im); al = a[..., 3].astype(float); b = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); x0, y0, x1, y1 = b; A0 = al[y0:y1, x0:x1]; H, W = A0.shape; seam = [np.zeros(W, int)]
    for i in range(1, 5):
        c = H * i // 5; r = int(H / 5 * .48); C = A0[c - r:c + r] + abs(np.arange(-r, r))[:, None] * .02; M = C.copy()
        for x in range(1, W): p = M[:, x - 1]; M[:, x] += np.minimum(p, np.minimum(np.r_[1e9, p[:-1]], np.r_[p[1:], 1e9]))
        y = int(np.argmin(M[:, -1])); path = [y]
        for x in range(W - 2, -1, -1): lo = max(0, y - 1); y = lo + int(np.argmin(M[lo:y + 2, x])); path.append(y)
        seam.append(np.array(path[::-1]) + c - r)
    seam.append(np.full(W, H)); Y = np.arange(H)[:, None]; out = []
    for i in range(5):
        q = a[y0:y1, x0:x1].copy(); q[..., 3] = np.where((Y >= seam[i][None]) & (Y < seam[i + 1][None]), q[..., 3], 0); q = Image.fromarray(q); cs, lab = D.comps(q); m = max(cs, key=lambda t: (t[0][2] - t[0][0]) * (t[0][3] - t[0][1])); near = [t for t in cs if t is not m and (t[0][2] - t[0][0]) * (t[0][3] - t[0][1]) > 200]; ids = m[1] + [n for t in near for n in t[1]]; bb = [min([m[0][k]] + [t[0][k] for t in near]) if k < 2 else max([m[0][k]] + [t[0][k] for t in near]) for k in range(4)]; out.append(D.cut(q, lab, bb, ids))
    return out
def main():
    f = R + 'public/js/dun/parts.js'; old = json.loads(open(f, encoding='utf8').read().split('ART = ')[1].rstrip().rstrip(';')); arg = sys.argv[1:]; gs = ('fig', 'wp', 'fx', 'icon', 'ult'); g = [a for a in arg if a in gs] or gs; ks = [a for a in arg if a in FIX] or list(FIX)
    for k in ks:
        if 'fig' in g and (o := fig(k)): old['FIG'][k] = o
        if 'wp' in g:
            for t, q in WP[k][1].items():
                im = op('wp_' + t)
                if not im: print('  缺 wp_' + t); continue
                o = S.pack({str(i): gunlike(p, *q) for i, p in enumerate(rows5(im))}, 'wp_' + t, 620, 88); old['BLADE'][t] = [o[str(i)] for i in range(5)]
        if 'fx' in g:
            for n, names, m in {'gun': [('fx_gun1', ('muzzle', 'ghit', 'bullet', 'icebul'), 'cccc'), ('fx_gun2', ('gboom', 'missile', 'laser', 'sat'), 'cbcb')], 'mage': [('fx_mage1', ('orb1', 'fball', 'ball', 'mhit'), 'cccc'), ('fx_mage2', ('meteor', 'nova', 'storm', 'holy'), 'bbbb')]}[k]:
                im = op(n)
                if not im: print('  缺', n); continue
                a = np.array(im); a[..., 3] = np.where(a[..., 3] < 14, 0, a[..., 3]); im = Image.fromarray(a); ys = S.rowcut(im, 4)
                for i, (q, mm) in enumerate(zip(names, m)): S.strip(q, im, ys[i], ys[i + 1], S.gaps(im, 4, ys[i], ys[i + 1]), mm, 230)
        if 'icon' in g and (im := op(k + '_icon')):
            l = D.pieces(im, 4, 3); T = Image.new('RGBA', (len(l) * 168, 168)); [T.alpha_composite(S.fitin(p, 166), (i * 168 + 1, 1)) for i, p in enumerate(l)]; D.sv(T, k + '_icon', 86)
        if 'ult' in g and (im := op(k + '_ult')): D.sv(im.resize((1300, round(im.height * 1300 / im.width)), Image.LANCZOS), k + '_ult', 84)
        if 'ult' in g and (im := op(k + '_base')): im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()); D.sv(im.resize((round(im.width * 620 / im.height), 620), Image.LANCZOS), k + '_full', 86)
    open(f, 'w', encoding='utf8').write('// 自动生成（scripts/ship-dun.py、ship-dunall.py、ship-duncls.py），别手改。每件：在大图里的 x y 宽 高，再接着是关节点（一对一对，离这件左上角多远）\nexport const ART = {' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v, separators=(',', ':')) for k, v in old.items()) + '};\n')
if __name__ == '__main__': main()
