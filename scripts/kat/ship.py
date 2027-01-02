# 太刀普攻的图：python3 -W ignore scripts/kat/ship.py 底稿 a|b      → art-inbox/2027-01-01-kat/ref/底稿_<版>_<第几张>.png（一张 3×2 六格，照着画正式图）
#                 python3 -W ignore scripts/kat/ship.py 装 小人|正式 → sprites/dun/kt_<版>.webp + public/js/dun/kat-art.js（别手改）
#                 后面写 g m l 只出这几种（巨剑、钝器、光剑），别的照原样留在 kat-art.js 里；KATOUT=文件夹 装到别处（草图屋用，见 room3.sh）
import sys, json, os, re, numpy as np; from scipy import ndimage as nd; sys.path.insert(0, 'scripts/kat'); from pathlib import Path; from skel import *; from moves import MOVES, KEYS, SW; from moves3 import MOVES3, KEYS3, SW3, HIT2; BASE = [v for v in MOVES if v != 'b']; MOVES = {**MOVES, **MOVES3}; KEYS = {**KEYS, **KEYS3}; SW = {**SW, **SW3}
R = Path(__file__).resolve().parents[2]; A = R / 'art-inbox/2027-01-01-kat'; PUB = Path(os.environ.get('KATOUT', R / 'public')); O = PUB / 'sprites/dun'; PX = 2.38; PXV = {'g': 2.0, 'gr': 2.0, 'gx': 2.0, 'x': 2.2, 'mx': 2.2, 'lx': 2.2}; U = 400 / 118; CW = CH = 512  # PX 一个单位画几个像素；U 换成游戏里「原图像素」
def frames(v): m, end, _ = MOVES[v]; f = simulate(m, 0, end); return f, [(t, f(t)) for t in KEYS[v]]
def box(J):  # 小人占多大（单位），底稿里拿来居中
    im = shrink(draw(J, 2, 800, 640, 400, 420)); b = im.getchannel('A').getbbox(); return [(b[0] - 400) / 2, (b[1] - 420) / 2, (b[2] - 400) / 2, (b[3] - 420) / 2]
def cells(v, new=()):  # 每一格脚底原点放在哪儿；画过的照存着的底稿（骨架后来改过一点，画还是照那时的），new 里的几张重新排
    PX = PXV.get(v, 2.38); f = A / f'ref/底稿_{v}.json'; old = json.loads(f.read_text()) if f.exists() and new is not None else {}
    out = []
    for i, (t, J) in enumerate(frames(v)[1]): b = box(J); w = (b[2] - b[0]) * PX; h = (b[3] - b[1]) * PX; o = old.get(f'{i // 6}{i % 6}') if i // 6 not in (new or ()) else None; out.append((i // 6, i % 6, t, J, *(o[1:] if o else (round((CW - w) / 2 - b[0] * PX), round((CH - h) / 2 - b[1] * PX))), w, h))
    return out
