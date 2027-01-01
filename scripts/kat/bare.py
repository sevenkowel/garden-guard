# 把画死在手里的那把剑去掉（2027-01-01）：游戏里手上拿的是哪把就套哪把，强化光、花纹、光龙也贴着真剑走。出图时 ship.py 自己叫
#   单独看一版干不干净：python3 -W ignore scripts/kat/bare.py a [格,格] → art-inbox/2027-01-01-kat/tmp/空手_a_<几>.png（没有剑的人、套上真剑的样子）
#   G：每一格护手在哪儿、手到哪儿。沿着「手 → 剑尖」量（像素，手心是 0，往剑尖是正的）：
#     (护手从几, 到几, 护手正中偏多少, 手从几, 到几[, 手偏多少])；手从几写 None = 剑柄尾巴被胳膊挡着；第一个写 None = 剑在身子后面（从几开始去、多亮才算剑）
import sys; sys.path.insert(0, 'scripts/kat'); import numpy as np; from PIL import Image; from scipy import ndimage as nd; R = __import__("pathlib").Path(__file__).resolve().parents[2]
N = None
G = {'a': [(2, 15, -2, N, 1), (3, 15, -7, N, 3), (-3, 16, 3, N, -3, 1), (2, 15, 5, N, 3), (2, 18, -1, N, 9, 0), (N, 46, 150), (N, 37, 120), (N, 17, 120), (4, 25, 7, N, 14, 7), (1, 19, 9, N, 8), (-1, 14, 4, N, 0), (14, 31, -8, -1, 20), (27, 42, -5, N, 24), (14, 33, -4, N, 9), (17, 39, -10, N, 17), (1, 22, 10, N, 8), (8, 28, 8, N, 15), (3, 23, -9, -18, 5), (6, 24, -8, -10, 10), (7, 24, -7, -9, 11), (6, 20, -8, -19, 6), (1, 18, 9, N, 6), (3, 20, 8, -9, 6), (5, 19, -8, -14, 5), (6, 26, -4, -18, 8), (14, 34, -6, -7, 16), (25, 43, -4, 3, 25), (9, 25, 4, N, 9), (8, 27, 3, -14, 8), (-2, 14, 8, -27, -3)],
     'r': [(11, 28, -13, -17, 9), (4, 23, -11, -22, 5), (7, 25, -13, -20, 8), (10, 26, -12, -17, 10), (14, 34, -14, -13, 16), (5, 23, -11, -20, 8)]}
