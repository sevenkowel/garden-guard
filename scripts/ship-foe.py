#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""每日对战的花园怪、坏习惯怪和常用植物的一格格动作（2027-01-01 Codex 画，任务单和原稿 art-inbox/2027-01-01-foe/）切进游戏

  python3 -W ignore scripts/ship-foe.py [normal bat 株_pea …] [看]     不写名字切新到的；「看」只出检查图 mini-test/out/foe/<名字>.png，不写进游戏

怪：走_<名字>.png 六格走路 → <图>_w1…w6；姿_<名字>.png 平时、出招、挨打、往后倒、躺下、正面 → _i _a _hurt _fall _down _face
植物：株_<名字>.png 平时、开始蓄、蓄满、出手、带过去、收回 → _p0…_p5；正_1.png 侧着画的几株的正面 → _p6
光环 环_1…3、闪电和光弹的长条 电_条：一样一张 → battle/<名字>_v2.webp，登记进 redraw.js 的 FX4_ONE（特_<名字>.png 四格的走 ship-fx1231.py）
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
FUR = {'bat': (252, 200, 132), 'balloon': (184, 160, 216)}  # 会飞的：按毛身子的颜色找身子，六格对得准，翅膀和伞怎么动身子都不晃
FLY = {'balloon', 'bat'}; HOP = {'lie', 'violence'}
MOUTH = {'dandelion': [.25, .41], 'tall_nut': [.15, .54], 'duo_pepper': [.4, .62], 'trampoline': [.39, .4], 'growth_flower': [.37, .43], 'pea': [.15, .434], 'star': [.236, .514], 'sunflower': [.47, .36], 'nut': [.13, .54], 'broom': [.17, .7], 'fire_pea': [.23, .52], 'ice_pea': [.17, .48], 'spring': [.08, .45], 'rocket': [.15, .44], 'shield': [.1, .5], 'chef': [.2, .5], 'heart': [.09, .6], 'gold': [.5, .16], 'cherry': [.08, .5], 'corn': [.31, .55], 'brush': [.18, .31], 'kindbell': [.3, .62], 'sprout': [.11, .32], 'comet': [.15, .53], 'clay_nut': [.1, .59], 'company': [.16, .3], 'dragon': [.29, .57], 'clockflower': [.35, .41], 'crown': [.16, .5], 'duo_lotus_root': [.41, .45]}  # 出手那张（_p3）上嘴在哪：看图点的，0～1
D2 = f'{ROOT}/art-inbox/2027-01-01-rest/'  # 后来补的 160 株（株_、醒_、招_）：第一个文件夹里没有就到这里拿
MOUTH |= json.load(open(f'{ROOT}/scripts/plant-mouth.json'))  # 后来补的：嘴（炮口、拳头）的位置，格式一样
try: FIX = json.load(open(D + 'cut.json'))  # 例外：{"走_normal": {"use": "走_normal@2", "k": 1.03, "dx": {"2": 4}}}
except FileNotFoundError: FIX = {}
try: FIX |= json.load(open(D2 + 'cut.json'))
except FileNotFoundError: pass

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

def haze(a):
    """圈圈里剩的一层灰白雾：cut.json 里 "haze": true，半透明、没颜色的浅色成片挖空"""
    c = a[..., :3].astype(int); d = c.max(2) - c.min(2); m = (a[..., 3] < 250) & (a[..., 3] > 0) & (d < 24) & (c.min(2) > 185); lab, n = nd.label(m); sz = nd.sum(m, lab, np.arange(n + 1)); m = nd.binary_dilation(sz[lab] > 120, iterations=2) & (c.min(2) > 120)
    w = ((a[..., 3] > 0) & (d < 50) & (c.min(2) > 135) & (c[..., 0] > c[..., 2] - 14)) | ((a[..., 3] > 0) & (a[..., 3] < 236) & (c.min(2) > 110)) | m; lab, n = nd.label(w); hit = np.unique(lab[m]); m = np.isin(lab, hit[hit > 0]) # 挨着雾的、同样灰白的一起挖（隔着描边的翅膀、铁轨不会连上）
    print('  去雾', int(m.sum()), '像素'); a[m] = 0; return a

