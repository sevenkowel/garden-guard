# 枪手的神话武器四把（27-1-2，TAI-125）：不另画，全用程序做：拿线上枪的大图换色（深夜蓝、象牙白、旧金），宝石、发光换成日出石和晨光。python3 -W ignore scripts/weapon/神话枪.py [看]（约 3 秒），再跑 scripts/ship-dunmyth.py
#   底图 art-inbox/2027-01-02-武器外形/枪底/（线上 s / z / i 三款的大图）；日出石从灯塔大锤的原图上取 → 画/out/<名字>.png。大小、握的地方和 z 款（弩是 s 款）一样，位置表照抄
import sys; from pathlib import Path; import numpy as np; from PIL import Image, ImageDraw, ImageFilter; from scipy import ndimage as N
R = Path(__file__).resolve().parents[2]; B = R / 'art-inbox/2027-01-02-武器外形'; G = B / '枪底'; O = B / '画/out'; INK = (30, 24, 24)
op = lambda n: np.array(Image.open(G / f'{n}.png').convert('RGBA')).astype(float)
def hsv(a): h = np.array(Image.fromarray(a[..., :3].astype(np.uint8)).convert('HSV')).astype(float); return h[..., 0] * 360 / 255, h[..., 1] / 255, h[..., 2] / 255
def put(a, m, rgb): m = N.gaussian_filter(m.astype(float), .6)[..., None]; a[..., :3] = a[..., :3] * (1 - m) + rgb * m
ramp = lambda v, st: np.dstack([np.interp(v, [s[0] for s in st], [s[1][i] for s in st]) for i in range(3)])
NAVY = [(0, (10, 11, 18)), (.25, (24, 31, 50)), (.5, (44, 57, 88)), (.75, (88, 106, 142)), (1, (206, 216, 234))]
GOLD = [(0, (22, 14, 8)), (.3, (88, 56, 20)), (.6, (164, 118, 44)), (.82, (212, 166, 76)), (1, (252, 232, 170))]
DAWN = [(0, (110, 16, 8)), (.45, (214, 60, 18)), (.7, (255, 132, 34)), (.88, (255, 206, 96)), (1, (255, 250, 214))]
IVORY = [(0, (28, 24, 24)), (.35, (112, 102, 98)), (.65, (196, 186, 172)), (1, (252, 246, 232))]
def tone(a, glow=True, box=None):  # 紫的、蓝的 → 深夜蓝；金的收沉；紫光 → 晨光
    h, s, v = hsv(a); pur = (h > 200) & (h < 330) & (s > .13); gl = pur & (v > .74) & (s > .2) if glow else np.zeros_like(pur); gold = (h > 18) & (h < 66) & (s > .3); put(a, pur & ~gl, ramp(v * 1.12, NAVY)); put(a, gold, ramp(v, GOLD)); put(a, N.binary_opening(gl), ramp(np.clip(1.25 - s * .7, 0, 1), DAWN)); return a