PUT = {('a', 2): (-4, 9), ('a', 4): (5, -17), ('a', 8): (10, -14)}  # 真剑还要挪几个像素
CUT = {('a', 20): 12}  # 剑柄尾巴会挡住脸的，握着的那截以下不画
def strip(im, hand, tip, v, n, fill=None):  # fill 空手的那张。返回 (没有剑的人, 盖在剑上的手, 剑柄握的地方, 真剑图上从离握的地方几个像素开始画——剑柄被胳膊、头挡着的那几格)。hand、tip 是这张图上的像素
    a = np.asarray(im).copy(); h, w = a.shape[:2]; yy, xx = np.indices((h, w)); d = np.subtract(tip, hand).astype(float); L = np.hypot(*d); d /= L; u = (xx - hand[0]) * d[0] + (yy - hand[1]) * d[1]; s = -(xx - hand[0]) * d[1] + (yy - hand[1]) * d[0]
    rgb = a[..., :3].astype(int); sat = rgb.max(2) - rgb.min(2); lum = rgb.mean(2); al = a[..., 3]; g = G[v][n]; back = g[0] is None
    if back: u1 = g[1]; sg = 0
    else: g0, g1, sg, f0, f1, *fs = g; fs = fs[0] if fs else sg; u1 = g1 - 3
    mid = sg * np.clip(1 - u / L, 0, 1)  # 护手正中到剑尖的那条线
    zone = (u > u1) & (u < L + 16) & (abs(s - mid) < 14 + 8 * np.sin(np.clip(u / L, 0, 1) * np.pi)) & (al > 0); gray = zone & (sat < 42) & (lum > (g[2] if back else 70)) & (al > 60)
    lb, k = nd.label(nd.binary_opening(gray, iterations=1)); sz = nd.sum(np.ones_like(lb), lb, range(k + 1)); near = np.zeros(k + 1, bool)
    for i in range(1, k + 1): q = lb == i; near[i] = back or (sz[i] > 60 and np.percentile(abs((s - mid)[q]), 30) < 12)
    m = near[lb] & zone; m = nd.binary_fill_holes(nd.binary_closing(m, iterations=4)) & zone; m |= nd.binary_dilation(m, iterations=4) & zone & ((lum < 120) | (al < 250) | (sat < 42)) & ((u > u1 + 30) | (not back))
    if not back: m |= (((u - (g0 + g1) / 2) / ((g1 - g0) / 2 + 3.5)) ** 2 + ((s - sg) / 24) ** 2 < 1) & (al > 0)  # 护手是个椭圆
    rest = (al > 40) & ~m; keep = nd.binary_erosion(rest & (al > 200), iterations=1); f = a[..., :3].astype(float); W = lambda o: np.stack([nd.gaussian_filter(np.where(o, c0[..., c], f[..., c]) * (o | keep), 2.2) for c in range(3)], -1) / np.maximum(nd.gaussian_filter((o | keep).astype(float), 2.2), 1e-3)[..., None]
    if fill is not None:  # 先和原图对齐（只看剑旁边一圈），再把剑挡住的地方搬过来
        b = np.asarray(fill).astype(float); ring = nd.binary_dilation(m, iterations=22) & ~nd.binary_dilation(m, iterations=3); R = 14; ys, xs = np.nonzero(ring); A0 = np.concatenate([f, al[..., None] * 1.5], -1); B0 = np.pad(np.concatenate([b[..., :3], b[..., 3:] * 1.5], -1), ((R, R), (R, R), (0, 0))); A0[al < 30, :3] = 128; B0[B0[..., 3] < 45, :3] = 128; best = min((float(np.minimum(abs(A0[ys, xs] - B0[ys + R + dy, xs + R + dx]), 60).mean()), dy, dx) for dy in range(-R, R + 1, 1) for dx in range(-R, R + 1, 1)); _, dy, dx = best; b = np.pad(b, ((R, R), (R, R), (0, 0)))[R + dy:R + dy + h, R + dx:R + dx + w]; print(f'   {v}{n} 补图差 {best[0]:.0f} 挪 {dx},{dy}'); D = np.maximum(abs(b[..., :3] - f).max(2), abs(b[..., 3] - al)); tail = np.zeros_like(m) if back or f0 is None else (u > -60) & (u < f0 + 1) & (abs(s - sg) < 17) & (al > 0) & nd.binary_opening(nd.gaussian_filter(D, .8) > 42, iterations=1)  # 露在拳头后面的剑柄也换掉
        m = (zone if back else m) | nd.binary_dilation(tail, iterations=1); m = nd.binary_dilation(m, iterations=2) if best[0] < 10 else m; over = m & (b[..., 3] > 24); mix = b[..., :3]; av = b[..., 3]
    else:
        left = np.zeros((h, w), bool); right = left.copy(); ys, xs = np.nonzero(m)  # 没有空手图：剑两边都有身子的地方 = 剑盖在身上，照旁边的颜色补
        for r in range(1, 48):
            for sgn, t in ((-1, left), (1, right)):
                Y = np.round(ys + sgn * r * d[0]).astype(int); X = np.round(xs - sgn * r * d[1]).astype(int); ok = (Y >= 0) & (Y < h) & (X >= 0) & (X < w); t[ys[ok], xs[ok]] |= rest[Y[ok], X[ok]]
        over = nd.binary_opening(m & left & right & (not back), iterations=1); idx = nd.distance_transform_edt(~keep, return_indices=True)[1]; c0 = f[idx[0], idx[1]]; mix = W(over); av = np.full((h, w), 255.)
    out = a.copy(); out[m] = 0; out[over, :3] = np.clip(mix[over], 0, 255).astype(np.uint8); out[over, 3] = av[over].astype(np.uint8); lb, k = nd.label(nd.binary_opening(out[..., 3] > 60, iterations=2)); sz = nd.sum(np.ones_like(lb), lb, range(k + 1)); big = (sz >= 260)[lb] & (lb > 0); out[~nd.binary_dilation(big, iterations=3)] = 0
    if back: return Image.fromarray(out), None, hand, 40
    e = lambda x, lo, hi: np.clip(np.minimum(x - lo, hi - x) / 1.4 + .5, 0, 1); win = e(u, -60 if f0 is None else f0, f1) * np.where(u > g0 - 1, e(s, fs - 10, fs + 10), e(s, sg - 20, sg + 20)); o = a.copy(); o[..., 3] = (o[..., 3] * win).astype(np.uint8)
    g0 = g0 - 11 * min(1, L / 205); ax, ay = PUT.get((v, n), (0, 0)); return Image.fromarray(out), Image.fromarray(o), [hand[0] + g0 * d[0] - sg * d[1] + ax, hand[1] + g0 * d[1] + sg * d[0] + ay], CUT.get((v, n), 12 if f0 is None else None)  # 朝着镜头缩短的，护手离手也近
