# 雾海传说：武器外形重画（27-1-2，TAI-125；手里的剑、背包图标、铁匠铺大图三样都从同一张原图切）：python3 -W ignore scripts/ship-dunwpnew.py [看]   （约 4 秒）
#   原图 art-inbox/2027-01-02-武器外形/画/out/（不进仓库）→ sprites/dun/we_<款>_<种类>.webp 手里那把、fe_<职业>_<格>.webp 铁匠铺大图、ie_<职业>.webp 图标（没重画的格子照旧图抄）
#   位置写进 public/js/dun/wp-new.js（自动生成，别手改）。**手到剑尖多长不许变**（LEN），变了普攻就够不到 / 伸太长
#   光剑：原图只有七个握把，光刃是这里画的（beam）。巨剑直接按长柄画，不用再接柄
import json, sys; from pathlib import Path; import numpy as np; from PIL import Image, ImageDraw, ImageFilter; from scipy import ndimage as nd
R = Path(__file__).resolve().parents[1]; A = R / 'art-inbox/2027-01-02-武器外形/画/out'; O = R / 'public/sprites/dun'; P = 6; INK = (34, 26, 24)
LEN = {'katana': 441.0, 'great': 619.1, 'beam': 669.0, 'mace': 306.5}  # 手到剑尖，图里几个像素（和老图一样）
# 款：(哪张原图, 从哪儿切, 手在哪儿, 剑尖在哪儿)，都是原图里的像素
RAW = {'s_katana': ('白羽太刀2', None, (396, 660), (1447, 292)), 's_great': ('齿轮巨剑', (0, 60, 1400, 460), (256, 267), (1283, 267)),
       'f_katana': ('青藤太刀', None, (468, 546), (1449, 256)),
       'w_katana': ('珊瑚太刀', None, (394, 630), (1445, 313)),
       'i_katana': ('冰火太刀', None, (382, 640), (1452, 297)),
       'z_katana': ('紫月太刀', None, (456, 740), (1447, 206)),
       'b_great': ('铁巨剑', None, (368, 515), (1448, 515)),
       'f_great': ('老根巨剑', None, (352, 549), (1447, 571)),
       'i_great': ('熔冰巨剑', None, (348, 545), (1465, 520)),
       'z_great': ('帝王巨剑', None, (362, 513), (1456, 512)),
       'f_mace': ('树桩大锤', None, (492, 538), (1456, 538)),
       'i_mace': ('冰岩大锤', None, (466, 511), (1473, 511))}
BEND = {'a_katana': ((93.8, 56.6), (534.8, 21), 164, [(117, 6), (158, 2), (168, 10), (173, 62), (166, 119), (158, 125), (117, 121), (117, 92), (127, 84), (127, 44), (117, 36)], (.86, .64, .92), .62), 'b_katana': ((86.3, 30.1), (491.8, 1), 160, [(119, 36), (121, 18), (129, 7), (140, 5), (155, 7), (163, 14), (167, 24), (149, 24), (144, 30), (143, 46), (146, 55), (161, 55), (154, 65), (141, 67), (129, 64), (121, 53)], (.95, .84, 1.08), .62)}  # 这两把不重画，拿老图改：手、刀尖、刀身从哪儿起弯、护手的轮廓、（柄、护手、刀身）各收到几成宽、弯多少（弧度）
LK = {'b_katana': 405.5, 'b_great': 549.9, 'f_great': 631.1, 'i_great': 611.1, 'z_great': 623.1}  # 这几把的老图长一点、短一点，照老的
FAT = {'w_katana': 1.3, 'i_katana': 1.4}
HILT = {r: (x, y) for r, (x, y) in zip('bfswizm', [(0, 0), (1, 0), (0, 1), (1, 1), (0, 2), (1, 2), (0, 3)])}  # 握把在图上第几列、第几行；m 是神话
IDX = {'sword': {'katana': 1, 'great': 7, 'mace': 13, 'beam': 19}}; REG = 'bfswiz'
def load(n):
    a = np.array(Image.open(A / f'{n}.png').convert('RGBA')); a[a[..., 3] < 20] = 0; lab, k = nd.label(a[..., 3] > 0, np.ones((3, 3))); s = nd.sum(a[..., 3] > 0, lab, range(1, k + 1)); a[~np.isin(lab, [i + 1 for i in range(k) if s[i] > 300])] = 0; return a
