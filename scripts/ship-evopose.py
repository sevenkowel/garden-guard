#!/usr/bin/env python3
# 万象进化「整张画的姿势」切图（12-31）：一张大图里几个姿势 → 按一块一块归格 → 对齐脚和身子 → 拼成一张图集
#   python3 -W ignore scripts/ship-evopose.py [名字…] [看]     名字：blade1…blade8、pea1…、head:pea、fx:pea（这条线的弹和特效）、foe、king、fx、ground；加「看」只出拼图，不写进游戏
#   原图 art-inbox/2026-12-31-evo/out/，出来的图 public/sprites/evo/ps_*.webp，坐标写进 public/js/evo/pose-art.js（别手改）
#   对不准的写 FIX：{ 名字: { 姿势: (右移, 下移, 放大) } }，右移、下移是「站直身高的百分之几」
import fcntl, json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ART = os.environ.get('ART', ROOT); SRC = f'{ART}/art-inbox/2026-12-31-evo'; OUT = f'{ROOT}/public/sprites/evo'; JS = f'{ROOT}/public/js/evo/pose-art.js'
# 每张大图：几列几行，每格叫什么
SHEET = {
  'R': (4, 2, [f'r{i}' for i in range(8)]), 'A': (3, 2, ['a0', 'a1', 'a2', 'b0', 'b1', 'b2']), 'T': (3, 2, ['t1', 't2', 't3', 'i0', 'i1', 'h0']),
  'U': (3, 2, ['u0', 's0', 's1', 's2', 's3', 'u1']), 'D': (3, 2, ['d0', 'd1', 'e0', 'e1', 'v0', 'h1']),
  'H': (1, 1, ['h1']),  # 12-31 补画：D 那张里挨打时剑脱手了，用这张代替
}
# 打法不一样的线，有几张大图的格子叫别的名字（和 pose.js 开头写的一样）
Q6 = (3, 2, [f'q{i}' for i in range(6)]); MORE = {'pea': {'Su': (4, 2, [f'x{i}' for i in range(8)]), 'Sd': (4, 2, [f'y{i}' for i in range(8)]), 'A': (3, 2, [f'g{i}' for i in range(6)]), 'U': Q6}, 'fire': {'U': Q6}, 'mush': {'U': Q6}, 'sun': {'U': Q6}, 'ice': {'U': Q6}, 'fam': {'U': Q6}}; MORE['seed'] = {k: MORE['pea'][k] for k in ('Su', 'Sd', 'A')}
def sheets(line): return {**SHEET, **MORE.get(line, {})}
def src(line, s, i): return f'{s}{i}' if line == 'blade' else f'{line}{i}_{s}'  # 原图叫什么
LINES = ('blade', 'pea', 'nut', 'fire', 'mush', 'star', 'sun', 'ice', 'fam', 'seed')
def split(n): m = re.fullmatch(r'([a-z]+)(\d)', n); return (m[1], int(m[2])) if m and m[1] in LINES else None
HT = {1: 210, 2: 220, 3: 240, 4: 250, 5: 260, 6: 300, 7: 260, 8: 310}  # 站直多少像素：越大的样子在游戏里画得越大
BIG = 400; BOOK = ['t1', 't2', 't3', 'i0', 'i1', 'a0', 'a1', 'a2', 'b0', 'b1', 'b2', 'g0', 'g1', 'g2', 'g3', 'e0', 'e1', 'v0']  # 图鉴、装备页里主角画得大，另切一份大的，只有这几个姿势
FIX = json.load(open(f'{SRC}/fix.json')) if os.path.exists(f'{SRC}/fix.json') else {}

def load(n):
    im = Image.open(f'{SRC}/out/{n}.png').convert('RGBA'); im = im.convert('RGBa').resize((410, 410), Image.LANCZOS).convert('RGBA') if n[0] == 'H' or n.endswith('_H') else im; a = np.array(im); a[a[..., 3] < 10] = 0; return a

