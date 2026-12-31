#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""每日对战的花园怪、坏习惯怪和常用植物的一格格动作（2027-01-01 Codex 画，任务单和原稿 art-inbox/2027-01-01-foe/）切进游戏

  python3 -W ignore scripts/ship-foe.py [normal bat 株_pea …] [看]     不写名字切新到的；「看」只出检查图 mini-test/out/foe/<名字>.png，不写进游戏

怪：走_<名字>.png 六格走路 → <图>_w1…w6；姿_<名字>.png 平时、出招、挨打、往后倒、躺下、正面 → _i _a _hurt _fall _down _face
植物：株_<名字>.png 平时、开始蓄、蓄满、出手、带过去、收回 → _p0…_p5
大小按「平时」那张和旧图一样高；走路那张没有平时，按身子的面积对。脚都在画布 85% 高，画布大小可以不同，画的时候按宽度的比例放大（和 boss-pose.js 一样）。
步子有多长、每一格有多高是量出来的（两脚分得最开的那两格），写进 public/js/learn/foe-art.js（自动生成，别手改），走多远换一格，脚才不滑；植物出手那张的嘴在哪写在 MOUTH。
"""
import glob, json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = f'{ROOT}/art-inbox/2027-01-01-foe/'; S = f'{ROOT}/public/sprites/'; LOOK = f'{ROOT}/scripts/mini-test/out/foe/'; os.makedirs(LOOK, exist_ok=True)
B = {k: f'battle/zombie_{k}_own' for k in 'normal cone bucket balloon pole bat'.split()} | {k: f'zombies/zombie_{k}_own' for k in 'clone diver duck'.split()} | {k: f'zombies/habit_{k}_own' for k in 'criticized hw_missed lie sneak_game talk_back violence'.split()}
DG = {}
FLY = {'balloon', 'bat'}; HOP = {'lie', 'violence'}
MOUTH = {'pea': [.15, .434], 'star': [.236, .514], 'sunflower': [.47, .36], 'nut': [.13, .54], 'broom': [.17, .7], 'fire_pea': [.23, .52], 'ice_pea': [.17, .48], 'spring': [.08, .45], 'rocket': [.15, .44], 'shield': [.1, .5]}  # 出手那张（_p3）上嘴在哪：看图点的，0～1
try: FIX = json.load(open(D + 'cut.json'))  # 例外：{"走_normal": {"use": "走_normal@2", "k": 1.03, "dx": {"2": 4}}}
except FileNotFoundError: FIX = {}

def small(im, size):
    a = np.asarray(im, 'float32'); al = a[..., 3:] / 255; p = Image.fromarray(np.dstack([a[..., :3] * al, a[..., 3:]]).round().astype('uint8')).resize(size, Image.LANCZOS)
    b = np.asarray(p, 'float32'); k = np.maximum(b[..., 3:] / 255, 1 / 255); return Image.fromarray(np.dstack([(b[..., :3] / k).clip(0, 255), b[..., 3:]]).round().astype('uint8'))

def dig(a, L):
    """胳膊缝里没挖掉的白底：cut.json 里 "dig": [[x, y], …] 点名（原稿上的位置），把那一小块浅色挖空"""
    for x, y in L:
        lab, _ = nd.label((a[..., :3].astype(int).sum(2) > 480) & (a[..., 3] > 0)); k = lab[y, x]
        if not k: raise SystemExit(f'({x}, {y}) 不是浅色')
        m = nd.binary_dilation(lab == k, iterations=3); print('  挖掉', int(m.sum()), '像素'); a[m] = 0
    return a

def cells(f, c=3, r=2):
    """一块一块归格：碎块跟着离它最近的那只走，伸出格子的手脚不会切断"""
    a = np.asarray(Image.open(f).convert('RGBA')).copy(); a[a[..., 3] < 12] = 0; a = dig(a, FIX.get(DG.get(f, ''), {}).get('dig', [])); H, W = a.shape[:2]; lab, n = nd.label(a[..., 3] > 0, np.ones((3, 3))); ix = np.arange(1, n + 1)
    size = nd.sum(lab > 0, lab, ix); cen = np.array(nd.center_of_mass(lab > 0, lab, ix)); own = np.full(n + 1, -1); big = [i for i in range(n) if size[i] > 6000]
    for i in big: own[i + 1] = min(r - 1, int(cen[i][0] * r / H)) * c + min(c - 1, int(cen[i][1] * c / W))
    for i in range(n):
        if i not in big and size[i] >= 30: own[i + 1] = min(r - 1, int(cen[i][0] * r / H)) * c + min(c - 1, int(cen[i][1] * c / W))
    out = []
    for k in range(c * r):
        m = own[lab] == k; q = a.copy(); q[~m] = 0; ys, xs = np.nonzero(m)
        if len(ys) < 4000: raise SystemExit(f'{f} 第 {k + 1} 格没有东西')
        box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); edge = min(box[0], box[1], W - box[2], H - box[3])
        out.append(dict(im=Image.fromarray(q).crop(box), al=m[box[1]:box[3], box[0]:box[2]], box=box, cx=(k % c + .5) * W / c, cy=(k // c + .5) * H / r, area=m.sum(), edge=edge, n=int((own == k).sum())))
    for k, o in enumerate(out): o['line'] = max(q['box'][3] for q in out[k // c * c:k // c * c + c])
    return out

def body(o):  # 身子的横向中心：上面六成的重心（腿怎么迈，身子都在正中）
    m = o['al'][:int(o['al'].shape[0] * .6)]; return np.nonzero(m)[1].mean() + o['box'][0]
def feet(o):  # 踩在地上的那条：最底下一成
    m = o['al'][int(o['al'].shape[0] * .9):]; xs = np.nonzero(m.any(0))[0]; return xs.min() + o['box'][0], xs.max() + o['box'][0], np.nonzero(m)[1].mean() + o['box'][0]

def put(F, s, Z, foot, xy):
    """xy(i, 格) 给出原稿上哪一点放到 (画布正中, 脚底线)；几格同一块画布，够大"""
    need = Z
    P = []
    for i, o in enumerate(F):
        x, y = xy(i, o); l, t, r, b = [(v - q) * s for v, q in zip(o['box'], (x, y, x, y))]; P.append((l, t)); need = max(need, 2 * abs(l) + 4, 2 * abs(r) + 4, (abs(t) + 4) / .85, (b + 2) / .15 if b > 0 else 0)
    Y = int(np.ceil(need / 8) * 8); R = []
    for o, (l, t) in zip(F, P):
        g = small(o['im'], (max(1, round((o['box'][2] - o['box'][0]) * s)), max(1, round((o['box'][3] - o['box'][1]) * s)))); c = Image.new('RGBA', (Y, Y)); c.alpha_composite(g, (max(0, round(Y / 2 + l)), max(0, round(Y * .85 + foot + t)))); R.append(c)
    return R

def src(n): f = D + 'out/' + FIX.get(n, {}).get('use', n) + '.png'; DG[f] = n; return f

def foe(n, write):
    old = Image.open(f'{S}{B[n]}.webp').convert('RGBA'); Z = old.width; om = np.asarray(old)[..., 3] > 24; ys, xs = np.nonzero(om); oh = ys.max() + 1 - ys.min(); oy = (ys.max() + 1 + ys.min()) / 2 - Z * .85; ofoot = ys.max() + 1 - Z * .85
    res = {}; st = 0; X = FIX.get('姿_' + n, {}); P = cells(src('姿_' + n)); s0 = oh / (P[0]['box'][3] - P[0]['box'][1]) * X.get('k', 1); dx = X.get('dx', {})
    def xy(i, o):
        j = dx.get(str(i), 0)
        if n in FLY: return body(o) + j, (o['cy'] - oy / s0 if i != 4 else o['box'][3])
        return ((feet(o)[2] if i == 1 else body(o) if i in (0, 2, 5) else (o['box'][0] + o['box'][2]) / 2) + j, o['box'][3] if i in (0, 1, 4, 5) else o['line'])
    for k, im in zip(('i', 'a', 'hurt', 'fall', 'down', 'face'), put(P, s0, Z, 0 if n in FLY else ofoot, xy)): res[k] = im
    X = FIX.get('走_' + n, {}); W = cells(src('走_' + n)); ia = P[0]['area'] * s0 * s0; s = float(np.sqrt(ia / np.median([o['area'] for o in W]))) * X.get('k', 1); dx = X.get('dx', {})
    def wy(i, o):
        j = dx.get(str(i), 0)
        if n in FLY: return body(o) + j, o['cy'] - oy / s
        return body(o) + j, o['line'] if n in HOP else o['box'][3]
    for i, im in enumerate(put(W, s, Z, 0 if n in FLY else ofoot, wy)): res[f'w{i + 1}'] = im
    if n not in FLY and n not in HOP:
        gap = []
        for i in (0, 3): a, b, _ = feet(W[i]); gap.append(b - a)
        f = [feet(W[i])[1] - feet(W[i])[0] for i in (1, 2, 4, 5)]; one = min(f); st = 2 * (np.mean(gap) - one) * s / Z      # 两脚外边的距离减一只脚的长
        if 'step' in X: st = 2 * X['step'] * s / Z  # 地上还拖着别的（被子、尾巴），量不准：一步在原稿上几个像素
    note = f'{n} 平时缩 {s0:.3f} 走缩 {s:.3f} 一圈走 {st:.2f} 张图宽 离边 {min(o["edge"] for o in P + W)} 碎块 {[o["n"] for o in P + W]} 高 ' + ' '.join(f'{k}:{np.ptp(np.nonzero(np.asarray(v)[..., 3] > 24)[0]) + 1}' for k, v in res.items()); print(note)
    if write:
        for k, im in res.items(): im.save(f'{S}{B[n]}_{k}.webp', quality=86, method=6)
    hs = [np.ptp(np.nonzero(np.asarray(res[f'w{i}'])[..., 3] > 24)[0]) + 1 for i in range(1, 7)]; sheet(n, res, old); return [round(float(st), 3)] + ([] if n in FLY else [round(float(h) / Z, 3) for h in hs])

def plant(n, write):
    A = f'plants/{n}'; old = Image.open(f'{S}{A}.webp').convert('RGBA'); Z = old.width; ys, xs = np.nonzero(np.asarray(old)[..., 3] > 24); oh = ys.max() + 1 - ys.min(); ofoot = ys.max() + 1 - Z * .85
    X = FIX.get('株_' + n, {}); P = cells(src('株_' + n)); s = oh / (P[0]['box'][3] - P[0]['box'][1]) * X.get('k', 1); dx = X.get('dx', {}); b0 = body(P[0]) - feet(P[0])[2]
    def xy(i, o): return feet(o)[2] + b0 * 0 + dx.get(str(i), 0), (o['box'][3] if i not in X.get('air', []) else o['line'])
    R = put(P, s, Z, ofoot, xy); res = {f'p{i}': im for i, im in enumerate(R)}
    print(f'{n} 缩 {s:.3f} 画布 {R[0].width} 离边 {min(o["edge"] for o in P)} 碎块 {[o["n"] for o in P]} 高 ' + ' '.join(f'{k}:{np.ptp(np.nonzero(np.asarray(v)[..., 3] > 24)[0]) + 1}' for k, v in res.items()))
    if write:
        for k, im in res.items(): im.save(f'{S}{A}_{k}.webp', quality=86, method=6)
    sheet('株_' + n, res, old)

def sheet(n, res, old):
    C = 300; L = [('旧', old)] + list(res.items()); c = 7; r = -(-len(L) // c); o = Image.new('RGB', (c * C, r * C), (142, 186, 120)); k0 = C / 1.5 / old.width
    for i, (k, im) in enumerate(L):
        g = im.resize((round(im.width * k0), round(im.height * k0)), Image.LANCZOS); x = i % c * C + C // 2 - g.width // 2; y = i // c * C + round(C * .8 - g.height * .85); o.paste(g, (x, y), g)
        for x in range(i % c * C, i % c * C + C, 4): o.putpixel((x, i // c * C + round(C * .8)), (60, 90, 50))
        for y in range(i // c * C, i // c * C + C, 4): o.putpixel((i % c * C + C // 2, y), (60, 90, 50))
    o.save(f'{LOOK}{n}.png')

def table():
    """foe-art.js：现在有图的都写进去；怪 [一圈走几张图宽, 六格各多高]，植物 [嘴在图上横着、竖着百分之几]"""
    p = f'{ROOT}/public/js/learn/foe-art.js'; F = NUM
    f = ', '.join(f'{k}: {json.dumps(F[k])}' for k in B if k in F and os.path.exists(f'{S}{B[k]}_w1.webp')); g = ', '.join(f'{k}: {json.dumps(v)}' for k, v in MOUTH.items() if os.path.exists(f'{S}plants/{k}_p0.webp'))
    open(p, 'w').write('// 自动生成（scripts/ship-foe.py），别手改：有一格格动作的怪和植物\n// 怪：[走一圈（两步）走几张图宽，六格各有多高（都按平时那张图的宽度算）]；0 是飞的、蹦的，按时间换\nexport const FOES = { ' + f + ' };\n// 植物：出手那一格嘴（炮口、手）在哪：[横着百分之几, 竖着百分之几]，子弹从这里出来\nexport const PLANTS = { ' + g + ' };\n')

if __name__ == '__main__':
    A = sys.argv[1:]; look = '看' in A; A = [x for x in A if x != '看']
    if not A:
        A = [n for n in B if os.path.exists(src('走_' + n)) and os.path.exists(src('姿_' + n)) and not (os.path.exists(f'{S}{B[n]}_w1.webp') and os.path.getmtime(f'{S}{B[n]}_w1.webp') > max(os.path.getmtime(src('走_' + n)), os.path.getmtime(src('姿_' + n))))]
        A += [q for q in {os.path.basename(f)[:-4].split('@')[0] for f in glob.glob(D + 'out/株_*.png')} if not (os.path.exists(f'{S}plants/{q[2:]}_p0.webp') and os.path.getmtime(f'{S}plants/{q[2:]}_p0.webp') > os.path.getmtime(src(q)))]
    NUMF = D + 'num.json'; NUM = json.load(open(NUMF)) if os.path.exists(NUMF) else {}
    for n in A:
        if n.startswith('株_'): plant(n[2:], not look)
        else: NUM[n] = foe(n, not look)
    if not look: json.dump(NUM, open(NUMF, 'w')); table()