def bend(k):  # 老的宽直刀：刀身收窄、护手改小，护手往前顺着一段圆弧往上弯
    (hx, hy), (tx, ty), g, ring, (kh, kg, kb), th = BEND[k]; a = np.array(Image.open(O / f'wd_{k}.webp').convert('RGBA')); S = 3; pm = a.astype(float); pm[..., :3] *= pm[..., 3:] / 255; R_ = (tx - g) / th; W, H, ox, oy = 640, 520, 30, 380; yy, xx = (np.mgrid[:H * S, :W * S] + .5) / S; X, Y = xx - ox, yy - oy  # Y=0 是手那条线
    m = Image.new('L', (a.shape[1] * 4, a.shape[0] * 4)); ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in ring], fill=255); m = np.asarray(m.resize((a.shape[1], a.shape[0]), Image.BOX)) / 255.; x0, x1 = min(x for x, _ in ring), max(x for x, _ in ring); xm = (x0 + x1) / 2
    t = np.arctan2(X - g, Y + R_); far = X > g; s = np.where(far, g + R_ * t, X); n = np.where(far, np.hypot(X - g, Y + R_) - R_, Y); pick = lambda im, s, w: np.dstack([nd.map_coordinates(im[..., c], [hy + n / w - .5, s - .5], order=1) for c in range(4)])
    q = pick(pm, np.maximum(s, x1 + 2), kb) * (s > xm)[..., None]; u = pick(pm, np.minimum(s, x0 - 3), kh) * (s <= xm)[..., None]; q = u + q * (1 - u[..., 3:] / 255); u = pick(pm * m[..., None], s, kg); q = u + q * (1 - u[..., 3:] / 255)  # 刀身、柄、护手分开收，护手压在最上面，接缝才顺
    q = q.reshape(H, S, W, S, 4).mean((1, 3)); al = q[..., 3:]; q[..., :3] = np.where(al > 0, q[..., :3] * 255 / np.maximum(al, 1), 0); q[q[..., 3] < 10] = 0
    r = R_ + (ty - hy) * kb; return q.clip(0, 255).round().astype(np.uint8), (hx + ox, oy), (g + r * np.sin(th) + ox, r * np.cos(th) - R_ + oy)
def lift(a):  # 白羽：翅膀缩到手机大小偏矮，刀背以上那截往上撑高（到刀身宽的 1.4 倍左右），刀和护手不动；羽毛之间的缝再深一点
    H, W = a.shape[:2]; yy, xx = np.mgrid[:H, :W].astype(float); b = np.interp(xx, (495, 600, 700, 800, 890), (634, 617, 594, 567, 538)); f = np.interp(xx, (497, 560, 700, 890), (1, 1.62, 1.7, 1)); sy = np.where(yy < b, b + (yy - b) / f, yy); m = (xx > 497) & (xx < 890) & (yy < b + 2); g = a.astype(float); g[..., :3] *= g[..., 3:] / 255; g = np.dstack([nd.map_coordinates(g[..., c], [sy, xx], order=1) for c in range(4)]); al = g[..., 3:]; g[..., :3] = np.where(al > 0, g[..., :3] * 255 / np.maximum(al, 1), 0)
    c = g[..., :3]; l = c.mean(-1, keepdims=True); w = (l > 120) & (c.max(-1, keepdims=True) - c.min(-1, keepdims=True) < 46); c = np.where(w, np.clip((c - 205) * 1.5 + 222, 60, 252), c); g[..., :3] = c; return np.where(m[..., None], g, a).clip(0, 255).round().astype(np.uint8)