def paste(a, im, x, y): i = Image.fromarray(a.clip(0, 255).astype(np.uint8)); i.alpha_composite(im, (round(x - im.width / 2), round(y - im.height / 2))); return np.array(i).astype(float)
def stone(d, claws=True):  # 日出石，连金座子
    i = Image.open(O / '灯塔大锤2.png').convert('RGBA'); r = 140 if claws else 108; S = 4; c = i.crop((1146 - r, 509 - r, 1146 + r, 509 + r)); m = Image.new('L', (r * 2 * S, r * 2 * S)); ImageDraw.Draw(m).ellipse((S, S, r * 2 * S - S, r * 2 * S - S), fill=255); c.putalpha(m.resize(c.size, Image.LANCZOS)); q = c.resize((d, d), Image.LANCZOS); w = max(2, d // 22); o = Image.new('RGBA', (d + 2 * w, d + 2 * w)); ImageDraw.Draw(o).ellipse((0, 0, o.width - 1, o.height - 1), fill=(*INK, 255)); o.alpha_composite(q, (w, w)); return o
def star(d, k=.2):  # 四角金星，一半亮一半暗，中间一小颗石头
    S = 4; o = Image.new('RGBA', (d * S, d * S)); g = ImageDraw.Draw(o); c = d * S / 2; pt = lambda a, r: (c + np.cos(np.radians(a)) * r, c + np.sin(np.radians(a)) * r); rs = lambda e: [(c - e if j % 2 == 0 else (c - e) * k * 1.3 + e * .3) for j in range(8)]
    R1, R2 = c * .95, c * k * 1.9
    for j in range(8): a0 = -90 + 45 * j; l = [R1, R2] if j % 2 == 0 else [R2, R1]; g.polygon([(c, c), pt(a0, l[0]), pt(a0 + 45, l[1])], fill=((255, 236, 170, 255), (190, 132, 50, 255), (244, 202, 108, 255), (160, 104, 36, 255))[j % 2 + (2 if 2 <= j < 6 else 0)])
    al = o.getchannel('A').filter(ImageFilter.MaxFilter(2 * round(d * S * .012) + 1)); b = Image.new('RGBA', o.size, (*INK, 255)); b.putalpha(al); b.alpha_composite(o); o = b
    return o.resize((d, d), Image.LANCZOS)
def light(a, pts, w):  # 一道晨光：先压一条深槽，里面橙、芯亮黄
    S = 3; H, W = a.shape[:2]
    for k, c in ((1.9, INK), (1.15, (222, 84, 24)), (.72, (255, 178, 64)), (.3, (255, 246, 206))):
        m = Image.new('L', (W * S, H * S)); d = ImageDraw.Draw(m); q = [(x * S, y * S) for x, y in pts]; d.line(q, fill=255, width=max(1, round(w * k * S)), joint='curve'); [d.ellipse((x - w * k * S / 2, y - w * k * S / 2, x + w * k * S / 2, y + w * k * S / 2), fill=255) for x, y in (q[0], q[-1])]; m = np.asarray(m.resize((W, H), Image.LANCZOS)) / 255 * (a[..., 3] > 200); a[..., :3] = a[..., :3] * (1 - m[..., None]) + np.array(c, float) * m[..., None]
    return a
def poly(a, pts, soft=.8): m = Image.new('L', (a.shape[1], a.shape[0])); ImageDraw.Draw(m).polygon([tuple(p) for p in pts], fill=255); return N.gaussian_filter(np.asarray(m).astype(float) / 255, soft)
def heal(a, m, r=6):  # 抹掉一块：拿四周的颜色一层层往里补，再加一点点颗粒
    k = (m > .02); g = a[..., :3].copy(); w = (~k & (a[..., 3] > 200)).astype(float)
    for s in (3, 6, 12, 24, 48, 96):
        d = N.gaussian_filter(w, s); c = np.dstack([N.gaussian_filter(g[..., i] * w, s) for i in range(3)]) / np.maximum(d, 1e-6)[..., None]; f = k & (w == 0) & (d > .12); g[f] = c[f]; w[f] = 1
    b = np.dstack([N.gaussian_filter(g[..., i], r) for i in range(3)]) + np.random.default_rng(3).normal(0, 4, k.shape)[..., None]; a[..., :3] = np.where(k[..., None], b, a[..., :3]); return a
def rim(a, w=4):  # 切过的地方补一圈深描边
    al = a[..., 3] > 128; e = al & ~N.binary_erosion(al, iterations=w, border_value=0); put(a, e, np.array(INK, float)); return a
def glow(a, pts, w, k=.75):  # 光往四周晕开：只晕在枪身上
    m = Image.new('L', (a.shape[1], a.shape[0])); ImageDraw.Draw(m).line([tuple(p) for p in pts], fill=255, width=round(w)); m = np.asarray(m) / 255.; m = (N.gaussian_filter(m, w * .8) * 1.6).clip(0, 1)[..., None] * k * (a[..., 3:] > 200); a[..., :3] = a[..., :3] * (1 - m * .55) + np.array((255, 112, 26.)) * m * .75; a[..., :3] = a[..., :3].clip(0, 255); return a
def sun(R_, line):  # 整圈太阳：启明光剑护手。握把、出光口压住了两头，所以取正上方干净的那一瓣（银刺到金刺的中线），左右翻着拼一圈；中间的日出石用原来的
    i = pmul(np.array(Image.open(O / '启明光剑2.png').convert('RGBA'))); S = 3; n = (R_ + line + 2) * S; y, x = (np.mgrid[:2 * n, :2 * n] + .5) / S - n / S; k = 418 / R_; r = np.hypot(x, y) * k; p = (np.degrees(np.arctan2(x, -y)) + 22.5) % 45 - 22.5; p = -np.sqrt(p * p + .5) * 20.2 / 22.5 - .5; p = np.radians(p); sx = np.where(r < 173, 1000 + x * k, 994 + np.sin(p) * r); sy = np.where(r < 173, 500 + y * k, 500 - np.cos(p) * r)
    q = np.dstack([N.map_coordinates(i[..., c], [sy, sx], order=1) for c in range(4)]); h = 2 * n // S; q = q.reshape(h, S, h, S, 4).mean((1, 3)); q *= np.clip((q[..., 3:] - 60) / 60, 0, 1); al = np.maximum(q[..., 3:], 1); q[..., :3] = (q[..., :3] * 255 / al).clip(0, 255); return edge(Image.fromarray(q.round().astype(np.uint8)), line)
def shade(a, r, x, y, d=0): yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]; m = np.clip((r * 1.28 - np.hypot(xx - x, yy - y - d)) / (r * .34), 0, 1)[..., None] * .62 * (a[..., 3:] > 200); a[..., :3] = a[..., :3] * (1 - m) + np.array((16, 12, 18.)) * m; return a  # 太阳压在枪身上的影子，不然像贴上去的
def pmul(a): a = a.astype(float); a[..., :3] *= a[..., 3:] / 255; return a
def edge(im, w): b = Image.new('RGBA', im.size, (*INK, 255)); b.putalpha(im.getchannel('A').filter(ImageFilter.MaxFilter(2 * w + 1)).filter(ImageFilter.GaussianBlur(.6))); b.alpha_composite(im); return b
def pad(a, t, b=0): return np.pad(a, ((t, b), (0, 0), (0, 0)))
def under(a, im, x, y): o = Image.new('RGBA', (a.shape[1], a.shape[0])); o.alpha_composite(im, (round(x - im.width / 2), round(y - im.height / 2))); o.alpha_composite(Image.fromarray(a.clip(0, 255).astype(np.uint8))); return np.array(o).astype(float)
def wing(low, z, deg, line):  # 晨门巨剑护手上的金翅（上下各一只，光的方向本来就对），左右翻过来，放大、转个角度
    i = np.array(Image.open(O / '晨门巨剑2.png').convert('RGBA')); p = [(418, 432), (409, 400), (404, 330), (440, 300), (500, 270), (566, 266), (600, 280), (680, 255), (682, 295), (640, 340), (586, 386), (548, 410), (506, 420), (462, 408), (432, 436)]; p = [(x, 1050 - y) for x, y in p] if low else p; m = Image.new('L', (i.shape[1], i.shape[0])); ImageDraw.Draw(m).polygon(p, fill=255); i[..., 3] = np.minimum(i[..., 3], np.asarray(m)); q = Image.fromarray(i).crop((370, 590, 700, 800) if low else (370, 250, 700, 460)).transpose(Image.FLIP_LEFT_RIGHT)
    q = q.convert('RGBa').resize((round(q.width * z), round(q.height * z)), Image.LANCZOS).rotate(-deg if not low else deg, Image.BICUBIC, expand=True).convert('RGBA'); a = np.array(q).astype(float); a[..., :3] = (a[..., :3] * [1.32, 1.24, 1.05]).clip(0, 255); return edge(Image.fromarray(a.astype(np.uint8)), line)
