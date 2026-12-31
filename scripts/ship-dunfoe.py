#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海传说小怪：整张画的动作切进游戏（2027-01-01，TAI-96）。只出图和位置表，还没接进游戏；不写 parts.js
python3 -W ignore scripts/ship-dunfoe.py f_grunt [别的怪…]      切、拼（每只约 10 秒）：图 public/sprites/dun/mp_<怪>.webp、小一号 mp_<怪>s.webp，位置 scripts/dunfoe/<怪>.json
python3 -W ignore scripts/ship-dunfoe.py f_grunt 看              只出全家福 scripts/mini-test/out/foe/<怪>.jpg：红线脚底、蓝点后脚、橙点前脚、白点头顶
python3 -W ignore scripts/ship-dunfoe.py f_grunt 量              量每张比站着那张大几倍，填进 调.json 的 k
原稿 art-inbox/2027-01-01-mobs/out/<待|走|打|倒|特>_<怪>.png，一张六格（3×2），脸朝左，切的时候翻成朝右。
位置表的写法和 boss-<名字>-art.js 一样：[第几张图集, x, y, 宽, 高, 脚底正中 x, y, 后脚, 前脚（从正中量）, 头顶正中 x, 离脚底多高, 身子正中 x]，接的时候能直接用 boss-pose.js。
每张大小差多少写在 scripts/dunfoe/调.json：k 整张放大几倍、nk 单个姿势放大几倍、fix 认错的脚（b、f，切好以后的像素）、drop 去掉不要的碎块"""
import sys, json, importlib.util
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
R = Path(__file__).resolve().parent.parent; IN = R / 'art-inbox/2027-01-01-mobs/out'; OUT = R / 'public/sprites/dun'; TAB = R / 'scripts/dunfoe'
H = {'grunt': 270, 'stump': 290, 'shaman': 290}; Z = 0.7  # 站着多高（大的那份）；小一号是几成
SPEC = {'grunt': 'g0 g1 g2', 'stump': 'b0 b1 b2', 'shaman': 'c0 c1 c2'}  # 嘲笑两张 + 发现敌人；举盾、挡着、被打；举杖、举满、敲地
def names(kind): s = SPEC[kind].split(); return {'待': 'i0 i1 i2 t0 t1 o0'.split(), '走': 'w0 w1 w2 w3 w4 w5'.split(), '打': ['a0', 'a1', 'a2', 'a3', 'a4', s[0]], '倒': 'o1 u0 u1 u2 d0 d1'.split(), '特': [s[1], s[2], 'x0', 'u3', 'v0', 'd2']}
AIR = {'u0', 'u1', 'u2', 'u3', 'v0', 'd2'}
def cells(f):
    a = np.array(Image.open(f).convert('RGBA')).astype(np.float32); al = np.clip((a[..., 3] - 40) / 185, 0, 1) * 255; a[..., 3] = al; h, w = al.shape; m = al > 60
    lab, c = nd.label(nd.binary_dilation(m, iterations=2)); size = nd.sum(m, lab, range(1, c + 1)); cen = nd.center_of_mass(m, lab, range(1, c + 1)); bx = nd.find_objects(lab); own = np.full(c + 1, -1); warn = []
    for i in range(c):
        if size[i] > 6000: own[i + 1] = min(1, int(cen[i][0] / h * 2)) * 3 + min(2, int(cen[i][1] / w * 3)); s = bx[i]; ww, hh = s[1].stop - s[1].start, s[0].stop - s[0].start; (ww > w / 3 * 1.25 or hh > h / 2 * 1.15) and warn.append(f'第 {own[i + 1] + 1} 格可能和旁边连在一起')
        if size[i] > 60 and (bx[i][0].start < 3 or bx[i][1].start < 3 or bx[i][0].stop > h - 3 or bx[i][1].stop > w - 3): warn.append(f'碰到画面边：{[int(v) for v in cen[i]]}')
    big = [i for i in range(c) if own[i + 1] >= 0]
    for i in range(c):  # 小碎块（飘着的绳头、火苗）归最近的那个人
        if own[i + 1] < 0 and size[i] > 40 and big:
            y, x = cen[i]; d = [max(bx[j][1].start - x, x - bx[j][1].stop, 0) + max(bx[j][0].start - y, y - bx[j][0].stop, 0) for j in big]; k = int(np.argmin(d)); own[i + 1] = own[big[k] + 1] if d[k] < 60 else -1
    who = own[lab]; o = []
    for k in range(6):
        b = a.copy(); b[..., 3][who != k] = 0; ys, xs = np.where(b[..., 3] > 30)
        if not len(ys): o.append(None); warn.append(f'第 {k + 1} 格是空的'); continue
        o.append((b[ys.min():ys.max() + 1, xs.min():xs.max() + 1], ys.max() - (k // 3) * h / 2))
    return o, warn
def shrink(b, s):  # 先乘透明度再缩，边上不会发白
    p = b.copy() / 255; p[..., :3] *= p[..., 3:]; w, h = max(1, round(b.shape[1] * s)), max(1, round(b.shape[0] * s)); ch = [np.array(Image.fromarray(p[..., i]).resize((w, h), Image.LANCZOS)) for i in range(4)]; o = np.clip(np.stack(ch, -1), 0, 1); al = np.maximum(o[..., 3:], 1e-4); o[..., :3] = np.clip(o[..., :3] / al, 0, 1); return (o * 255 + 0.5).astype(np.uint8)
def body(A):  # 身子（去掉细的武器）的正中和头顶
    m = nd.binary_opening(A, iterations=7); m = m if m.sum() > 500 else A; ys, xs = np.where(m); top = ys.min(); q = xs[ys < top + max(8, (ys.max() - top) * 0.16)]; return float(xs.mean()), float(q.mean()), float(top)
def big(who):  # 量每个姿势的头比站着时大几倍：拿 i0 的头去别的格子里找，大小、角度都试一遍。躺着、翻过来的量不准，只当参考
    kind = who.split('_')[1]; P = {}
    for sh, ns in names(kind).items():
        f = IN / f'{sh}_{who}.png'
        if f.exists(): P.update({n: c[0] for n, c in zip(ns, cells(f)[0]) if c})
    if 'i0' not in P: return print(who, '还没有 待')
    g = lambda b, s: (lambda o: (o[..., :3].mean(-1).astype(float), o[..., 3] > 128))(shrink(b, s)); D = 0.36; b = P['i0']; A = b[..., 3] > 128; _, cx, cy = body(A); h = b.shape[0]; e = json.loads((TAB / '调.json').read_text()).get(who, {}).get('head') if (TAB / '调.json').exists() else None; y0, y1, x0, x1 = e or (int(cy), int(cy + h * 0.42), int(max(0, cx - h * 0.24)), int(cx + h * 0.24)); H0 = b[y0:y1, x0:x1]; res = {}
    for n, q in P.items():
        I, M = g(q, D); I = np.where(M, I, 90); best = (0, 1, 0); hh, ww = I.shape
        for k in np.arange(0.78, 1.32, 0.03):
            for r in ((-24, -12, 0, 12, 24) if n[0] in 'awox' else (-10, 0, 10) if n[0] in 'igbc' else ()):
                im = Image.fromarray(shrink(H0, D * k)).rotate(r, Image.BICUBIC, expand=True); t = np.array(im).astype(float); w = (t[..., 3] > 200).astype(float); t = t[..., :3].mean(-1); th, tw = t.shape; N = w.sum()
                if N < 80 or th > hh + 20 or tw > ww + 20: continue
                mu = (t * w).sum() / N; tz = (t - mu) * w; sh2 = (hh + th, ww + tw); F = np.fft.rfft2(I, sh2); c = lambda z: np.fft.irfft2(F * np.conj(np.fft.rfft2(z, sh2)), sh2); m1 = c(w) / N; m2 = np.fft.irfft2(np.fft.rfft2(I * I, sh2) * np.conj(np.fft.rfft2(w, sh2)), sh2) / N; v = c(tz) / np.sqrt(np.maximum((m2 - m1 ** 2) * N * (tz ** 2).sum(), 1e3)); z = float(v[:hh, :ww].max())
                if z > best[0]: best = (z, k, r)
        res[n] = best
    A0 = nd.binary_opening(A, iterations=6).sum()
    for sh, ns in names(kind).items(): l = [(n, *res[n]) for n in ns if n in res and res[n][0] > 0]; good = [q[2] for q in l if q[1] > 0.5]; ar = [(nd.binary_opening(P[n][..., 3] > 128, iterations=6).sum() / A0) ** 0.5 for n in ns if n in P]; print(f'{who} {sh}：按头量大 {np.median(good) if good else 0:.2f} 倍，按身子面积量大 {np.median(ar):.2f} 倍 |', ' '.join(f'{n}:{k:.2f}({z:.2f})' for n, z, k, r in l))
def make(who, look):
    kind = who.split('_')[1]; T = json.loads((TAB / '调.json').read_text()) if (TAB / '调.json').exists() else {}; T = T.get(who, {}); P = {}; s0 = None; miss = []
    for sh, ns in names(kind).items():
        f = IN / f'{sh}_{who}.png'
        if not f.exists(): miss.append(sh); continue
        cs, warn = cells(f); [print(f'  ? {sh}_{who}：{w}') for w in warn]
        if s0 is None: s0 = (H[kind] / cs[0][0].shape[0]) if sh == '待' and cs[0] else H[kind] / 330
        for n, c in zip(ns, cs):
            if c is None: continue
            o = shrink(c[0], s0 * T.get('k', {}).get(sh, 1) * T.get('nk', {}).get(n, 1))[:, ::-1]; h, w = o.shape[:2]; A = o[..., 3] > 128; col = np.where(A[int(h - max(6, H[kind] * 0.03)):].any(0))[0]; seg = np.split(col, np.where(np.diff(col) > 10)[0] + 1) if len(col) else [np.array([w // 2])]; seg = [q for q in seg if len(q) > 8] or [col]; F = T.get('fix', {}).get(n, {}); bx, cx, cy = body(A)
            P[n] = dict(im=o, w=w, h=h, bx=bx, b=F.get('b', float(seg[0].mean())), f=F.get('f', float(seg[-1].mean())), cx=cx, cy=cy)
    if miss: print(f'  缺 {who}：{" ".join(miss)}')
    if not P: return
    sp = importlib.util.spec_from_file_location('bp', R / 'scripts/ship-bosspose.py'); src = (R / 'scripts/ship-bosspose.py').read_text().split('def pack(')[1].split('def paint(')[0]; ns = {}; exec('import random\ndef pack(' + src, ns); order = list(P); pos, W, hh = ns['pack'](P, order, 2040)
    art = {}
    for n, p in P.items(): ax = p['bx'] if n in AIR else (p['b'] + p['f']) / 2; ay = p['h'] / 2 if n in AIR and n != 'v0' else p['h'] - 2; art[n] = [0, *map(int, pos[n]), p['w'], p['h'], round(ax), round(ay), round(p['b'] - ax), round(p['f'] - ax), round(p['cx'] - ax), round(ay - p['cy']), round(p['bx'] - ax)]
    if not look:
        S = np.zeros((hh, W, 4), np.uint8)
        for n, (x, y) in pos.items(): S[y:y + P[n]['h'], x:x + P[n]['w']] = P[n]['im']
        Image.fromarray(S).save(OUT / f'mp_{who}.webp', quality=80, alpha_quality=85, method=6); Image.fromarray(shrink(S.astype(np.float32), Z)).save(OUT / f'mp_{who}s.webp', quality=80, alpha_quality=85, method=6)
        (TAB / f'{who}.json').write_text(json.dumps({'H': H[kind], 'img': [f'mp_{who}'], 'P': art}, separators=(',', ':')) + '\n')
        print(f'✓ {who} {len(P)} 个姿势 {W}×{hh}，解开 {W * hh * 4 / 1e6:.1f}MB，{(OUT / f"mp_{who}.webp").stat().st_size // 1024}KB / 小 {(OUT / f"mp_{who}s.webp").stat().st_size // 1024}KB')
    CW = 330; can = Image.new('RGB', (CW * 6, 370 * ((len(P) + 5) // 6)), (118, 134, 124)); d = ImageDraw.Draw(can)
    for i, (n, p) in enumerate(P.items()):
        X, Y = i % 6 * CW, i // 6 * 370; q = art[n]; ox, oy = X + CW // 2 - (round((p['b'] + p['f']) / 2) if n not in AIR else q[5]), (Y + 345 - p['h']) if n not in AIR else Y + 190 - p['h'] // 2; can.paste(Image.fromarray(p['im'][..., :3]), (ox, oy), Image.fromarray(p['im'][..., 3])); d.line((X, Y + 345, X + CW - 8, Y + 345), fill=(190, 60, 50)); d.line((X, Y + 345 - H[kind], X + CW - 8, Y + 345 - H[kind]), fill=(150, 160, 150)); d.text((X + 6, Y + 4), n, fill=(255, 255, 0))
        for v, c in ((p['b'], (0, 200, 255)), (p['f'], (255, 110, 0))): n not in AIR and d.ellipse((ox + v - 4, Y + 341, ox + v + 4, Y + 349), fill=c)
        d.ellipse((ox + p['cx'] - 4, oy + p['cy'] - 4, ox + p['cx'] + 4, oy + p['cy'] + 4), fill=(255, 255, 255))
    o = R / f'scripts/mini-test/out/foe/{who}.jpg'; o.parent.mkdir(parents=True, exist_ok=True); can.save(o, quality=88); print(' ', o)
def page():  # 动作预览页用的位置（public/_mock/雾海小怪重画/动作.html，双击就能看）
    t = {f.stem: json.loads(f.read_text()) for f in sorted(TAB.glob('*_*.json'))}; (R / 'public/_mock/雾海小怪重画/位置.js').write_text('window.TAB=' + json.dumps(t, separators=(',', ':')) + '\n')
if __name__ == '__main__':
    look = '看' in sys.argv; L = [w for w in sys.argv[1:] if w not in ('看', '量')]; '量' in sys.argv and ([big(w) for w in L], sys.exit()); [make(w, look) for w in L]; look or page()
