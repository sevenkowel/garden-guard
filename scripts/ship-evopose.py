#!/usr/bin/env python3
# 万象进化「整张画的姿势」切图（12-31）：一张大图里几个姿势 → 按一块一块归格 → 对齐脚和身子 → 拼成一张图集
#   python3 -W ignore scripts/ship-evopose.py [名字…] [看]     名字：blade1…blade8、foe、king、fx、ground、prop；加「看」只出拼图，不写进游戏
#   原图 art-inbox/2026-12-31-evo/out/，出来的图 public/sprites/evo/ps_*.webp，坐标写进 public/js/evo/pose-art.js（别手改）
#   对不准的写 FIX：{ 名字: { 姿势: (右移, 下移, 放大) } }，右移、下移是「站直身高的百分之几」
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{ROOT}/art-inbox/2026-12-31-evo'; OUT = f'{ROOT}/public/sprites/evo'; JS = f'{ROOT}/public/js/evo/pose-art.js'
# 每张大图：几列几行，每格叫什么
SHEET = {
  'R': (4, 2, [f'r{i}' for i in range(8)]), 'A': (3, 2, ['a0', 'a1', 'a2', 'b0', 'b1', 'b2']), 'T': (3, 2, ['t1', 't2', 't3', 'i0', 'i1', 'h0']),
  'U': (3, 2, ['u0', 's0', 's1', 's2', 's3', 'u1']), 'D': (3, 2, ['d0', 'd1', 'e0', 'e1', 'v0', 'h1']),
}
HT = {1: 210, 2: 220, 3: 240, 4: 250, 5: 260, 6: 300, 7: 260, 8: 310}  # 站直多少像素：越大的样子在游戏里画得越大
FIX = json.load(open(f'{SRC}/fix.json')) if os.path.exists(f'{SRC}/fix.json') else {}

def load(n):
    a = np.array(Image.open(f'{SRC}/out/{n}.png').convert('RGBA')); a[a[..., 3] < 10] = 0; return a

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
        if not len(ys): out.append(None); warn.append(f'第{k + 1}格是空的'); continue
        out.append((b, xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        if xs.min() < 3 or ys.min() < 3 or xs.max() > W - 4 or ys.max() > H - 4: warn.append(f'第{k + 1}格碰到图边')
    return out, warn

def core(b):
    """身子中心：把细的（剑、围巾、手脚）磨掉，剩下厚的那块的中心"""
    m = b[..., 3] > 40; d = nd.distance_transform_edt(m); t = d.max(); k = d > t * 0.55; ys, xs = np.where(k); return xs.mean(), ys.mean(), t

def face(b):
    """脸有多大：肉色那一块，用来对大小"""
    r, g, bl, al = [b[..., i].astype(int) for i in range(4)]; m = (al > 200) & (r > 205) & (g > 130) & (g < 205) & (bl > 80) & (bl < 160) & (r - bl > 60); m = nd.binary_opening(m, iterations=2); lab, n = nd.label(m)
    if not n: return 0
    s = nd.sum(m, lab, range(1, n + 1)); return float(np.sqrt(s.max()))

def hero(i, look):
    name = f'blade{i}'; fx = FIX.get(name, {}); P = []; log = []
    for s, (c, r, names) in SHEET.items():
        if not os.path.exists(f'{SRC}/out/{s}{i}.png'): log.append(f'缺 {s}{i}'); continue
        a = load(f'{s}{i}'); cs, warn = cells(a, c, r); log += [f'{s}{i} {w}' for w in warn]
        for k, cc in enumerate(cs):
            if cc: P.append([names[k], s, *cc])
    if not P: return log, None
    # 每张大图一个大小：站着的身高统一成 HT。R 看跑步那几格最高的（弯着腿，站直大约是它的 1.06 倍），别的按 fix.json 的 "R" "A"… 调
    stand = {}
    for n, s, b, x0, y0, x1, y1 in P: stand.setdefault(s, []).append(face(b))
    med = {s: float(np.median([v for v in l if v] or [1])) for s, l in stand.items()}; base = next((p for p in P if p[0] == 'i0'), P[0]); bh = base[6] - base[4]; ref = med[base[1]]
    items = {}
    for n, s, b, x0, y0, x1, y1 in P:
        k = HT[i] / bh * (ref / med[s] if med[s] else 1) * fx.get(s, 1); dx, dy, q = (fx.get(n, []) + [0, 0, 1])[:3] if n in fx else (0, 0, 1); k *= q
        im = Image.fromarray(b[y0:y1, x0:x1]); w, h = max(1, round((x1 - x0) * k)), max(1, round((y1 - y0) * k)); im = im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA'); cx, cy, _ = core(b)
        items[n] = (im, (cx - x0) * k - dx * HT[i] / 100, h - dy * HT[i] / 100)
    json.dump({s: round(ref / v, 3) for s, v in med.items()}, sys.stdout); print('', name, log)
    return log, (name, items, HT[i])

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

def write(tab):
    old = json.loads(re.search(r'PS = (\{.*\});', open(JS).read(), re.S).group(1)) if os.path.exists(JS) else {}; old.update(tab)
    open(JS, 'w').write('// 自动生成（scripts/ship-evopose.py），别手改：每个姿势 [在图集里的 x, y, 宽, 高, 身子中线, 脚底线]，H 是站直多高\nexport const PS = ' + json.dumps(old, separators=(',', ':'), ensure_ascii=False).replace('},"', '},\n"') + ';\n')

if __name__ == '__main__':
    args = sys.argv[1:]; look = '看' in args; names = [a for a in args if a != '看'] or [f'blade{i}' for i in range(1, 9)]; tab = {}
    for n in names:
        if n.startswith('blade'):
            log, r = hero(int(n[5:]), look)
            if not r: print(n, log); continue
            name, items, ht = r; sheet(name, items, ht)
            if look: continue
            s, pos = pack(items); s.save(f'{OUT}/ps_{name}.webp', quality=82, method=6, alpha_quality=88); tab[name] = {'H': ht, 'f': {k: [*pos[k], items[k][0].width, items[k][0].height, round(items[k][1], 1), round(items[k][2], 1)] for k in items}}; print(name, s.size, os.path.getsize(f'{OUT}/ps_{name}.webp') // 1024, 'KB')
    if tab: write(tab)