def moon(a):  # 紫月：刀背以下加宽（月亮不拉扁），月亮提亮，缩小后看得见
    H, W = a.shape[:2]; yy, xx = np.mgrid[:H, :W].astype(float); b = np.interp(xx, (560, 700, 800, 900, 1030, 1200, 1330, 1447), (693, 655, 617, 570, 490, 372, 284, 206)); f = np.interp(xx, (556, 680, 1300, 1447), (1, 1.5, 1.5, 1)); sy = np.where(yy > b, b + (yy - b) / f, yy); g = a.astype(float); g[..., :3] *= g[..., 3:] / 255; g = np.dstack([nd.map_coordinates(g[..., c], [sy, xx], order=1) for c in range(4)]); al = g[..., 3:]; g[..., :3] = np.where(al > 0, g[..., :3] * 255 / np.maximum(al, 1), 0); g = np.where((xx > 556)[..., None], g, a)
    m = sum(np.hypot(xx - x, yy - y) < r for x, y, r in ((676, 620, 42), (801, 563, 52), (920, 525, 38))) > 0; m = m & (g[..., :3].mean(-1) > 105) & (g[..., 2] > 80) & (yy < b); g[..., :3] = np.where(m[..., None], np.clip(g[..., :3] * .55 + np.array((255, 246, 214)) * .5, 0, 255), g[..., :3]); return g.clip(0, 255).round().astype(np.uint8)
def tuft(a):  # 青藤柄尾的穗子：高举过头时会垂到眼睛上，缩短一半
    im = Image.fromarray(a); m = Image.new('L', im.size); ImageDraw.Draw(m).polygon([(178, 560), (196, 540), (222, 548), (236, 578), (230, 800), (60, 800), (60, 640)], fill=255); t = Image.composite(im, Image.new('RGBA', im.size), m); a = a.copy(); yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]; a[(np.asarray(m) > 0) & (np.hypot(xx - 205, yy - 548) > 36)] = 0
    k = .5; q = t.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); o = Image.new('RGBA', im.size); o.alpha_composite(fat(q, 4), (round(205 * (1 - k)) - 4, round(560 * (1 - k)) - 4)); o.alpha_composite(Image.fromarray(a)); return np.array(o)
def vine(a):  # 青藤：叶子原来一片片立在刀背上，像夹上去的。加一根从护手长出来的藤，顺着刀背绕，叶子都长在藤上，末梢卷一个小须
    kx, ky = (548, 590, 630, 668, 712, 752, 793, 840, 888, 935, 975, 1010), (512, 500, 514, 498, 498, 484, 478, 478, 458, 444, 440, 414); u = np.linspace(0, len(kx) - 1, 500); x = nd.gaussian_filter1d(np.interp(u, range(len(kx)), kx), 9); y = nd.gaussian_filter1d(np.interp(u, range(len(kx)), ky), 9); S = 2; im = Image.fromarray(a); W, H = im.size
    th = np.linspace(0, 1.7 * np.pi, 120); r = np.linspace(20, 6, 120); cx, cy = x[-1] - 4, y[-1] - 20; x = np.r_[x, cx + r * np.sin(th)]; y = np.r_[y, cy + r * np.cos(th)]; w = np.r_[np.linspace(13, 7.5, 500), np.linspace(7.5, 4, 120)]
    o = Image.new('RGBA', (W * S, H * S)); d = ImageDraw.Draw(o)
    for c, k, dx, dy in (((*INK, 255), lambda w: w + 7, 0, 0), ((70, 84, 34, 255), lambda w: w, 0, 0), ((116, 132, 52, 255), lambda w: w * .66, -1, -2), ((176, 188, 92, 255), lambda w: w * .26, -2, -4)):
        for i in range(len(x)): q = k(w[i]) * (1 + (.1 * np.sin(i * .21) if c[0] != INK[0] else 0)); d.ellipse([(x[i] + dx - q) * S, (y[i] + dy - q) * S, (x[i] + dx + q) * S, (y[i] + dy + q) * S], fill=c)
    o = o.resize((W, H), Image.LANCZOS); g = a.copy(); g[:, 578:] = 0; im.alpha_composite(o); im.alpha_composite(Image.fromarray(g)); return np.array(im)  # 护手压住藤根
