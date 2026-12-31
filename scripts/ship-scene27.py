#!/usr/bin/env python3
"""背景、地面、大王动作、走路图（TAI-97）：把 art-inbox/2027-01-01-icons/out/ 里不是「一格一个图标」的大图做成游戏用的图。
新图用新名字（老名字后面加 _v2），不盖旧图。
用法：python3 -W ignore scripts/ship-scene27.py [大图名…]   不写就把画好的全做一遍
要能接着铺的（地面、天空、长条远景）由这里找一条最不显眼的线接起来，不靠画的人对得准。"""
import glob, os, sys
import numpy as np
from PIL import Image, ImageEnhance
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib
ic = importlib.import_module('ship-icons27')
IN, SP = ic.IN, ic.SP
def rgb(n): return Image.open(f'{IN}{n}.png').convert('RGB')
def save(im, n, q=88): os.makedirs(os.path.dirname(SP + n), exist_ok=True); im.save(f'{SP}{n}_v2.webp', quality=q, method=6); print(n + '_v2', im.size)
def loop(im, ax, m, soft=5):
    """首尾接上：头 m 像素和尾 m 像素叠在一起，沿着两边最像的那条线剪开"""
    a = np.asarray(im).astype(float)
    if ax == 0: a = a.transpose(1, 0, 2)
    H, W = a.shape[:2]; L, Rr = a[:, :m], a[:, W - m:]
    e = np.abs(L - Rr).sum(2); e = nd.gaussian_filter(e, 2) + 1; e[:, :4] += 400; e[:, -4:] += 400
    s0 = int(np.argmin(e[0] + e[-1])); e[[0, -1]] += 1e6; e[[0, -1], s0] -= 1e6  # 两头剪在同一个地方：先左右接、再上下接时，四个角才不会错开
    c = e.copy()
    for y in range(1, H):
        p = c[y - 1]; c[y] += np.minimum(p, np.minimum(np.r_[1e9, p[:-1]], np.r_[p[1:], 1e9]))
    s = np.zeros(H, int); s[-1] = c[-1].argmin()
    for y in range(H - 2, -1, -1):
        x = s[y + 1]; lo = max(0, x - 1); s[y] = lo + c[y, lo:x + 2].argmin()
    k = np.clip((np.arange(m)[None] - s[:, None]) / soft + .5, 0, 1)[..., None]  # 0 = 用尾巴，1 = 用头
    o = np.concatenate([Rr * (1 - k) + L * k, a[:, m:W - m]], 1)
    if ax == 0: o = o.transpose(1, 0, 2)
    return Image.fromarray(o.round().astype('uint8'))
def cover(im, w, h, cy=.5, cx=.5):
    k = max(w / im.width, h / im.height); p = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x, y = round((p.width - w) * cx), round((p.height - h) * cy); return p.crop((x, y, x + w, y + h))
def flat(im, s=60):
    """地面：把大块的明暗压平，铺开来才不会一格亮一格暗"""
    a = np.asarray(im).astype(float); b = np.stack([nd.gaussian_filter(a[..., i], s, mode='wrap') for i in range(3)], 2); return Image.fromarray(np.clip(a - (b - b.mean((0, 1))) * .85, 0, 255).round().astype('uint8'))
def even(im, s=70):
    """上下接着铺的长图：每一横条的明暗拉平，接的地方才不会一道深一道浅"""
    a = np.asarray(im).astype(float); r = np.median(a, 1); b = nd.gaussian_filter1d(r, s, axis=0, mode='wrap'); return Image.fromarray(np.clip(a - (b - b.mean(0))[:, None] * .9, 0, 255).round().astype('uint8'))
CT = {'tomb': .8, 'hard_day': .72, 'kaiju': .85}  # 太花的天空：对比压低，子弹才看得清
def calm(im, c):
    a = np.asarray(im).astype(float); m = a.mean((0, 1)); return Image.fromarray(np.clip(m + (a - m) * c, 0, 255).round().astype('uint8'))
# 紫红、暗红的地面和敌人的粉红子弹撞色：压灰、压暗、往蓝里偏一点（红、绿、蓝各乘多少在最后）
TN = {'nm_kaiju': (.85, .74, (.62, 1, 1.12)), 'hard_night': (.5, .7, (.78, 1, 1.04)), 'hard_kaiju': (.72, .84, (.9, 1, 1.05))}
def dull(im, k):
    if k not in TN: return im
    s, l, m = TN[k]; return Image.fromarray(np.clip(np.asarray(tone(im, s, l)).astype(float) * m, 0, 255).round().astype('uint8'))