# cut.json 里 "one": [3]：这一格只留最大的一块，零碎的不要
# cut.json 里 "dy": {"4": 20}：这一格武器垂得比脚低，脚比最低处高几个像素（原稿上的），按脚踩地
def cells(f, c=3, r=2):
    """一块一块归格：碎块跟着离它最近的那只走，伸出格子的手脚不会切断"""
    a = np.asarray(Image.open(f).convert('RGBA')).copy(); a[a[..., 3] < 12] = 0; a = dig(a, FIX.get(DG.get(f, ''), {}).get('dig', [])); a = haze(a) if FIX.get(DG.get(f, ''), {}).get('haze') else a; H, W = a.shape[:2]; lab, n = nd.label(a[..., 3] > 0, np.ones((3, 3))); ix = np.arange(1, n + 1)
    size = nd.sum(lab > 0, lab, ix); cen = np.array(nd.center_of_mass(lab > 0, lab, ix)); own = np.full(n + 1, -1); top = nd.maximum(a[..., 3], lab, ix); size = np.where(np.asarray(top) < 110, 0, size); big = [i for i in range(n) if size[i] > 6000]  # 几乎看不见的淡印子不算，不然脚会悬空
    for i in big: own[i + 1] = min(r - 1, int(cen[i][0] * r / H)) * c + min(c - 1, int(cen[i][1] * c / W))
    for i in range(n):
        if i not in big and size[i] >= 30: own[i + 1] = min(r - 1, int(cen[i][0] * r / H)) * c + min(c - 1, int(cen[i][1] * c / W))
    out = []
    for k in range(c * r):
        m = own[lab] == k
        if k in FIX.get(DG.get(f, ''), {}).get('one', []): m = lab == max((i + 1 for i in range(n) if own[i + 1] == k), key=lambda j: size[j - 1])  # 只留最大那一块（车底下飘着的灰影子不要）
        q = a.copy(); q[~m] = 0; ys, xs = np.nonzero(m)
        if len(ys) < 4000: raise SystemExit(f'{f} 第 {k + 1} 格没有东西')
        box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); edge = min(box[0], box[1], W - box[2], H - box[3])
        out.append(dict(im=Image.fromarray(q).crop(box), al=m[box[1]:box[3], box[0]:box[2]], box=box, cx=(k % c + .5) * W / c, cy=(k // c + .5) * H / r, area=m.sum(), edge=edge, n=int((own == k).sum())))
    for k, o in enumerate(out): o['line'] = max(q['box'][3] for q in out[k // c * c:k // c * c + c])
    return out

def body(o):  # 身子的横向中心：上面六成的重心（腿怎么迈，身子都在正中）
    m = o['al'][:int(o['al'].shape[0] * .6)]; return np.nonzero(m)[1].mean() + o['box'][0]
def fur(o, n):  # 毛身子的正中和大小（开方）
    a = np.asarray(o['im']).astype(int); m = (np.abs(a[..., :3] - FUR[n]).max(2) < 34) & (a[..., 3] > 200); m = nd.binary_opening(m, iterations=2); m = nd.binary_fill_holes(nd.binary_closing(m, iterations=10)); lab, k = nd.label(m); m = lab == 1 + np.argmax(nd.sum(m, lab, np.arange(1, k + 1))); y, x = np.nonzero(m); return (x.min() + x.max()) / 2 + o['box'][0], (y.min() + y.max()) / 2 + o['box'][1], float(np.sqrt(m.sum()))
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

def src(n):
    m = FIX.get(n, {}).get('use', n) + '.png'; f = next((d + 'out/' + m for d in (D, D2) if os.path.exists(d + 'out/' + m)), D + 'out/' + m); DG[f] = n; return f

def foe(n, write):
    old = Image.open(f'{S}{B[n]}.webp').convert('RGBA'); Z = old.width; om = np.asarray(old)[..., 3] > 24; ys, xs = np.nonzero(om); oh = ys.max() + 1 - ys.min(); oy = (ys.max() + 1 + ys.min()) / 2 - Z * .85; ofoot = ys.max() + 1 - Z * .85
    res = {}; st = 0; X = FIX.get('姿_' + n, {}); P = cells(src('姿_' + n)); s0 = oh / (P[0]['box'][3] - P[0]['box'][1]) * X.get('k', 1); dx = X.get('dx', {})
    f0 = fur(P[0], n) if n in FLY else 0
    def xy(i, o):
        j = dx.get(str(i), 0)
        if n in FLY: return (f0[0] if i == 0 else body(o)) + j, (o['cy'] - oy / s0 if i != 4 else o['box'][3])
        return ((feet(o)[2] if i == 1 else body(o) if i in (0, 2, 5) else (o['box'][0] + o['box'][2]) / 2) + j, o['box'][3] if i in (0, 1, 4, 5) else o['line'])
    for k, im in zip(('i', 'a', 'hurt', 'fall', 'down', 'face'), put(P, s0, Z, 0 if n in FLY else ofoot, xy)): res[k] = im
    X = FIX.get('走_' + n, {}); W = cells(src('走_' + n)); ia = P[0]['area'] * s0 * s0; s = float(np.sqrt(ia / np.median([o['area'] for o in W]))) * X.get('k', 1); dx = X.get('dx', {})
    if n in FLY: fw = [fur(o, n) for o in W]; s = s0 * f0[2] / float(np.median([f[2] for f in fw])); up = (P[0]['cy'] - oy / s0 - f0[1]) * s0; print('  毛身子', [round(f[2] * s) for f in fw], '平时', round(f0[2] * s0))
    def wy(i, o):
        j = dx.get(str(i), 0)
        if n in FLY: return fw[i][0] + j, fw[i][1] + up / s
        return body(o) + j, o['line'] if n in HOP else o['box'][3]
    for i, im in enumerate(put(W, s, Z, 0 if n in FLY else ofoot, wy)): res[f'w{i + 1}'] = im
    if n not in FLY and n not in HOP:
        gap = []
        for i in (0, 3): a, b, _ = feet(W[i]); gap.append(b - a)
        f = [feet(W[i])[1] - feet(W[i])[0] for i in (1, 2, 4, 5)]; one = min(f); st = 2 * (np.mean(gap) - one) * s / Z      # 两脚外边的距离减一只脚的长
        if 'step' in X: st = 2 * X['step'] * s / Z  # 地上还拖着别的（被子、尾巴），量不准：一步在原稿上几个像素
    note = f'{n} 平时缩 {s0:.3f} 走缩 {s:.3f} 一圈走 {st:.2f} 张图宽 离边 {min(o["edge"] for o in P + W)} 碎块 {[o["n"] for o in P + W]} 高 ' + ' '.join(f'{k}:{np.ptp(np.nonzero(np.asarray(v)[..., 3] > 24)[0]) + 1}' for k, v in res.items()); print(note)
    if write:
        for k, im in res.items(): im.save(f'{S}{B[n]}_{k}.webp', quality=86, method=4)
    hs = [np.ptp(np.nonzero(np.asarray(res[f'w{i}'])[..., 3] > 24)[0]) + 1 for i in range(1, 7)]; sheet(n, res, old); return [round(float(st), 3)] + ([] if n in FLY else [round(float(h) / Z, 3) for h in hs])

V2 = set('brush chef cherry clay_nut corn fire_pea heart nut'.split())  # 又重画过一遍的 8 株：老名字已经传上服务器，新的存成 <名字>_v2_p0…、clay_nut_own2（foe-pose.js 的 V2、redraw.js 的 OWN2）；再重画就换成 v3
PN = lambda n: f'plants/{n}' + ('_v2' if n in V2 else '')
NEW = {'clay_nut', 'comet', 'company', 'crown', 'duo_lotus_root', 'growth_flower', 'tall_nut', 'dandelion', 'duo_pepper', 'trampoline'}  # 重新设计的：平时那张、出手那张也换（<名字>_own.webp、_own_b.webp，登记进 redraw.js 的 OWN_ART，全站跟着换）
PEA = dict.fromkeys('iron_pea solar_pea polite_pea candy_pea scholar_pea double_pea fire_pea bamboo_pea timer_pea'.split(), '_own') | {'comet': '_own2'}  # 圆管嘴去掉了的十株（2027-01-01）：图叫 <名>_own_p0…p5，和豌豆一家同一种叫法；彗星射手的 _own 已经用过，叫 _own2
def plant(n, write):
    if n in PEA: return pea_own(f'plants/{n}', '株_' + n, PEA[n], write)
    A = f'plants/{n}'; old = Image.open(f'{S}{A}.webp').convert('RGBA'); Z = old.width; ys, xs = np.nonzero(np.asarray(old)[..., 3] > 24); oh = ys.max() + 1 - ys.min(); ofoot = ys.max() + 1 - Z * .85
    X = FIX.get('株_' + n, {}); P = cells(src('株_' + n)); s = oh / (P[0]['box'][3] - P[0]['box'][1]) * X.get('k', 1); dx = X.get('dx', {}); b0 = body(P[0]) - feet(P[0])[2]
    if n in NEW: s = min(s, Z * .9 / (P[0]['box'][2] - P[0]['box'][0]) * X.get('k', 1))  # 新样子可能比旧的宽，别超出原来的格子
    def xy(i, o): return feet(o)[2] + b0 * 0 + dx.get(str(i), 0), (o['box'][3] - X.get('dy', {}).get(str(i), 0) if i not in X.get('air', []) else o['line'])
    R = put(P, s, Z, ofoot, xy); res = {f'p{i}': im for i, im in enumerate(R)}
    print(f'{n} 缩 {s:.3f} 画布 {R[0].width} 离边 {min(o["edge"] for o in P)} 碎块 {[o["n"] for o in P]} 高 ' + ' '.join(f'{k}:{np.ptp(np.nonzero(np.asarray(v)[..., 3] > 24)[0]) + 1}' for k, v in res.items()))
    if write:
        for k, im in res.items(): im.save(f'{S}{PN(n)}_{k}.webp', quality=86, method=4)
        if n in NEW:
            j = (R[0].width - Z) // 2; t = round(R[0].width * .85 - Z * .85); R[0].crop((j, t, j + Z, t + Z)).save(f'{S}{A}_own{"2" * (n in V2)}.webp', quality=88, method=4); res['p3'].save(f'{S}{A}_own{"2" * (n in V2)}_b.webp', quality=88, method=4)
            p = f'{ROOT}/public/js/redraw.js'; t = open(p).read(); m = re.search(r"OWN_ART = new Set\(\[([^\]]*)\]\)", t); L = sorted(set(re.findall(r"'([^']+)'", m[1])) | {f'plants/{n}'}); open(p, 'w').write(t[:m.start()] + 'OWN_ART = new Set([' + ', '.join(f"'{x}'" for x in L) + '])' + t[m.end():])
    sheet('株_' + n, res, old)

SKINQ = {s['k']: s['p'] for s in json.load(open(f'{ROOT}/scripts/plant-skins.json'))}  # 在卖的皮肤是哪株穿的（190 件）
OUT = 'bowtie cape shades headphones flower_crown mini_crown pirate santa astronaut gold ice rainbow shadow ninja dino bamboo_hat swordsman'.split()
SKINQ |= {f're_{k}': 'pea' for k in OUT} | {'starship': 'pea', 'ninja': 'timer_pea', 'bamboo_hat': 'polite_pea'}  # 弹弓小豆穿的（skins/re_<皮肤>_pea），加两件江湖的
PEASK = {f're_{k}' for k in OUT} | set('starship ninja bamboo_hat twincowboy candymagic sparkherald timekeeper dasheng windshot glacierbeast'.split())  # 圆管嘴去掉了的 27 件：存成 _own_…
def skin(n, write):
    if n in PEASK: return pea_own(f'skins/{n}_{SKINQ[n]}', '皮_' + n, '_own', write)
    """在卖的皮肤补成六格：皮_<皮肤>.png → skins/<皮肤>_<植物>_p0…p5.webp，和平时那张一样高"""
    A = f'skins/{n}_{SKINQ[n]}'; old = Image.open(f'{S}{A}_idle.webp').convert('RGBA'); Z = old.width; ys, xs = np.nonzero(np.asarray(old)[..., 3] > 24); oh = ys.max() + 1 - ys.min(); ofoot = ys.max() + 1 - Z * .85
    X = FIX.get('皮_' + n, {}); P = cells(src('皮_' + n)); s = min(oh / (P[0]['box'][3] - P[0]['box'][1]), Z * .98 / (P[0]['box'][2] - P[0]['box'][0])) * X.get('k', 1); dx = X.get('dx', {})
    R = put(P, s, Z, ofoot, lambda i, o: (feet(o)[2] + dx.get(str(i), 0), o['box'][3] - X.get('dy', {}).get(str(i), 0) if i not in X.get('air', []) else o['line'])); res = {f'p{i}': im for i, im in enumerate(R)}
    print(f'{n} 缩 {s:.3f} 画布 {R[0].width} 旧 {Z} 离边 {min(o["edge"] for o in P)} 碎块 {[o["n"] for o in P]}')
    if write:
        for k, im in res.items(): im.save(f'{S}{A}_{k}.webp', quality=86, method=4)
    sheet('皮_' + n, res, old)

def pea_own(A, name, q, write, old=None):
    """豌豆一家的亲戚和皮肤：六格 → <A><q>_p0…p5.webp，平时 / 出手两张 <A><q>(_idle|_breath|_b).webp；和老图一样高，老图不动"""
    sk = A.startswith('skins/'); old = Image.open(f'{S}{A}{"_idle" if sk else ""}.webp').convert('RGBA'); Z = old.width; ys, xs = np.nonzero(np.asarray(old)[..., 3] > 24); oh = ys.max() + 1 - ys.min(); ofoot = ys.max() + 1 - Z * .85
    X = FIX.get(name, {}); P = cells(src(name)); w0 = P[0]['box'][2] - P[0]['box'][0]; s = min(oh / (P[0]['box'][3] - P[0]['box'][1]), Z * .96 / w0) * X.get('k', 1); dx = X.get('dx', {})
    R = put(P, s, Z, ofoot, lambda i, o: (feet(o)[2] + dx.get(str(i), 0), o['box'][3] - X.get('dy', {}).get(str(i), 0) if i not in X.get('air', []) else o['line'])); res = {f'p{i}': im for i, im in enumerate(R)}
    print(f'{name} 缩 {s:.3f} 画布 {R[0].width} 旧 {Z} 离边 {min(o["edge"] for o in P)} 碎块 {[o["n"] for o in P]} 高 {[round((o["box"][3] - o["box"][1]) * s) for o in P]} 旧高 {oh}')
    if write:
        for k, im in res.items(): im.save(f'{S}{A}{q}_{k}.webp', quality=86, method=4)
        w = max(Z, int(np.ceil((w0 * s + 8) / 8) * 8)); b = R[0].getchannel('A').getbbox(); Y = R[0].width; w = max(w, 2 * (max(b[2] - Y // 2, Y // 2 - b[0]) + 2)); w = min(Y, w + w % 2); j = (Y - w) // 2; t = round(Y * .85 - w * .85)  # 平时那张别的页面直接当图放：画布尽量小，脚还在 85% 高
        R[0].crop((j, t, j + w, t + w)).save(f'{S}{A}{q}{"_idle" if sk else ""}.webp', quality=88, method=4); res['p3'].save(f'{S}{A}{q}{"_breath" if sk else "_b"}.webp', quality=88, method=4)
        p = f'{ROOT}/public/js/redraw.js'; t = open(p).read(); V = 'OWN_SKIN' if sk else 'OWN_ART' if q == '_own' else 'OWN2'; m = re.search(V + r" = new Set\(\[([^\]]*)\]\)", t); L = sorted(set(re.findall(r"'([^']+)'", m[1])) | {A[6:] if sk else A}); open(p, 'w').write(t[:m.start()] + V + ' = new Set([' + ', '.join(f"'{x}'" for x in L) + '])' + t[m.end():])
    sheet(name, res, old)

def awake(n, write):
    """觉醒的重新设计：醒_<名字>.png 四格（平时、蓄力、出招、收回）→ awaken/<名字>_own_a _c _b _r.webp，登记进 art.js 的 AWAKEN4；和旧觉醒图一样高"""
    A = f'awaken/{n}'; old = Image.open(f'{S}{A}_a.webp').convert('RGBA'); Z = old.width; ys, xs = np.nonzero(np.asarray(old)[..., 3] > 24); oh = ys.max() + 1 - ys.min(); ofoot = ys.max() + 1 - Z * .85
    X = FIX.get('醒_' + n, {}); P = cells(src('醒_' + n), 2, 2); s = min(oh / (P[0]['box'][3] - P[0]['box'][1]), Z * .94 / (P[0]['box'][2] - P[0]['box'][0])) * X.get('k', 1); dx = X.get('dx', {}); fly = n in ('thunder_phoenix', 'space_rocket')
    def xy(i, o): return (body(o) if fly else feet(o)[2]) + dx.get(str(i), 0), (o['cy'] + (P[0]['box'][3] - P[0]['cy']) if fly else o['line'] if i in X.get('air', []) else o['box'][3])
    res = dict(zip('acbr', put(P, s, Z, ofoot, xy))); res['a'] = put(P[:1], s, Z, ofoot, xy)[0];  # 平时那张别的页面也直接当图放，画布越小越好
    print(f'{n} 缩 {s:.3f} 画布 {res["a"].width} 旧 {Z} 离边 {min(o["edge"] for o in P)} 碎块 {[o["n"] for o in P]}')
    if write:
        for k, im in res.items(): im.save(f'{S}{A}_own_{k}.webp', quality=88, method=4)
        p = f'{ROOT}/public/js/art.js'; t = open(p).read(); m = re.search(r"AWAKEN4 = new Set\('([^']*)'", t); open(p, 'w').write(t[:m.start(1)] + ' '.join(sorted({*m[1].split(), n})) + t[m.end(1):])
    sheet('醒_' + n, res, old)

def sheet(n, res, old):
    C = 300; L = [('旧', old)] + list(res.items()); c = 7; r = -(-len(L) // c); o = Image.new('RGB', (c * C, r * C), (142, 186, 120)); k0 = C / 1.5 / old.width
    for i, (k, im) in enumerate(L):
        g = im.resize((round(im.width * k0), round(im.height * k0)), Image.LANCZOS); x = i % c * C + C // 2 - g.width // 2; y = i // c * C + round(C * .8 - g.height * .85); o.paste(g, (x, y), g)
        for x in range(i % c * C, i % c * C + C, 4): o.putpixel((x, i // c * C + round(C * .8)), (60, 90, 50))
        for y in range(i // c * C, i // c * C + C, 4): o.putpixel((i % c * C + C // 2, y), (60, 90, 50))
    o.save(f'{LOOK}{n}.png')

def parts(f, own):
    """一张图上几样东西：own(横着几成, 竖着几成) 说这一块归第几样，回来每样一张裁好的图"""
    a = np.asarray(Image.open(f).convert('RGBA')).copy(); a[a[..., 3] < 14] = 0; H, W = a.shape[:2]; lab, n = nd.label(a[..., 3] > 0, np.ones((3, 3))); ix = np.arange(1, n + 1); size = nd.sum(lab > 0, lab, ix); cen = nd.center_of_mass(lab > 0, lab, ix); who = np.full(n + 1, -1)
    for i in range(n):
        if size[i] >= 30: who[i + 1] = own(cen[i][1] / W, cen[i][0] / H)
    out = []
    for k in range(who.max() + 1):
        m = who[lab] == k; q = a.copy(); q[~m] = 0; ys, xs = np.nonzero(m); out.append(Image.fromarray(q).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)))
    return out

ONE = {'环_1': 'fx_aura_sun fx_aura_power fx_aura_goo fx_aura_heart', '环_2': 'fx_aura_crit fx_aura_reach fx_aura_zap fx_aura_frost', '环_3': 'fx_aura_ring_heal fx_aura_ring_frost fx_aura_ring_guard fx_aura_ring_veil fx_aura_ring_haste', '电_条': 'fx_ltn_arc1 fx_ltn_arc2 fx_ltn_arc3 fx_ltn_beam - -', '弹_条': 'fx_gl_tracer fx_gl_arrow', '界_1': 'slot_empty focus_ring ui_xp_orb wall_vine_full'}
def one(n, write):
    """光环（贴地的一片）、闪电和光弹的长条：一样一张 → battle/<名字>_v2.webp，名字登记进 redraw.js 的 FX4_ONE；旧图不动"""
    own = {'环_3': lambda x, y: int(y * 3) * 2 + (int(x * 2) if y < 2 / 3 else 0), '电_条': lambda x, y: int(y * 6), '弹_条': lambda x, y: int(y * 2)}.get(n, lambda x, y: int(y * 2) * 2 + int(x * 2)); L = ONE[n].split(); G = parts(src(n), own); W = 640 if n == '电_条' else 320 if n == '弹_条' else 384
    if len(G) != len(L): raise SystemExit(f'{n} 应该有 {len(L)} 样，认出 {len(G)} 样')
    o = Image.new('RGB', (900, 200 * len(L)), (142, 186, 120)); from PIL import ImageDraw; ImageDraw.Draw(o).rectangle((600, 0, 900, 200 * len(L)), fill=(236, 240, 244))
    for i, (k, g) in enumerate(zip(L, G)):
        if k == '-': continue  # 画得太细，另画了一张（弹_条）
        old = Image.open(f'{S}battle/{k}.webp')
        if n == '界_1':  # 坑、瞄准圈、经验球、藤墙：画布和旧图一样大，东西放在旧图的正中、一样宽，代码里的位置不用动
            l, t0, r, b = old.convert('RGBA').getchannel('A').point(lambda v: 255 * (v > 40)).getbbox(); w = round((r - l) * (.8 if k == 'ui_xp_orb' else 1)); l += (r - l - w) // 2; h = round(g.height * w / g.width); y = round((t0 + b - h) / 2); c = Image.new('RGBA', (old.width, max(old.height, h + 2))); c.alpha_composite(small(g, (w, h)), (l, min(max(0, y), c.height - h)))
        else: g = small(g, (W - 4, round(g.height * (W - 4) / g.width))); c = Image.new('RGBA', (W, g.height + 4)); c.alpha_composite(g, (2, 2))
        print(f'{k} {c.size} 旧 {old.size}')
        if write: c.save(f'{S}battle/{k}_v2.webp', quality=88, method=4)
        for j, im in enumerate((old.convert('RGBA'), c, c)): t = small(im, (280, round(im.height * 280 / im.width))); o.paste(t, (j * 300 + 10, i * 200 + 100 - t.height // 2), t)
        t = small(c, (64, max(1, round(c.height * 64 / c.width)))); o.paste(t, (820, i * 200 + 8), t)
    o.save(f'{LOOK}{n}.png')
    if write:
        p = f'{ROOT}/public/js/redraw.js'; t = open(p).read(); m = re.search(r"FX4_ONE = new Set\(\[([^\]]*)\]\)", t); have = sorted(set(re.findall(r"'([^']+)'", m[1])) | set(L) - {'-'}); open(p, 'w').write(t[:m.start()] + 'FX4_ONE = new Set([' + ', '.join(f"'{x}'" for x in have) + '])' + t[m.end():])

def ult(n, write):
    """大招用的一张大图：招_<名字>.png → awaken/ult_<名字>2.webp（旧图不动），和旧图一样宽"""
    k = n[2:]; o = Image.open(src(n)).convert('RGBA'); a = np.asarray(o).copy(); a[a[..., 3] < 14] = 0; o = Image.fromarray(a); o = o.crop(o.getbbox()); old = Image.open(f'{S}awaken/ult_{k}.webp'); q = max(old.size) / max(o.size); o = small(o, (round(o.width * q), round(o.height * q))); print(n, o.size, '旧', old.size)
    if write: o.save(f'{S}awaken/ult_{k}2.webp', quality=86, method=4)
    c = Image.new('RGB', (1200, 620), (142, 186, 120)); from PIL import ImageDraw; ImageDraw.Draw(c).rectangle((600, 0, 1200, 620), fill=(236, 240, 244)); v = o.copy(); v.thumbnail((590, 610)); c.paste(v, (5, 5), v); c.paste(v, (605, 5), v); c.save(f'{LOOK}{n}.png')

FACE = {'正_1': 'pea fire_pea ice_pea corn dragon shield', '正_2': 'comet'}
def faces(n, write):
    """侧着画的植物转身时露的正面：一张图六株 → plants/<名字>_p6.webp，和平时那张一样高"""
    for k, o in zip(FACE[n].split(), cells(src(n), *((1, 1) if n == '正_2' else ()))):
        old = Image.open(f'{S}plants/{k}.webp').convert('RGBA'); Z = old.width; ys, _ = np.nonzero(np.asarray(old)[..., 3] > 24); s = (ys.max() + 1 - ys.min()) / (o['box'][3] - o['box'][1]) * FIX.get(n, {}).get('k', {}).get(k, 1)
        r = put([o], s, Z, ys.max() + 1 - Z * .85, lambda i, q: (feet(q)[2], q['box'][3]))[0]; print(k, '正面', r.width)
        if write: r.save(f'{S}{PN(k)}_p6.webp', quality=86, method=4)
        sheet('正_' + k, {'p6': r}, old)

def table():
    """foe-art.js：现在有图的都写进去；怪 [一圈走几张图宽, 六格各多高]，植物 [嘴在图上横着、竖着百分之几]"""
    p = f'{ROOT}/public/js/learn/foe-art.js'; F = NUM
    f = ', '.join(f'{k}: {json.dumps(F[k])}' for k in B if k in F and os.path.exists(f'{S}{B[k]}_w1.webp')); own = lambda k: PEA.get(k) if k in PEA and os.path.exists(f'{S}plants/{k}{PEA[k]}_p0.webp') else None; g = ', '.join(f'{k}: {json.dumps(v[:2] + [0, 0, own(k)] if own(k) else v[:2] + [1] * os.path.exists(f"{S}{PN(k)}_p6.webp"))}' for k, v in MOUTH.items() if own(k) or os.path.exists(f'{S}{PN(k)}_p0.webp'))
    ow = lambda k: k in PEASK and os.path.exists(f'{S}skins/{k}_{SKINQ[k]}_own_p0.webp'); h = ', '.join(f'{k[2:]}: {json.dumps(v + [0, SKINQ[k[2:]]] + ["_own"] * ow(k[2:]))}' for k, v in MOUTH.items() if k.startswith('皮_') and (ow(k[2:]) or os.path.exists(f'{S}skins/{k[2:]}_{SKINQ[k[2:]]}_p0.webp')))
    open(p, 'w').write('// 自动生成（scripts/ship-foe.py），别手改：有一格格动作的怪和植物\n// 怪：[走一圈（两步）走几张图宽，六格各有多高（都按平时那张图的宽度算）]；0 是飞的、蹦的，按时间换\nexport const FOES = { ' + f + ' };\n// 植物：出手那一格嘴（炮口、手）在哪：[横着百分之几, 竖着百分之几, 有正面那张的写 1, 0, 图名多出来的一截（_own 是 2027-01-01 去掉圆管嘴的那批）]，子弹从这里出来\nexport const PLANTS = { ' + g + ' };\n// 在卖的皮肤：[嘴横着, 嘴竖着, 0, 哪株植物穿, 图名多出来的一截]\nexport const SKINS = { ' + h + ' };\n')

if __name__ == '__main__':
    A = sys.argv[1:]; look = '看' in A; A = [x for x in A if x != '看']
    if not A:
        A = [n for n in B if os.path.exists(src('走_' + n)) and os.path.exists(src('姿_' + n)) and not (os.path.exists(f'{S}{B[n]}_w1.webp') and os.path.getmtime(f'{S}{B[n]}_w1.webp') > max(os.path.getmtime(src('走_' + n)), os.path.getmtime(src('姿_' + n))))]
        A += [q for q in {os.path.basename(f)[:-4].split('@')[0] for f in glob.glob(D + 'out/株_*.png') + glob.glob(D2 + 'out/株_*.png')} if not (os.path.exists(f'{S}{PN(q[2:])}_p0.webp') and os.path.getmtime(f'{S}{PN(q[2:])}_p0.webp') > os.path.getmtime(src(q)))]
    NUMF = D + 'num.json'; NUM = json.load(open(NUMF)) if os.path.exists(NUMF) else {k: json.loads(v) for k, v in re.findall(r'(\w+): (\[[^\]]*\])', re.search(r'FOES = \{(.*?)\}', open(f'{ROOT}/public/js/learn/foe-art.js', encoding='utf8').read())[1])}  # 量好的步子：没有存档就从上次写好的表里拿回来
    for n in A:
        if n in ONE: one(n, not look)
        elif n in FACE: faces(n, not look)
        elif n.startswith('招_'): ult(n, not look)
        elif n.startswith('醒_'): awake(n[2:], not look)
        elif n.startswith('皮_'): skin(n[2:], not look)
        elif n.startswith('株_'): plant(n[2:], not look)
        else: NUM[n] = foe(n, not look)
    if not look: os.path.isdir(D) and json.dump(NUM, open(NUMF, 'w')); table()