def wear(c, reg='b'):  # 套上真剑（和游戏里同一个摆法），看合不合适
    import json, re; s = (R / 'public/js/dun/wk-art.js').read_text(); q = json.loads(re.search(rf'"{reg}_katana":(\[.*?\])', s)[1]); w = Image.open(R / f'public/sprites/dun/wd_{reg}_katana.webp').convert('RGBA').crop((int(q[0]), int(q[1]), int(q[0] + q[2]), int(q[1] + q[3])))
    d = np.subtract(c['t'], c['w']).astype(float); L = np.hypot(*d); lx, ly = q[6] - q[4], q[10] - q[5]; f = -1 if d[0] < 0 else 1; a = np.arctan2(d[1], d[0]) - f * np.arctan2(ly, lx); z = K / c['z'] * 1.0; S = float(np.clip(L / (np.hypot(lx, ly) * z), .35, 1.2)); ex = np.array([np.cos(a), np.sin(a)]) * z * S; ey = np.array([-np.sin(a), np.cos(a)]) * z * f; M = np.linalg.inv(np.array([ex, ey]).T); o = np.array([q[4], q[5]]) - M @ np.array(c['w']); w = w if c.get('cut') is None else Image.fromarray(np.where((np.arange(w.width) < q[4] + c['cut'])[None, :, None], 0, np.asarray(w)).astype(np.uint8)); g = w.transform(c['im'].size, Image.AFFINE, (M[0, 0], M[0, 1], o[0], M[1, 0], M[1, 1], o[1]), Image.BICUBIC); im = Image.new('RGBA', c['im'].size, (0, 0, 0, 0))
    for x in ((g, c['im']) if c['h'] is None else (c['im'], g, c['h'])): im.alpha_composite(x)
    return im, S
K = .74  # 真剑图 1 像素 = 几个「原图像素」（rigOf 的 k ÷ 118/400）
if __name__ == '__main__':
    import pickle, ship; from ship import R, A; v = sys.argv[1]; C = pickle.load(open(A / f'tmp/fin_{v}.pkl', 'rb')); ids = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else range(len(C)); regs = sys.argv[3] if len(sys.argv) > 3 else 'b'; O = []
    for i in ids:
        c = C[i]; raw = c['im']; im, h, w, cut = strip(raw, c['w'], c['t'], v, i, c.get('b2')); c = {**c, 'im': im, 'h': h, 'w': w, 'cut': cut}; b = raw.getbbox(); W = [wear(c, r) for r in regs]; print(i, f'剑长 {W[0][1]:.2f}', end='  '); l = [raw.crop(b), im.crop(b), *(x[0].crop(b) for x in W)]; o = Image.new('RGB', (sum(x.width + 4 for x in l), l[0].height), (214, 96, 168)); x = 0
        for q in l: o.paste(q, (x, 0), q); x += q.width + 4
        O.append(o)
    print(); rows = [[]]; x = 0
    for o in O:
        if x + o.width > 2000 and rows[-1]: rows.append([]); x = 0
        rows[-1].append(o); x += o.width + 10
    k = 0; page = []; y = 0
    def save(page, k): H = sum(max(o.height for o in r) + 6 for r in page); S = Image.new('RGB', (2000, H)); y = 0; [(lambda y0: [S.paste(o, (sum(q.width + 10 for q in r[:j]), y0)) for j, o in enumerate(r)])(sum(max(o.height for o in q) + 6 for q in page[:n])) for n, r in enumerate(page)]; S.save(A / f'tmp/空手_{v}_{ids[0]}_{k}.png')
    for r in rows:
        hh = max(o.height for o in r)
        if y + hh > 1900 and page: save(page, k); k += 1; page = []; y = 0
        page.append(r); y += hh + 6
    save(page, k); print(k + 1, '页')