def tone(im, sat=1, lum=1):
    from PIL import ImageEnhance
    return ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(sat)).enhance(lum)
def parts(n, c, r):
    """按一块一块归格，回每格贴边的图，和它在大图里的位置"""
    ic.S[n] = (c, r, 0, [None] * (c * r)); return ic.cells(n)
def ground(n):
    im = rgb(n); im = loop(loop(im, 1, 200), 0, 200); return flat(im).resize((512, 512), Image.LANCZOS)
def frames(n, c, r, fw, fh, tall, foot, order=None, by=None, one=None):
    """动作图：每格同样缩放、脚踩同一条线、身子放正中，排成一行。tall = 第 by 格（不写就是最高的）缩到多高"""
    q = [x for x in parts(n, c, r)]; q = [q[i] for i in (order or range(len(q)))]
    if one and os.path.exists(f'{IN}{one[1]}.png'): p = parts(one[1], 1, 1)[0]; h = round(q[-1].height * one[2]); q[one[0]] = p.convert('RGBa').resize((round(p.width * h / p.height), h), Image.LANCZOS).convert('RGBA')
    ref = q[by].height if by is not None else max(x.height for x in q); k = tall / ref
    k = min(k, (fw - 4) / max(x.width for x in q), (foot - 2) / max(x.height for x in q)); b = Image.new('RGBA', (fw * len(q), fh))
    for i, x in enumerate(q):
        p = x.convert('RGBa').resize((round(x.width * k), round(x.height * k)), Image.LANCZOS).convert('RGBA'); a = np.asarray(p)[..., 3] > 60; xs = np.where(a)[1]; cx = (np.median(xs) + (xs.min() + xs.max()) / 2) / 2
        X = min(max(2, round(fw / 2 - cx)), fw - p.width - 2); b.paste(p, (fw * i + X, foot - p.height), p)
    return b
