# 左轮怎么握（12-31 夜主人说「握得太靠下，像捏着枪尾巴」）：ship-dunweapon.py 切左轮时自动过一遍，不用单独跑
#   枪：按扳机圈的位置重定握点——虎口顶着枪身后面那道弯、手掌包住握把上半截；握把原来有两个拳头长，中间收短，底下只露一点
#   手：全部换成同一只完整的手（原来有几张被裁掉半边），食指伸进扳机圈
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
DX, DY, LEFT = -38, -5.7, 40  # 握点离扳机圈正中多远、收短以后握把底离扳机圈正中多远（原图像素）
def ring(im):
    """扳机圈里那个透明洞的正中"""
    l, _ = nd.label(np.array(im)[..., 3] < 60); best = (0, 0, 0)
    for i in range(1, l.max() + 1):
        m = l == i
        if m.sum() > best[0] and np.nonzero(m)[1].mean() < m.shape[1] * .5 and not (m[0].any() or m[-1].any() or m[:, 0].any() or m[:, -1].any()): ys, xs = np.nonzero(m); best = (m.sum(), xs.mean(), ys.mean())
    assert best[0] > 60; return best[1:]
def gun(im, g, cap=16, P=6):
    """收短握把、换握点。im 四边留了 P；g 是握点.json 里的一条，返回新图和新的一条"""
    cx, cy = ring(im); a = np.array(im).astype(float); H, W = a.shape[:2]; xm = round(cx - 20); bot = int(np.nonzero(a[:, :xm, 3].max(1) > 60)[0].max());  # 扳机圈左边才是握把
    CUT = round(bot - cy - LEFT); y0 = round(cy + 4); y1 = bot - cap; al = a[..., 3:] / 255; a[..., :3] *= al
    o = a.copy(); o[H - CUT:, :xm] = 0
    ax = lambda y: np.average(np.arange(xm), weights=a[int(y), :xm, 3] + 1e-6); s0, s1 = ax(y0), ax(y1); m = (s0 - s1) / (y1 - y0)
    for y in range(y0, H - CUT):
        ys = y0 + (y - y0) * (y1 - y0) / (y1 - y0 - CUT) if y < y1 - CUT else y + CUT; sh = m * (min(ys, y1) - y0) * (CUT / (y1 - y0))  # 收短以后底下跟着往前挪，握把还是一条顺的弯
        for c in range(4):
            r = a[min(H - 1, int(ys)), :, c] * (1 - ys % 1) + a[min(H - 1, int(ys) + 1), :, c] * (ys % 1); v = np.interp(np.arange(W) - sh, np.arange(W), np.where(np.arange(W) < xm, r, 0), left=0, right=0); keep = np.arange(W) >= xm; o[y, :, c] = np.where(keep, np.where(v > a[y, :, c], v, a[y, :, c]) if c == 3 else a[y, :, c], v)
    q = np.maximum(o[..., 3:], 1e-6) / 255; o[..., :3] = o[..., :3] / q; im = Image.fromarray(o.clip(0, 255).astype('uint8')); im = im.crop((0, 0, W, min(H, int(np.nonzero(o[..., 3].max(1) > 0)[0].max()) + 1 + P))); return im, {**g, 'h': im.height - P * 2, 'gx': cx + DX - P, 'gy': cy + DY - P}
