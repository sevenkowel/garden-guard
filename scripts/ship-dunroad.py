#!/usr/bin/env python3
"""雾海传说 10 条路的路面（27-1-2，TAI-116）：地上上下能走得更宽，路面往上长了一截（170 → 221）。Codex 照线上的路重画的，草丛、栏杆那条还是原图，颜色照原来的路对齐，左右直接能接（以前是照镜子接，正中有个「人」字）
python3 scripts/ship-dunroad.py [名字…]      约 20 秒：art-inbox/2027-01-02-路/out/<名>_1.png（整条）+ <名>_缝.png（补接缝的那段）→ public/sprites/dun/soft_<名>_road2.webp
python3 scripts/ship-dunroad.py 看 [名字…]   只出对比图 art-inbox/2027-01-02-路/看/<名>.jpg（上老下新），不动 public
老的 soft_<名>_road.webp 线上版本还在用，这里也拿它对颜色，别删。**传上服务器以后再改，要换名字**（view.js 的 SP 里加的那个 2）"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'; D = ROOT + 'public/sprites/dun/'; IN = ROOT + 'art-inbox/2027-01-02-路/'
L = ['bg', 'bg_cave', 's1', 's2', 'w1', 'w2', 'i1', 'i2', 'z1', 'z2']
def info(n):
    """老的路、草根在第几行、新的该多高"""
    a = Image.open(f'{D}soft_{n}_road.webp').convert('RGBA'); al = np.asarray(a)[..., 3] / 255; return a, int(np.argmax((al > .6).mean(1) > .985)), round(a.height * 221 / 170)
def join(n):
    """草丛用原图，地面用新画的；颜色、明暗反差分五段照原来的对齐"""
    a, g, H = info(n); W, h = a.size; A = np.asarray(a).astype(float); y0 = g + 6; yy = np.arange(H); K = 5
    b = np.asarray(Image.open(f'{IN}out/{n}_1.png').convert('RGB').resize((W, H), Image.LANCZOS)).astype(float); o = A[y0 + 20:, :, :3]; q = b[y0 + 20:]
    cut = lambda v: [v[int(len(v) * k / K):int(len(v) * (k + 1) / K)].reshape(-1, 3) for k in range(K)]; oo, nn = cut(o), cut(q); c = [y0 + 20 + len(q) * (k + .5) / K for k in range(K)]
    kk = min(1.25, max(.8, np.mean([v.mean(1).std() for v in oo]) / np.mean([v.mean(1).std() for v in nn])))
    row = lambda vs: np.stack([np.interp(yy, c, [v.mean(0)[i] for v in vs]) for i in range(3)], 1)[:, None]; b = np.clip((b - row(nn)) * kk + row(oo), 0, 255)
    t = np.clip((yy - y0) / 16, 0, 1); t = (t * t * (3 - 2 * t))[:, None, None]; P = np.zeros((H, W, 4)); P[:h] = A
    return np.dstack([P[..., :3] * (1 - t) + b * t, P[..., 3:] * (1 - t) + 255 * t]).round(), g
def path(cost):
    """从上到下找一条差得最少的弯路"""
    H, W = cost.shape; S = cost.copy()
    for y in range(1, H): p = np.pad(S[y - 1], 2, constant_values=1e9); S[y] += np.min([p[k:k + W] for k in range(5)], 0)
    x = int(S[-1].argmin()); o = [x]
    for y in range(H - 2, -1, -1): a = max(0, x - 2); x = a + int(S[y, a:x + 3].argmin()); o.append(x)
    return np.array(o[::-1])
def loop(n):
    """左右对半换个位置，原来的两头到了正中，中间换成补画的那段，沿着最像的地方弯弯地切"""
    A, g = join(n); H, W = A.shape[:2]; R = np.roll(A, W // 2, 1); F = np.asarray(Image.open(f'{IN}out/{n}_缝.png').convert('RGB').resize((W, H), Image.LANCZOS)).astype(float)
    flat = np.abs(F - np.median(F[2:10].reshape(-1, 3), 0)).max(2) < 14; lb, _ = nd.label(flat); top = np.unique(lb[:3]); hole = np.isin(lb, top[top > 0]); hole[g:] = False; hole = nd.binary_dilation(hole); hole[g:] = False; al = 1 - nd.gaussian_filter(hole.astype(float), .6); al[g:] = 1
    side = np.zeros(W, bool); side[:W // 3] = side[-W // 3:] = True
    for c in range(3): x = F[g + 8:, side, c]; y = R[g + 8:, side, c]; F[..., c] = np.clip((F[..., c] - x.mean()) * min(1.2, max(.85, y.std() / x.std())) + y.mean(), 0, 255)
    col = lambda q: nd.gaussian_filter1d(q[g + 30:, :, :3].mean(0), 55, axis=0, mode='wrap'); F = np.clip(F + (col(R) - col(F))[None] * np.clip((np.arange(H) - g - 6) / 20, 0, 1)[:, None, None], 0, 255)
    Fa = np.dstack([F, al * 255]); pm = lambda q: q[..., :3] * q[..., 3:] / 255 + 128 * (1 - q[..., 3:] / 255); df = nd.gaussian_filter(np.abs(pm(Fa) - pm(R)).sum(2), 1.2)
    m = W // 2; w1, w0 = int(W * .27), int(W * .055); l = m - w1 + path(df[:, m - w1:m - w0]); r = m + w0 + path(df[:, m + w0:m + w1]); X = np.arange(W)[None]
    M = nd.gaussian_filter1d(((X >= l[:, None]) & (X <= r[:, None])).astype(float), 2.2, axis=1)[..., None]; oa = Fa[..., 3:] * M + R[..., 3:] * (1 - M); rgb = (Fa[..., :3] * Fa[..., 3:] * M + R[..., :3] * R[..., 3:] * (1 - M)) / np.maximum(oa, 1e-3)
    return Image.fromarray(np.dstack([np.where(oa > .5, rgb, 0), oa]).round().clip(0, 255).astype('uint8'))
def look(n, im):
    a, _, H = info(n); V = 1700; z = 442 / H; S = Image.new('RGBA', (V, 340 + 442 + 16), (96, 110, 120, 255))
    for i, y, mir in ((a.resize((round(a.width * z), 340), Image.LANCZOS), 0, 1), (im.resize((round(im.width * z), 442), Image.LANCZOS), 356, 0)):
        x = -i.width // 2; q = 0
        while x < V: j = i.transpose(0) if mir and q % 2 else i; S.alpha_composite(j.crop((max(0, -x), 0, min(i.width, V - x), i.height)), (max(0, x), y)); x += i.width; q += 1
    os.makedirs(IN + '看', exist_ok=True); S.convert('RGB').save(f'{IN}看/{n}.jpg', quality=92)
if __name__ == '__main__':
    a = sys.argv[1:]; only = a[:1] == ['看']; a = a[only:]
    for n in a or L:
        im = loop(n); look(n, im); f = f'{D}soft_{n}_road2.webp'
        if not only: im.save(f, quality=86, method=4); print(n, im.size, os.path.getsize(f) // 1024, 'KB')