PAD = {'晨星左轮': (110, 0), '双雁连弩': (162, 162)}  # 上、下多留的地方（大图像素），ship-dunmyth.py 照它挪握处
def rev():  # 晨星：背上升起半圈太阳（代替紫月的翅膀），弹巢三道橙光、一颗四角金星，枪管一道光，枪把上镶日出石
    a = op('z_revolver'); H, W = a.shape[:2]; yy, xx = np.mgrid[:H, :W]; cut = yy < np.interp(xx, [370, 372, 535, 540, 800, 838, 842], [0, 112, 112, 116, 116, 124, 0]); a = tone(a, glow=False); a[cut] = 0; a = rim(a, 5)
    tile = a[215:283, 1345:1437].copy(); tile = np.concatenate([tile, tile[:, ::-1]], 1); w = 1340 - 960; a[215:283, 960:1340] = np.tile(tile, (1, 3, 1))[:, :w]  # 月亮那几格换成干净的枪管
    a = light(glow(a, [(958, 246), (1400, 246)], 34), [(958, 246), (1400, 246)], 21)
    for y in (213, 294, 376): a = light(glow(a, [(655, y), (752, y)], 46, 1), [(655, y), (752, y)], 27)
    a = heal(a, np.hypot((xx - 248) / 82, (yy - 548) / 100) < 1); a = paste(a, stone(132), 262, 535); a = paste(a, star(176, .22), 705, 294); a = paste(a, stone(60), 705, 294); s0 = np.array(sun(205, 5)).astype(float); yy = np.arange(s0.shape[0])[:, None, None] - s0.shape[0] / 2; s0[..., :3] *= 1 - np.clip((yy + 30) / 60, 0, 1) * .45; return under(pad(a, PAD['晨星左轮'][0]), Image.fromarray(s0.astype(np.uint8)), 668, 110 + 88)
