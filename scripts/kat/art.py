# 正式图的一格：抠出这一格、把它和底稿的小人叠到最齐（大小、位置），返回 (图, 脚底原点, 倍数)。单独跑：python3 -W ignore scripts/kat/art.py a_0 … → 叠图 tmp/叠_<名>.jpg + 头高、脚距表
import sys; sys.path.insert(0, 'scripts/kat'); import json; import numpy as np; from PIL import Image; from scipy import ndimage as nd
CW = 512; C = {}; PXN = 2.38  # 这一版一个单位画几个像素（ship.PXV），cell 里按版换

def alpha(im): return np.asarray(im.getchannel('A'), float) / 255
def sheet(A, v, s, f=None):  # f 换一张图读（没贴脸的原图）
    k = f'{v}{s}{f or ""}'
    if k not in C:
        im = Image.open(f or A / f'out/{v}_{s}.png').convert('RGBA'); im = im if im.size == (1536, 1024) else im.resize((1536, 1024), Image.LANCZOS); a = np.asarray(im).copy(); lb, n = nd.label(a[..., 3] > 24); sz = nd.sum(np.ones_like(lb), lb, range(1, n + 1)); keep = np.zeros(n + 1, bool); keep[1:] = sz > 400
        own = np.zeros_like(lb)  # 每一块归哪一格：看它的正中落在哪儿（剑尖越过格线也不会被切断）
        for i, (cy, cx) in enumerate(nd.center_of_mass(np.ones_like(lb), lb, range(1, n + 1)), 1): own[lb == i] = int(cy // CW) * 3 + int(cx // CW) + 1 if keep[i] else 0
        C[k] = (a, own)
    return C[k]
def fit(g, m, ks=np.arange(.84, 1.17, .02)):  # g 底稿、m 画的（同样大的浓淡图）→ 画的要乘几倍、挪多少才最齐
    q = 4; G = nd.gaussian_filter(g[::q, ::q], 1.2); best = None; H = W = 512 // q * 2; FG = np.fft.rfft2(G, (H, W))
    for k in ks:
        n = nd.zoom(m[::q, ::q], k, order=1); n = nd.gaussian_filter(n, 1.2)[:H // 2 + 20, :W // 2 + 20]; r = np.fft.irfft2(FG * np.conj(np.fft.rfft2(n, (H, W))), (H, W)); i = np.unravel_index(np.argmax(r), r.shape); o = r[i]; iou = o / (np.sum(G ** 2) + np.sum(n ** 2) - o); dy, dx = [(d - H if d > H // 2 else d) for d in i]
        if best is None or iou > best[0]: best = (iou, k, dx * q, dy * q)
    return best
def raw(A, v, s, i, f=None):
    a, own = sheet(A, v, s, f); y0, x0 = i // 3 * CW, i % 3 * CW; P = 90; b = np.zeros((CW + 2 * P, CW + 2 * P, 4), np.uint8); ys, xs = slice(max(0, y0 - P), min(1024, y0 + CW + P)), slice(max(0, x0 - P), min(1536, x0 + CW + P)); part = a[ys, xs].copy(); part[own[ys, xs] != i + 1] = 0; oy, ox = ys.start - (y0 - P), xs.start - (x0 - P); b[oy:oy + part.shape[0], ox:ox + part.shape[1]] = part; return Image.fromarray(b), P
def gcell(A, v, s, i): return Image.open(A / f'ref/底稿_{v}_{s}.png').crop((i % 3 * CW, i // 3 * CW, i % 3 * CW + CW, i // 3 * CW + CW))
SOLE = 4  # 鞋底比脚底原点低几个像素
K0 = {('b', 4): .97}  # 整张的倍数，平常就是 1（说明里写死了站直 281 像素，按头顶量过正好）；哪张画大了写这儿
def scale(A, v, s): return K0.get((v, s), 1.)
def blade(a, h, t):  # 真的剑身在哪儿：手到剑尖那条线两边、灰白没颜色的那一条。返回 (剑身的点, 剑根, 剑尖)
    al = a[..., 3] > 90; rgb = a[..., :3].astype(int); gray = al & (rgb.max(2) - rgb.min(2) < 34); d = np.subtract(t, h).astype(float); L = np.hypot(*d); d /= L; yy, xx = np.indices(al.shape); u = (xx - h[0]) * d[0] + (yy - h[1]) * d[1]; w = -(xx - h[0]) * d[1] + (yy - h[1]) * d[0]
    m = gray & (u > 26) & (u < L + 40) & (abs(w) < 13 + u * .06) & ((abs(w) < 7) | (rgb.mean(2) > 96)); lb, n = nd.label(nd.binary_opening(m, iterations=1))
    if not n or L < 90: return None
    m = lb == 1 + int(np.argmax(nd.sum(m, lb, range(1, n + 1)))); ys, xs = np.nonzero(m); far = xs * d[0] + ys * d[1]; e = far > np.percentile(far, 55); c = np.array([xs[e].mean(), ys[e].mean()]); q = np.stack([xs[e] - c[0], ys[e] - c[1]]); val, vec = np.linalg.eigh(q @ q.T); ax = vec[:, 1]; ax = ax if ax @ d > 0 else -ax; r = (xs - c[0]) * ax[0] + (ys - c[1]) * ax[1]; R2 = (xx - c[0]) * ax[0] + (yy - c[1]) * ax[1]; W2 = abs(-(xx - c[0]) * ax[1] + (yy - c[1]) * ax[0]); end = (a[..., 3] > 0) & (R2 > r.max() - 8) & (R2 < r.max() + 60) & (W2 < 12); solid = end & al; r = np.append(r, R2[solid].max() if solid.any() else r.max()); return (nd.binary_dilation(m, iterations=2) & al) | end, c + ax * r.min(), c + ax * r.max(), ax
def bright(a, m):  # 剑身提亮：深色描边不动，灰的往白里推
    f = nd.gaussian_filter(m.astype(float), .8)[..., None]; c = a[..., :3].astype(float); L = c.mean(2, keepdims=True); g = np.clip((L - 62) / 40, 0, 1) * f; to = 255 - (255 - np.clip(L * 1.06, 0, 255)) * .42; to = to * np.array([.965, .985, 1.]); a[..., :3] = np.clip(c * (1 - g) + to * g, 0, 255).astype(np.uint8); return a
def stretch(im, m, ax, root, z):  # 剑身沿着自己拉长（或缩短）z 倍，剑根不动，别的一点不碰
    ux0, uy0 = ax
    a = np.asarray(im).copy(); yy, xx = np.indices(m.shape); R = (xx - root[0]) * ux0 + (yy - root[1]) * uy0; W = abs(-(xx - root[0]) * uy0 + (yy - root[1]) * ux0); c = a[..., :3].astype(int); sat = c.max(2) - c.min(2); m = m | (nd.binary_dilation(m, iterations=4) & (a[..., 3] <= 90)) | (nd.binary_dilation(m, iterations=7) & (R > 25) & (W < 16) & ((sat < 40) | (a[..., 3] < 160))); b = np.zeros_like(a); b[m] = a[m]; rest = a.copy(); rest[m] = 0; lb, n = nd.label(rest[..., 3] > 0); sz = nd.sum(np.ones_like(lb), lb, range(n + 1)); rest[(sz < 400)[lb] & (lb > 0)] = 0; ux, uy = ax; i = 1 / z - 1; M = np.array([[1 + i * ux * ux, i * ux * uy], [i * ux * uy, 1 + i * uy * uy]]); o = np.array(root) - M @ np.array(root); b = Image.fromarray(b).transform(im.size, Image.AFFINE, (M[0, 0], M[0, 1], o[0], M[1, 0], M[1, 1], o[1]), Image.BICUBIC); out = Image.fromarray(rest); out.alpha_composite(b); return out
def boots(a, bl, px, py):  # 两只靴子的脚踝在哪儿、鞋底多高（从画上量）
    al = a[..., 3] > 140; r, g, b = [a[..., q].astype(int) for q in range(3)]; br = al & (r > b + 14) & (r < 175) & (r > 45) & ~bl; bot = int(py); m = br.copy(); m[:max(0, bot - 105)] = False; m[bot + 34:] = False; m[:, :max(0, int(px) - 150)] = False; m = nd.binary_opening(nd.binary_closing(m, iterations=3), iterations=4); lb, n = nd.label(m); P = []
    for q in range(1, n + 1):
        yy, xx = np.nonzero(lb == q)
        if len(yy) < 350: continue
        s = yy.max(); e = yy < s - 12; e = e & (yy > s - 40); P.append((float(xx[e].mean()) if e.any() else float(xx.mean()), int(s)))
    return (max(q[1] for q in P) if P else bot), P
def cell(A, v, s, i, ox, oy, fix, J=None, info=None):
    from skel import pr; from ship import PXV; global PXN; PXN = PXV.get(v, 2.38); im, P = raw(A, v, s, i); q = fix.get(f'{s}{i}', {}); PX = PXN; k = q.get('k', scale(A, v, s)); m = alpha(im)[P:P + CW, P:P + CW]; iou, k, dx, dy = fit(alpha(gcell(A, v, s, i)), m, [k]); dx, dy = q.get('d', (dx, dy)); px, py = (ox - dx) / k + P, (oy - dy) / k + P
    I = {'iou': iou, 'k': k}
    if J is not None:
        r = lambda p: np.array([px, py]) + pr(p) * PX / k; h, t = r(J['rw']), r(J['tip']); a = np.asarray(im).copy(); B = blade(a, h, t); bl = np.zeros(a.shape[:2], bool)
        if B:
            bl, root, tip, ax = B; a = bright(a, bl); im = Image.fromarray(a); want = np.hypot(*(t - h)) - 24 / k; have = np.hypot(*(tip - root)); z = float(np.clip(want / have, .8, 1.25)); I['剑'] = round(have * k / PX, 1); I['拉'] = round(z, 2)
            if .05 < abs(z - 1) < .16 and want * k / PX > 55 and not q.get('nostretch'): im = stretch(im, bl, ax, root, z); tip = root + ax * have * z
            d = float(np.hypot(*(root - h))); I['tip'] = tip; I['hand'] = root - ax * 24 / k
        bot, bo = boots(a, bl, px, py); 
        if not q.get('d') and J['up'] < 2 and bo and abs(bot - py) < 34: py = float(bot + 1 - SOLE / k)
        I['脚'] = bo; I['bot'] = bot
    if info is not None: info.update(I)
    return im, (px, py), k, iou
def measure(im, I, px, py, hd):  # 从画上量：头顶、脚距（占站直身高的几成）。头发 = 头那一块里又黑又没什么颜色的（蓝的那绺也算）
    a = np.asarray(im).astype(int); al = a[..., 3] > 140; r, g, b = a[..., 0], a[..., 1], a[..., 2]; yy, xx = np.indices(al.shape); near = (abs(xx - hd[0]) < 50) & (abs(yy - hd[1]) < 62); hair = al & near & (((r < 92) & (g < 88) & (b < 100) & (abs(r - g) < 24)) | ((b > 170) & (r < 90) & (g > 90))); hair = nd.binary_opening(hair, iterations=2); lb, n = nd.label(hair); z = I['k'] / PXN / 118; top = None
    if n: q = 1 + int(np.argmax(nd.sum(hair, lb, range(1, n + 1)))); top = np.nonzero(lb == q)[0].min() - 2
    f = sorted(I['脚']); f = [q for q in f if q[1] > I['bot'] - 60]; w = (f[-1][0] - f[0][0]) * z if len(f) > 1 else None; return (round((I['bot'] - top) * z * 100) if top is not None else None), (round(w * 100) if w else None)
def hairtop(im, px, py, hd):  # 头顶那一行：头发（深色）宽到 18 像素才算，头发尖不算
    a = np.asarray(im).astype(int); lum = a[..., :3].max(-1); m = (a[..., 3] > 200) & (lum < 105) & (a[..., 2] - a[..., 0] < 25); hx, hy = px + hd[0] * PXN, py + hd[1] * PXN; c = m[:, int(max(0, hx - 34)):int(hx + 34)].sum(1); r = np.where(c[int(max(0, hy - 60)):int(hy + 30)] >= 18)[0]; return int(r[0] + max(0, hy - 60)) if len(r) else None
STAND = 115.  # 正式图站直时头顶离地几个单位
def squeeze(im, y0, y1, cx, f):  # 腰以下慢慢往中间收
    a = np.asarray(im).astype(np.float32); h, w = a.shape[:2]; Y, X = np.mgrid[0:h, 0:w].astype(np.float32); s = np.clip((Y - y0) / (y1 - y0), 0, 1); xs = cx + (X - cx) / (1 - s * (1 - f)); al = a[..., 3:] / 255; pm = np.concatenate([a[..., :3] * al, a[..., 3:]], -1); o = np.stack([nd.map_coordinates(pm[..., c], [Y, xs], order=3) for c in range(4)], -1); A = np.clip(o[..., 3:], 0, 255); return Image.fromarray(np.clip(np.concatenate([np.where(A > 1, o[..., :3] / np.maximum(A / 255, 1e-3), 0), A], -1), 0, 255).astype(np.uint8))
def plant(im, px, py, k, J, I, want, cap=99, off=(2.7, .8)):  # 站稳：两只靴子挪到骨架脚踝的位置（脚不滑、两脚不超宽），头顶太低就把腿伸直一点；只动腰以下，腰以上原样平移
    from skel import pr; P = PXN / k; a = np.asarray(im).astype(np.float32); h, w = a.shape[:2]; r = lambda q: pr(q) * P; hipy = float(py + r(J['pel'])[1]); tx = [t + o * P for t, o in zip(sorted(float(px + r(J[q])[0]) for q in ('ra', 'la')), off)]; tx[1] = min(tx[1], tx[0] + cap * P); top = hairtop(im, px, py, pr(J['hd']))
    low = [b for b in I['脚'] if b[1] > I['bot'] - 52]; boots_ = [min(low, key=lambda b: abs(b[0] - t)) for t in tx] if low else []; boots_ = [] if len(boots_) == 2 and (boots_[0] is boots_[1] or any(abs(b[0] - t) > 14 * P for b, t in zip(boots_, tx))) else boots_
    if len(boots_) != 2: I['站'] = f'没认出两只靴子 {[round((b[0] - px) / P, 1) for b in low]} 要 {[round((t - px) / P, 1) for t in tx]}'; return im, I
    fx = [b[0] for b in boots_]; d = [t - b for t, b in zip(tx, fx)]; now = (py - top) / P if top is not None else want; DU = float(np.clip((want - now) * P, -4 * P, 6 * P)); DU = 0 if abs(DU) < .8 * P else DU; I['站'] = f"脚挪 {d[0] / P:+.1f} {d[1] / P:+.1f} 头 {now / STAND * 100:.0f}→{(now + DU / P) / STAND * 100:.0f}"
    if max(abs(q) for q in d) > 11 * P: I['站'] += ' 太多！'; d = [float(np.clip(q, -11 * P, 11 * P)) for q in d]
    pad = int(abs(DU) + 4); Y, X = np.mgrid[0:h, 0:w].astype(np.float32); H = hipy - DU; an = py - 8 * P; ys = np.where(Y <= H, Y + DU, np.where(Y <= an, hipy + (Y - H) * (an - hipy) / (an - H), Y)); s = np.clip((ys - hipy) / (an - hipy), 0, None); s = np.minimum(s, 1) + np.clip((ys - py) / (an - hipy), 0, .6); u = np.clip((X - tx[0]) / max(1, tx[1] - tx[0]), 0, 1); xs = X - s * (d[0] + (d[1] - d[0]) * u); al = a[..., 3:] / 255; pm = np.concatenate([a[..., :3] * al, a[..., 3:]], -1); out = np.stack([nd.map_coordinates(pm[..., c], [ys, xs], order=3, mode='constant', prefilter=True) for c in range(4)], -1); A = np.clip(out[..., 3:], 0, 255); rgb = np.where(A > 1, out[..., :3] / np.maximum(A / 255, 1e-3), 0); im2 = Image.fromarray(np.clip(np.concatenate([rgb, A], -1), 0, 255).astype(np.uint8))
    def warp(o): b = np.asarray(o).astype(np.float32); al = b[..., 3:] / 255; pm = np.concatenate([b[..., :3] * al, b[..., 3:]], -1); out = np.stack([nd.map_coordinates(pm[..., c], [ys, xs], order=3, mode='constant') for c in range(4)], -1); A = np.clip(out[..., 3:], 0, 255); return Image.fromarray(np.clip(np.concatenate([np.where(A > 1, out[..., :3] / np.maximum(A / 255, 1e-3), 0), A], -1), 0, 255).astype(np.uint8))  # 空手的那张照同样的挪法走
    I['warp'] = warp
    def fwd(q): i = int(np.argmin((xs - q[0]) ** 2 + (ys - q[1]) ** 2)); return np.array([i % w, i // w], float)
    for n in ('tip', 'hand', 'rear'):
        if I.get(n) is not None: I[n] = fwd(I[n])
    return im2, I
if __name__ == '__main__':
    from ship import cells, A, PX; from skel import size, pr
    for nm in sys.argv[1:]:
        v, s = nm.split('_'); s = int(s); o = Image.new('RGB', (1536, 1024), (225, 230, 238)); pos = [q for q in cells(v) if q[0] == s]
        for sh, i, t, J, ox, oy, _, _ in pos:
            I = {}; im, (px, py), k, iou = cell(A, v, s, i, ox, oy, {}, J, I); w = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); t_ = Image.new('RGBA', (512, 512)); t_.paste(w, (round(ox - px * k), round(oy - py * k)), w); base = Image.new('RGB', (512, 512), (225, 230, 238)); base.paste(t_, (0, 0), t_); red = Image.new('RGB', (512, 512), (255, 40, 40)); e = alpha(gcell(A, v, s, i)) > .5; e = e ^ nd.binary_erosion(e, iterations=1); base.paste(red, (0, 0), Image.fromarray((e * 255).astype(np.uint8))); o.paste(base, (i % 3 * 512, i // 3 * 512)); H, W = size(J); print(nm, i, t, f'倍数 {k:.2f} 重合 {iou:.2f} 底稿 {H*100:.0f}/{W*100:.0f} 画的', *measure(im, I, px, py, np.array([px, py]) + pr(J['hd']) * PX / k), {q: I[q] for q in ('剑', '拉', '脚') if q in I})
        o.save(A / f'tmp/叠_{nm}.jpg', quality=88)