def gears(a):  # 大齿轮、小齿轮装到剑身的轴上
    im = Image.fromarray(a); o = im.crop((0, 60, 1400, 460)); lab, k = nd.label(a[..., 3] > 0, np.ones((3, 3))); bx = [(s[1].start, s[0].start, s[1].stop, s[0].stop) for s in nd.find_objects(lab)]; low = sorted([b for b in bx if b[1] > 460], key=lambda b: b[0] - b[2])
    for b, c, turn in ((low[1], (513, 268), 11), (low[0], (787, 270), 0)):  # 小的先放，大的压在上面
        g = im.crop(b); h = Image.new('RGBA', (max(g.size) + 8,) * 2); h.paste(g, ((h.width - g.width) // 2, (h.height - g.height) // 2)); h = h.rotate(turn, Image.BICUBIC); q = np.array(h); cy, cx = np.array(h.size) / 2; yy, xx = np.mgrid[:h.height, :h.width]; hub = np.hypot(xx - cx, yy - cy) < (36 if turn else 58)
        u = Image.new('RGBA', h.size, (*INK, 255)); u.putalpha(Image.fromarray((hub * 255).astype(np.uint8))); x, y = c[0] - h.width // 2, c[1] - 60 - h.height // 2; big = Image.new('RGBA', (o.width, o.height + 200)); big.alpha_composite(o, (0, 100)) if o.height == 400 else None
        if o.height == 400: o = big
        axle = a[c[1] - 42:c[1] + 42, c[0] - 42:c[0] + 42].copy(); ay, ax = np.mgrid[-42:42, -42:42]; axle[np.hypot(ax, ay) > (34 if turn else 40)] = 0; o.alpha_composite(u, (x, y + 100)); o.alpha_composite(h, (x, y + 100)); o.alpha_composite(Image.fromarray(axle), (c[0] - 42, c[1] - 42 - 60 + 100))
    return np.array(o)
def fat(im, r):  # 描边加粗：缩小以后线才和别的武器一样粗
    b = Image.new('RGBA', (im.width + 2 * r, im.height + 2 * r)); b.alpha_composite(im, (r, r)); a = b.getchannel('A').filter(ImageFilter.MaxFilter(2 * r + 1)).filter(ImageFilter.GaussianBlur(.6)); o = Image.new('RGBA', b.size, (*INK, 255)); o.putalpha(a); o.alpha_composite(b); return o
def place(a, hand, tip, L, size=(1100, 900), at=(300, 450)):  # 转到手和剑尖在一条水平线上，缩到正好那么长
    im = Image.fromarray(a); d = np.subtract(tip, hand); s = L / np.hypot(*d); an = np.arctan2(d[1], d[0]); W, H = size; c, q = np.cos(an) / s, np.sin(an) / s; ox, oy = at; pre = im
    pm = np.array(pre).astype(float); pm[..., :3] *= pm[..., 3:] / 255; pm = Image.fromarray(pm.round().astype(np.uint8)); S = 2; M = (c / S, -q / S, hand[0] - c * ox + q * oy, q / S, c / S, hand[1] - q * ox - c * oy); o = pm.transform((W * S, H * S), Image.AFFINE, M, Image.BICUBIC).resize((W, H), Image.BOX); f = np.array(o).astype(float); al = f[..., 3:]; f[..., :3] = np.where(al > 0, f[..., :3] * 255 / np.maximum(al, 1), 0); f[f[..., 3] < 10] = 0; return f.clip(0, 255).round().astype(np.uint8), (ox, oy), L
# ---------- 光刃 ----------
U = LEN['beam'] / 100  # 1 份是几个像素；手是 0，剑尖是 100
N0 = np.zeros_like; xs_ = np.linspace(7, 100, 220); tt = (xs_ - 7) / 93; end = lambda p: np.sqrt(np.clip(1 - ((tt - p) / (1 - p)).clip(0) ** 2, 0, 1))
def strip(y, h): return np.vstack([np.stack([xs_, y - h], 1), np.stack([xs_, y + h], 1)[::-1]])
COL = {'b': ((44, 120, 214), (150, 212, 248), (240, 250, 255)), 'f': ((96, 170, 18), (196, 236, 110), (250, 255, 232)), 's': ((226, 138, 18), (255, 214, 112), (255, 251, 234)), 'w': ((8, 140, 206), (104, 226, 244), (238, 254, 255)), 'hot': ((226, 72, 26), (255, 176, 92), (255, 248, 236)), 'ice': ((30, 128, 222), (150, 218, 255), (244, 252, 255)), 'z': ((98, 44, 220), (190, 158, 255), (250, 246, 255)), 'm': ((240, 132, 54), (255, 206, 122), (255, 253, 240))}
def shapes(r):  # [多边形们, 颜色, 外边多厚（份）, 中间的洞, 底色]
    if r == 'b': return [([strip(N0(xs_), 3.7 * end(.965))], 'b', 1, None)]
    if r == 'f':
        l = []
        for x, n, h in ((7, 18.5, 5.2), (28, 15.5, 4.8), (46, 13.5, 4.3), (62.5, 11.5, 3.8), (76.5, 9.5, 3.3), (88.5, 11.5, 2.9)):  # 一节一节，像萤火虫的肚子；最后一节收尖
            u = np.linspace(0, 1, 60); k = (1 - abs(2 * u - 1) ** 3.2) ** .5 if x < 88 else np.where(u < .32, np.sqrt(np.clip(1 - ((u - .32) / .32) ** 2, 0, 1)), np.clip((1 - u) / .68, 0, 1) ** .8); l.append(np.vstack([np.stack([x + u * n, -h * k], 1), np.stack([x + u * n, h * k], 1)[::-1]]))
        dots = [[(x + np.cos(a) * q, y + np.sin(a) * q) for a in np.linspace(0, 6.28, 20)] for x, y, q in ((27, -8.2, 1.5), (45, 8, 1.7), (61, -7.4, 1.4), (76, 7, 1.5), (88, -5.6, 1.2))]; return [(l, 'f', 1, None), (dots, 'f', .5, None)]
    if r == 's': return [([[(9, -11.5), (40, -7.2), (100, 0), (40, 7.2), (9, 11.5), (14.5, 2.9), (7, 2.9), (7, -2.9), (14.5, -2.9)]], 's', 1.25, None)]  # 日晷的指针：根宽、一路收尖
    if r == 'w':
        y = 4.8 * np.sin((xs_ - 7) / 93 * np.pi * 4) * tt ** .35; l = [([strip(y, (4.9 - 2.7 * tt) * end(.97))], 'w', 1.05, None)]; t = []
        for a, p, o, e in ((3, 0, -12, 46), (3, 1, 12, 41), (2.4, 2, -14, 30), (2.4, 2.4, 14, 27)): u = np.linspace(0, 1, 60); x = 8 + e * u; c = a * np.sin(u * np.pi * 2.6 + p) * u ** .5 + o * u; h = .95 * np.sqrt(np.clip((1 - u) / .25, 0, 1)); t.append(np.vstack([np.stack([x, c - h], 1), np.stack([x, c + h], 1)[::-1]]))
        return [(t, 'w', .42, None)] + l
    if r == 'i':
        y = 7.4 * np.sin((xs_ - 7) / 93 * np.pi * 5) * np.sqrt(np.clip(1 - tt, 0, 1)); h = 2.5 * end(.96); k = np.cos((xs_ - 7) / 93 * np.pi * 5) > 0; out = [([strip(-y, h)], 'ice', .75, None), ([strip(y, h)], 'hot', .75, None)]
        for i in range(0, 5, 2): a, b = (i + .55) / 5, (i + 1.45) / 5; j = (tt > a) & (tt < b); out.append(([strip(-y, h)], 'ice', .75, ('over', xs_[j].min(), xs_[j].max())))  # 麻花：一上一下地压
        return out
    if r == 'z': L = 11.2 * np.sin(np.pi * tt ** .8).clip(0) ** .72; I = np.clip(L - 3.6, 0, None) * np.clip((97 - xs_) / 26, 0, 1) ** .35; j = (I > 0) | (np.roll(I, 1) > 0) | (np.roll(I, -1) > 0); return [([strip(N0(xs_), L)], 'z', 1, [np.vstack([np.stack([xs_, -I], 1)[j], np.stack([xs_, I], 1)[j][::-1]])])]  # 月蚀：一圈亮边，里面是暗紫
    l = [([strip(N0(xs_), 2.9 * (xs_ < 82))], 'm', .8, None), ([[(100, 0), (86, -4.6), (81, -19), (76, -4.6), (62, 0), (76, 4.6), (81, 19), (86, 4.6)]], 'm', 1.1, None)]  # 神话：一根光，头上一颗四角星
    return l
RING = {'m': ((24, 3.8, 12.2), (41, 3.2, 9.8), (56, 2.7, 7.6))}  # 神话那三圈光环：前半圈压在光上，后半圈在光后面
def beam(r):
    S = 3; z = U * S; W, H = int(132 * z), int(60 * z); ox, oy = 24 * z, 30 * z; cv = np.zeros((H, W, 4)); to = lambda p: [(ox + x * z, oy + y * z) for x, y in p]
    def over(rgb, a): nonlocal cv; a = a[..., None]; oa = a + cv[..., 3:] * (1 - a); cv[..., :3] = np.where(oa > 0, (rgb * a + cv[..., :3] * cv[..., 3:] * (1 - a)) / np.maximum(oa, 1e-6), 0); cv[..., 3:] = oa
    def ring(front):
        for x, rx, ry in RING.get(r, ()):
            yy, xx = np.mgrid[:H, :W]; a = np.arctan2((yy - oy) / ry, (xx - ox - x * z) / rx); d = np.hypot((xx - ox - x * z) / (rx * z), (yy - oy) / (ry * z)); g = np.abs(d - 1) * rx * ry / np.sqrt((rx * np.sin(a)) ** 2 + (ry * np.cos(a)) ** 2 + 1e-6); near = (np.cos(a) + 1) / 2; wd = .75 + .5 * near; half = np.clip(.5 + np.cos(a) * 9 * (1 if front else -1), 0, 1); w = np.clip((wd - g) * z / 2, 0, 1) * half; c = (np.clip((wd * .5 - g) * z / 2, 0, 1) * near)[..., None]; o, m, h = (np.array(q, float) for q in COL['m']); nn = near[..., None]; over((o * .75 + m * .25) * (1 - c) + h * c, w * (.8 + .2 * near))
    ring(False)
    for polys, col, t, hole in shapes(r):
        m = Image.new('L', (W, H)); d = ImageDraw.Draw(m); [d.polygon(to(p), fill=255) for p in polys]
        if isinstance(hole, list):
            k = Image.new('L', (W, H)); ImageDraw.Draw(k).polygon(to(hole[0]), fill=255); k = np.asarray(k) > 0; e = nd.distance_transform_edt(k) / z; over(np.array((34, 14, 70.)) + np.array((40, 24, 70.)) * np.clip(1 - e / 3.2, 0, 1)[..., None], np.clip(e * 3, 0, 1) * .9); M = (np.asarray(m) > 0) & ~k
        else: M = np.asarray(m) > 0
        e = nd.gaussian_filter(nd.distance_transform_edt(M) / z, .12 * z); o, md, wh = (np.array(c, float) for c in COL[col]); ss = lambda a, b: (lambda q: q * q * (3 - 2 * q))(np.clip((e - a * t) / ((b - a) * t), 0, 1))[..., None]
        cut = np.clip(np.minimum(np.mgrid[:H, :W][1] - (ox + hole[1] * z), ox + hole[2] * z - np.mgrid[:H, :W][1]) / (1.5 * z), 0, 1) if isinstance(hole, tuple) else 1
        rgb = o * (1 - ss(.55, 1.0)) + md * ss(.55, 1.0); rgb = rgb * (1 - ss(1.15, 1.75)) + wh * ss(1.15, 1.75); over(rgb, np.clip(nd.gaussian_filter(M.astype(float), .6), 0, 1) ** .8 * cut)
    ring(True); im = Image.fromarray(np.dstack([cv[..., :3], cv[..., 3] * 255]).clip(0, 255).round().astype(np.uint8)).resize((W // S, H // S), Image.LANCZOS)
    g = nd.gaussian_filter(np.asarray(im.getchannel('A')).astype(float), 1.5 * U) * .5; gc = np.asarray(im).astype(float); w = nd.gaussian_filter(gc[..., 3], 1.5 * U)[..., None]; c = np.dstack([nd.gaussian_filter(gc[..., i] * gc[..., 3], 1.5 * U) for i in range(3)]) / np.maximum(w, 1); rim = np.array(COL['hot' if r == 'i' else r][0], float); c = c if r == 'i' else c * .25 + rim * .75; h = Image.fromarray(np.dstack([c, g]).clip(0, 255).round().astype(np.uint8)); h.alpha_composite(im); return h, (24 * U, 30 * U)
HC = {}
def hilt(r):
    if not HC:
        a = load('光剑握把'); lab, k = nd.label(a[..., 3] > 0, np.ones((3, 3)))
        for i, (sy, sx) in enumerate(nd.find_objects(lab)): q = a[sy, sx].copy(); q[lab[sy, sx] != i + 1] = 0; HC[(int((sx.start + sx.stop) / 2 > 600), int((sy.start + sy.stop) / 2 // 250))] = Image.fromarray(q)
        assert len(HC) == 7, HC.keys()
    q = HC[HILT[r]]; w = round(23.4 * U); return fat(q.resize((w, round(q.height * w / q.width)), Image.LANCZOS), 3)
def sword(k):  # → (图, 手, 剑尖离手多远)
    r, t = k.split('_')
    if t == 'beam': im, (x, y) = beam(r); h = hilt(r); im.alpha_composite(h, (round(x - 15 * U) - 3, round(y - h.height / 2))); return np.array(im), (x, y), LEN[t]
    if k in BEND: return place(*bend(k), LK.get(k, LEN[t]))
    n, box, hand, tip = RAW[k]; a = load(n)
    if k == 's_katana': a = lift(a)
    if k == 'z_katana': a = moon(a)
    if k == 'f_katana': a = vine(tuft(a))
    if k == 's_great': a = gears(a); hand = (hand[0], hand[1] - 60 + 100); tip = (tip[0], tip[1] - 60 + 100)
    return stout(place(a, hand, tip, LK.get(k, LEN[t])), FAT.get(k, 1))
def stout(r, k):  # 刀身太细，缩到手机大小看不清：护手往前慢慢上下拉宽到 k 倍，手到刀尖那条线、长度都不变
    a, (hx, hy), L = r; H, W = a.shape[:2]; yy, xx = np.mgrid[:H, :W].astype(float); f = np.interp(xx, (hx + 30, hx + 130), (1, k)); sy = hy + (yy - hy) / f; g = a.astype(float); g[..., :3] *= g[..., 3:] / 255; g = np.dstack([nd.map_coordinates(g[..., c], [sy, xx], order=1) for c in range(4)]); al = g[..., 3:]; g[..., :3] = np.where(al > 0, g[..., :3] * 255 / np.maximum(al, 1), 0); return g.clip(0, 255).round().astype(np.uint8), (hx, hy), L
def trim(a, h): ys, xs = np.nonzero(a[..., 3] > 4); x0, y0 = xs.min(), ys.min(); return Image.fromarray(a[y0:ys.max() + 1, x0:xs.max() + 1]), (h[0] - x0, h[1] - y0)
def tilt(im, z, box, line):  # 斜 45 度放进格子，缩小后描边补粗
    r = im.copy(); q = np.array(r); q = Image.fromarray(q); pm = np.array(q).astype(float); pm[..., :3] *= pm[..., 3:] / 255; q = Image.fromarray(pm.round().astype(np.uint8)).rotate(45, Image.BICUBIC, expand=True); q = q.crop(q.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox()); f = z / max(q.size); q = q.resize((round(q.width * f), round(q.height * f)), Image.LANCZOS); g = np.array(q).astype(float); g[..., :3] = np.where(g[..., 3:] > 0, g[..., :3] * 255 / np.maximum(g[..., 3:], 1), 0); q = fat(Image.fromarray(g.clip(0, 255).astype(np.uint8)), line); o = Image.new('RGBA', (box, box)); o.alpha_composite(q, ((box - q.width) // 2, (box - q.height) // 2)); return o
def under(im, h):  # 剑身下面那几个最低的角：[离手多远, 在手和剑尖那条线下面多少]。剑低举时照它抬一点，角不戳到脚底线下面
    a = np.asarray(im)[..., 3] > 128; ys, xs = np.nonzero(a); l, w = xs - h[0], ys - h[1]; o = []
    for d in range(0, 75, 12): i = int(np.argmax(l * np.sin(np.radians(d)) + w * np.cos(np.radians(d)))); o.append([int(l[i]), int(w[i])])
    return [c for i, c in enumerate(o) if c not in o[:i] and c[0] > 60]
def main():
    KEYS = [*RAW, *BEND, *[f'{r}_beam' for r in 'bfswizm']]; held = {}; old = Image.open(O / 'iw_sword.webp').convert('RGBA'); sheet = Image.new('RGBA', (148 * 6, 148 * 5)); sheet.paste(old, (0, 0)); ic = []
    for k in KEYS:
        r, t = k.split('_'); a, h, L = sword(k); im, (gx, gy) = trim(a, h); c = Image.new('RGBA', (im.width + P * 2, im.height + P * 2)); c.paste(im, (P, P)); c.save(O / f'we_{k}.webp', quality=92, alpha_quality=100, method=4); gx, gy = round(float(gx), 1), round(float(gy), 1); held[k] = [P, P, im.width, im.height, gx, gy, round(gx + L, 1), gy, round(im.width / 2, 1), gy, gy]
        if t != 'beam': held[k].append(under(im, (gx, gy)))
        i = 28 if r == 'm' else 0 if r == 'a' else IDX['sword'][t] + REG.index(r); sheet.paste(Image.new('RGBA', (148, 148)), (i % 6 * 148, i // 6 * 148)); sheet.alpha_composite(tilt(im, 134, 148, 1), (i % 6 * 148, i // 6 * 148)); tilt(im, 224, 240, 2).save(O / f'fe_sword_{i}.webp', quality=86, alpha_quality=100, method=4); ic.append(i); print(k, c.size, held[k], (O / f'we_{k}.webp').stat().st_size // 1024, 'KB')
    sheet.save(O / 'ie_sword.webp', quality=90, alpha_quality=100, method=4)
    (R / 'public/js/dun/wp-new.js').write_text('// 自动生成（scripts/ship-dunwpnew.py），别手改。重画了外形的武器：HELD2 手里那把（写法同 wk-art.js 的 held，最后多一串是剑身下面最低的几个角；巨剑已经是长柄），图叫 we_<款>_<种类>；BIG2 铁匠铺大图换成 fe_ 的是哪几格；SHEET2 图标换成 ie_ 的是哪几个职业\n' + f'export const HELD2 = {json.dumps(held, separators=(",", ":"))}; export const BIG2 = {json.dumps({"sword": sorted(ic)}, separators=(",", ":"))}; export const SHEET2 = ["sword"];\n', encoding='utf8')
    if '看' in sys.argv:
        o = Image.new('RGB', (2340, 300 * -(-len(KEYS) // 3)), (88, 104, 120))
        for i, k in enumerate(KEYS): g = Image.open(O / f'we_{k}.webp').convert('RGBA'); o.paste(g, (10 + i % 3 * 780, 5 + i // 3 * 300), g)
        o.save(R / 'art-inbox/2027-01-02-武器外形/中间/看_切好.jpg', quality=93)
if __name__ == '__main__': main()