def rifle():  # 望海：枪托上金色的海浪和日出，枪管一道宽晨光，枪口一圈太阳，瞄准镜橙红镜片
    a = tone(op('z_rifle'), glow=False); s = tone(op('s_rifle'), glow=False); H, W = a.shape[:2]; yy, xx = np.mgrid[:H, :W]; a[(yy < 88) & (xx > 648)] = 0; m = s[66:143, 642:739].copy(); a[66:, 648:] = 0; a[74:74 + 77, 645:742] = np.where(m[..., 3:] > 40, m, a[74:74 + 77, 645:742]); a = rim(a, 2)
    P = poly(a, [(36, 176), (39, 160), (46, 149), (57, 138), (74, 130), (95, 127), (113, 130), (128, 138), (141, 150), (150, 166), (152, 190), (120, 194), (92, 201), (64, 213), (36, 203)], .7); d = N.distance_transform_edt(P > .5); rng = np.random.default_rng(5); g = N.gaussian_filter(rng.normal(0, 1, (H, W)), (1, 4)); g /= g.std(); v = np.clip(.16 + d / 120 + g * .025, 0, 1); a[..., :3] = a[..., :3] * (1 - P[..., None]) + ramp(v, NAVY) * P[..., None]  # 城堡那块重新铺成夜蓝
    su = paste(a.copy(), stone(92, False), 95, 171); r = np.hypot(xx - 95, yy - 171); k = (P * np.clip(48 - r, 0, 1) * (yy < 186))[..., None]; a = a * (1 - k) + su * k; q = (P * np.clip(2.6 - np.abs(r - 48), 0, 1) * (yy < 192))[..., None]; a[..., :3] = a[..., :3] * (1 - q) + np.array(GOLD[3][1], float) * q
    w = op('s_rifle'); h, q, v = hsv(w); yw, xw = np.mgrid[:w.shape[0], :w.shape[1]]; c = (((q < .34) & (v > .36)) | ((h > 14) & (h < 75) & (v > .4))) & (poly(w, [(38, 172), (44, 160), (60, 140), (84, 137), (104, 144), (122, 153), (138, 164), (157, 173), (120, 182), (84, 196), (62, 207), (42, 200)], 0) > .5); c = N.binary_fill_holes(N.binary_closing(c, iterations=2)); lb, n = N.label(c); c = lb == 1 + np.argmax(N.sum(c, lb, range(1, n + 1))); c = N.gaussian_filter(c.astype(float), 1.1) > .5; e = N.binary_dilation(c, iterations=1); rgb = np.where(c[..., None], ramp(np.clip(v * 1.0, 0, 1), GOLD), INK); m = np.clip(N.gaussian_filter(e.astype(float), 1) * 1.25, 0, 1); L = np.zeros((H, W)); C = np.zeros((H, W, 3)); dy = 11; L[dy:min(H, dy + w.shape[0]), :w.shape[1]] = m[:H - dy]; C[dy:min(H, dy + w.shape[0]), :w.shape[1]] = rgb[:H - dy]; L *= N.binary_erosion(a[..., 3] > 128, iterations=6) & (xx > 35); a[..., :3] = a[..., :3] * (1 - L[..., None]) + C * L[..., None]  # 晴空那把的云卷染成金的，当海浪
    for x0, x1 in ((380, 446), (466, 528), (548, 634)): a = light(glow(a, [(x0, 112), (x1, 112)], 26, 1), [(x0, 112), (x1, 112)], 15)
    br = a.copy(); a = paste(shade(a, 58, 617, 112, 3), sun(97, 2), 617, 112); br = shade(br, 54, 617, 112, 3); k = N.gaussian_filter(((xx > 668) & (br[..., 3] > 0) & (yy > 78)).astype(float), .6)[..., None]; a = np.where(k > 0, a * (1 - k) + br * k, a); e = (xx > 665) & (xx < 669) & (yy > 84) & (yy < 148); put(a, e, np.array(INK, float))  # 枪口那圈太阳：枪管从后面穿进来，枪口从前面穿出去
    lens = Image.new('RGBA', (16 * 4, 42 * 4)); ImageDraw.Draw(lens).ellipse((0, 0, 63, 167), fill=(*INK, 255)); ImageDraw.Draw(lens).ellipse((8, 8, 55, 159), fill=(222, 74, 22, 255)); ImageDraw.Draw(lens).ellipse((16, 40, 50, 150), fill=(255, 150, 44, 255)); ImageDraw.Draw(lens).ellipse((22, 74, 44, 128), fill=(255, 236, 160, 255)); a = paste(a, lens.resize((16, 42), Image.LANCZOS), 411, 36); a = paste(a, stone(27), 292, 38); return paste(a, stone(33), 240, 135)
