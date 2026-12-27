#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""新地下城正式版的图（12-27）：python3 -W ignore scripts/ship-dunall.py [foe|boss|bg|sc|town|icon|wp|fx …] [名字…]，不写就全做；只写名字就只切那几张
从 art-inbox/2026-12-27-dgall 切成 public/sprites/dun/*.webp，坐标写进 public/js/dun/parts.js（和 ship-dun.py 写同一个文件，**别同时跑**）。
怪和大王照老图的排法画的：先在老图里认出每一件的框，新图里位置最近的就是同一件，关节按「在框里的几成」搬过去；对不上的写在 FIX。
原图不在仓库里；目录可以用环境变量 DUN_ART 指"""
import importlib.util, json, math, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
sp = importlib.util.spec_from_file_location('shipdun', R + 'scripts/ship-dun.py'); S = importlib.util.module_from_spec(sp); sp.loader.exec_module(S)
A = S.ART + '/2026-12-27-dgall/'; OUT = S.OUT; REG = 'swiz'
FOES = [f'{k}_{b}' for k in REG for b in ('grunt', 'stump', 'shaman', 'bee')]
BOSS = ['f_mush', 'f_jar', 's_wing', 's_clock', 's_king', 'w_crab', 'w_fish', 'w_sea', 'i_yeti', 'i_lava', 'i_twin', 'z_gate', 'z_bell', 'z_king']
SCALE = {'grunt': .72, 'stump': .72, 'shaman': .8, 'bee': 1, 'boss': .8}  # 老图存得比手机上要的大不少，新图小一号
# 手改：{怪: {件: dict(p=[第几个关节, 往右几成, 往下几成]…, k=再放大几倍, wx=再宽几倍, ankle=脚腕在几成高)}}；几成是这一件自己的框（原图朝左）
FIX = {}
def op(n):
    p = f'{A}{n}.png'; q = S.ART + f'/2026-12-27-dgplain/{n}.png'; p = q if os.path.exists(q) else p  # 朴素的装备图标（12-27 重画）
    return Image.open(p).convert('RGBA') if os.path.exists(p) else None
def comps(im):  # 一块一块：[(框, 编号们)]，碎块归给最近的大块
    a = np.array(im.getchannel('A')); lab, n = nd.label(a > 24, np.ones((3, 3))); ob = nd.find_objects(lab); size = nd.sum(np.ones_like(lab), lab, range(1, n + 1)); big = [i for i in range(n) if size[i] > im.width * im.height * .0022]
    g = {i: [i + 1] for i in big}; box = {i: [ob[i][1].start, ob[i][0].start, ob[i][1].stop, ob[i][0].stop] for i in range(n)}
    for i in range(n):
        if i in g or size[i] < 12: continue
        b = box[i]; d = lambda j: max(box[j][0] - b[2], b[0] - box[j][2], 0) + max(box[j][1] - b[3], b[1] - box[j][3], 0); j = min(big, key=d)
        if d(j) < 60: g[j].append(i + 1)
    out = []
    for j, l in g.items(): bs = [box[i - 1] for i in l]; out.append(((min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)), l))
    return out, lab
mid = lambda b: ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
REFS = {}
def ref(base):  # 老图：每一块在哪儿、归哪几个零件（小腿和脚连着画的是一块两件）
    if base in REFS: return REFS[base]
    P = S.FIG[base]['parts']; sheet = next(iter(P.values()))[0]; im = S.load(sheet); cs, _ = comps(im); slots = [dict(b=b, parts=[]) for b, _ in cs]
    for n, (_, r, pts, k, *m) in P.items(): c = (r[0] + r[2] / 2, r[1] + r[3] / 2); s = min(slots, key=lambda q: math.dist(mid(q['b']), c)); s['parts'].append(n)
    REFS[base] = (im.size, slots); return REFS[base]
def cut(im, lab, box, ids):
    a = np.array(im.crop(box)); l = lab[box[1]:box[3], box[0]:box[2]]; a[..., 3] = np.where(np.isin(l, ids), a[..., 3], 0); return Image.fromarray(a)
def fig(name, base):
    im = op(name)
    if not im: return None
    (rw, rh), slots = ref(base); P = S.FIG[base]; cs, lab = comps(im); q = rh / im.height; got = {}; used = set(); F = FIX.get(name, {}); sc = SCALE[base]
    pairs = sorted(((math.dist((mid(s['b'])[0] / rw, mid(s['b'])[1] / rh), (mid(b)[0] / im.width, mid(b)[1] / im.height)), i, j) for i, s in enumerate(slots) for j, (b, _) in enumerate(cs))); to = {}
    for d, i, j in pairs:
        if i in to or j in used or d > .14: continue
        to[i] = j; used.add(j)
    for i, s in enumerate(slots):
        if not s['parts']: continue
        if i not in to: print('  ✗', name, '少了', s['parts']); continue
        b, ids = cs[to[i]]; rb = s['b']; whole = cut(im, lab, b, ids)
        for n in s['parts']:
            _, r, pts, k, *more = P['parts'][n]; m = more[0] if more else {}; f = F.get(n, {}); p = whole; w, h = p.size; W0, H0 = rb[2] - rb[0], rb[3] - rb[1]
            pos = [((x - rb[0]) / W0 * w, (y - rb[1]) / H0 * h) for x, y in pts]
            if n.startswith('head'): pos[0] = (pos[0][0], h - (rb[3] - pts[0][1]) / q)  # 头上戴的东西有高有矮：脖子从下往上量
            L0 = math.dist(pts[0], pts[1]) if len(pts) > 1 else 0
            for j, x, y in f.get('p', []): pos[j] = (x * w, y * h)
            if 'clip' in m: an = f.get('ankle', (pts[1 if n == 'calf' else 0][1] - rb[1]) / H0) * h; ai = 1 if n == 'calf' else 0; pos[ai] = (pos[ai][0], an); g = h * .045; keep = (0, 0, w, round(an + g)) if n == 'calf' else (0, round(an - g), w, h); c = p.crop(keep); p = Image.new('RGBA', p.size); p.paste(c, keep[:2])
            z = k * P['fig'] * sc * q * f.get('k', 1); wx = m.get('wx', 1) * f.get('wx', 1)
            if n in ('uarm', 'farm', 'thigh', 'calf', 'torso', 'belly', 'chest') and L0: z *= min(1.3, max(.75, L0 / q / max(1, math.dist(pos[0], pos[1]))))
            rot = m.get('rot', 0)
            if rot:
                Q = p.rotate(rot, Image.BICUBIC, expand=True); c, sn = math.cos(math.radians(rot)), math.sin(math.radians(rot)); pos = [((x - w / 2) * c + (y - h / 2) * sn + Q.width / 2, -(x - w / 2) * sn + (y - h / 2) * c + Q.height / 2) for x, y in pos]; p = Q
            bb = p.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); p = p.crop(bb); pos = [(x - bb[0], y - bb[1]) for x, y in pos]
            if P['mir']: p = p.transpose(Image.FLIP_LEFT_RIGHT); pos = [(p.width - x, y) for x, y in pos]
            p = p.resize((max(1, round(p.width * z * wx)), max(1, round(p.height * z))), Image.LANCZOS); got[n] = (p, [round(v * z * (1 if i2 else wx), 1) for pt in pos for i2, v in enumerate(pt)])
    order = [n for n in P['parts'] if n in got]; at = S.pack(got, name, 1000 if base == 'boss' else 620, 84); return {n: at[n] for n in order}
def sv(im, name, q=80): S.sv(im, name, q)
def flat(n, w, q=78, dim=None, out=None):
    im = op(n)
    if not im: return
    im = im.convert('RGB'); im = S.calm(im, *dim) if dim else im; sv(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), out or n, q)
def band(n, w, dim):  # 中景、路：上下空的裁掉
    im = op(n)
    if not im: return {}
    if n in MOON:  # 远景已经有月亮了，中景这个挖掉（黑描边围着，不会挖到城堡）
        x, y, r = MOON[n]; a = np.array(im); Y, X = np.ogrid[:im.height, :im.width]; lum = a[..., :3].astype(int) @ [30, 59, 11] / 100; lab, _ = nd.label((lum > 95) & (a[..., 3] > 0) & ((X - x) ** 2 + (Y - y) ** 2 < r * r)); hit = nd.binary_dilation(lab == lab[y, x], iterations=2); a[..., 3][hit] = 0
        out = (X - x) ** 2 + (Y - y) ** 2; ring = (out > (r - 9) ** 2) & (out < (r + 3) ** 2) & (a[..., 1] > a[..., 2]) & (Y < y + r * .5); a[..., 3][ring] = 0; im = Image.fromarray(a)
    b = im.getchannel('A').point(lambda v: 255 if v > 14 else 0).getbbox(); im = im.crop((0, b[1], im.width, b[3])); im = S.calm(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), *dim); sv(im, n, 80); return {n: list(im.size)}
MOON = {'z1_mid': (1165, 347, 156)}
EDGE = dict(s1=325, s2=323, w1=313, w2=312, i1=315, i2=310, z1=318, z2=318, t=312)  # 路面从原图第几行开始（上面是花草、栏杆）
def road(k, dim=(.95, .84)):  # 和 bg_road 一样：路面从 20.7% 高的地方开始，九张一样大（1400×334）
    n = k + '_road'; im = op(n)
    if not im: return {}
    e = EDGE[k]; t = round(e - (im.height - e) * .207 / .793); al = im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()[1]; T = Image.new('RGBA', (1400, 334)); y = 69; up = max(1, e - min(t, al)); z = min((im.height - e) / (334 - y), 9)
    T.alpha_composite(im.crop((0, e, im.width, im.height)).resize((1400, 334 - y), Image.LANCZOS), (0, y)); h = min(y, round(up / z)); T.alpha_composite(im.crop((0, e - up, im.width, e)).resize((1400, h), Image.LANCZOS), (0, y - h)); T = S.calm(T, *dim); sv(T, n, 80); return {n: [1400, 334]}
def atlas(n, c, r, z, W, out=None):
    im = op(n)
    if not im: return {}
    o = out or n; l = pieces(im, c, r); return {o: {k: v[:4] for k, v in S.pack({str(i): (p.resize((round(p.width * z), round(p.height * z)), Image.LANCZOS), []) for i, p in enumerate(l)}, o, W, 82).items()}}
def pieces(im, c, r):  # 几行几列：按块的中心分格，伸过界的不会被切断
    a = np.array(im); lab, n = nd.label(a[..., 3] > 14, np.ones((3, 3))); ob = nd.find_objects(lab); size = nd.sum(np.ones_like(lab), lab, range(1, n + 1)); cell = {}; ys = [0, *[0] * (r - 1), im.height]
    ys = S.rowcut(im, r); cy = [(ys[i] + ys[i + 1]) / 2 for i in range(r)]
    for i in range(n):
        if size[i] < 14: continue
        y = (ob[i][0].start + ob[i][0].stop) / 2; x = (ob[i][1].start + ob[i][1].stop) / 2; j = next((k for k in range(r) if y < ys[k + 1]), r - 1); cell.setdefault((j, min(c - 1, int(x / im.width * c))), []).append(i + 1)
    out = []
    for j in range(r):
        for i in range(c):
            l = cell.get((j, i))
            if not l: print('  ✗ 空格', j, i); out.append(Image.new('RGBA', (4, 4))); continue
            q = a.copy(); q[..., 3] = np.where(np.isin(lab, l), q[..., 3], 0); q = Image.fromarray(q); out.append(q.crop(q.getchannel('A').getbbox()))
    return out
def icons(n, c, r, s=148):
    im = op(n)
    if not im: return
    l = pieces(im, c, r); T = Image.new('RGBA', (len(l) * s, s)); [T.alpha_composite(S.fitin(p, s - 8), (i * s + 4, 4)) for i, p in enumerate(l)]; sv(T, n, 86)
WP = {'katana': (1.05, .135, .27), 'great': (1.15, .12, .25), 'mace': (.9, .2, .5)}  # 全长是现在那把剑的几倍、手握在几成、中点在几成
def maces(im):  # 五把锤子的头上下挨着，照量好的线切；冰锤底和钟顶错开一点
    a = np.array(im); Y, X = np.mgrid[:im.height, :im.width]; hi = np.where((X > 1282) & (X < 1428), 786, 797); ys = [0 * Y, 0 * Y + 224, 0 * Y + 425, 0 * Y + 621, hi, 0 * Y + im.height]; out = []
    for i in range(5):
        q = a.copy(); q[..., 3] = np.where((Y >= ys[i]) & (Y < ys[i + 1]), q[..., 3], 0); lab, n = nd.label(q[..., 3] > 14, np.ones((3, 3))); z = nd.sum(np.ones_like(lab), lab, range(1, n + 1)); q[..., 3] = np.where(lab == int(np.argmax(z)) + 1, q[..., 3], 0); q = Image.fromarray(q); out.append(q.crop(q.getchannel('A').getbbox()))
    return out
def solid(p):  # 面板中间被抠出来的破洞：用板子自己的深色补满
    a = np.array(p); full = nd.binary_fill_holes(a[..., 3] > 120); inn = nd.binary_erosion(full, iterations=6); ok = inn & (a[..., 3] > 235); bad = nd.binary_dilation(inn & (a[..., 3] < 235), iterations=4) & inn; dk = ok & (a[..., :3].max(2) < 110); a[bad, :3] = np.median(a[dk][:, :3], 0); a[inn, 3] = 255; return Image.fromarray(a)
def weapon(t):
    im = op('wp_' + t)
    if not im: return {}
    k, gr, md = WP[t]; got = {}
    for i, p in enumerate(maces(im) if t == 'mace' else pieces(im, 1, 5)):
        w = round(443 * k); p = p.resize((w, round(p.height * w / p.width)), Image.LANCZOS); a = np.array(p.getchannel('A')).astype(float); col = a[:, int(w * (gr - .03)):int(w * (gr + .03))].sum(1); y = float((col * np.arange(len(col))).sum() / col.sum()); got[str(i)] = (p, [round(w * gr, 1), round(y, 1), w - 1.2, round(y, 1), round(w * md, 1), round(y, 1)])
    o = S.pack(got, 'wp_' + t, 620, 88); return {t: [o[str(i)] for i in range(5)]}
def fxs(n, rows, names, m, H):
    im = op(n)
    if not im: return
    ys = S.rowcut(im, rows)
    for i, (q, mm) in enumerate(zip(names, m)): S.strip(q, im, ys[i], ys[i + 1], S.gaps(im, 4, ys[i], ys[i + 1]), mm, H)
def main():
    old = json.loads(open(R + 'public/js/dun/parts.js', encoding='utf8').read().split('ART = ')[1].rstrip().rstrip(';')); groups = ('foe', 'boss', 'bg', 'sc', 'town', 'icon', 'wp', 'fx'); arg = sys.argv[1:]; g = [a for a in arg if a in groups] or (groups if not arg or all(a not in groups for a in arg) else []); only = [a for a in arg if a not in groups]; ok = lambda n: not only or n in only
    F, C, B = old.setdefault('FIG', {}), old.setdefault('SC', {}), old.setdefault('BLADE', {})
    if 'foe' in g:
        for n in FOES:
            if ok(n) and (o := fig(n, n[2:])): F[n] = o
    if 'boss' in g:
        for n in BOSS:
            if ok(n) and (o := fig(n, 'boss')): F[n] = o
            if ok(n + '_card'): flat(n + '_card', 1100, 76)
    if 'bg' in g:
        for k in REG:
            for i in '12':
                if ok(f'{k}{i}_far'): flat(f'{k}{i}_far', 1250)
                if ok(f'{k}{i}_mid'): C.update(band(f'{k}{i}_mid', 1500, (.93, .82)))
                if ok(f'{k}{i}_road'): C.update(road(k + i))
            if ok(k + '_boss'): flat(k + '_boss', 1600, 78, (.88, .8))
    if 'sc' in g:
        for k in REG:
            if ok(k + '_props'): C.update(atlas(k + '_props', 4, 2, .46, 900))
            if ok(k + '_front'): C.update(atlas(k + '_front', 3, 2, .5, 1000))
            d = next((n for n in ('z_gate_scene', 'z_door') if op(n)), 'z_gate_scene') if k == 'z' else k + '_gate'
            if ok(k + '_door'): C.update(atlas(d, 2, 1, .56, 900, k + '_door'))
    if 'town' in g:
        if ok('t_far'): flat('t_far', 1250)
        for n, w in (('t_mid1', 1700), ('t_mid2', 1700)):
            if ok(n): C.update(band(n, w, (1, 1)))
        if ok('t_road'): C.update(road('t', (.97, .9)))
        for n in ('map', 'pg_dojo', 'pg_smith', 'pg_hall', 'pg_guild'):
            if ok(n): flat(n, 1400 if n == 'map' else 1200, 80 if n == 'map' else 76)
        for n in ('guard', 'sage', 'smith', 'trader', 'gem', 'maker', 'witch', 'keeper', 'chief', 'captain'):
            if ok('npc_' + n): C.update(atlas('npc_' + n, 2, 1, .44, 1100))
        for n, c, r, z in (('ui_panel', 0, 0, .6), ('ui_btn', 2, 3, .5)):
            im = op(n) if ok(n) else None
            if not im: continue
            l = pieces(im, c, r) if c else [cut(im, comps(im)[1], b, i) for b, i in sorted(comps(im)[0], key=lambda q: (q[0][1] > im.height * .5, q[0][0]))]
            for i, p in enumerate(l): p = solid(p) if n == 'ui_panel' else p; p = p.resize((round(p.width * z), round(p.height * z)), Image.LANCZOS); sv(p, f'{n}_{i}', 88); C[f'{n}_{i}'] = list(p.size)
    if 'icon' in g:
        for n, c, r in [(f'ic_{k}', 4, 3) for k in 'fswiz'] + [('ic_base', 4, 4), ('ic_mat', 4, 4), ('ic_skill', 4, 4), ('ic_medal', 4, 4), ('ui_slot', 4, 2)]:
            if ok(n): icons(n, c, r)
    if 'wp' in g:
        for t in WP:
            if ok('wp_' + t): B.update(weapon(t))
    if 'fx' in g:
        if ok('fx_new'): fxs('fx_new', 3, ('draw', 'guard', 'fall'), 'ccb', 300)
        if ok('fx_zone'): fxs('fx_zone', 5, ('bolt', 'sea', 'fire', 'icet', 'claw'), 'bbbbb', 300)
    open(R + 'public/js/dun/parts.js', 'w', encoding='utf8').write('// 自动生成（scripts/ship-dun.py、ship-dunall.py），别手改。每件：在大图里的 x y 宽 高，再接着是关节点（一对一对，离这件左上角多远）\nexport const ART = {' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v, separators=(',', ':')) for k, v in old.items()) + '};\n')
if __name__ == '__main__': main()
