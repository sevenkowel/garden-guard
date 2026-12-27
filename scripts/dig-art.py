# coding: utf-8
# 青青世界（试玩版）的贴图和小图：用现成素材缩成像素风。跑法：python3 scripts/dig-art.py
# 出 miniprogram/dig/img/（贴图、屏幕上的小图标）、public/sprites/dig/（网页版用的同一份）和 public/js/dig/art.js（挤成立体用的小图，已经算好颜色，手机上不用读图）
from PIL import Image, ImageEnhance, ImageDraw
import json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SP = os.path.join(R, 'public/sprites/'); OUT = os.path.join(R, 'miniprogram/dig/')
load = lambda f: Image.open(SP + f + '.webp').convert('RGBA')
def px(im, n, colors=22):
    im = im.resize((n, n), Image.BOX); a = im.getchannel('A').point(lambda v: 255 if v > 120 else 0)
    out = ImageEnhance.Contrast(im.convert('RGB')).enhance(1.15).quantize(colors, method=Image.MEDIANCUT).convert('RGBA'); out.putalpha(a); return out
def trim(im):
    x0, y0, x1, y1 = im.getbbox(); n = max(x1 - x0, y1 - y0); o = Image.new('RGBA', (n, n)); o.paste(im.crop((x0, y0, x1, y1)), ((n - x1 + x0) // 2, n - y1 + y0)); return o
def recol(im, f):
    o = im.copy(); p = o.load()
    for y in range(o.height):
        for x in range(o.width): p[x, y] = tuple(max(0, min(255, int(v))) for v in f(*p[x, y][:3])) + (p[x, y][3],)
    return o
lum = lambda r, g, b: (r * .35 + g * .5 + b * .15) / 255
toward = lambda R_, G_, B_: (lambda r, g, b: (lum(r, g, b) * R_, lum(r, g, b) * G_, lum(r, g, b) * B_))
# ---- 立体小图 ----
ham = px(load('icons/eq_weapon_hammer'), 24)
def tint(im, rgb):
    im = im.copy(); p = im.load()
    for y in range(24):
        for x in range(24):
            r, g, b, a = p[x, y]
            if a and x + y < 27: l = (r * .5 + g * .4 + b * .1) / 170; p[x, y] = tuple(min(255, int(c * l)) for c in rgb) + (a,)
    return im
ic = lambda n: px(trim(load('icons/' + n)), 24); pl = lambda n: px(trim(load('plants/' + n)), 28, 30)
gi = load('play/gold_item'); bi = load('play/bomb_item')
ITEMS = [ham, tint(ham, (176, 186, 204)), tint(ham, (255, 150, 70)), tint(ham, (120, 214, 110)), pl('sunflower'), pl('pea'), px(load('icons/eq_shoe_boots'), 24), pl('nut'), tint(ham, (226, 214, 196)), tint(ham, (190, 130, 255)),
  pl('bamboo_rocket'), pl('lantern'), px(trim(gi.crop((480, 0, 640, 160))), 24), ic('eq_neck_acorn'), ic('eq_neck_clover'), ic('eq_ring_seed'), ic('eq_ring_flower'), ic('eq_neck_seed'), ic('ui_star_gold'), ic('eq_hat_flower'), ic('eq_weapon_slingshot'), ic('eq_ring_leaf')]
# ---- 任务单 46 画好的图（12-26）：一张 4×4 格，格子之间是白缝 ----
IN = os.path.join(R, 'art-inbox/2026-12-26-dig/'); S_ = 32 # 贴图一格 32×32
def grid(name):
    im = Image.open(IN + name + '.png').convert('RGB'); w, h = im.size; o = []
    def runs(axis): # 白缝在哪儿：一整条都很白
        n = w if axis == 0 else h; g = im.convert('L').resize((n, 64) if axis == 0 else (64, n), Image.BOX); p = g.load(); white = [min(p[i, j] if axis == 0 else p[j, i] for j in range(64)) > 246 for i in range(n)]; L = []; st = None
        for i, v in enumerate(white + [True]):
            if not v and st is None: st = i
            if v and st is not None:
                if i - st > n * .15: L.append((st, i))
                st = None
        return L
    X, Y = runs(0), runs(1)
    if len(X) != 4 or len(Y) != 4: X = [(int(w * (i / 4 + .012)), int(w * ((i + 1) / 4 - .006))) for i in range(4)]; Y = [(int(h * (i / 4 + .012)), int(h * ((i + 1) / 4 - .006))) for i in range(4)]; print(name, '按平均分的格子切')
    return [im.crop((x0 + 3, y0 + 3, x1 - 3, y1 - 3)) for y0, y1 in Y for x0, x1 in X]
def item(name): # 白底的小道具：从四角往里挖掉白底，缩成 32 格
    im = Image.open(IN + name + '.png').convert('RGB'); n = im.width // 4; o = []
    for i in range(16):
        c = im.crop((i % 4 * n, i // 4 * n, i % 4 * n + n, i // 4 * n + n)); m = c.convert('RGB'); [ImageDraw.floodfill(m, p, (255, 0, 255), thresh=60) for p in ((0, 0), (n - 1, 0), (0, n - 1), (n - 1, n - 1))]; q = m.load(); a = Image.new('L', (n, n), 255); b = a.load()
        for y in range(n):
            for x in range(n):
                if q[x, y] == (255, 0, 255): b[x, y] = 0
        c = c.convert('RGBA'); c.putalpha(a); o.append(px(trim(c), 32, 20))
    return o
A1, A2, A3, AF, AI = grid('dig_tiles1'), grid('dig_tiles2'), grid('dig_tiles3'), grid('dig_faces'), item('dig_items')
ITEMS += [AI[1], AI[2], AI[4], AI[5], AI[6], AI[8], AI[9], AI[10], AI[14], AI[13], AI[15]] # 22 骨头 23 藏宝图 24~26 龙蛋 27 铁轨 28 镜子 29 滑翔伞 30 矿工帽 31 罗盘 32 彩虹蘑菇
# 任务单 53 的小道具（三片新地图）：没到就不加，critters2.js 自己用盒子拼
IN2 = os.path.join(R, 'art-inbox/2026-12-26-dig2/')
if os.path.exists(IN2 + 'dig_items2.png'):
    IN_, IN = IN, IN2; BI = item('dig_items2'); IN = IN_
    ITEMS += [BI[i] for i in (1, 2, 7, 9, 10, 11, 12, 13, 14, 15)] # 33 小船 34 海星 35 星星 36 太阳能板 37 齿轮 38 电池 39 桂花 40 灵芝 41 人参 42 星环
CH = ''.join(chr(c) for c in range(48, 123) if c != 92); data = []
for im in ITEMS:
    pal = []; s = ''
    for r, g, b, a in im.getdata():
        if not a: s += '.'; continue
        k = '%02x%02x%02x' % (r, g, b)
        if k not in pal: pal.append(k)
        s += CH[pal.index(k)]
    data.append({'n': im.width, 'c': pal, 'p': s})
# ---- 方块贴图：256×256，第 0 行原来的 16 格，第 1 行纯白，第 2、3 行新的 ----
A = Image.open(os.path.join(R, 'public/_mock/方块花园/atlas.png')).convert('RGBA'); tile = lambda n: A.crop((n * 16, 0, n * 16 + 16, 16))
grass, gside, dirt, st, plank, log, brick, leaf, sand, ice = (tile(n) for n in (0, 1, 2, 3, 4, 5, 7, 8, 10, 12)); nug = px(trim(gi.crop((0, 0, 160, 160))), 11)
def ore(base, f): o = base.copy(); o.alpha_composite(recol(nug, f), (2, 2)); return o
coal = ore(st, toward(75, 72, 88)); iron = ore(st, toward(300, 262, 235))
crys = recol(ice, lambda r, g, b: (r * .86 + 4, g * .56, b * 1.02)); crys = Image.blend(crys, ore(crys, lambda r, g, b: (315 * lum(r, g, b), 210 * lum(r, g, b), 255)), .75)
def dots(base, L, col):
    o = base.copy(); q = o.load()
    for cx, cy, rr in L:
        for y in range(16):
            for x in range(16):
                if (x - cx) ** 2 + (y - cy) ** 2 <= rr * rr: q[x, y] = col + (255,)
    return o
shr = dots(recol(sand, toward(290, 70, 62)), ((4, 4, 2.4), (12, 6, 1.8), (6, 12, 1.9), (13, 13, 1.6)), (255, 246, 226))
bomb = leaf.copy(); bomb.alpha_composite(px(trim(bi.crop((0, 0, 110, 110))), 15), (0, 0))
clay = recol(sand, lambda r, g, b: (r * .86, g * .66, b * .62)); snow = recol(ice, lambda r, g, b: (r * .3 + 178, g * .25 + 190, b * .1 + 230)); dark = recol(st, lambda r, g, b: (r * .72, g * .7, b * .86))
def stripes(base, xs, k, ys=()):
    o = base.copy(); q = o.load()
    for y in range(16):
        for x in range(16):
            if x in xs or y in ys: q[x, y] = tuple(int(c * k) for c in q[x, y][:3]) + (255,)
    return o
bamboo = stripes(stripes(recol(sand, toward(150, 235, 95)), (0, 5, 10, 15), .62), (2, 7, 12), 1.0, (0, 15)); bamboo = stripes(bamboo, (), .7, (0, 1))
cactus = dots(stripes(recol(leaf, toward(110, 255, 150)), (0, 5, 10, 15), .7), ((3, 3, .5), (8, 6, .5), (13, 3, .5), (3, 11, .5), (8, 13, .5), (13, 10, .5)), (255, 250, 210))
pumpkin = stripes(recol(sand, toward(310, 175, 60)), (0, 4, 8, 12), .74); honey = recol(ice, toward(330, 220, 60)); honey = dots(honey, ((4, 5, 1.6), (11, 9, 2), (6, 13, 1.2)), (255, 232, 130))
blossom = recol(leaf, toward(420, 235, 330)); flowers = dots(grass, ((3, 3, 1.1), (11, 5, 1.1), (6, 11, 1.1)), (255, 250, 255)); flowers = dots(flowers, ((8, 2, 1.1), (13, 12, 1.1)), (255, 130, 180)); flowers = dots(flowers, ((2, 8, 1.1), (10, 14, 1)), (255, 214, 60))
moss = recol(grass, toward(150, 215, 200)); sstone = recol(st, lambda r, g, b: (lum(r, g, b) * 400 + 6, lum(r, g, b) * 318, lum(r, g, b) * 190)); goldb = recol(brick, toward(520, 400, 90)); pave = recol(st, lambda r, g, b: (r * 1.12 + 34, g * 1.08 + 28, b * .98 + 14)); jungle = recol(grass, toward(105, 205, 105)); lock = dots(sstone, ((7.5, 6, 3), (7.5, 10, 1.6)), (70, 48, 30))
NEW = [coal, iron, crys, shr, bomb, clay, snow, dark, bamboo, cactus, pumpkin, honey, blossom, flowers, moss, sstone, goldb, pave, jungle, lock]
# ---- 飞天遁地用的 15 格（52～66）和怪的脸（80～92）：任务单 46 的图没到之前，用上面的贴图改颜色顶着 ----
def cracks(base, col, xs=((3, 0), (3, 1), (4, 2), (4, 3), (5, 4), (6, 5), (6, 6), (7, 7), (8, 8), (8, 9), (9, 10), (10, 11), (10, 12), (11, 13), (11, 14), (12, 15), (13, 3), (12, 4), (11, 5), (10, 6), (9, 7), (2, 11), (3, 10), (4, 9), (5, 8), (1, 12), (0, 13))):
    o = base.copy(); q = o.load()
    for x, y in xs: q[x, y] = col + (255,)
    return o
flat16 = lambda c: Image.new('RGBA', (16, 16), c + (255,))
def grain(base, k=9):
    o = base.copy(); q = o.load()
    for y in range(16):
        for x in range(16): d = ((x * 7 + y * 13 + x * y * 3) % 5 - 2) * k // 2; q[x, y] = tuple(max(0, min(255, c + d)) for c in q[x, y][:3]) + (255,)
    return o
lava = dots(dots(grain(flat16((244, 112, 32)), 14), ((3, 4, 2.6), (11, 10, 3.2), (13, 2, 1.6)), (255, 196, 64)), ((3, 4, 1.2), (11, 10, 1.6)), (255, 240, 150)); basalt = cracks(recol(st, lambda r, g, b: (r * .46 + 14, g * .42 + 8, b * .5 + 14)), (150, 66, 40))
bone = cracks(grain(flat16((240, 228, 198))), (206, 186, 146)); cloud = dots(grain(flat16((236, 244, 255)), 5), ((4, 4, 3), (11, 6, 3.4), (6, 12, 3)), (252, 254, 255))
glowc = dots(grain(flat16((46, 178, 190)), 12), ((4, 4, 2), (11, 6, 2.4), (6, 12, 2), (13, 13, 1.4)), (188, 255, 246)); glowp = dots(grain(flat16((176, 84, 206)), 12), ((4, 5, 2.2), (12, 4, 1.8), (9, 11, 2.4), (3, 13, 1.3)), (255, 204, 250))
stem = stripes(grain(flat16((232, 220, 238))), (0, 5, 10, 15), .86); sail = stripes(grain(flat16((246, 236, 212)), 6), (), .9, (0, 8)); broof = recol(tile(15), toward(120, 190, 420)); wpaint = grain(flat16((250, 246, 236)), 6); rpaint = grain(flat16((226, 72, 58)), 10)
carve = stripes(stripes(sstone, (0, 15), .72, (0, 15)), (), 1.0); carve = cracks(carve, (128, 92, 48), [(x, 4) for x in range(4, 12)] + [(4, y) for y in range(4, 12)] + [(x, 11) for x in range(4, 10)] + [(11, y) for y in range(4, 9)] + [(x, 8) for x in range(7, 11)] + [(7, 7), (7, 8)])
icew = stripes(recol(ice, lambda r, g, b: (r * .7 + 70, g * .75 + 62, b * .6 + 104)), (0,), .84, (0, 8)); ladder = stripes(recol(plank, lambda r, g, b: (r * .55, g * .5, b * .45)), (), 1.0); q_ = ladder.load()
for y_ in range(16):
    for x_ in range(16):
        if x_ in (1, 2, 13, 14) or y_ % 5 in (1, 2): q_[x_, y_] = ((214, 150, 78) if y_ % 5 != 2 or x_ in (1, 13) else (176, 116, 54)) + (255,)
        if (x_ + y_ * 3) % 11 == 0 and x_ in (0, 1, 2, 3, 13, 14, 15): q_[x_, y_] = (96, 178, 66, 255)
NEW += [lava, basalt, bone, cloud, glowc, glowp, stem, sail, broof, wpaint, rpaint, carve, icew, flat16((255, 255, 255)), ladder]
# 脸：底色、眼睛的样子、嘴的样子
def mug(bg, eye='o', mouth='u', ink=(58, 38, 26), white=(255, 255, 255), brow=0, cheek=None):
    o = grain(flat16(bg), 5); q = o.load(); P = lambda L, c: [q.__setitem__(p, c + (255,)) for p in L]
    for x in (3, 10):
        if eye == 'o': P([(x + a, 5 + b) for a in range(3) for b in range(4)], white); P([(x + (1 if x < 8 else 0) + a, 6 + b) for a in range(2) for b in range(2)], ink)
        if eye == '-': P([(x + a, 7) for a in range(3)], ink)
        if eye == '^': P([(x, 7), (x + 1, 6), (x + 2, 7)], ink)
        if eye == 'x': P([(x, 5), (x + 2, 5), (x + 1, 6), (x, 7), (x + 2, 7)], ink)
        if eye == 'g': P([(x + a, 5 + b) for a in range(3) for b in range(3)], white)
        if brow: P([(x + a, 4 - (a if (x > 8) == (brow > 0) else 2 - a) // 2) for a in range(3)], ink)
    if mouth == 'u': P([(6, 11), (7, 12), (8, 12), (9, 11)], ink)
    if mouth == 'g': P([(x, 11) for x in range(4, 12)], ink); P([(x, 12) for x in range(5, 11)], white); P([(x, 13) for x in range(5, 11)], ink)
    if mouth == 'o': P([(7, 11), (8, 11), (7, 12), (8, 12)], ink)
    if mouth == 'w': P([(4, 11), (5, 12), (6, 11), (7, 12), (8, 12), (9, 11), (10, 12), (11, 11)], ink)
    if cheek: P([(1, 10), (2, 10), (13, 10), (14, 10)], cheek)
    return o
pk_ = (255, 150, 150)
FACES = [mug((206, 128, 66), 'o', 'g', brow=1, cheek=(240, 206, 160)), mug((150, 148, 160), 'o', 'w', brow=1), mug((110, 184, 84), 'o', 'w', cheek=pk_), mug((236, 88, 76), 'o', 'u', cheek=(255, 190, 170)), mug((116, 82, 146), 'o', 'g', brow=1, white=(255, 226, 120)), mug((238, 245, 255), '^', 'o', ink=(84, 110, 160), cheek=pk_), mug((232, 104, 40), 'g', 'g', ink=(90, 30, 14), white=(255, 240, 150), brow=1), mug((190, 92, 168), 'o', 'w', brow=1), mug((104, 112, 146), 'g', 'w', ink=(40, 44, 70), white=(255, 230, 110), brow=1), mug((206, 176, 120), 'g', 'g', ink=(84, 58, 28), white=(120, 240, 255), brow=1), mug((92, 196, 134), 'o', 'u', cheek=pk_), mug((150, 110, 84), '^', 'u', cheek=pk_), mug((198, 194, 200), 'x', 'o')]
# ---- 拼成一张 512×512（16×16 格，一格 32）：先放改颜色的旧贴图，再用画好的盖上去 ----
small = lambda im, col=28: im.convert('RGB').resize((S_, S_), Image.BOX).quantize(col, method=Image.MEDIANCUT).convert('RGB')
def dark_(im, f): return recol(im.convert('RGBA'), f).convert('RGB')
def swap(im, a, b, near=90): # 把一种底色换掉（云娃娃四角的蓝天、章鱼四角的深蓝）
    o = im.copy(); p = o.load()
    for y in range(o.height):
        for x in range(o.width):
            if sum(abs(c - d) for c, d in zip(p[x, y], a)) < near: p[x, y] = b
    return o
T = Image.new('RGB', (512, 512), (255, 255, 255)); P_ = lambda im, n: T.paste(im.convert('RGB').resize((S_, S_), 0), (n % 16 * S_, n // 16 * S_))
for i in range(16): P_(tile(i), i)
for i, t in enumerate(NEW): P_(t, 32 + i)
for i, t in enumerate(FACES): P_(t, 80 + i)
a1, a2, a3, af = ([small(t) for t in L] for L in (A1, A2, A3, AF))
for i, t in enumerate(a1): P_(t, i)
for i, t in enumerate(a2): P_(t, 32 + i)
redd = lambda f: dark_(a2[3], lambda r, g, b: f(r, g, b)) # 发光蘑菇：用红蘑菇那格换颜色，能一格一格接着铺（画的那格是一整朵）
is_red = lambda r, g, b: r - g > 70
glc = redd(lambda r, g, b: (r * .16, r * .84, r * .88) if is_red(r, g, b) else (206, 255, 248)); glp = redd(lambda r, g, b: (r * .78, r * .3, r * .95) if is_red(r, g, b) else (255, 222, 252))
for n, t in {39: dark_(a2[7], lambda r, g, b: (r * .42 + g * .5 + 18, g * .8 + r * .16 + 14, b * .62 + 22)), 48: a3[11], 49: a3[12], 50: dark_(a1[0], lambda r, g, b: (r * .62, g * .8, b * .75 + 12)), 51: a3[15], 52: a3[0], 53: a3[1], 54: dark_(a3[6], lambda r, g, b: (r * .6 + 104, g * .6 + 100, b * .6 + 88)), 55: dark_(a2[6], lambda r, g, b: (r * .5 + 126, g * .5 + 128, b * .4 + 154)), 56: glc, 57: glp, 58: a3[6], 59: a3[7], 60: a3[8], 61: a3[9], 62: a3[10], 63: a3[13], 64: a3[14]}.items(): P_(t, n)
ld = dark_(a1[4], lambda r, g, b: (r * .5, g * .45, b * .42)); d_ = ImageDraw.Draw(ld)
for x in (3, 25): d_.rectangle((x, 0, x + 3, 31), fill=(236, 172, 92)); d_.line((x + 3, 0, x + 3, 31), fill=(150, 92, 40))
for y in (3, 13, 23): d_.rectangle((5, y, 26, y + 3), fill=(222, 156, 80)); d_.line((5, y + 3, 26, y + 3), fill=(150, 92, 40))
P_(ld, 66)
# 脸：程序里的顺序是 松鼠 石墩 蛙 菇 蝙蝠 云 岩浆 章鱼 雷云 守卫 小飞龙 鼹鼠 晕（守卫）| 石巨人睡、醒 | 晕（岩浆，灰的）
af[5] = swap(swap(af[5], af[5].getpixel((0, 0)), (240, 246, 255), 120), (92, 170, 240), (240, 246, 255), 110)
for n, t in {0: af[0], 1: af[1], 2: af[2], 3: af[3], 4: af[4], 5: af[5], 6: af[6], 7: af[7], 8: af[8], 9: af[9], 10: af[12], 11: af[14], 12: af[15], 13: af[10], 14: af[11], 15: dark_(af[15], lambda r, g, b: [lum(r, g, b) * 215 + 10] * 2 + [lum(r, g, b) * 225 + 14])}.items(): P_(t, 80 + n)
# ---- 三片新地图（任务单 53）：96～111 海底、112～127 冰雪国、128～143 月亮上、144～159 脸。图没到之前用上面的贴图换颜色顶着；放进 art-inbox/2026-12-26-dig2/ 再跑一遍就换上 ----
IN2 = os.path.join(R, 'art-inbox/2026-12-26-dig2/'); tn = lambda im, r, g, b, k=0: dark_(im, lambda x, y, z: tuple(min(255, lum(x, y, z) * c * (1 - k) + c * .7 * k) for c in (r, g, b)))
lum2 = lambda im: sum(sum(p) for p in im.convert('RGB').getdata()) / (im.width * im.height * 3) / 255
def tn2(im, r, g, b, k=.45): m = lum2(im) or .5; return dark_(im, lambda x, y, z: tuple(max(0, min(255, c * (1 + (lum(x, y, z) / m - 1) * k))) for c in (r, g, b))) # 平均颜色正好是 (r,g,b)，花纹留着
SEA = [tn2(a3[4], 246, 150, 128), tn2(a2[14], 224, 74, 80), tn2(a2[14], 128, 106, 214), tn2(a2[11], 248, 200, 66), tn2(a2[8], 46, 134, 76), tn2(a1[10], 246, 224, 164, .35), tn2(a1[10], 150, 200, 186, .4), tn2(a3[12], 96, 142, 138), tn2(a2[15], 92, 176, 158), tn2(a3[13], 140, 206, 196), tn2(a3[8], 86, 168, 136), tn2(a3[3], 252, 238, 238, .3), tn2(a2[6], 54, 92, 156, .5), tn2(a3[6], 178, 204, 224, .9), tn2(a3[3], 246, 152, 164, .4), tn2(a3[3], 140, 98, 206, .6)]
SNOW = [tn2(a2[6], 240, 246, 254, .4), tn2(a1[4], 206, 226, 246, .2), tn2(a3[14], 164, 214, 246, .5), tn2(a1[12], 130, 204, 248, .5), tn2(a1[12], 66, 124, 200, .5), tn2(a3[6], 228, 238, 252, .6), tn2(a1[8], 128, 176, 158, .7), tn2(a1[5], 112, 76, 52, .5), tn2(a1[5], 150, 84, 48, .5), tn2(a3[6], 250, 232, 190, .4), tn2(a1[7], 52, 62, 126, .5), tn2(a3[6], 88, 236, 176, 1), tn2(a1[3], 142, 164, 196, .45), tn2(a3[3], 255, 206, 104, .3), tn2(a3[10], 236, 92, 88, .5), tn2(a2[15], 232, 242, 252, .25)]
MOON = [tn2(a1[10], 206, 204, 198, .35), tn2(a3[12], 180, 180, 184, .45), tn2(a1[3], 108, 104, 128, .5), tn2(a3[1], 88, 70, 78, .8), tn2(a3[9], 238, 240, 246, .3), tn2(a3[9], 246, 150, 60, .4), tn2(a3[14], 44, 78, 168, .7), tn2(a1[12], 176, 226, 246, .3), tn2(a2[15], 222, 240, 232, .25), tn2(a3[8], 48, 168, 156, .8), tn2(a3[13], 240, 212, 148, .4), dark_(a2[13], lambda r, g, b: (r, g, b)), tn2(a1[5], 170, 128, 90, .5), tn2(a2[2], 92, 232, 236, .5), tn2(a2[6], 250, 204, 92, .6), tn2(a2[6], 150, 118, 232, .6)]
MOON[11] = Image.blend(tn2(a2[12], 250, 196, 60, .6), a1[8], .25)
FACE2 = [tn2(af[7], 84, 82, 168, .6), tn2(af[3], 236, 118, 74, .7), dark_(af[5], lambda r, g, b: (r, g, b)), tn2(af[2], 88, 112, 150, .9), tn2(af[2], 128, 220, 180, .8), tn2(af[3], 246, 224, 120, .7), af[7], af[2], tn2(af[10], 100, 180, 164, .6), tn2(af[11], 112, 192, 172, .6), tn2(af[14], 170, 178, 192, .7), tn2(af[0], 200, 204, 214, .7), tn2(af[10], 150, 84, 48, .6), tn2(af[14], 246, 244, 244, .6), tn2(af[9], 230, 236, 246, .6), tn2(af[7], 60, 98, 164, .6)]
for i, t in enumerate(SEA + SNOW + MOON + FACE2): P_(t, 96 + i)
TONE = {(0, 5): ((250, 230, 190), .7), (0, 6): ((176, 212, 196), .6)} # 海水会把颜色染绿：两种沙子先调浅，不然黄沙变芥末色
for j, f in enumerate(('dig_sea', 'dig_snow', 'dig_moon', 'dig_faces2')):
    if os.path.exists(IN2 + f + '.png'):
        IN_, IN = IN, IN2
        for i, t in enumerate(grid(f)):
            t = small(t)
            if (j, i) in TONE: c, k = TONE[j, i]; a = t.convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0)); t = dark_(t, lambda *q: tuple(max(0, min(255, c[z] + (q[z] - a[z]) * k)) for z in range(3)))
            P_(t, 96 + j * 16 + i)
        IN = IN_
T.save(OUT + 'img/tiles.png', optimize=True) # 每格各自压到 28 色，整张不再压（压了小颜色会没，比如守卫的蓝眼睛）
avg = {}
for n in list(range(16)) + list(range(32, 32 + len(NEW))) + list(range(96, 144)):
    q = T.crop((n % 16 * S_, n // 16 * S_, n % 16 * S_ + S_, n // 16 * S_ + S_)).convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0)); avg[n] = [round(v / 255, 3) for v in q]
ART = os.path.join(R, 'public/js/dig/art.js'); open(ART, 'w', encoding='utf-8').write('// 自动生成：python3 scripts/dig-art.py\nexport const AVG = ' + json.dumps(avg) + ';\nexport const PIX = ' + json.dumps(data) + ';\n')
# ---- 屏幕上的小图标 ----
big = lambda im, n=64: im.resize((n, n), Image.NEAREST); tl = lambda n: T.crop((n % 16 * S_, n // 16 * S_, n % 16 * S_ + S_, n // 16 * S_ + S_)).convert('RGB')
for n, i in dict(wood=5, stone=3, coal=32, copper=11, iron=33, crystal=34, plank=4, brick=7, leaf=8, ice=12, roof=15, blossom=44, goldb=48).items(): big(tl(i)).save(OUT + f'img/b_{n}.png')
big(ITEMS[12]).save(OUT + 'img/gem.png'); big(ham).save(OUT + 'img/dig.png'); load('icons/ui_back').resize((88, 88), Image.LANCZOS).quantize(64).save(OUT + 'img/back.png')
# 跳的按键（小游戏的图标和底座拼起来）、地图按键
pi_ = load('play/pad_icon'); pb_ = load('play/pad_base'); btn = pb_.crop((150, 0, 300, 150)).resize((132, 132), Image.LANCZOS); wing = trim(pi_.crop((0, 0, 130, 130))).resize((84, 84), Image.LANCZOS); btn.alpha_composite(wing, (24, 20)); btn.quantize(96).save(OUT + 'img/jump.png'); trim(load('icons/ui_map')).resize((88, 88), Image.LANCZOS).quantize(64).save(OUT + 'img/map.png')
def paw():
    im = Image.new('RGBA', (48, 48)); d = ImageDraw.Draw(im); c = (122, 75, 34, 255); d.ellipse((12, 21, 36, 43), fill=c); [d.ellipse(q, fill=c) for q in ((3, 13, 13, 26), (13, 3, 23, 17), (25, 3, 35, 17), (35, 13, 45, 26))]; return im
paw().save(OUT + 'img/paw.png'); print(sum(os.path.getsize(OUT + 'img/' + f) for f in os.listdir(OUT + 'img')) // 1024, 'KB 图；art.js', os.path.getsize(ART) // 1024, 'KB；再跑 ./scripts/sync-core.sh')
import shutil; shutil.copytree(OUT + 'img', SP + 'dig', dirs_exist_ok=True)
T.crop((0, 0, 512, 320)).resize((1536, 960), 0).save(os.environ.get('LOOK', '/dev/null'), 'PNG') if os.environ.get('LOOK') else None