def cannon():  # 日出：炮口里是烧亮的日出，药室里三颗烧红的炮弹（用冰火那把的），齿轮中间镶日出石
    z = op('z_cannon'); H, W = z.shape[:2]; yy, xx = np.mgrid[:H, :W]; i = op('i_cannon'); q = np.zeros_like(z); q[2:2 + i.shape[0], 3:3 + i.shape[1]] = i[:H - 2, :W - 3]; m = poly(z, [(216, 8), (322, 8), (327, 40), (321, 110), (324, 160), (326, 206), (222, 208), (211, 170), (206, 120), (210, 70)], .7)[..., None]; z = z * (1 - m) + q * m; z[(yy < 53) & (xx > 437) & (xx < 464)] = 0; z[(yy < 14) & (xx > 225) & (xx < 255)] = 0; hot = z.copy()
    z = tone(z, glow=False); h, s, v = hsv(z); put(z, (s < .24) & (v > .12) & (z[..., 3] > 200), ramp(v * 1.02, NAVY)); red = poly(z, [(212, 50), (322, 50), (322, 200), (212, 200)], 0) > .5; h, s, v = hsv(hot); put(z, red & ((h < 34) | (h > 345)) & (s > .42), ramp(np.clip(v * 1.04, 0, 1), DAWN)); z = rim(z, 2)
    for x0, x1, y in ((369, 410, 105), (369, 410, 144), (462, 495, 105), (462, 495, 144), (523, 555, 105), (523, 555, 144)): z = light(z, [(x0, y), (x1, y)], 9.5)
    h, s, v = hsv(op('z_cannon')); e = np.hypot((xx - 716) / 27, (yy - 119) / 103) < 1; g = e & (h > 235) & (h < 330) & (s > .2); g = N.binary_closing(N.binary_opening(g, iterations=1), iterations=4) & e; sun = np.array(stone(200, False).resize((62, 216), Image.LANCZOS)).astype(float); c = np.zeros_like(z); c[119 - 108:119 + 108, 714 - 31:714 + 28] = sun[:, :59]; k = N.gaussian_filter((g & (c[..., 3] > 200)).astype(float), .7)[..., None]; z[..., :3] = z[..., :3] * (1 - k) + np.clip(c[..., :3] * 1.1, 0, 255) * k; return paste(z, stone(38), 147, 111)
