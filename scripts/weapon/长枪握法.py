# 手炮、步枪、弩怎么握（12-31 夜和左轮一起查的）：ship-dunweapon.py 切这三种时自动过一遍，不用单独跑
#   盖在枪上的手：原来是按直线裁的一块，混着脸、领子、皮带，枪上会贴着一条条衣服；现在只留皮肤（手炮再加手套）和它自己的描边，绿边换成旁边的肤色
#   手炮的握点往上挪：虎口顶到枪身底下那道弯
import math
import numpy as np
from PIL import Image
from scipy import ndimage as nd
def cols(a):
    c = a[..., :3].astype(float); mx = c.max(-1); mn = c.min(-1); r, g, b = c[..., 0], c[..., 1], c[..., 2]; s = (mx - mn) / np.maximum(mx, 1); on = a[..., 3] > 90
    skin = on & (r > 140) & (r >= g - 4) & (g > b - 6) & (s < .56) & (s > .1) & (g > r * .52); green = on & (g > r * .97) & (g > b * 1.12) & (mx > 60)
    glove = on & (mx < 118) & (mx > 38) & (s < .36); return skin, green, glove
def one(a, x, y, rad, glove=False):
    """手心在 x y 的那只手：离手心 rad 以内、连成一片的皮肤（和手套），再往外带一圈描边"""
    H, W = a.shape[:2]; yy, xx = np.mgrid[:H, :W]; d = np.hypot(xx - x, yy - y); skin, green, gl = cols(a); m = (skin | green) & (d < rad); l, n = nd.label(nd.binary_closing(m, iterations=1) & (d < rad)); best = 0; bi = 0
    for i in range(1, n + 1):
        q = l == i; v = q.sum() / (6 + d[q].min())
        if v > best: best, bi = v, i
    if not bi: return np.zeros((H, W), bool)
    q = nd.binary_opening(l == bi, iterations=2); l2, n2 = nd.label(q)  # 细得像一条线连着的（领子、下巴）不要
    if n2 > 1: z = nd.sum(q, l2, range(1, n2 + 1)); q = np.isin(l2, 1 + np.nonzero(z > z.max() * .25)[0])
    o = (nd.binary_dilation(q, iterations=2) & (l == bi)) if q.any() else l == bi; o = nd.binary_closing(o, iterations=3) | o
    if glove: g = nd.binary_opening(gl & (d < rad), iterations=1) | o; l, n = nd.label(g); o = nd.binary_closing(l == l[tuple(np.argwhere(o)[0])], iterations=2)
    o = nd.binary_fill_holes(o) & (a[..., 3] > 30); dark = a[..., :3].max(-1) < 105; o = nd.binary_opening(o | (nd.binary_dilation(o, iterations=2) & dark & (a[..., 3] > 30)), iterations=2); l, c = nd.label(o)
    return l == 1 + int(np.argmax(nd.sum(o, l, range(1, c + 1)))) if c else o
RAMP = [(0, 24, 12, 14), (45, 66, 34, 30), (95, 150, 88, 68), (140, 205, 138, 104), (185, 242, 190, 146), (235, 255, 226, 186)]
def solid(a, m):
    """手的颜色按亮暗统一成同一种肤色：原来抠图时留了绿边、青边，有的整根手指发灰"""
    c = a[..., :3].astype(float); L = c[..., 0] * .3 + c[..., 1] * .59 + c[..., 2] * .11; r = np.array(RAMP, float); a[..., :3] = np.where(m[..., None], np.stack([np.interp(L, r[:, 0], r[:, i]) for i in (1, 2, 3)], -1), c).astype('uint8'); return a
def hands(k, n, body, old, p, get=None):
    """步枪、弩：body 整个人、old 原来那层；返回新的一层"""
    a = np.array(body).copy(); h = np.array(old); t = h[..., 3] > 90; a[t] = h[t]; x, y = p['n'][:2]; m = np.zeros(a.shape[:2], bool); dx, dy, rad = NEAR.get(k + n, (0, 0, 21))
    if rad: m |= one(a, x + dx, y + dy, rad); a = solid(a, m)
    if t.any() and k + n not in ONE:
        yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]; far = t & cols(h)[0] & (np.hypot(xx - x, yy - y) > 42); l, c = nd.label(nd.binary_closing(far, iterations=2)); z = [(l == i).sum() for i in range(1, c + 1)]  # 前面托枪的那只手
        if z and max(z) > 40: cy, cx = nd.center_of_mass(l == 1 + int(np.argmax(z))); m |= one(a, cx, cy, 24, True) & nd.binary_dilation(t, iterations=2)
    q = nd.binary_fill_holes(m) & ~m; a[q] = (150, 88, 68, 255); m |= q  # 指缝里透光的小洞
    if k + n in LEND: return lend(k, n, p, get)
    a[..., 3] = (a[..., 3] * np.clip(nd.gaussian_filter(m.astype(float), .5) * 1.5, 0, 1)).astype('uint8'); return Image.fromarray(a)
LEND = {'xbos5': ('s3', (0, 0))}  # 这张的手被枪挖得只剩几根边，借同样从上面握下来的 s3
def lend(k, n, p, get):
    m, (dx, dy) = LEND[k + n]; src, q = get(m); x0, y0, r0 = q['n']; x, y, r = p['n']; t = math.radians(r - r0); c, s = math.cos(t), math.sin(t); x += dx; y += dy
    im = Image.new('RGBA', (max(src.width, 900), max(src.height, 900))); im.paste(src, (0, 0)); return im.transform(p['size'], Image.AFFINE, (c, s, x0 - c * x - s * y, -s, c, y0 + s * x - c * y), Image.BICUBIC)
# 离手心多远的地方去找手、找多大（原图像素）；0 = 手本来就在枪后面，不盖
NEAR = {'rfla0': (0, 0, 0), 'rfla1': (0, 0, 0), 'rfla2': (0, 0, 0), 'rfla3': (0, 0, 0), 'rfla4': (0, 0, 0), 'rfla5': (0, 0, 0), 'rflb1': (0, 0, 0), 'rflr0': (1, 1, 25), 'rflb2': (-3, 14, 18), 'xboa0': (0, 0, 0), 'xboa2': (0, 0, 0), 'xboa4': (0, 0, 0), 'xboa5': (0, 0, 0), 'xbob2': (0, 10, 21)}; ONE = set()
def gun(k, g): return g
# 手炮：和左轮用同一只完整的手（左轮握法.py），虎口顶到枪身底下那道弯
CAN = (22,)
DOWN = (-3, 9)  # 手和枪一起顺着枪往后、往下挪这么多，正好盖住人身上原来那只拳头
MOVE = {'a1': (-1, 12), 'b1': (-1, 13), 's4': (3, 12), 's5': (4, 12)}; WIPE = {}
def move(n, p): (x, y, r), (dx, dy) = p['n'], MOVE.get(n, DOWN); c, q = math.cos(math.radians(r)), math.sin(math.radians(r)); return {**p, 'n': [x + dx * c - dy * q, y + dx * q + dy * c, r]}
def body(n, im, p):
    if n not in WIPE: return im
    from PIL import ImageDraw; m = Image.new('L', im.size); ImageDraw.Draw(m).polygon([(p['n'][0] + x, p['n'][1] + y) for x, y in WIPE[n]], fill=255); a = np.array(im); a[..., 3] = (a[..., 3] * (1 - np.array(m) / 255.)).astype('uint8'); return Image.fromarray(a)