def cells(a, cols, rows):
    """按连着的一块一块归格：大块看中心在哪一格，碎的跟着最近的大块走。返回每格的整张图（别的格擦掉）和范围"""
    H, W = a.shape[:2]; m = a[..., 3] > 40; lab, n = nd.label(m, np.ones((3, 3))); sl = nd.find_objects(lab); area = nd.sum(m, lab, range(1, n + 1)); big = area > W * H / cols / rows * 0.03
    own = np.zeros(n + 1, int) - 1; cen = nd.center_of_mass(m, lab, range(1, n + 1)); warn = []
    for i in range(n):
        if not big[i]: continue
        cy, cx = cen[i]; own[i + 1] = min(rows - 1, int(cy * rows / H)) * cols + min(cols - 1, int(cx * cols / W)); s = sl[i]
        if s[1].stop - s[1].start > W / cols * 1.45: warn.append(f'第{own[i + 1] + 1}格太宽，可能两个连在一起')
    big_px = np.isin(lab, np.where(own >= 0)[0]); _, (iy, ix) = nd.distance_transform_edt(~big_px, return_indices=True)
    for i in range(n):
        if own[i + 1] < 0: cy, cx = map(int, cen[i]); own[i + 1] = own[lab[iy[cy, cx], ix[cy, cx]]]
    soft = own[lab]; near = own[lab[iy, ix]]; soft = np.where(lab > 0, soft, near); out = []
    for k in range(cols * rows):
        b = a.copy(); b[soft != k] = 0; ys, xs = np.where(b[..., 3] > 40)
        if not len(ys): out.append((b, 0, 0, 1, 1)); warn.append(f'第{k + 1}格是空的'); continue
        out.append((b, xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        if k % cols == cols - 1: # 一排里脚踩的线：取这一排最低点的中间那个；剑垂得比脚低的、跳起来的，都照这条线
            row = [q for q in out[-cols:] if q]; line = float(np.median([q[4] for q in row]))
            for j in range(len(out) - cols, len(out)):
                if out[j]: q = out[j]; out[j] = (*q[:5], q[4] if abs(q[4] - line) < H * 0.008 else line)
        if xs.min() < 3 or ys.min() < 3 or xs.max() > W - 4 or ys.max() > H - 4: warn.append(f'第{k + 1}格碰到图边')
    return out, warn

def core(b):
    """身子中心：把细的（剑、围巾、手脚）磨掉，剩下厚的那块的中心"""
    m = b[..., 3] > 40; d = nd.distance_transform_edt(m); t = d.max(); k = d > t * 0.55; ys, xs = np.where(k); return xs.mean(), ys.mean(), t

def headbox(b, x0, y0, x1, y1):
    """头在哪：从跑步那一格的最上面往下量三成半，左边的剑不要"""
    h = y1 - y0; m = b[..., 3] > 40; cx, *_ = core(b); return b[y0:y0 + int(h * 0.36), int(cx - h * 0.1):int(min(x1, cx + h * 0.24))]

def rate(ref, b, x0, y0, x1, y1, z=0.25):
    """这一格的头是标准头的几倍：拿标准头缩放着去找，看哪个倍数最像（算相关度，1 是一模一样，不会偏爱小的）。返回 (倍数, 多像)"""
    from scipy.signal import fftconvolve
    I = np.array(Image.fromarray(b[y0:y1, x0:x1]).convert('RGBa').resize((int((x1 - x0) * z), int((y1 - y0) * z)), Image.LANCZOS)).astype(float); I = np.pad(I, ((8, 8), (8, 8), (0, 0))); I[..., :3] += (255 - I[..., 3:]) * 0.78; I = I[..., :3]
    R = Image.fromarray(ref).convert('RGBa'); best = (1, -1); f = lambda A, K: fftconvolve(A, K[::-1, ::-1], 'valid')
    for q in np.arange(0.76, 1.5, 0.02):
        t = np.array(R.resize((max(4, round(R.width * z * q)), max(4, round(R.height * z * q))), Image.LANCZOS)).astype(float); M = (t[..., 3] > 200).astype(float); n = M.sum()
        if t.shape[0] >= I.shape[0] or t.shape[1] >= I.shape[1]: continue
        top = bt = bi = 0
        for c in range(3): T = (t[..., c] - (t[..., c] * M).sum() / n) * M; top = top + f(I[..., c], T); bt += (T ** 2).sum(); bi = bi + np.maximum(f(I[..., c] ** 2, M) - f(I[..., c], M) ** 2 / n, 0)
        e = top / np.sqrt(bt * np.maximum(bi, n * 40))
        if e.max() > best[1]: best = (float(q), float(e.max()))
    return best

def hero(line, i, look):
    name = f'{line}{i}'; fx = FIX.get(name, {}); P = []; log = []
    for s, (c, r, names) in sheets(line).items():
        F = src(line, s, i)
        if not os.path.exists(f'{SRC}/out/{F}.png'): (s == 'H') or log.append(f'缺 {F}'); continue
        a = load(F); cs, warn = cells(a, c, r); log += [f'{F} {w}' for w in warn]
        for k, cc in enumerate(cs):
            if cc: P = [p for p in P if p[0] != names[k]]; P.append([names[k], s, *cc])
    if not P: return log, None
    # 每张大图一个大小：站着的身高统一成 HT。R 看跑步那几格最高的（弯着腿，站直大约是它的 1.06 倍），别的按 fix.json 的 "R" "A"… 调
    base = next(p for p in P if p[0] == 'r1'); bh = (base[7] - base[4]) * 1.0; hd = headbox(*base[2:7]); med = {'R': 1, 'Su': 1, 'Sd': 1}; how = {}  # 斜着瞄的两张是在跑步那张上改的，一样大
    for s in 'ATUDH':
        l = sorted([rate(hd, *p[2:7])[::-1] + (p[0],) for p in P if p[1] == s and p[0] in ('a0', 'b0', 'a2', 'i0', 'i1', 'u0', 'u1', 'd1', 'g0', 'g1',  'q0', 'q4', 'q5') or (p[1] == 'H' and s == 'H')], reverse=True)
        if l: med[s] = l[0][1]; how[s] = [(n, round(q, 2), round(v, 2)) for v, q, n in l]
    ref = 1; print(how)
    def cut(ht, only=None):
        items = {}
        for n, s, b, x0, y0, x1, y1, fy in P:
            if only and n not in only: continue
            k = ht / bh * (ref / med[s] if med[s] else 1) * fx.get(s, 1); dx, dy, q = (fx.get(n, []) + [0, 0, 1])[:3] if n in fx else (0, 0, 1); k *= q
            im = Image.fromarray(b[y0:y1, x0:x1]); w, h = max(1, round((x1 - x0) * k)), max(1, round((y1 - y0) * k)); im = im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA'); cx, cy, _ = core(b)
            items[n] = (im, (cx - x0) * k - dx * ht / 100, (fy - y0) * k - dy * ht / 100)
        return items
    json.dump({s: round(ref / v, 3) for s, v in med.items()}, sys.stdout); print('', name, log)
    return log, (name, cut(HT[i]), HT[i], cut(BIG, BOOK))

def pack(items, W=1536):
    """一排一排摆"""
    x = y = rh = 0; pos = {}
    for n, (im, *_) in sorted(items.items(), key=lambda q: -q[1][0].height):
        if x + im.width + 2 > W: x = 0; y += rh + 2; rh = 0
        pos[n] = (x, y); x += im.width + 2; rh = max(rh, im.height)
    H = y + rh; s = Image.new('RGBA', (W, H))
    for n, (x, y) in pos.items(): s.paste(items[n][0], (x, y))
    s = s.crop((0, 0, max(x + items[n][0].width for n, (x, _) in pos.items()), H)); return s, pos

def sheet(name, items, ht):
    """看对得齐不齐：每个姿势画在同一条脚线、同一条身子线上"""
    ns = list(items); c = 8; g = int(ht * 1.9); r = -(-len(ns) // c); s = Image.new('RGB', (g * c, g * r), (206, 202, 184)); d = ImageDraw.Draw(s)
    for i, n in enumerate(ns):
        im, ax, ay = items[n]; X = i % c * g + g // 2; Y = i // c * g + int(g * 0.86); d.line((X - g // 2, Y, X + g // 2, Y), fill=(170, 120, 100)); d.line((X, Y - g, X, Y), fill=(180, 180, 160)); d.line((X - g // 2, Y - ht, X + g // 2, Y - ht), fill=(150, 170, 150)); s.paste(im, (int(X - ax), int(Y - ay)), im); d.text((X - g // 2 + 6, Y + 8), n, fill=(60, 30, 20))
    s.thumbnail((2200, 2200)); s.save(f'{SRC}/看/{name}.jpg', quality=84)

def strip(n, cols, rows, w, h, out, foot=0.9, q=84, names=None):
    """小怪：一排摆开，每格一样大，脚踩在同一条线上（格子高的 foot 处）"""
    a = load(n); cs, warn = cells(a, cols, rows); print(n, warn); N = cols * rows; tall = max(c[4] - c[2] for c in cs); k = h * 0.8 / tall; s = Image.new('RGBA', (w * N, h))
    for i, (b, x0, y0, x1, y1, fy) in enumerate(cs):
        im = Image.fromarray(b[y0:y1, x0:x1]).convert('RGBa'); im = im.resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS).convert('RGBA'); cx, *_ = core(b); X = round(i * w + w / 2 - (cx - x0) * k); X = max(i * w + 1, min((i + 1) * w - im.width - 1, X)); s.paste(im, (X, round(h * foot - (fy - y0) * k)), im)
    s.save(f'{OUT}/{out}.webp', quality=q, method=6); b = Image.new('RGB', s.size, (206, 202, 184)); b.paste(s, (0, 0), s); b.thumbnail((2200, 600)); b.save(f'{SRC}/看/{out}.jpg'); print(out, s.size, os.path.getsize(f'{OUT}/{out}.webp') // 1024, 'KB')

KING = [('K1', ['w0', 'w1', 'w2', 'w3', 'w4', 'w5']), ('K2', ['bolt0', 'bolt1', 'bolt2', 'call', 'hurt', 'dizzy']), ('K3', ['i0', 'i1', 't1', 't2', 't3', 'die'])]
MOBS = {}
def mob(sheet_, cols, rows, who, h=150):
    """小怪：一张大图里一只或两只，各切成一排。大小按正面那格定（走路伸长、倒下摊平的不算），脚踩同一条线"""
    cs, warn = cells(load(sheet_), cols, rows); print(sheet_, warn)
    for k, st, N in who:
        L = cs[st:st + N]; W0 = 6 if N > 8 else 4; tall = float(np.median([c[4] - c[2] for c in L[:W0 + 2]])); z = h * 0.8 / max(tall, max(c[4] - c[2] for c in L) * 0.9); z *= FIX.get('mob', {}).get(k, 1); up = max(0, round(max(c[4] - c[5] for c in L[:-1]) * z - h * 0.1 + 2)); # 会飞的：翅膀扇到脚底下，整排往上抬，不然被格子底边裁掉
        w = round(max(c[3] - c[1] for c in L) * z * 1.06) + 8; s = Image.new('RGBA', (w * N, h))
        for i, (b, x0, y0, x1, y1, fy) in enumerate(L):
            im = Image.fromarray(b[y0:y1, x0:x1]).convert('RGBa').resize((round((x1 - x0) * z), round((y1 - y0) * z)), Image.LANCZOS).convert('RGBA'); cx, *_ = core(b); X = round(i * w + w / 2 - (cx - x0) * z); X = max(i * w + 1, min((i + 1) * w - im.width - 1, X)); s.paste(im, (X, max(0, round(h * 0.9 - (fy - y0) * z) - (up if i < N - 1 else 0))), im)
        s.save(f'{OUT}/m_{k}.webp', quality=84, method=6); v = Image.new('RGB', s.size, (206, 202, 184)); v.paste(s, (0, 0), s); v.save(f'{SRC}/看/m_{k}.jpg'); print(k, s.size, os.path.getsize(f'{OUT}/m_{k}.webp') // 1024, 'KB'); MOBS[k] = N
DASH = ('ice', 'mech', 'shark', 'horse', 'wolf', 'angler')  # 会冲的大王：第三张的第 2 格画的是冲，不是站着
ELITE = ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'bolt0', 'bolt2', 't1', 't2', 'hurt', 'dizzy']
PAL = ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'a0', 'a1', 'i0', 'g0', 'g1', 't2']  # 小帮手（家人线，朝右）：跑 6、出手 2、站着、弹弓 2、正面
def king(ht=300, key='king', elite=False):
    P = []; fx = FIX.get(key, {}); todo = KING if key == 'king' else [(key, PAL)] if key[:3] == 'pal' else [(f'e_{key}', ELITE)] if elite else [(f'k_{key}_{i + 1}', ['dash' if n == 'i1' and key in DASH else n for n in l]) for i, (_, l) in enumerate(KING)]
    for s, names in todo:
        if not os.path.exists(f'{SRC}/out/{s}.png'): print('缺', s); continue
        cs, warn = cells(load(s), 4 if elite else 3, 3 if elite else 2); print(s, warn); bh = float(np.median([c[5] - c[2] for c in cs[:3]])); P += [(n, s, bh, *c) for n, c in zip(names, cs)]
    items = {}
    for n, s, bh, b, x0, y0, x1, y1, fy in P:
        k = ht / bh * fx.get(s[-1] if key != 'king' else s, 1); dx, dy, q = fx.get(n, [0, 0, 1]); k *= q; im = Image.fromarray(b[y0:y1, x0:x1]).convert('RGBa').resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS).convert('RGBA'); cx, *_ = core(b); items[n] = (im, (cx - x0) * k - dx * ht / 100, (fy - y0) * k - dy * ht / 100)
    return items, ht

def grid(a, cols, rows):
    """特效：碎片离得远，直接按格子切"""
    H, W = a.shape[:2]; out = []
    for i in range(cols * rows): b = np.zeros_like(a); y, x = i // cols * H // rows, i % cols * W // cols; b[y:y + H // rows, x:x + W // cols] = a[y:y + H // rows, x:x + W // cols]; ys, xs = np.where(b[..., 3] > 40); out.append((b, xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    return out

def cut3(n, k):
    """刀光三格（圆心对到格子正中）、打中三格"""
    a = load(n); H, W = a.shape[:2]; cw = W // 3; ch = H // 2; z = 300; g = [[a[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw] for c in range(3)] for r in range(2)]
    m = g[0][1][..., 3] > 60; lab, q = nd.label(m); m = lab == 1 + int(np.argmax(nd.sum(m, lab, range(1, q + 1)))); ys, xs = np.where(m); pts = [(xs[ys == y].max(), y) for y in range(ys.min() + 6, ys.max() - 6)]; X = np.array(pts, float) # 外沿：每一行最右边那点，拟合一个圆
    A = np.c_[2 * X, np.ones(len(X))]; cx, cy, c0 = np.linalg.lstsq(A, (X ** 2).sum(1), rcond=None)[0]; r = float(np.sqrt(c0 + cx ** 2 + cy ** 2)); print(n, '圆心', round(cx), round(cy), '半径', round(r), '格', cw, ch)
    big = np.zeros((H + 1200, W + 1200, 4), np.uint8); big[600:600 + H, 600:600 + W] = a; s = Image.new('RGBA', (z * 3, z)); R = r * 1.45
    for i in range(3):
        X0 = 600 + i * cw + cx; Y0 = 600 + cy; b = big[int(Y0 - R):int(Y0 + R), int(X0 - R):int(X0 + R)].copy(); xs0 = np.arange(b.shape[1]) + X0 - R - 600; b[:, (xs0 < i * cw) | (xs0 >= (i + 1) * cw)] = 0; ys0 = np.arange(b.shape[0]) + Y0 - R - 600; b[ys0 >= ch] = 0; s.paste(Image.fromarray(b).convert('RGBa').resize((z, z), Image.LANCZOS).convert('RGBA'), (i * z, 0))
    s.save(f'{OUT}/sl_{k}.webp', quality=84, method=6); z = 160; t = Image.new('RGBA', (z * 3, z)); cs = grid(a, 3, 2); side = max(max(c[3] - c[1], c[4] - c[2]) for c in cs[3:]) * 1.04
    for i, c in enumerate(cs[3:]): mx, my = (c[1] + c[3]) / 2, (c[2] + c[4]) / 2; b = np.zeros((H + 1200, W + 1200, 4), np.uint8); b[600:600 + H, 600:600 + W] = c[0]; t.paste(Image.fromarray(b[int(600 + my - side / 2):int(600 + my + side / 2), int(600 + mx - side / 2):int(600 + mx + side / 2)]).convert('RGBa').resize((z, z), Image.LANCZOS).convert('RGBA'), (i * z, 0))
    t.save(f'{OUT}/hb_{k}.webp', quality=84, method=6); v = Image.new('RGB', (900, 500), (206, 202, 184)); v.paste(s, (0, 0), s); v.paste(t, (0, 320), t); v.save(f'{SRC}/看/fx_{k}.jpg')

def down():
    """乱头怪、老鼠的第 10 格「倒下」：接在切好的九格后面。画得大小不一样，按身子占多少面积对齐"""
    if not os.path.exists(f'{SRC}/out/m_down.png'): return print('缺 m_down')
    for k, c in zip(('tuft', 'rat'), cells(load('m_down'), 2, 1)[0]):
        s = Image.open(f'{OUT}/m_{k}.webp').convert('RGBA'); h = s.height; w = s.width // 9; s = s.crop((0, 0, w * 9, h)); want = float((np.array(s)[:, :w * 6, 3] > 120).sum()) / 6; b, x0, y0, x1, y1, fy = c; z = min((want / (b[..., 3] > 120).sum()) ** 0.5, (w - 4) / (x1 - x0)) * FIX.get('mob', {}).get(k + '_down', 1)
        im = Image.fromarray(b[y0:y1, x0:x1]).convert('RGBa').resize((round((x1 - x0) * z), round((y1 - y0) * z)), Image.LANCZOS).convert('RGBA'); t = Image.new('RGBA', (w * 10, h)); t.paste(s, (0, 0)); t.paste(im, (w * 9 + (w - im.width) // 2, round(h * 0.9) - im.height), im)
        t.save(f'{OUT}/m_{k}.webp', quality=86, method=6); v = Image.new('RGB', t.size, (206, 202, 184)); v.paste(t, (0, 0), t); v.save(f'{SRC}/看/m_{k}.jpg'); MOBS[k] = 10; print(k, t.size, '倒下', im.size)

def ring(n, k, pick):
    """转圈的刀风：画的是斜着看的椭圆，拉回正圆（游戏里转着画、再压扁）"""
    a = load(n); warn = ''; b, x0, y0, x1, y1 = grid(a, 2, 2)[pick]; im = Image.fromarray(b[y0:y1, x0:x1]).convert('RGBa').resize((420, 420), Image.LANCZOS).convert('RGBA'); im.save(f'{OUT}/wr_{k}.webp', quality=84, method=6); v = Image.new('RGB', (420, 420), (206, 202, 184)); v.paste(im, (0, 0), im); v.save(f'{SRC}/看/wr_{k}.jpg'); print(n, (x1 - x0, y1 - y0), warn)

def still(b, x0, y0, x1, y1, out, z=512, tall=0.78):
    """卡片、图鉴用的一张：站在格子 85% 高的地方"""
    k = min(z * tall / (y1 - y0), z * 0.96 / (x1 - x0)); im = Image.fromarray(b[y0:y1, x0:x1]).convert('RGBa').resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS).convert('RGBA'); s = Image.new('RGBA', (z, z)); s.paste(im, ((z - im.width) // 2, round(z * 0.86 - im.height)), im); s.save(f'{OUT}/{out}.webp', quality=84, method=6)

def muzzle(items, ht):
    """端炮的：炮口在哪（离身子中线、脚底线多少像素）。朝炮口的方向找最远的那一点，膝盖和脚不算"""
    out = {}
    for n, (im, ax, ay) in items.items():
        d = {'r': (1, 0), 'x': (1, -1), 'y': (1, 1), 'g': [(1, 0), (1, 0), (1, -1), (1, -1), (1, 1), (1, 1)][int(n[1])] if n[0] == 'g' else None}.get(n[0])
        if not d: continue
        a = np.array(im)[..., 3] > 120; ys, xs = np.where(a); k = (ay - ys > ht * 0.24) & (ay - ys < ht * (1.3 if d[1] < 0 else 0.72)); xs, ys = xs[k], ys[k]; v = xs * d[0] + ys * d[1]; q = v > v.max() - ht * 0.05; out[n] = [round(float(xs[q].mean() - ax), 1), round(float(ys[q].mean() - ay), 1)]
    return out

# 每条线的特效：[图, 几列几行, 切出来一格多宽多高, 几列, 怎么放（mid 正中 / foot 底边对齐）, 一起缩放（row 一排一个大小、all 全部一个大小、each 各自撑满）]
FXS = {'pea': [('B', 4, 2, 'bl', 128, 96, 8, 'mid', 'each'), ('F', 4, 2, 'mz', 128, 120, 8, 'left', 'each'), ('H', 3, 4, 'hi', 160, 160, 3, 'mid', 'row'), ('G', 3, 2, 'gb', 256, 256, 6, 'foot', 'all')],
       'nut': [('B', 4, 2, 'bl', 112, 112, 8, 'mid', 'each'), ('H', 3, 4, 'hi', 160, 160, 3, 'mid', 'row'), ('W', 3, 3, 'wv', 300, 170, 3, 'mid', 'row')],
       'fire': [('B', 4, 2, 'bl', 144, 104, 8, 'mid', 'each'), ('X', 3, 4, 'hi', 200, 200, 3, 'mid', 'row'), ('G', 4, 2, 'gb', 240, 200, 4, 'mid', 'all')],
       'mush': [('B', 1, 8, 'bl', 512, 88, 1, 'long', 'each'), ('H', 3, 4, 'hi', 160, 160, 3, 'mid', 'row'), ('S', 4, 2, 'tb', 170, 340, 4, 'foot', 'row'), ('C', 3, 1, 'cl', 256, 176, 3, 'mid', 'each')],
       'star': [('B', 4, 2, 'bl', 128, 128, 8, 'mid', 'each'), ('H', 3, 4, 'hi', 160, 160, 3, 'mid', 'row'), ('T', 4, 2, 'tr', 176, 128, 8, 'mid', 'each')],
       'sun': [('B', 1, 8, 'bl', 512, 88, 1, 'long', 'each'), ('H', 3, 4, 'hi', 160, 160, 3, 'mid', 'row'), ('G', 3, 2, 'gb', 400, 210, 6, 'mid', 'all')],
       'ice': [('B', 4, 2, 'bl', 136, 80, 8, 'mid', 'each'), ('H', 3, 4, 'hi', 160, 160, 3, 'mid', 'row'), ('G', 3, 2, 'gb', 400, 220, 6, 'mid', 'all')],
       'fam': [('B', 4, 2, 'bl', 88, 80, 8, 'mid', 'each'), ('H', 3, 4, 'hi', 160, 160, 3, 'mid', 'row')]}
def plain(cs):
    """星星：一次飞几十颗，旁边的小碎块去掉才不乱；第 8 颗单独重画过（star_B8）"""
    if os.path.exists(f'{SRC}/out/star_B8.png'): cs[7] = grid(load('star_B8'), 1, 1)[0]
    out = []
    for b, *_ in cs:
        lab, q = nd.label(b[..., 3] > 40); n = nd.sum(lab > 0, lab, range(1, q + 1)); keep = np.isin(lab, 1 + np.where(n > n.sum() * 0.09)[0]); b = b.copy(); b[~nd.binary_dilation(keep, iterations=2)] = 0; ys, xs = np.where(b[..., 3] > 40); out.append((b, xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    return out

def fxs(line):
    for f, c, r, name, w, h, cols, how, sz in FXS[line]:
        if not os.path.exists(f'{SRC}/out/{line}_{f}.png'): print('缺', line, f); continue
        cs = grid(load(f'{line}_{f}'), c, r); cs = plain(cs) if (line, f) == ('star', 'B') else cs
        if (line, f) == ('sun', 'B') and os.path.exists(f'{SRC}/out/sun_B12.png'): cs[:2] = grid(load('sun_B12'), 1, 2)  # 头两条单独重画过：越远越宽的阳光
        W = [q[3] - q[1] for q in cs]; H = [q[4] - q[2] for q in cs]; fit = lambda i: min(w * 0.96 / W[i], h * 0.96 / H[i]); s = Image.new('RGBA', (w * cols, h * (-(-len(cs) // cols))))
        for i, (b, x0, y0, x1, y1) in enumerate(cs):
            g = [i] if sz == 'each' else range(len(cs)) if sz == 'all' else range(i // c * c, i // c * c + c); k = min(fit(j) for j in g); kx, ky = (w / W[i], min(h * 0.96 / H[i], w / W[i] * 1.3)) if how == 'long' else (k, k); im = Image.fromarray(b[y0:y1, x0:x1]).convert('RGBa').resize((max(1, round(W[i] * kx)), max(1, round(H[i] * ky))), Image.LANCZOS).convert('RGBA')  # long：闪电、光柱左右拉满
            X = i % cols * w + (2 if how == 'left' else (w - im.width) // 2); Y = i // cols * h + (h - im.height - 4 if how == 'foot' else (h - im.height) // 2); s.paste(im, (X, Y))
        if name == 'tb':  # 劈下来的雷：第三排玫红（7、8 号），由蓝的那排转色
            t = s.crop((0, h, s.width, h * 2)); a = t.getchannel('A'); H1, S1, V1 = t.convert('RGB').convert('HSV').split(); t = Image.merge('HSV', (H1.point(lambda x: (x + 82) % 256), S1, V1)).convert('RGB').convert('RGBA'); t.putalpha(a); q = Image.new('RGBA', (s.width, h * 3)); q.paste(s, (0, 0)); q.paste(t, (0, h * 2)); s = q
        if (line, name) == ('fire', 'gb'):  # 火凤：第三排金绿（孔雀火，6 号），由第一排转色
            q = Image.new('RGBA', (s.width, h * 3)); q.paste(s, (0, 0)); q.paste(tint(s.crop((0, 0, s.width, h)), 'jade'), (0, h * 2)); s = q
        s.save(f'{OUT}/{name}_{line}.webp', quality=84, method=6); v = Image.new('RGB', s.size, (206, 202, 184)); v.paste(s, (0, 0), s); v.save(f'{SRC}/看/{name}_{line}.jpg'); print(name, line, s.size, os.path.getsize(f'{OUT}/{name}_{line}.webp') // 1024, 'KB')

def tint(im, to):
    """橙火换成蓝火（苍蓝凤火）、金绿火（孔雀火）：亮的地方照样发白发黄，焦土、描边还是深色"""
    a = np.array(im.convert('RGBA')).astype(float); r, g, b = a[..., 0].copy(), a[..., 1].copy(), a[..., 2].copy()
    a[..., 0], a[..., 1], a[..., 2] = (b * 0.75 + g * 0.1, g * 0.85 + b * 0.1 + r * 0.06, r) if to == 'blue' else (g * 0.9 + r * 0.24, r * 0.5 + g * 0.42, b * 0.55)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))

def soft(im, k):
    a = np.array(im).astype(float); m = a[..., :3].mean(2, keepdims=True); a[..., :3] = m + (a[..., :3] - m) * k; return Image.fromarray(a.clip(0, 255).astype(np.uint8))

def zones(names=('sand', 'burn', 'coil', 'set1', 'set2')):
    """地上的三样（12-31）：法老的流沙（一整个圆，画的时候自己转）、跑过的地火（八格一圈）、玉龙围的圈（直的龙身弯成圆，缺口正中朝右）"""
    done = lambda s, n, q=82: (s.save(f'{OUT}/{n}.webp', quality=q, method=6), print(n, s.size, os.path.getsize(f'{OUT}/{n}.webp') // 1024, 'KB'), (v := Image.new('RGB', s.size, (206, 202, 184))).paste(s, (0, 0), s), v.save(f'{SRC}/看/{n}.jpg'))
    has = lambda n: n in names and os.path.exists(f'{SRC}/out/z_{n}.png')
    if has('sand'):
        a = load('z_sand'); ys, xs = np.where(a[..., 3] > 128); im = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); done(soft(im.resize((480, 480), Image.LANCZOS), 0.66), 'fx_sand')  # 收一点颜色：铺一大片，别比人还抢眼
    if has('burn'):
        cs = grid(load('z_burn'), 4, 2); s = Image.new('RGBA', (150 * 4, 124 * 2)); W = float(np.median([q[3] - q[1] for q in cs])); k = 138 / W
        for i, (b, x0, y0, x1, y1) in enumerate(cs):  # 焦土那一条对齐：横着看最底下三成的中间，竖着看脚底
            low = np.where(b[int(y1 - (y1 - y0) * 0.3):y1, :, 3] > 40)[1]; cx = (low.min() + low.max()) / 2; im = Image.fromarray(b[y0:y1, x0:x1]).convert('RGBa').resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS).convert('RGBA'); s.alpha_composite(im, (max(0, round(i % 4 * 150 + 75 - (cx - x0) * k)), max(0, round(i // 4 * 124 + 121 - im.height))))
        done(s, 'fx_burn'); done(tint(s, 'blue'), 'fx_burn_blue'); done(tint(s, 'jade'), 'fx_burn_jade')
    for n in ('set1', 'set2'):  # 四件套放出来的：沙尘暴 / 船、小狼 / 玉龙，各四格；一排里一样大，沙尘暴的脚对齐，别的对身子中间
        if not has(n): continue
        cs = grid(load(f'z_{n}'), 4, 2); w, h = 190, 170; s = Image.new('RGBA', (w * 4, h * 2))
        for r in (0, 4):
            q = cs[r:r + 4]; k = min(w * 0.96 / max(c[3] - c[1] for c in q), h * 0.94 / max(c[4] - c[2] for c in q))
            for i, (b, x0, y0, x1, y1) in enumerate(q):
                im = Image.fromarray(b[y0:y1, x0:x1]).convert('RGBa').resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS).convert('RGBA'); s.alpha_composite(im, (i * w + (w - im.width) // 2, r // 4 * h + (h - im.height - 5 if n == 'set1' else (h - im.height) // 2)))
        done(s, f'fx_{n}')
    if has('coil'):
        cs = grid(load('z_coil'), 1, 3); (b1, x0, y0, x1, y1), (b2, hx0, hy0, hx1, hy1), (b3, tx0, ty0, tx1, ty1) = cs
        def tube(b, x):  # 这一列身子的上下边（背鳍不算）：从下往上量，用肚皮那条边当准
            c = np.where(b[:, x, 3] > 128)[0]; return c.max()
        bot = lambda b, xa, xb: float(np.median([tube(b, x) for x in range(xa, xb)])); full = lambda b, xa, xb: float(np.median([np.ptp(np.where(b[:, x, 3] > 128)[0]) for x in range(xa, xb)]))
        th = full(b1, x0 + 60, x1 - 60) * 0.8; R, wide, pad = 236, 74, 84; S = 2 * (R + pad); k = th / wide  # 图上一像素 = 原图几像素；碰到算挨打的那一圈是 34 宽，这里两倍大
        arc = (2 * np.pi - 1.1) * R * k; ln = lambda q: q[3] - q[1]; mid = lambda b, xa, xb: bot(b, xa, xb) - th / 2
        half = int(pad * k); cut = lambda b, xa, xb, m: np.array(Image.fromarray(np.pad(b, ((half, half), (0, 0), (0, 0)))[int(m):int(m) + 2 * half, xa:xb]).convert('RGBa')).astype(float)
        tail = cut(b3, tx0, tx1 - 3, mid(b3, tx1 - 40, tx1 - 6)); head = cut(b2, hx0 + 3, hx1, mid(b2, hx0 + 6, hx0 + 40)); w = 40  # 尾巴从哪一列接头最顺：背鳍、鳞片对得上的那一列
        at = min(range(tail.shape[1] - 240, tail.shape[1] - w), key=lambda x: np.abs(tail[:, x:x + w] - head[:, :w]).mean()); m = np.linspace(0, 1, w)[None, :, None]; strip = np.concatenate([tail[:, :at], tail[:, at:at + w] * (1 - m) + head[:, :w] * m, head[:, w:]], 1)
        st = (arc + ln(cs[1]) * 0.01) / strip.shape[1]; print('  龙身拉长', round(st, 3))
        N = 2; yy, xx = np.mgrid[0:S * N, 0:S * N]; dx = (xx + 0.5) / N - S / 2; dy = (yy + 0.5) / N - S / 2; d = np.hypot(dx, dy); u = (np.arctan2(dy, dx) - 0.55) % (2 * np.pi); u = np.where(u > 2 * np.pi - 0.3, u - 2 * np.pi, u)
        X = u * R * k / st; Y = half - (d - R) * k; o = np.stack([nd.map_coordinates(strip[..., c], [Y, X], order=1, cval=0) for c in range(4)], -1)
        done(Image.fromarray(o.clip(0, 255).astype(np.uint8), 'RGBa').resize((S, S), Image.LANCZOS).convert('RGBA'), 'fx_coil')

# 挨打只用一张的样子（2027-01-01）：两张里武器换了手、换了边（火焰是手里的火没了），0.1 秒里跳过去又跳回来。用哪张看平时武器在哪一侧，站和跑不一样的照跑步那一侧（多半是跑着挨打）；换了图要重看，脚本自己认不出来
ONE = {'h1': 'pea1 pea2 pea3 pea4 pea5 pea6 fire3 fire4 fire6 fire8 mush8 nut6 sun2 sun3 sun4 sun5 sun6 sun7 fam5', 'h0': 'pea8 star1 star3 star4 star5 star6 star7 ice4'}
# 站着和跑着拿法不一样的三个：两张各归各，[站着用哪张, 跑着用哪张]（跑着那张记成 h2）。别的拿法不一样的，跑着挨打另画了一张 ph_<名字>（hurt 命令切）
TWO = {'sun1': ('h0', 'h1'), 'mush4': ('h0', 'h1'), 'ice6': ('h1', 'h0')}
def one(ps):
    for n, (a, b) in TWO.items():
        f = ps.get(n, {}).get('f')
        if f and 'h2' not in f: A, B = f[a], f[b]; f['h0'] = f['h1'] = A; f['h2'] = B
    for keep, names in ONE.items():
        for n in names.split():
            if n in ps: ps[n]['f']['h0' if keep == 'h1' else 'h1'] = ps[n]['f'][keep]
def write(tab, mobs={}):
    lock = open(f'{SRC}/.写坐标', 'w'); fcntl.flock(lock, fcntl.LOCK_EX)  # 几份一起切时排着队写，不会互相盖掉
    T = open(JS).read() if os.path.exists(JS) else ''; get = lambda n: json.loads(m.group(1)) if (m := re.search(n + r' = (\{.*?\});', T, re.S)) else {}
    old = get('PS'); old.update(tab); one(old); mb = get('MOB'); mb.update(mobs)
    open(JS, 'w').write('// 自动生成（scripts/ship-evopose.py），别手改：每个姿势 [在图集里的 x, y, 宽, 高, 身子中线, 脚底线]，H 是站直多高\nexport const PS = ' + json.dumps(old, separators=(',', ':'), ensure_ascii=False).replace('},"', '},\n"') + ';\n// 重画好的小怪：一排几格\nexport const MOB = ' + json.dumps(mb, separators=(',', ':')) + ';\n')

RUNHURT = {'mush1': ('a', .95), 'mush2': ('a', 1), 'mush3': ('a', .84), 'mush5': ('a', 1), 'mush6': ('a', .87), 'mush7': ('a', 1), 'ice1': ('a', .96), 'ice3': ('a', .94), 'ice5': ('a', 1), 'fam2': ('a', .87), 'fam5': ('a', .92), 'fam6': ('a', .83), 'fam7': ('a', .86), 'fam8': ('b', .93)}  # 跑着挨打：用哪一版、再缩多少（头和跑步时一样大）
def run_hurt(tab):
    """art-inbox/2027-01-01-hurt/out/<名字>_<版>.png → ph_<名字>.webp：武器和跑步时在同一只手、同一侧。画的时候给的标准图是站着那格放大到 800 高，所以照同一个倍数缩回来"""
    ps = json.loads(re.search(r'PS = (\{.*?\});', open(JS).read(), re.S).group(1))
    for n, (v, z0) in RUNHURT.items():
        a = np.array(Image.open(f'{ART}/art-inbox/2027-01-01-hurt/out/{n}_{v}.png').convert('RGBA')); a[a[..., 3] < 10] = 0; lab, m = nd.label(a[..., 3] > 0, np.ones((3, 3))); z = nd.sum(a[..., 3] > 0, lab, range(1, m + 1)); a[np.isin(lab, [q + 1 for q in range(m) if z[q] < 200])] = 0
        ys, xs = np.where(a[..., 3] > 40); x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1; k = ps[n]['f']['i0'][3] / 800 * z0; cx, *_ = core(a)
        o = Image.fromarray(a[y0:y1, x0:x1]).convert('RGBa').resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS).convert('RGBA'); o.save(f'{OUT}/ph_{n}.webp', quality=82, method=6)
        tab[f'ph_{n}'] = {'H': ps[n]['H'], 'f': {'h2': [0, 0, o.width, o.height, round((cx - x0) * k, 1), o.height]}}; print(n, o.size, os.path.getsize(f'{OUT}/ph_{n}.webp') // 1024, 'KB')

def soft_pink(n):
    """老鼠的粉耳朵收一点色：一大堆挤在一起时别比主角还抢眼"""
    f = f'{OUT}/{n}.webp'; a = np.array(Image.open(f).convert('RGBA')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; p = np.clip((np.minimum(r - g, r - b) - 40) / 40, 0, 1) * np.clip((b - g + 25) / 25, 0, 1); m = a[..., :3].mean(2)
    for i, (k, to) in enumerate(((0.5, 0.97), (0.5, 0.9), (0.5, 0.88))): a[..., i] += ((m + (a[..., i] - m) * k) * to - a[..., i]) * p
    Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(f, quality=86, method=6)

if __name__ == '__main__':
    args = sys.argv[1:]; look = '看' in args; names = [a for a in args if a != '看'] or [f'blade{i}' for i in range(1, 9)]; tab = {}
    for n in names:
        if split(n):
            line, no = split(n); log, r = hero(line, no, look)
            if not r: print(n, log); continue
            name, items, ht, book = r; sheet(name, items, ht)
            if look: continue
            s, pos = pack(items); s.save(f'{OUT}/ps_{name}.webp', quality=74, method=6, alpha_quality=80); tab[name] = {'H': ht, 'f': {k: [*pos[k], items[k][0].width, items[k][0].height, round(items[k][1], 1), round(items[k][2], 1)] for k in items}}; tab[name].update({'m': muzzle(items, ht)} if line in ('pea', 'seed') else {}); print(name, s.size, os.path.getsize(f'{OUT}/ps_{name}.webp') // 1024, 'KB')
            s, pos = pack(book, 2000); s.save(f'{OUT}/pg_{name}.webp', quality=72, method=6, alpha_quality=80); tab[f'pg_{name}'] = {'H': BIG, 'f': {k: [*pos[k], book[k][0].width, book[k][0].height, round(book[k][1], 1), round(book[k][2], 1)] for k in book}}; print('  图鉴用', s.size, os.path.getsize(f'{OUT}/pg_{name}.webp') // 1024, 'KB')
            if os.path.exists(f"{SRC}/out/{src(line, 'M', no)}.png"): c = cells(load(src(line, 'M', no)), 3, 1)[0][1]; still(*c[:5], f'st_{n}')
        elif n == 'foe': strip('F1', 3, 3, 150, 150, 'm_tuft'); strip('F2', 3, 3, 170, 150, 'm_rat'); down(); soft_pink('m_rat')
        elif n == 'king':
            items, ht = king(); sheet(n, items, ht)
            if look: continue
            s, pos = pack(items, 2048); s.save(f'{OUT}/ps_king.webp', quality=72, method=6, alpha_quality=80); tab['king'] = {'H': ht, 'f': {k: [*pos[k], items[k][0].width, items[k][0].height, round(items[k][1], 1), round(items[k][2], 1)] for k in items}}; print('king', s.size, os.path.getsize(f'{OUT}/ps_king.webp') // 1024, 'KB')
            if os.path.exists(f'{SRC}/out/K3.png'): c = cells(load('K3'), 3, 2)[0][0]; still(*c[:5], 'st_king')
        elif n == 'hurt': run_hurt(tab)  # 跑着挨打那 14 张
        elif n.startswith('mob:'):  # mob:cone 小怪一张十格
            k = n[4:]; mob(f'm_{k}', 5, 2, [(k, 0, 10)])
        elif n.startswith('two:'):  # two:potato_pumpkin 两只一张，每只八格
            p, q = n[4:].split('_'); mob(f'q_{p}_{q}', 4, 4, [(p, 0, 8), (q, 8, 8)])
        elif n[:4] == 'zone': zones(*([(n[5:],)] if n[4:5] else []))  # zone 或 zone:coil 地上的流沙、地火、龙围的圈
        elif n == 'pals':
            for k in ('pal0', 'pal1', 'pal2', 'pal3'):
                items, ht = king(200, k, True); sheet(k, items, ht)
                if look or not items: continue
                s, pos = pack(items, 1024); s.save(f'{OUT}/ps_{k}.webp', quality=76, method=6, alpha_quality=80); tab[k] = {'H': ht, 'f': {q: [*pos[q], items[q][0].width, items[q][0].height, round(items[q][1], 1), round(items[q][2], 1)] for q in items}}; print(k, s.size, os.path.getsize(f'{OUT}/ps_{k}.webp') // 1024, 'KB')
        elif n[:4] == 'big:' or n[:6] == 'elite:':  # big:cellar 大王三张；elite:dash 强力怪一张
            el = n[0] == 'e'; k = n.split(':')[1]; items, ht = king(210 if el else 300, k, el); sheet(f'大_{k}', items, ht)
            if look: continue
            s, pos = pack(items, 1536 if el else 2048); s.save(f'{OUT}/ps_{k}.webp', quality=74, method=6, alpha_quality=80); tab[k] = {'H': ht, 'f': {q: [*pos[q], items[q][0].width, items[q][0].height, round(items[q][1], 1), round(items[q][2], 1)] for q in items}}; print(k, s.size, os.path.getsize(f'{OUT}/ps_{k}.webp') // 1024, 'KB')
            c = cells(load(f'e_{k}'), 4, 3)[0][2] if el else cells(load(f'k_{k}_3'), 3, 2)[0][0]; still(*c[:5], f'st_{k}', 384)
        elif n == 'fx':
            for k in (1, 2, 3, 5, 7):
                if os.path.exists(f'{SRC}/out/E{k}.png'): cut3(f'E{k}', k)
                if os.path.exists(f'{SRC}/out/W{k}.png'): ring(f'W{k}', k, FIX.get('ring', {}).get(str(k), 0))
        elif n == 'ground':
            a = np.array(Image.open(f'{SRC}/out/G1.png').convert('RGB')).astype(float)
            for ax in (0, 1): # 左右、上下两条边抹到接得上：边上 40 像素慢慢换成对面那条边接过来的颜色
                b = np.moveaxis(a, ax, 0); d = (b[0] - b[-1]) / 2; w = np.linspace(1, 0, 40)[:, None, None]; b[:40] -= d * w; b[-40:] += d * w[::-1]
            Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((800, 800), Image.LANCZOS).save(f'{OUT}/g_court.webp', quality=84, method=6)
            for i, (b, x0, y0, x1, y1, _) in enumerate(cells(load('P1'), 4, 2)[0]):
                im = Image.fromarray(b[y0:y1, x0:x1]); k = min(230 / im.width, 280 / im.height); im.convert('RGBa').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA').save(f'{OUT}/pr_yard{i}.webp', quality=84, method=6)
        elif n.startswith('fx:'): fxs(n[3:])
        elif n.startswith('head'):  # head:pea
            line = n[5:] or 'blade'; b, x0, y0, x1, y1, _ = cells(load(src(line, 'M', 1)), 3, 1)[0][1]; w = x1 - x0; l, t, r, h = {'fam': (.2, .13, .95, .55), 'mush': (0, .1, 1, .52)}.get(line, (0, 0, 1, .43)); im = Image.fromarray(b[y0 + int((y1 - y0) * t):y0 + int((y1 - y0) * h), x0 + int(w * l):x0 + int(w * r)]); im = im.crop(im.getbbox()); im.thumbnail((150, 130), Image.LANCZOS); im.save(f'{OUT}/hd2_{line}.webp', quality=86)
    if tab or MOBS: write(tab, MOBS)