K = 8
def hand(src, at):
    """从一张完整的手做出母版：去掉指尖的残渣，接上伸进扳机圈的食指。原点是手心，1 像素 = K 格"""
    x, y, r = at; R = 34; t = src.transform((R * 2 * K, R * 2 * K), Image.AFFINE, tuple(v for v in (math.cos(math.radians(r)) / K, -math.sin(math.radians(r)) / K, x - R * (math.cos(math.radians(r)) - math.sin(math.radians(r))), math.sin(math.radians(r)) / K, math.cos(math.radians(r)) / K, y - R * (math.sin(math.radians(r)) + math.cos(math.radians(r))))), Image.BICUBIC)
    a = np.array(t); yy, xx = np.mgrid[:R * 2 * K, :R * 2 * K]; u = xx / K - R; v = yy / K - R; a[(u > 15.2) & (v < -1.2)] = 0; a[(u > 18.6) | (np.abs(v) > 19) | (u < -21)] = 0; t = Image.fromarray(a)
    pts = [(10.5, -8.6), (15.5, -6.6), (20.0, -3.4), (23.6, -.4)]; S = np.array([[(p[0] + R) * K, (p[1] + R) * K] for p in pts])
    c = Image.new('RGBA', t.size); d = ImageDraw.Draw(c)
    def tube(w0, w1, col, off=(0, 0)):
        for i in range(61):
            k = i / 60 * 3; j = min(2, int(k)); f = k - j; p = S[j] * (1 - f) + S[j + 1] * f; w = (w0 + (w1 - w0) * i / 60) * K / 2; d.ellipse((p[0] - w + off[0] * K, p[1] - w + off[1] * K, p[0] + w + off[0] * K, p[1] + w + off[1] * K), fill=col)
    tube(8.4, 6.6, (46, 22, 20, 255)); tube(6.4, 4.6, (206, 132, 98, 255)); tube(5.0, 3.4, (240, 186, 140, 255), (-.15, -.6)); tube(2.6, 1.6, (253, 218, 174, 255), (-.1, -1.1))
    c = c.filter(ImageFilter.GaussianBlur(K * .22)); m = np.array(c); m[..., 3] = (m[..., 3] * np.clip((u - 9.5) / 2.2, 0, 1)).astype('uint8'); t.alpha_composite(Image.fromarray(m)); return t
def put(t, size, at):
    """母版按这个姿势的位置、角度（朝左就上下翻）放好"""
    x, y, r = at; f = -1 if abs(((r + 540) % 360) - 180) > 90 else 1; a = math.radians(r); c, s = math.cos(a), math.sin(a); R = t.width / 2 / K; t = t.filter(ImageFilter.GaussianBlur(K * .28))
    return t.transform(size, Image.AFFINE, (K * c, K * s, K * (R - c * x - s * y), -K * f * s, K * f * c, K * (R + f * s * x - f * c * y)), Image.BICUBIC)
# 手腕和新的手没对正的，手和枪一起挪一点；旧拳头比新的手大、会从后面露出来的，先擦掉（都是离手心多远，原图像素）
MOVE = {'b3f': (-9, 0), 's0f': (-8, 1), 'b5f': (-6, 0), 'b4f': (-5, 0), 'b4n': (-5, 0)}
WIPE = {'b1n': [(0, -36), (7, -36), (7, -12), (0, -12)], 'b1f': [(3, 13), (12, 13), (12, 34), (3, 34)], 'b0n': [(6, 14), (16, 14), (16, 30), (6, 30)], 'b3f': [(-30, -26), (9, -26), (9, 17), (-3, 17), (-4, 14), (-21, 10), (-30, 10)], 's0f': [(-30, -17), (6, -17), (6, 20), (-5, 19), (-23, 15), (-30, 15)], 's5f': [(-1, -20), (22, -20), (22, -4), (-1, -4)], **{f'r{i}f': [(-14, 8.5), (11, 8.5), (11, 28), (-14, 28)] for i in range(6)}, **{f'r{i}n': [(-9, 7), (13, 7), (13, 27), (-9, 27)] for i in range(6)}}
PAD = 40
def body(n, im, p):
    a = np.array(im)
    for s in 'nf':
        if n + s in WIPE: m = Image.new('L', (im.width * 4, im.height * 4)); ImageDraw.Draw(m).polygon([((p[s][0] + x) * 4, (p[s][1] + y) * 4) for x, y in WIPE[n + s]], fill=255); a[..., 3] = (a[..., 3] * (1 - np.array(m.resize(im.size, Image.BOX)) / 255.)).astype('uint8')
    return Image.fromarray(a)
def move(n, p): return {**p, **{s: [p[s][0] + MOVE[n + s][0], p[s][1] + MOVE[n + s][1], p[s][2]] for s in 'nf' if n + s in MOVE}}
def hands(t, size, p):
    """这个姿势的两只手，画在四边各大 PAD 的图上（手会伸出人的图）"""
    o = Image.new('RGBA', (size[0] + PAD * 2, size[1] + PAD * 2))
    for s in 'fn':
        if s in p: o.alpha_composite(put(t, o.size, [p[s][0] + PAD, p[s][1] + PAD, p[s][2]]))
    return o