def guide(v, only=()):  # only：只重出这几张
    PX = PXV.get(v, 2.38); C = cells(v, only or None); pos = {f'{c[0]}{c[1]}': [c[2], c[4], c[5]] for c in C}
    for s in only or range(C[-1][0] + 1):
        im = Image.new('RGBA', (CW * 3, CH * 2), (0, 0, 0, 0))
        for sh, i, t, J, ox, oy, w, h in C:
            if sh != s: continue
            assert w < CW - 20 and h < CH - 20, (t, w, h); c = shrink(draw(J, PX, CW, CH, ox, oy)); im.alpha_composite(c, (i % 3 * CW, i // 3 * CH)); pos[f'{s}{i}'] = [t, ox, oy]
        im.save(A / f'ref/底稿_{v}_{s}.png'); g = Image.new('RGB', im.size, (236, 238, 242)); g.paste(im, (0, 0), im); g.save(A / f'tmp/底稿_{v}_{s}.jpg', quality=88)
    (A / f'ref/底稿_{v}.json').write_text(json.dumps(pos)); print(v, len(C), '格', C[-1][0] + 1, '张')
def curve(v):  # 每 8 毫秒：盆骨、胸、头的 x y，手、剑尖的 x y，剑尖在身前还是身后
    m, end, _ = MOVES[v]; f = simulate(m, 0, end); L = []
    for t in range(0, end + 1, 8): J = f(t); r = lambda p: [round(float(q), 1) for q in pr(p)]; L.append([*r(J['pel']), *r(J['che']), *r(J['hd']), *r(J['rw']), *r(J['tip']), round(float(J['tip'][2] - J['pel'][2]))])
    return L
def sweep(v):  # 剑挥得最快的那几段：每 2 毫秒 [手 x y, 剑尖 x y, 剑尖在身前（正）还是身后（负）]，刀光照它现算
    m, end, _ = MOVES[v]; out = []
    for a, b in SW[v]: out.append([[round(float(q), 1) for q in (*pr(J['rw']), *pr(J['tip']), J['tip'][2] - J['pel'][2])] for J in (m.pose(t) for t in range(a, b + 1, 2))])
    return out
SWAP = {'b': {3: (9, 158)}, 'g': {27: (10, 1960), 28: (11, 2060)}, 'm': {18: (3, 758), 19: (4, 770), 20: (5, 820), 21: (12, 1070), 22: (1, 1254), 23: (2, 1282)}}  # 第几格改用另一格的画（第几格，第几毫秒）：乙第一下是斜着劈下来的，原来那格剑平着停在矮怪头顶上，换成斜向下的那张
def stick(F, sw, w):  # 骨架和画差几个单位：刀光照画里的手和剑尖挪过去，两格中间匀着过渡，这样光一直贴着剑
    S = 118 / 400
    for (a, b), l in zip(sw, w):
        K = [(f['at'], [f['n'][0] * S, f['n'][1] * S, f['t'][0] * S, f['t'][1] * S]) for f in F if a <= f['at'] <= b]
        K = [(t, [p - q for p, q in zip(A, l[min(len(l) - 1, (t - a) // 2)])]) for t, A in K]
        dl = np.array([[np.interp(a + i * 2, [t for t, _ in K], [float(np.clip(d[j], -26, 26)) for _, d in K]) for j in range(4)] for i in range(len(l))]); dl = nd.gaussian_filter1d(dl, 7, axis=0, mode='nearest')  # 匀开，弧线上不留坑
        for r, q in zip(l, dl):
            h = np.array([r[0] + q[0], r[1] + q[1]]); t = np.array([r[2] + q[2], r[3] + q[3]]); 
            if t[1] > 0 > h[1]: t = h + (t - h) * (-h[1] / (t[1] - h[1]))  # 剑尖不许钻到地下：刀光收短到刚好贴着脚底线
            r[:4] = [round(float(x), 1) for x in (*h, *t)]
    return w
def pack(l, W=2048):
    l = sorted(l, key=lambda t: -t[1].height); x = y = h = 0; pos = {}
    for n, im in l:
        if x + im.width + 8 > W: x = 0; y += h + 8; h = 0  # 隔 8 像素：缩小画残影时才不会漏进旁边那张的边
        pos[n] = (x, y); x += im.width + 8; h = max(h, im.height)
    assert y + h <= 4096, y + h; out = Image.new('RGBA', (W, y + h)); [out.paste(im, pos[n]) for n, im in l]; return out, pos
CAP = {('b', 436): 45.5, ('b', 124): 46.5, ('a', 82): 47.5, ('a', 102): 49, ('a', 298): 47}
SQ = {0: .9, 200: .95, 300: .87}  # 跑步这几格两脚迈得太开（超过身高 45%），腰以下往中间收一点  # 两只脚踝最多隔几个单位（45% 是 51.7）；这几格靴子画得斜，量出来宽一点，再收一点
def stand(im, px, py, k, J, I, v, t):  # 照骨架站稳（art.py 的 plant）；跳在空中的不动
    if v == 'r' and t in SQ: from art import squeeze; I['warp'] = lambda o: squeeze(o, py + pr(J['pel'])[1] * PX / k, py - 8 * PX / k, px + pr(J['pel'])[0] * PX / k, SQ[t]); return I['warp'](im), I
    if J['up'] > 2 or v[-1] == 'r': return im, I
    from art import plant, STAND; im, I = plant(im, px, py, k, J, I, size(J)[0] / .98 * STAND, CAP.get((v, t), 50) if v == 'a' and t < 670 or v == 'b' and t < 940 or v in ('g', 'm', 'l') and t < MOVES[v][2][-1][0] else 99); print('  ', v, t, I.get('站')); return im, I
BORROW = {('g', 29): ('gx', 0)}  # 这一格整格借另一版的那一格（画、空手图、骨架一起借）：被内容审核拦下、自己又剪不好的
def final(v, real):  # 每一格的成品：图（没有剑的人）、盖在剑上的手、脚底原点、头 / 手 / 剑尖在哪儿
    PX = PXV.get(v, 2.38); fix = json.loads((R / 'scripts/kat/位.json').read_text()).get(v, {}) if real else {}; out = []; V = v
    for sh, i, t, J, ox, oy, _, _ in cells(v):
        n = sh * 6 + i; I = {}; v = V; PX = PXV.get(v, 2.38)
        if real and (v, n) in BORROW: v, n_ = BORROW[v, n]; PX = PXV.get(v, 2.38); sh, i, _, J, ox, oy, _, _ = cells(v)[n_]
        got = real and (A / f'out/{v}_{sh}.png').exists()  # 正式图还没到的那张先用小人顶着
        if got and v in TAKE and (A / f'out/空_{v}_{sh}.png').exists():
            import take; im, g, (px, py), I, _ = take.cell(A, v, sh, i, ox, oy, J); k = I['k']
            if J['up'] <= 2 and v[-1] != 'r':
                im, I = stand(im, px, py, k, J, I, v, t)
                if 'warp' in I and g: g = I['warp'](g)
            r = lambda p: [float(q) * PX / k + o for q, o in zip(pr(p), (px, py))]; z = .74 * PX / U / k; lift = J['up'] * CP * PX / k if v[-1] == 'x' and J['up'] > 8 else 0
            out.append(dict(n=n, at=t, im=im, h=g, cut=I['cut'] / z if I['cut'] is not None else ((30 if v == 'g' else 40) if g is None else None), lift=lift, b2=None, px=px, py=py, z=U / PX * k, e=fix.get(f'{sh}{i}', {}).get('head') or r(J['hd']), w=list(I['hand']), t=list(I['tip'] if J['up'] > 2 else take.ground(I['hand'], I['tip'], py, J['wp'], PX / k)), m=list(I['rear']) if I.get('rear') is not None else None)); continue
        if got: from art import cell; im, (px, py), k, _ = cell(A, v, sh, i, ox, oy, fix, J, I); im, I = stand(im, px, py, k, J, I, v, t)
        else: im = shrink(draw(J, PX, CW, CH, ox, oy)); px, py, k = ox, oy, 1.
        if v[-1] == 'x' and J['up'] > 8: lift = J['up'] * CP * PX / k  # 跳起来的那几格：离地多高由游戏里的 h.z 管，图不再抬一遍
        else: lift = 0
        P = lambda p: [float(q) * PX / k + o for q, o in zip(pr(p), (px, py))]; q = fix.get(f'{sh}{i}', {}); w = q.get('hand') or (list(I['hand']) if 'tip' in I else P(J['rw'])); tp = q.get('tip') or (list(I['tip']) if 'tip' in I else P(J['tip'])); hd = q.get('head') or P(J['hd']); g = cut = None
        if got and v in BARE: from bare import strip; im, g, w, cut = strip(im, w, tp, v, n, bare2(v, sh, i, I)); import take; tp = take.aim(w, tp, take.AIM.get((v, n))); tp = list(tp if J['up'] > 2 else take.ground(w, tp, py, 'kat', PX / k))
        out.append(dict(n=n, at=t, im=im, h=g, cut=cut, lift=lift, b2=None if v in BARE or not got else bare2(v, sh, i, I), px=px, py=py, z=U / PX * k, e=hd, w=w, t=tp))
    return out
def bare2(v, sh, i, I):  # 空手的那张（out/空_<版>_<几>.png，Codex 照原图去掉剑画的），只拿来补剑挡住的地方
    from art import raw
    if not (A / f'out/空_{v}_{sh}.png').exists(): return None
    o = raw(A, f'空_{v}', sh, i)[0]; return I['warp'](o) if 'warp' in I else o
TAKE = ('x', 'g', 'm', 'l', *(a + b for a in 'gml' for b in 'rx'))  # 这几版用 take.py（拿空手图一减）
BARE = ('a', 'r')  # 这几版画里的剑去掉，游戏里套手上那把（bare.py）；别的还是连剑一起画的
def slim(C):  # 曲线记成：[一行几个数, 第一行, 后面每行和上一行差多少…]，都乘 10 取整。写法省一半地方（雾海的包快满了），数一个不差，kat-art.js 末尾展开
    k = [[round(x * 10) for x in r] for r in C]; return [len(k[0]), *k[0], *(x - y for a, b in zip(k, k[1:]) for x, y in zip(b, a))]
def ship(real, only=None):
    f = PUB / 'js/dun/kat-art.js'; D = json.loads(re.search(r'/\*D\*/(.*)/\*D\*/', f.read_text(), re.S)[1]) if only else {}
    for v in only or BASE:
        F = []; l = []
        for c in final(v, real):
            n, z, px, py = c['n'], c['z'], c['px'], c['py'] - c['lift']; r = lambda p: [round(float(p[0] - px) * z, 1), round(float(p[1] - py) * z, 1)]; at = lambda b, im: [*r(b[:2]), round(im.width * z, 1), round(im.height * z, 1)]
            b = c['im'].getchannel('A').getbbox(); im = c['im'].crop(b); m = dict(at=c['at'], q=[0, 0, *im.size], p=at(b, im), e=r(c['e']), n=r(c['w']), t=r(c['t'])); c.get('m') and m.update(m=r(c['m'])); l.append((n, im)); F.append(m)
            if c['h']: b = c['h'].getchannel('A').getbbox(); g = c['h'].crop(b); m['h'] = [0, 0, *g.size, *at(b, g)]; l.append((f'h{n}', g))
            elif c['cut'] is not None: m['b'] = 1  # 剑在身子后面
            if c['cut'] is not None: m['c'] = c['cut']  # 剑柄被挡着：真剑从离握的地方多远开始画（真剑图的像素）
        for i, (j, t) in (SWAP.get(v, {}) if real else {}).items(): F[i] = {**F[j], 'at': t, 'q': list(F[j]['q'])}; l = [x for x in l if x[0] not in (i, f'h{i}')]; F[i]['same'] = j
        im, pos = pack(l)
        for n, m in enumerate(F):
            n = m.pop('same', n); m['q'][:2] = pos[n]
            if 'h' in m: m['h'][:2] = pos[f'h{n}']
        w = O / f'kt_{v}.webp'; w.unlink(missing_ok=True); im.save(w, quality=88, alpha_quality=100, method=5); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(O / f'kt_{v}_s.webp', quality=88, alpha_quality=100, method=5); print(v, im.size, w.stat().st_size // 1024, 'KB', len(F), '格'); D[v] = dict(f=F, a=[[*h, *(x for x in HIT2.get(v, ()) if h[1] < x < h[2])] for h in MOVES[v][2]], sw=SW[v], end=MOVES[v][1], c=slim(curve(v)), w=[slim(x) for x in stick(F, SW[v], sweep(v))]) if v[-1] not in 'rx' else dict(f=F)
    f.write_text('// 自动生成（scripts/kat/ship.py 装），别手改。剑客普攻连人一整张画的（a 太刀、r 太刀跑；巨剑 g、钝器 m、光剑 l 图到了再装）：f 一格一格（at 第几毫秒、q 在图上哪儿、p 画在离脚底哪儿、h 盖在剑上的手、b 剑在身后、e 头、n 手、t 剑尖、m 巨剑后面那只拳头），a 每一下的起点 / 打中 / 接下一下，sw 剑挥得最快的那段，c 每 8 毫秒身子和剑尖在哪儿，w 挥剑那几段每 2 毫秒手和剑尖在哪儿\nexport const KAT = /*D*/' + json.dumps(D, separators=(',', ':')) + '/*D*/;\nconst un = (a) => { const n = a[0]; const r = []; for (let i = 1; i < a.length; i += n) r.push(a.slice(i, i + n).map((v, j) => (i > 1 ? r[r.length - 1][j] : 0) + v)); return r.map((q) => q.map((v) => v / 10)); }; for (const k in KAT) { const D = KAT[k]; if (D.c) { D.c = un(D.c); D.w = D.w.map(un); } } /* c、w 存的是和上一行差多少（ship.py 的 slim），这里展开 */\n// 长柄巨剑（hilt.py 出的 柄.json）：少了它整个雾海都打不开\nexport const KH = ' + json.dumps(json.loads((R / 'scripts/kat/柄.json').read_text()), separators=(',', ':')) + ';\n')
if __name__ == '__main__': guide(sys.argv[2], tuple(int(x) for x in sys.argv[3:])) if sys.argv[1] == '底稿' else ship(sys.argv[2] == '正式', sys.argv[3:])
