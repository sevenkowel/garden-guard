#!/usr/bin/env python3
"""把大王整张画的姿势切进游戏（12-30，所有大王共用）。每个大王一张切图表 scripts/bosspose/<名字>.json
python3 -W ignore scripts/ship-bosspose.py mush        切、拼、写坐标（约 25 秒）：图 public/sprites/dun/bp_<名字>*.webp，坐标 public/js/dun/boss-<名字>-art.js（别手改）
python3 -W ignore scripts/ship-bosspose.py mush 看     只出一张全家福 scripts/mini-test/out/boss/pose_<名字>.jpg：蓝点后脚、红点前脚、白点头顶
原图脸朝左，切的时候翻成朝右。出三种图：大图 bp_x0 bp_x1…、小一号的 bp_x0s…（旧手机、小屏用）、bp_x_s（道具 + 大图没到时顶替的几张，几十 KB，最先下）"""
import sys, json, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
R = Path(__file__).resolve().parent.parent; OUT = R / 'public/sprites/dun'; WHO = sys.argv[1]; C = json.loads((R / f'scripts/bosspose/{WHO}.json').read_text()); IN = R / C['in']; H = C['h']; AIR = set(C['air']); FX = C.get('fx', ''); Z = 0.75; SZ = 0.45  # Z 小图是大图的几成（和 boss-pose.js 的 Z 对着）；SZ 顶替的几张
def cut(name, n):
    im = Image.open(IN / f'{name}.png').convert('RGBA'); a = np.array(im).astype(np.float32); al = a[..., 3]; al = np.clip((al - 40) / (225 - 40), 0, 1) * 255; a[..., 3] = al
    m = al > 60; lab, c = nd.label(nd.binary_dilation(m, iterations=3)); size = nd.sum(m, lab, range(1, c + 1)); big = sorted(np.argsort(size)[::-1][:n], key=lambda i: nd.center_of_mass(lab == i + 1)[1]); cen = [nd.center_of_mass(lab == i + 1) for i in big]
    own = np.full(c + 1, -1); own[[i + 1 for i in big]] = range(n)
    for i in range(c):
        if own[i + 1] < 0 and size[i] > 60:
            y, x = nd.center_of_mass(lab == i + 1); own[i + 1] = int(np.argmin([abs(x - q[1]) for q in cen]))
    who = own[lab]; out = []
    for k in range(n):
        b = a.copy(); b[..., 3][who != k] = 0; ys, xs = np.where(b[..., 3] > 30); out.append(b[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    return out
def shrink(b, s):  # 先乘透明度再缩，边上不会发白
    p = b.copy() / 255; p[..., :3] *= p[..., 3:]; w, h = max(1, round(b.shape[1] * s)), max(1, round(b.shape[0] * s)); ch = [np.array(Image.fromarray(p[..., i]).resize((w, h), Image.LANCZOS)) for i in range(4)]; o = np.clip(np.stack(ch, -1), 0, 1); al = np.maximum(o[..., 3:], 1e-4); o[..., :3] = np.clip(o[..., :3] / al, 0, 1); return (o * 255 + 0.5).astype(np.uint8)
def capof(o, A):  # 头顶那块的正中
    q = C.get('cap'); h, w = A.shape; fc = C.get('face')
    if fc:  # 先找脸（眼白、牙最白的那一团），头顶 = 脸往上 dy，再贴着最高的角
        r, g, b = [o[..., i].astype(int) for i in range(3)]; m = nd.binary_dilation(A & (r > 222) & (g > 208) & (b > 168) & (r - b < 62), iterations=4); lab, c = nd.label(m)
        if c:
            sz = nd.sum(m, lab, range(1, c + 1)); gm = A & (g > r + 25) & (g > 90)
            if fc.get('gem') and gm.sum() > 60:  # 胸口有宝石的：只认宝石上方不远的白（钳子的锯齿也是白的）
                l2, c2 = nd.label(gm); gy, gx = nd.center_of_mass(l2 == int(np.argmax(nd.sum(gm, l2, range(1, c2 + 1)))) + 1)
                for i, (y, x) in enumerate(nd.center_of_mass(m, lab, range(1, c + 1))): d = ((y - gy) ** 2 + (x - gx) ** 2) ** 0.5; sz[i] *= 1 if d < 95 and y < gy + 12 else 0
            k = int(np.argmax(sz))
            if sz[k] > 150: fy, fx = nd.center_of_mass(lab == k + 1); return float(fx), float(max(0, fy - fc['dy']))
    if C.get('crown'):  # 王冠：金色的几块里，四周头发最多的那一块（护腕、腰带边上没有头发）
        r, g, b = [o[..., i].astype(int) for i in range(3)]; hair = A & (g > r + 12) & (b > 165) & (g > 195) & (r > 100); m = nd.binary_opening(A & (r > 170) & (g > 100) & (b < 110) & (r - b > 90)); lab, c = nd.label(nd.binary_dilation(m, iterations=2))
        if c:
            best = max(range(1, c + 1), key=lambda i: (nd.binary_dilation(lab == i, iterations=9) & hair).sum() if (lab == i).sum() > 300 and np.where(lab == i)[0].min() < h * 0.32 else 0); y, x = np.where(lab == best); return float(x.mean()), float(y.min())
    if q: r, g, b = [o[..., i].astype(int) for i in range(3)]; m = A & (r >= q['r'][0]) & (r <= q['r'][1]) & (g >= q['g'][0]) & (g <= q['g'][1]) & (b >= q['b'][0]) & (b <= q['b'][1]) & (r - g > q['rg']) & (r - b > q['rb']) & (g - b > q.get('gb', -255)); m[int(h * q.get('low', 1)):] = False; lab, c = nd.label(nd.binary_dilation(m, iterations=4))  # gb、low：绿比蓝多多少、只在上面几成里找（熔心巨人的脸）
    else: m = A.copy(); m[h // 3:] = False; lab, c = nd.label(m)
    if not c: return w / 2, 0
    sz = nd.sum(m, lab, range(1, c + 1)); i = int(np.argmax(sz))
    if q and q.get('top'): i = min([j for j in range(c) if sz[j] > sz.max() * q['top']], key=lambda j: nd.center_of_mass(lab == j + 1)[0])  # top：几大块里最靠上的那块（大毛怪的蓝脸，手脚也是蓝的）
    cy, cx = nd.center_of_mass(lab == i + 1); return float(cx), float(cy)
def pack(P, ns, W0):  # 换着宽度、换着顺序多试几百次，挑最省地方的
    rnd = random.Random(7); best = None
    for t in range(1500):
        W = W0 - 4 * rnd.randrange(0, W0 // 10) if t else W0; W = max(W, max(-(-(P[n]['w'] + 4) // 4) * 4 for n in ns)); e = rnd.choice([0, 0.08, 0.2, 0.4]); q = sorted(ns, key=lambda n: -(P[n]['h'] + P[n]['w'] * rnd.choice([0, 0.3])) * (1 + e * (rnd.random() - 0.5)))
        pos, hh = place(P, q, W); W = max(x + P[n]['w'] + 2 for n, (x, y) in pos.items()); W += -W % 4
        if hh <= 4096 and (best is None or W * hh < best[1] * best[2]): best = (pos, W, hh)
    return best
def place(P, ns, W):  # 哪里低往哪里放
    sky = [(0, 0, W)]; pos = {}; top = 0  # sky：(x, y, 宽)
    for n in ns:
        w, h = (-(-(P[n][k] + 4) // 4) * 4 for k in 'wh'); best = None
        for i, (x, _, _) in enumerate(sky):
            if x + w > W: break
            y = 0; j = i
            while j < len(sky) and sky[j][0] < x + w: y = max(y, sky[j][1]); j += 1
            if best is None or (y + h, x) < best[:2]: best = (y + h, x, y)
        yh, x, y = best; pos[n] = (x + 2, y + 2); new = []
        for a, b, c in sky:
            if a + c <= x or a >= x + w: new.append((a, b, c)); continue
            if a < x: new.append((a, b, x - a))
            if a + c > x + w: new.append((x + w, b, a + c - x - w))
        sky = sorted(new + [(x, yh, w)]); top = max(top, yh)
    return pos, top
def paint(P, pos, W, hh):
    S = np.zeros((hh, W, 4), np.uint8)
    for n, (x, y) in pos.items(): S[y:y + P[n]['h'], x:x + P[n]['w']] = P[n]['im']
    return S
def main():
    look = '看' in sys.argv; P = {}; s0 = None
    for name, l in C['sheets'].items():
        if not (IN / f'{name}.png').exists(): print('缺', name); continue
        l = l.split(); parts = cut(name, len(l))
        if s0 is None: s0 = H / parts[0].shape[0]
        for n, b in zip(l, parts):
            fx = n[0] in FX; o = shrink(b, s0 * C['k'].get(name, 1) * C['nk'].get(n, 1) if not fx else s0 * (C['fk'][n] if n in C.get('fk', {}) else 0.8 * C.get('fk', {}).get(name, 1)))
            if not fx: o = o[:, ::-1]
            h, w = o.shape[:2]; A = o[..., 3] > 128; rows = A[int(h - max(8, H * 0.05)):]; col = np.where(rows.any(0))[0]; seg = np.split(col, np.where(np.diff(col) > 14)[0] + 1) if len(col) else [np.array([w // 2])]; seg = [q for q in seg if len(q) > 10] or [col]; F = C['fix'].get(n, {}); cx, cy = capof(o, A)
            P[n] = dict(im=o, w=w, h=h, b=F.get('b', float(seg[0].mean())), f=F.get('f', float(seg[-1].mean())), cx=F.get('cx', cx), cy=F.get('cy', cy))
    art = {}; names = []; tot = small = 0; big = []
    for gi, letters in enumerate(C['groups']):
        ns = [n for n in P if n[0] in letters]; pos, W, hh = pack(P, ns, 2040); nm = f'bp_{WHO}{gi}'; names.append(nm); tot += W * hh * 4 / 1e6; small += W * hh * 4 / 1e6 * Z * Z; big.append((nm, W, hh))
        if not look: S = paint(P, pos, W, hh); Image.fromarray(S).save(OUT / f'{nm}.webp', quality=76, alpha_quality=80, method=6); Image.fromarray(shrink(S, Z)).save(OUT / f'{nm}s.webp', quality=78, alpha_quality=80, method=6)
        for n in ns:
            p = P[n]; ax = p['w'] / 2 if n in AIR else (p['b'] + p['f']) / 2; ay = p['h'] / 2 if n in AIR else p['h'] - 2; mid = C.get('mid', {}).get(n)
            if mid: z = p['w'] / mid[3]; ax, ay = p['w'] - mid[1] * z, mid[2] * z  # 滚着的（罐子精）：转的中心是罐身正中，不是图正中，不然滚起来一颠一颠
            art[n] = [gi, *pos[n], p['w'], p['h'], round(ax), round(ay), round(p['b'] - ax), round(p['f'] - ax), round(p['cx'] - ax), round(ay - p['cy'])]
    Q = {n: P[n] for n in P if n[0] in FX}
    for n in C['stand']: im = shrink(P[n]['im'], SZ); Q[n] = dict(im=im, w=im.shape[1], h=im.shape[0])
    pos, W, hh = pack(Q, list(Q), 1020); st = {n: [*pos[n], Q[n]['w'], Q[n]['h']] for n in Q}; nm = f'bp_{WHO}_s'; big.append((nm, W, hh)); tot += W * hh * 4 / 1e6; small += W * hh * 4 / 1e6
    for n in Q:
        if n[0] in FX: art[n] = [-1, 0, 0, Q[n]['w'], Q[n]['h'], round(Q[n]['w'] / 2), Q[n]['h'] - 2, 0, 0, 0, Q[n]['h'] - 2]
    if not look:
        Image.fromarray(paint(Q, pos, W, hh)).save(OUT / f'{nm}.webp', quality=78, alpha_quality=80, method=6); js = lambda v: json.dumps(v, separators=(',', ':')).replace('"', "'")
        (R / f'public/js/dun/boss-{WHO}-art.js').write_text(f"// scripts/ship-bosspose.py 写的，别手改。P 每个姿势：[第几张图集, x, y, 宽, 高, 脚底正中 x, y, 后脚, 前脚（从正中量）, 头顶正中 x, 离脚底多高]；H 站着多高；S 道具和顶替的几张在 bp_{WHO}_s 里的位置\nexport const ART = {{ H: {H}, img: {js(names)}, P: {js(dict(sorted(art.items())))}, S: {js(st)} }};\n")
    for q in big:
        for t in ('', 's'): f = OUT / f'{q[0]}{t}.webp'; f.exists() and print(q[0] + t, q[1:], f'{f.stat().st_size // 1024}KB')
    print(f'{len(P)} 张；解开占：大图 {tot:.1f}MB，小图 {small:.1f}MB'); assert look or max(q[2] for q in big) <= 4096, '一张图别超过 4096 高，旧手机放不下：再分一组'
    if tot > 45: print('✗ 太大了（上限 45MB）：少几个姿势，或者 h 改小')
    W = 1960; x = y = 0; can = Image.new('RGB', (W, 9500), (118, 134, 124)); d = ImageDraw.Draw(can)
    for n in P:
        p = P[n]
        if x + p['w'] > W: x, y = 0, y + 470
        Y = y + 450 - p['h']; can.paste(Image.fromarray(p['im'][..., :3]), (x, Y), Image.fromarray(p['im'][..., 3])); d.text((x + 6, Y), n, fill=(255, 255, 0)); [d.ellipse((x + q - 5, y + 445 - 5, x + q + 5, y + 445 + 5), fill=c) for q, c in ((p['b'], (0, 200, 255)), (p['f'], (255, 60, 0)))]; X, YY = x + p['cx'], Y + p['cy']; d.ellipse((X - 5, YY - 5, X + 5, YY + 5), fill=(255, 255, 255)); x += p['w'] + 10
    o = R / f'scripts/mini-test/out/boss/pose_{WHO}.jpg'; o.parent.mkdir(parents=True, exist_ok=True); can.crop((0, 0, W, y + 470)).save(o, quality=85); print(o)
main()