def bow(a=None):  # 双雁：翅尖染成晨光，弦是金光，枪托换深夜蓝，宝石换日出石
    a = op('s_bow') if a is None else a; H, W = a.shape[:2]; yy, xx = np.mgrid[:H, :W]; h, s, v = hsv(a); raw = a.copy(); a = tone(a, glow=False); st = poly(a, [(0, 985), (620, 985), (640, 1040), (975, 985), (975, 1165), (830, 1180), (560, 1300), (0, 1420)], 0) > .5; gold = (h > 24) & (h < 50) & (s > .46) & (v > .5); put(a, st & ~gold & (v > .1) & (raw[..., 3] > 200), ramp(v * .78, NAVY))
    white = (s < .3) & (v > .3) & (xx > 850) & (np.abs(yy - 1050) > 130); d = np.hypot(xx - 900, (yy - 1050) * .78); u = (np.clip(np.abs(yy - 1050) / 1000 * .75 + (1480 - xx) / 700 * .55 - .12, 0, 1) ** 1.1)[..., None]; c = ramp(v, IVORY) * (1 - u) + ramp(v, [(0, (60, 20, 10)), (.5, (176, 70, 24)), (.8, (238, 126, 48)), (1, (255, 190, 104))]) * u; put(a, white, c)
    line = (xx < 1000) & (np.abs(yy - 1045) > 170) & (v > .6) & (h > 30) & (h < 62) & (xx > 560); put(a, line, ramp(np.clip(v * 1.05, 0, 1), DAWN)); ar = poly(a, [(840, 922), (1628, 922), (1624, 880), (1920, 940), (1920, 965), (1624, 1022), (1612, 993), (840, 993)], .6)[..., None]; arrow = a.copy(); s0 = sun(352, 6); full = paste(shade(a.copy(), 205, 1487, 1052, 12), s0, 1487, 1052); a = full * (1 - ar) + arrow * ar; a[..., 3] = np.where(ar[..., 0] > 0, np.maximum(a[..., 3], (full[..., 3] > 200) * 255.), a[..., 3]); bare = full
    for x, y in ((1590, 500), (1590, 1583)): a = paste(a, stone(84, False), x, y); bare = paste(bare, stone(84, False), x, y)
    p, q = PAD['双雁连弩']; fix = lambda m: under(under(pad(m, p, q), wing(0, 2.5, 20, 7), 1325, p + 196), wing(1, 2.5, 20, 7), 1325, p + 1880); Image.fromarray(fix(bare).clip(0, 255).round().astype(np.uint8)).save(O / '双雁连弩_空.png'); Image.fromarray(paste(np.zeros((H + p + q, W, 4)), s0, 1487, 1052 + p).astype(np.uint8)).save(O / '双雁连弩_阳.png'); return fix(a)  # _空：太阳没被箭压住的那份，放出去以后用
ALL = {'晨星左轮': rev, '望海步枪': rifle, '日出手炮': cannon, '双雁连弩': bow}
def main():
    o = Image.new('RGB', (1560, 1240), (120, 128, 124))
    for i, (n, f) in enumerate(ALL.items()): a = Image.fromarray(f().clip(0, 255).round().astype(np.uint8)); a.save(O / f'{n}.png'); a.thumbnail((770, 610)); o.paste(a, (i % 2 * 780 + 5, i // 2 * 620 + 5), a)
    o.save(B / '中间/看_神话枪.jpg', quality=93)
if __name__ == '__main__': main()