GT = {'path_forest': (.92, 1.5), 'ground_forest': (.95, 1.12)}  # 哪块地要压艳、提亮（艳, 亮）
def edges(n):
    """路边的零件排成固定的格子（768×512）：第一排三段长边 256×128；第二排 左上弯、右上弯、左下弯、一整丛 192×192；第三排五个小撮 153×192。右下弯由左下弯翻过来"""
    im = Image.open(f'{IN}{n}.png').convert('RGBA'); a = np.asarray(im).copy(); a[..., 3] = np.clip((a[..., 3].astype(int) - 40) * 255 // 190, 0, 255); lb, k = nd.label(nd.binary_dilation(a[..., 3] > 60, iterations=9)); q = []
    for i in range(1, k + 1):
        o = a.copy(); o[lb != i, 3] = 0; m = o[..., 3] > 60
        if m.sum() < 500: continue
        ys, xs = np.where(m); q.append((ys.mean(), xs.mean(), ic.bleed(Image.fromarray(o)).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))))
    q.sort(key=lambda t: t[0]); assert len(q) == 12, f'{n} 认出 {len(q)} 块'; R = [sorted(q[i:j], key=lambda t: t[1]) for i, j in ((0, 3), (3, 7), (7, 12))]; four = {}
    for t in R[1]:
        m = np.asarray(t[2])[..., 3] > 60; h, w = m.shape; f = lambda y, x: m[y * h // 2:(y + 1) * h // 2, x * w // 2:(x + 1) * w // 2].mean(); c = [f(0, 0), f(0, 1), f(1, 0), f(1, 1)]
        four[3 if min(c) > .45 else {3: 0, 2: 1, 1: 2, 0: 4}[int(np.argmin(c))]] = t[2]
    if 4 in four:
        for z in (0, 1, 2):
            if z not in four: four[z] = [lambda i: i.transpose(Image.ROTATE_180), lambda i: i.transpose(Image.FLIP_TOP_BOTTOM), lambda i: i.transpose(Image.FLIP_LEFT_RIGHT)][z](four[4])
    LR, TB = [lambda i, m=m: i.transpose(m) for m in (Image.FLIP_LEFT_RIGHT, Image.FLIP_TOP_BOTTOM)]  # 少画了哪个弯，就把别的翻过来
    for z, t, f in ((2, 0, TB), (0, 2, TB), (1, 0, LR), (0, 1, LR), (2, 0, TB)):
        if z not in four and t in four: four[z] = f(four[t])
    b = Image.new('RGBA', (768, 512)); k = .5
    def put(p, x, y, w, h):
        z = min(k, (w - 4) / p.width, (h - 4) / p.height); r = p.convert('RGBa').resize((round(p.width * z), round(p.height * z)), Image.LANCZOS).convert('RGBA'); b.paste(r, (x + (w - r.width) // 2, y + (h - r.height) // 2))
    for i, t in enumerate(R[0]): put(t[2], i * 256, 0, 256, 128)
    for i in range(4): put(four[i], i * 192, 128, 192, 192)
    for i, t in enumerate(R[2]): put(t[2], round(i * 153.6), 320, 153, 192)
    return b
J = {}
for p in 'village forest snow cave market sea sand cloud'.split():
    J[f'地_{p}_草'] = lambda n, p=p: save(tone(ground(n), *GT.get('ground_' + p, (1, 1))), f'tale/ground_{p}')
    J[f'地_{p}_路'] = lambda n, p=p: save(tone(ground(n), *GT.get('path_' + p, (1, 1))), f'tale/path_{p}')
    edge = lambda n, p=p: save(edges(n), f'tale/edge_{p}', 90)
    J[f'地_{p}_边'] = edge
for b in 'cact cap cat clock fog gull octo snow straw toad tree well'.split():
    def boss(n, b=b):
        o = np.asarray(ic.oldpic('tale/boss_' + b))[..., 3] > 60; ys = np.where(o)[0]; save(frames(n, 2, 2, 800, 640, (ys.max() - ys.min()) * BK.get(b, 1), 600, one=ONE.get(b)), f'tale/bossact_{b}', 90)
    J['大王_' + b] = boss
ONE = {'cat': (0, '大王_cat1', 1.16), 'octo': (0, '大王_octo1', 1.05), 'tree': (0, '大王_tree1', 1.38)}  # 大王: (第几格, 另画的单张大图, 比最后一格高多少倍)
BK = {'tree': 1.36, 'toad': .94, 'cact': 1.0, 'cap': 1.12, 'cat': 1.08, 'clock': 1.12}  # 大王: 新动作放大几倍才和原来站着的一样大（照头的大小比）
for k in ['day', 'night', 'pool', 'kaiju', 'tomb'] + [a + b for a in ('hard_', 'nm_') for b in ('day', 'night', 'pool', 'kaiju', 'tomb')]:
    J['天_' + k] = lambda n, k=k: save((lambda i: dull(calm(even(i), CT.get(k, 1)), k))((lambda i: i.resize((720, round(720 * i.height / i.width)), Image.LANCZOS))(loop(rgb(n), 0, 260))), 'play/sky_' + k, 84)
for k in 'castle cellar ice lava mushroom'.split(): J['塔_' + k] = lambda n, k=k: save(cover(rgb(n), 720, 320, .03), 'play/tower_bg_' + k)
for i in '123':
    J['水管_' + i] = lambda n, i=i: save(tone(cover(rgb(n), 860, 1290), *PT.get(i, (1, 1))), 'play/pipe_bg' + i)
    J['跳_' + i] = lambda n, i=i: save((lambda m: m.resize((640, round(640 * m.height / m.width)), Image.LANCZOS))(loop(rgb(n), 0, 260)), 'play/jump_bg' + i, 84)
PT = {'1': (.72, .97)}  # 水管背景的草地画得太艳，压一点
for i in '12345': J['洞_' + i] = lambda n, i=i: save(tone(cover(rgb(n).transpose(Image.FLIP_LEFT_RIGHT) if i == '5' else rgb(n), 860, 1290), .85, .8), 'play/dig_bg' + i)
J['塔_天'] = lambda n: save(rgb(n).resize((720, 1080), Image.LANCZOS), 'play/tower_sky')
J['塔_海报'] = lambda n: save(cover(rgb(n), 960, 800, .5, 1), 'play/tower')
def snake(n):
    """贪吃蛇的草地：8×8 格一张（每格 80），一浅一深；小花、三叶草、土粒按原来的大小散在几格里，不是每两格就重复一次。画的时候一张铺 S * 8"""
    im = rgb(n); q = [flat(im.crop((x, y, x + 440, y + 440)), 50) for x, y in [(36, 36), (548, 548), (548, 36), (36, 548)]]; A = [np.asarray(i).astype(float) for i in q]; m = [a.mean((0, 1)) for a in A]
    L = np.array([176, 224, 92.]); D = np.array([158, 210, 80.]); A = [a - k + (L if i < 2 else D) for i, (a, k) in enumerate(zip(A, m))]; R = np.random.RandomState(7); o = np.zeros((640, 640, 3)); hot = [(36, 36, 0), (300, 300, 1), (320, 80, 2), (60, 300, 3)]
    for y in range(8):
        for x in range(8):
            a = A[(x + y) % 2 * 2 + R.randint(2)]; best = None
            for _ in range(30):  # 别把小花、三叶草切成半朵：四条边上不能有特别的东西
                u, v = R.randint(0, 360, 2); c = a[v:v + 80, u:u + 80]; e = np.concatenate([c[:3].reshape(-1, 3), c[-3:].reshape(-1, 3), c[:, :3].reshape(-1, 3), c[:, -3:].reshape(-1, 3)]); w = np.abs(e - e.mean(0)).max(); best = min(best or (w, u, v), (w, u, v))
            _, u, v = best; o[y * 80:y * 80 + 80, x * 80:x * 80 + 80] = a[v:v + 80, u:u + 80]
    save(Image.fromarray(np.clip(o, 0, 255).astype('uint8')), 'play/snake_ground', 90)
J['蛇地'] = snake
def rich(im, sat, br): return ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(sat)).enhance(br)  # 太淡的，颜色提上来
J['景_雪球'] = lambda n: save(cover(rgb(n), 860, 1290, 0), 'play/snow_bg')
J['景_砖块'] = lambda n: save(rich(cover(rgb(n), 720, 960, 1), 1.7, .97), 'play/brick_bg')
J['景_泡泡'] = lambda n: save(cover(rgb(n), 860, 1147, 1), 'play/bubble_bg')
for n, o, z in [('景_地面', 'play/ground', 480), ('景_草地', 'play/bomb_ground', 480), ('景_树篱', 'play/pac_wall', 400)]: J[n] = lambda n, o=o, z=z: save(rich(flat(loop(loop(rgb(n), 1, 200), 0, 200)).resize((z, z), Image.LANCZOS), *((1.22, 1.06) if 'bomb' in o else (1, 1))), o)
LIFT = {'夜_track2': (930, 50, 1180, 290, 132), '条_hill3': (200, 235, 520, 330, 62)}  # 云太高会被裁掉的，往下挪：(左, 上, 右, 下, 挪几行)
def strip(n, o, mir=True):
    """远景长条 1500×500：地平线放在第 438 行（track.js 的 hor），最上面、最底下的颜色和老图一样，代码里铺的天和地才接得上。mir = 游戏里一正一反地铺，不用找接缝"""
    a = np.asarray(rgb(n)).astype(float); H, W = a.shape[:2]; sd = np.abs(a - np.median(a, 1, keepdims=True)).mean((1, 2)); G = H - 1
    while G > H // 2 and sd[G - 6:G].max() < 5: G -= 1
    if n in LIFT:
        x0, y0, x1, y1, dy = LIFT[n]; m = np.median(a, 1, keepdims=True); d = (a - m)[y0:y1, x0:x1].copy(); d[np.abs(d).sum(2) < 9] = 0; a[y0:y1, x0:x1] = np.broadcast_to(m[y0:y1], (y1 - y0, x1 - x0, 3)); a[y0 + dy:y1 + dy, x0:x1] += d
    im = Image.fromarray(np.clip(a, 0, 255).round().astype('uint8')); k = 1
    if not mir: im = loop(im, 1, 220)
    k = 1500 / im.width; im = im.resize((1500, round(H * k)), Image.LANCZOS); g = round(G * k); a = np.asarray(im.crop((0, g - 438, 1500, g + 62))).astype(float); e = np.asarray(ic.oldpic(o).convert('RGB')).astype(float); top = np.median(e[:4].reshape(-1, 3), 0) - np.median(a[:4].reshape(-1, 3), 0); low = np.median(e[-4:].reshape(-1, 3), 0) - np.median(a[-4:].reshape(-1, 3), 0)
    m = np.median(a, 1, keepdims=True); lb, _ = nd.label(np.abs(a - m).sum(2)[:150] > 40)  # 顶上被切掉一半的星星、云角：抹掉
    for i in set(lb[0]) - {0}: q = nd.binary_dilation(lb == i, iterations=6); a[:150][q] = np.broadcast_to(m[:150], a[:150].shape)[q]
    y = np.arange(500.)[:, None, None]; u = np.clip(1 - y / 200, 0, 1); v = np.clip((y - 400) / 60, 0, 1) if o != 'play/mush_bg' else 0 * y
    a = a + top * u + low * v
    if o == 'play/track_far4n':  # 小屋脚下的雪慢慢淡成路边雪地的颜色，不断开一截
        w = np.clip((y - 385) / 50, 0, 1); a = a * (1 - w * .92) + np.median(e[-4:].reshape(-1, 3), 0) * w * .92
    if o == 'play/mush_bg': a = a * .74 + np.array([214, 238, 246.]) * .26  # 退到后面去：和前面的砖、树桩分得开
    save(Image.fromarray(np.clip(a, 0, 255).round().astype('uint8')), o)
for i in '12345': J['条_track' + i] = lambda n, i=i: strip(n, 'play/track_far' + i); J['条_hill' + i] = lambda n, i=i: strip(n, 'play/hill_far' + i)
for i in '1234': J['夜_track' + i] = lambda n, i=i: strip(n, f'play/track_far{i}n')
J['条_track5n'] = lambda n: strip(n, 'play/track_far5n'); J['条_mush'] = lambda n: strip(n, 'play/mush_bg', False); J['条_run'] = lambda n: strip(n, 'play/run_bg', False)
for k in 'nrel': J['舞台_' + k] = lambda n, k=k: save(cover(rgb(n), 960, 640), 'lab/lab_stage_' + k)
for k in ['duo', 'shiny']: J['舞台_' + k] = lambda n, k=k: save(ic.seat(parts(n, 1, 1)[0], 'lab/lab_stage_' + k, 960, True), 'lab/lab_stage_' + k)
for n, o, w, h in [('顶_运动', 'ui/sport_head', 900, 250), ('顶_图鉴', 'ui/zdex_head', 1080, 260), ('顶_更新', 'ui/news_head', 1080, 280), ('顶_悄悄话', 'ui/wh_say_head', 900, 300)]:
    J[n] = lambda n, o=o, w=w, h=h: save(cover(rgb(n), round(w * 1.2), round(h * 1.2), HY.get(n, .5)), o)
HY = {'顶_图鉴': .36}  # 顶图取哪一段：0 最上面，1 最底下
def shelf(n):
    """底栏木条：整条画，切成左、中、右三段；中段是整条压窄的，接缝才对得上"""
    q = parts(n, 1, 1)[0]; H = 192; p = q.convert('RGBa').resize((round(q.width * H / q.height), H), Image.LANCZOS).convert('RGBA'); W = p.width; l, r = 250, 260
    [q.save(f'{SP}ui/bar_tab_v2_{t}.webp', quality=92, method=6) for t, q in (('l', p.crop((0, 0, l, H))), ('r', p.crop((W - r, 0, W, H))), ('m', p.crop((l, 0, W - r, H)).resize((840, H), Image.LANCZOS)))]
def board(n):
    """棋局棋盘：背景上叠 5×8 格（每格正好 200），一深一浅加圆角细边，路沿在正中"""
    from PIL import ImageDraw
    im = cover(rgb(n), 1000, 1600)
    if n == '棋盘_夏':  # 下半块割草的竖条太显眼，会和格子打架，压淡
        a = np.asarray(im).astype(float); q = a[830:]; r = np.median(q, 0); b = nd.gaussian_filter1d(r, 10, axis=0); q -= (b - b.mean(0))[None] * .75; im = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
    im = im.convert('RGBA'); k = 2; o = Image.new('RGBA', (1000 * k, 1600 * k)); d = ImageDraw.Draw(o); m = 7
    for y in range(8):
        for x in range(5):
            a, b, c, e = x * 200 + m, y * 200 + m, x * 200 + 200 - m, y * 200 + 200 - m
            if y == 3: e -= 22
            if y == 4: b += 22
            z = [v * k for v in (a, b, c, e)]; up = y < 4; f = (x + y) % 2
            d.rounded_rectangle(z, 22 * k, fill=(255, 250, 225, 34) if f else (20, 40, 10, 26), outline=(70, 46, 24, 96), width=3 * k)
            d.rounded_rectangle([z[0] + 3 * k, z[1] + 3 * k, z[2] - 3 * k, z[3] - 3 * k], 19 * k, outline=(255, 252, 235, 84), width=3 * k)
    im.alpha_composite(o.resize((1000, 1600), Image.LANCZOS)); save(im.convert('RGB'), {'棋盘_春': 'chess/board6', '棋盘_夏': 'chess/board6_summer', '棋盘_秋': 'chess/board6_autumn', '棋盘_冬': 'chess/board6_winter'}[n], 86)
for k in '春夏秋冬': J['棋盘_' + k] = board
J['底栏_整条'] = shelf
J['顶_周报'] = lambda n: save(ic.seat(parts(n, 1, 1)[0], 'ui/week_head', 1040, False), 'ui/week_head', 90)
J['建档_底'] = lambda n: save(cover(rgb(n), 750, 1572, .5), 'ui/ob_bg')
def lake(n):
    """雪夜基地的冰面：游戏里按 2.1 : 1.36 铺，图就做成这个比例，冰正中，四边各留一点"""
    i = parts(n, 1, 1)[0]; w = 632; i = i.convert('RGBa').resize((w, round(w * i.height / i.width)), Image.LANCZOS).convert('RGBA'); o = Image.new('RGBA', (640, 414)); o.paste(i, (4, (414 - i.height) // 2)); save(o, 'raid/sn_lake', 90)
J['行动_冰面'] = lake
J['行动_池塘'] = lambda n: save(ic.seat(parts(n, 1, 1)[0], 'raid/pond', 640, True), 'raid/pond')
for n, o, z in [('物_背包', 'ui/bag_head', 690), ('物_家长', 'ui/ob_parent', 774), ('物_队伍', 'ui/tg_team', 766), ('物_没大王', 'ui/boss_none', 630)]: J[n] = lambda n, o=o, z=z: save(ic.seat(parts(n, 1, 1)[0], o, z, True), o, 90)
J['走_骑士'] = lambda n: save(frames(n, 4, 1, 320, 300, 270, 292), 'raid/walk_mob_castle_knight', 90)
def fly(n, c, r, fw, fh, tall):
    """飞着的：六格按大图里原来的格子切（身子不动，只有翅膀动），一起缩放。tall = 最高的那格缩到多高"""
    im = Image.open(f'{IN}{n}.png').convert('RGBA'); a = np.asarray(im).copy(); a[..., 3] = np.clip((a[..., 3].astype(int) - 40) * 255 // 190, 0, 255); im = ic.bleed(Image.fromarray(a)); w, h = im.width // c, im.height // r
    q = [im.crop((x * w, y * h, x * w + w, y * h + h)) for y in range(r) for x in range(c)]; B = [np.where(np.asarray(i)[..., 3] > 60) for i in q]; x0, x1, y0, y1 = min(b[1].min() for b in B), max(b[1].max() for b in B) + 1, min(b[0].min() for b in B), max(b[0].max() for b in B) + 1
    k = min(tall / max(np.ptp(b[0]) for b in B), (fw - 4) / (x1 - x0), (fh - 4) / (y1 - y0)); o = Image.new('RGBA', (fw * len(q), fh))
    for i, p in enumerate(q): p = p.crop((x0, y0, x1, y1)).convert('RGBa').resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS).convert('RGBA'); o.paste(p, (fw * i + (fw - p.width) // 2, (fh - p.height) // 2))
    return o
J['走_冰王'] = lambda n: save(frames(n, 4, 1, 300, 330, 300, 316), 'raid/walk_boss_ice', 90)
J['走_冰精灵'] = lambda n: save(fly(n, 3, 2, 400, 330, 260), 'raid/walk_mob_ice_sprite', 90)
def panes(n):
    for q, o in zip(parts(n, 3, 1), ['ui/up_all', 'ui/up_plant', 'ui/up_power']): save(q.convert('RGBa').resize((400, 600), Image.LANCZOS).convert('RGBA'), o)
J['框_升级'] = panes
def tower(n):
    """闯塔的石头地板（首尾接上）、门、梯子；墙上的火把是新加的"""
    im = Image.open(f'{IN}{n}.png').convert('RGBA'); a = np.asarray(im).copy(); a[..., 3] = np.clip((a[..., 3].astype(int) - 40) * 255 // 190, 0, 255); im = Image.fromarray(a)
    lb, k = nd.label(nd.binary_dilation(a[..., 3] > 60, iterations=3)); sz = nd.sum(a[..., 3] > 60, lb, range(1, k + 1)); q = []
    for i in np.where(sz > 4000)[0] + 1:
        o = a.copy(); o[lb != i, 3] = 0; ys, xs = np.where(o[..., 3] > 60); q.append((ys.min(), xs.min(), Image.fromarray(o).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))))
    q.sort(key=lambda t: t[0]); beam = q[0][2]; door, lad, tor = [ic.bleed(t[2]) for t in sorted(q[1:4], key=lambda t: t[1])]
    b = np.asarray(beam)[..., 3] > 200; r = np.where(b.mean(1) > .985)[0]; c = beam.crop((14, r[0], beam.width - 14, r[-1] - 8)).convert('RGB'); c = loop(c, 1, 170); save(c.resize((round(c.width * 260 / c.height), 260), Image.LANCZOS), 'play/tower_stone')
    f = lambda p, h: p.convert('RGBa').resize((round(p.width * h / p.height), h), Image.LANCZOS).convert('RGBA')
    save(f(door, 380), 'play/tower_door', 90); m = np.asarray(lad)[..., 3] > 200; r = np.where(m.sum(1) > .5 * np.median(m.sum(1)))[0]; save(f(lad.crop((0, r[0] + 6, lad.width, r[-1] - 5)), 256), 'play/tower_ladder', 90); save(f(tor, 200), 'play/tower_torch', 90)
J['塔_零件'] = tower
def jungle(n):
    """斗兽棋整张棋盘：木框草地上画好一深一浅的格子、两块河、六个陷阱、两个家（位置和 jungle-ai.js 一样）。红队的家在下面"""
    riv, trap, rd, bl, g1, g2 = parts(n, 3, 2); F = Image.open(f'{IN}斗兽_框.png').convert('RGBA'); a = np.asarray(F).copy(); a[..., 3] = np.clip((a[..., 3].astype(int) - 40) * 255 // 190, 0, 255); ys, xs = np.where(a[..., 3] > 60)
    W, H = 1080, 1389; b = Image.fromarray(a).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)).convert('RGBa').resize((W, H), Image.LANCZOS).convert('RGBA'); P = 48; cw, ch = (W - 2 * P) / 7, (H - 2 * P) / 9
    from PIL import ImageDraw
    def put(im, x, y, w, h, s=1):
        p = im.convert('RGBa').resize((round(w * s), round(h * s)), Image.LANCZOS).convert('RGBA'); b.alpha_composite(p, (round(P + (x + .5) * cw - p.width / 2) if w <= cw + 1 else round(P + x * cw), round(P + (y + .5) * ch - p.height / 2) if h <= ch + 1 else round(P + y * ch)))
    wet = {(x, y) for y in (3, 4, 5) for x in (1, 2, 4, 5)}; o = Image.new('RGBA', b.size); d = ImageDraw.Draw(o)
    for y in range(9):
        for x in range(7):
            if (x, y) in wet: continue
            z = [round(v) for v in (P + x * cw + 3, P + y * ch + 3, P + x * cw + cw - 3, P + y * ch + ch - 3)]; d.rounded_rectangle(z, 14, fill=(255, 255, 214, 74) if (x + y) % 2 else (24, 84, 20, 40), outline=(38, 84, 22, 84), width=2)
    b.alpha_composite(o)
    e = riv.width // 4; R = riv.resize((440, 440), Image.LANCZOS); e = 110; w, h = round(cw * 2), round(ch * 3); q = Image.new('RGBA', (w, h)); C = 74  # 河：九宫格，四角不变形，中间拉开
    for i, (sx0, sx1, dx0, dx1) in enumerate([(0, e, 0, C), (e, 440 - e, C, w - C), (440 - e, 440, w - C, w)]):
        for sy0, sy1, dy0, dy1 in [(0, e, 0, C), (e, 440 - e, C, h - C), (440 - e, 440, h - C, h)]: q.paste(R.crop((sx0, sy0, sx1, sy1)).resize((dx1 - dx0, dy1 - dy0), Image.LANCZOS), (dx0, dy0))
    for x in (1, 4): b.alpha_composite(q, (round(P + x * cw), round(P + 3 * ch)))
    fit = lambda im, s: (cw * s * im.width / max(im.size), cw * s * im.height / max(im.size))
    for x, y in [(2, 0), (4, 0), (3, 1), (2, 8), (4, 8), (3, 7)]: put(trap, x, y, *fit(trap, .84))
    put(bl, 3, 0, *fit(bl, .96)); put(rd, 3, 8, *fit(rd, .96)); save(b, 'play/jungle_board', 90)
J['斗兽_块'] = jungle
def plane(n):
    """飞机的五样道具一排（每格 160）：子弹、零件、武器箱、护盾箱、樱桃炸弹；爱心单独一张"""
    q = parts(n, 3, 2); b = Image.new('RGBA', (800, 160))
    for i, p in enumerate(q[:5]): r = ic.fit(p, 156); b.paste(r, (160 * i + (160 - r.width) // 2, (160 - r.height) // 2), r)
    save(b, 'play/plane_item', 92); save(ic.fit(q[5], 160), 'play/plane_heart', 92)
J['图标_飞机件'] = plane
# ---------- 第二批（觉醒爆光和底座、木剑传说海报、选孩子那一页、大炮、战场小件、加载页） ----------
PICK2 = {}  # 哪张用第二版：{'觉爆_3': '@b'}
def pk(n): return n + PICK2.get(n, '')
def seat2(p, W, H, w, bottom=None, sx=1):
    """贴边的图放进 W×H 的框正中：缩到 w 宽（sx 再横着拉一点），底边放在 bottom"""
    k = w / p.width; q = p.convert('RGBa').resize((round(w * sx), round(p.height * k)), Image.LANCZOS).convert('RGBA'); b = Image.new('RGBA', (W, H)); y = (H - q.height) // 2 if bottom is None else bottom - q.height; b.paste(q, (round(W / 2 - q.width / 2), y), q); return b
EL2 = {'觉爆_1': ('fire', 'ice'), '觉爆_2': ('earth', 'light'), '觉爆_3': ('thunder', 'poison'), '觉台_1': ('fire', 'ice'), '觉台_2': ('earth', 'light'), '觉台_3': ('thunder', 'poison')}
def pair(n):
    for e, p in zip(EL2[n], parts(pk(n), 2, 1)):
        if n[1] == '爆': save(seat2(p, 512, 512, min(508, 508 * p.width / p.height)), f'cards/aw_burst_{e}', 86)
        else: save(seat2(p, 582, 409, p.width * min(520 / p.width, 322 / p.height), 405, 1.1), f'cards/aw_pedestal_{e}', 88)  # 台面正中和旧图一样高，植物才站得住
for n in EL2: J[n] = pair
J['觉爆_0'] = lambda n: save(seat2(parts(n, 1, 1)[0], 512, 512, 506), 'cards/aw_burst', 86)
def tale(n):
    im = rgb(pk(n)); save(cover(im, 1200, 800), 'tale/poster', 86); save(im.crop((560, 0, 1410, 1024)).resize((660, 796), Image.LANCZOS), 'load/tale', 86)
J['海报_木剑'] = tale
def lit(im):
    """黑底上画的光 → 透明图：越亮越不透明"""
    a = np.asarray(im.convert('RGB')).astype(float); m = a.max(2); al = np.clip((m - 6) / 249, 0, 1); c = a / np.maximum(m, 1)[..., None] * 255; return Image.fromarray(np.dstack([c, al * 255]).round().astype('uint8'), 'RGBA')
J['选人_光'] = lambda n: save(lit(rgb(pk(n))).resize((480, 555), Image.LANCZOS), 'picker/glow', 86)
def stump(n): p = parts(pk(n), 1, 1)[0]; save(seat2(p, 640, 481, min(636, 479 * p.width / p.height), 481), 'picker/stage', 88)
J['选人_台'] = stump
def btns(n):
    for p, o, W, H in zip(parts(pk(n), 1, 2), ('btn_go', 'parent'), (600, 600), (285, 206)): save(seat2(p, W, H, min(W - 4, (H - 4) * p.width / p.height)), 'picker/' + o, 90)
J['选人_钮'] = btns
def as_old(p, o, z=1, mode='box'):
    """照旧图在框里的位置放（底边、左右正中一样）：box 塞进旧图的外框里，w 和旧图一样宽。z = 新图做几倍大"""
    im = Image.open(f'{SP}{o}.webp').convert('RGBA'); W, H = im.width * z, im.height * z; a = np.asarray(im)[..., 3] > 60; ys, xs = np.where(a); x0, x1, y1 = xs.min() * z, (xs.max() + 1) * z, (ys.max() + 1) * z; h0 = y1 - ys.min() * z
    k = (x1 - x0) / p.width if mode == 'w' else min((x1 - x0) / p.width, h0 / p.height); q = p.convert('RGBa').resize((round(p.width * k), round(p.height * k)), Image.LANCZOS).convert('RGBA'); b = Image.new('RGBA', (W, H)); b.paste(q, (round((x0 + x1 - q.width) / 2), max(0, y1 - q.height)), q); return b
def two(n, *o):
    for p, (k, z, m) in zip(parts(pk(n), len(o), 1), o): save(as_old(p, k, z, m), k, 90)
J['大炮'] = lambda n: two(n, ('battle/skill_cannon_base', 1, 'box'), ('battle/skill_cannon_barrel', 1, 'box'))
J['锁坑木箱'] = lambda n: two(n, ('battle/slot_locked', 1, 'w'), ('battle/ui_chest', 1, 'box'))
J['升级徽章'] = lambda n: two(n, *[(f'battle/up_badge_{i}', 1, 'box') for i in (1, 2, 3)])
J['勋章_没挨打'] = lambda n: save(as_old(parts(pk(n), 1, 1)[0], 'medal/dg_nohit'), 'medal/dg_nohit', 90)
J['图标_复习'] = lambda n: save(seat2(parts(pk(n), 1, 1)[0], 256, 168, 252), 'study/ic_review', 90)
J['加载_银行'] = lambda n: save(cover(rgb(n), 660, 837, 1), 'load/bank', 86)
J['加载_工坊'] = lambda n: save(cover(rgb(n), 660, 776, .9), 'load/workshop', 86)
if __name__ == '__main__':
    av = sys.argv[1:] or [k for k in J if os.path.exists(f'{IN}{k}.png')]
    for n in av: J[n](n)
