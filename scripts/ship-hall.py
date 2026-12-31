#!/usr/bin/env python3
"""首页、课堂、商店、创作、冒险战场那批重画的图（TAI-95，原稿 art-inbox/2027-01-01-hall/）：切好、调好，出成新名字，不盖旧图。

python3 -W ignore scripts/ship-hall.py [哪几段…]     # 不写就全部；段名看最底下 PARTS
新图都放在 public/sprites/hall1/ 里。
"""
import os, sys, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IN = os.path.join(ROOT, 'art-inbox/2027-01-01-hall')
OUT = os.path.join(ROOT, 'public/sprites/hall1')
SP = os.path.join(ROOT, 'public/sprites')
os.makedirs(OUT, exist_ok=True)


def new(n): return Image.open(f'{IN}/out/{n}.png').convert('RGBA')
def raw(n): return Image.open(f'{IN}/原图/{n}.png').convert('RGBA')


def save(im, name, q=88):
    p = f'{OUT}/{name}.webp'; im.save(p, quality=q, method=6); print(name, im.size, os.path.getsize(p) // 1024, 'KB')


def small(im, size):
    """缩小：透明边先按不透明度配好颜色，缩完不发黑也不发白"""
    a = np.asarray(im.convert('RGBA'), 'float32'); al = a[..., 3:] / 255
    pre = Image.fromarray(np.dstack([a[..., :3] * al, a[..., 3:]]).round().astype('uint8')).resize(size, Image.LANCZOS)
    b = np.asarray(pre, 'float32'); k = np.maximum(b[..., 3:] / 255, 1 / 255)
    return Image.fromarray(np.dstack([(b[..., :3] / k).clip(0, 255), b[..., 3:]]).round().astype('uint8'))


def fit(im, w, h, pad=.02, base='bottom'):
    """剪掉空白，放进 w×h 的格子，脚靠底"""
    im = im.crop(im.split()[3].point(lambda v: 255 * (v > 24)).getbbox())
    k = min(w * (1 - 2 * pad) / im.width, h * (1 - 2 * pad) / im.height)
    im = small(im, (round(im.width * k), round(im.height * k)))
    o = Image.new('RGBA', (w, h)); y = h - im.height - round(h * pad) if base == 'bottom' else (h - im.height) // 2
    o.paste(im, ((w - im.width) // 2, y)); return o


# ---------- 首页的建筑：只改点名的那一点 ----------
def poly(size, pts):
    m = Image.new('L', (size[0] * 4, size[1] * 4)); ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in pts], fill=255)
    return np.asarray(m.resize(size, Image.LANCZOS), 'float32') / 255


def ellipse(size, box, a, blur):
    m = Image.new('L', size); ImageDraw.Draw(m).ellipse(box, fill=a); m = m.filter(ImageFilter.GaussianBlur(blur))
    s = Image.new('RGBA', size, (52, 38, 20, 0)); s.putalpha(m); return s


def soft(size, pts, a, blur):
    m = Image.new('L', size); ImageDraw.Draw(m).polygon(pts, fill=a); m = m.filter(ImageFilter.GaussianBlur(blur))
    s = Image.new('RGBA', size, (52, 38, 20, 0)); s.putalpha(m); return s


def tweak(n):
    im = raw('b_' + n); a = np.asarray(im).copy(); s = im.size
    if n == 'boss':      # 去掉门后面那只半透明的手、锣下面的小黑影
        m = poly(s, [(376, 100), (770, 100), (770, 415), (750, 415), (733, 408), (722, 399), (712, 394), (704, 393), (692, 381), (680, 374), (664, 372), (648, 373), (640, 367),
                     (628, 363), (616, 361), (606, 353), (594, 348), (580, 348), (572, 349), (567, 337), (558, 325), (548, 314), (538, 307), (531, 307), (526, 312), (520, 306), (400, 292), (376, 250)])
        a[..., 3] = (a[..., 3] * (1 - m)).astype('uint8'); a[770:812, 405:525, 3] = 0
        o = soft(s, [(176, 790), (360, 740), (800, 740), (846, 800), (680, 905), (510, 912), (420, 850), (200, 822)], 100, 9); o.alpha_composite(Image.fromarray(a)); return o
    if n == 'diary':     # 影子挪到脚下，加宽到和房子一样
        a[868:, :, 3] = 0
        o = ellipse(s, (130, 770, 925, 872), 100, 9); o.alpha_composite(Image.fromarray(a)); return o
    if n == 'podium':    # 擦掉孤零零的小黑影
        a[793:, 480:565, 3] = np.where(np.arange(793, 1024)[:, None] >= 793, 0, 0); return Image.fromarray(a)
    if n == 'fence':     # 白灰的底影换成草地上那种软影子
        c = a[..., :3].astype(int); g = (c.max(2) - c.min(2) < 46) & (c.min(2) > 105) & (a[..., 3] > 0); g[:590] = False
        import cv2
        k, l, st, _ = cv2.connectedComponentsWithStats(g.astype('uint8'))
        big = np.isin(l, [i for i in range(1, k) if st[i, 4] > 900]).astype('uint8')
        big = cv2.dilate(big, np.ones((5, 5), 'uint8')); out = a[..., 3] < 250
        dark = c.sum(2) < 250                                    # 木头的描边不动
        cut = (big > 0) & ~dark | (out & (np.arange(1024)[:, None] > 590))
        a[..., 3] = np.where(cut, 0, a[..., 3])
        o = ellipse(s, (120, 610, 925, 890), 100, 7); o.alpha_composite(Image.fromarray(a)); return o


def builds():
    for n in ('boss', 'diary', 'podium', 'fence'): 
        old = Image.open(f'{SP}/base/b_{n}.webp').size; r = raw('b_' + n); box = r.getbbox()
        best = min((r.split()[3].point(lambda v, t=t: 255 * (v > t)).getbbox() for t in (0, 8, 16, 40, 80, 128)), key=lambda b: abs((b[2] - b[0]) / (b[3] - b[1]) - old[0] / old[1]))
        print(n, '旧图的比例', round(old[0] / old[1], 3), '裁出来', round((best[2] - best[0]) / (best[3] - best[1]), 3))
        im = tweak(n); im.save(f'{IN}/草稿/改_{n}.png'); save(small(im.crop(best), old), 'b_' + n)


def smooth(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)


# ---------- 首页：把 Codex 修好的小块贴回去，夜景照同一套调 ----------
def patch(a, box, f, keep=None, note=None):
    """a 是整张画，box 是框，f 是修好的那一块（1254 方图）。先对准，再只贴真的变了的地方，别处一个像素都不动"""
    import cv2
    x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0; old = a[y0:y1, x0:x1].astype('float32')
    n = np.asarray(Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS), 'float32')
    g = lambda v: cv2.GaussianBlur(cv2.cvtColor(v.clip(0, 255).astype('uint8'), cv2.COLOR_RGB2GRAY), (0, 0), 1.5)
    G, N = g(old), g(n); M = np.eye(2, 3, dtype='float32')
    try: cc, M = cv2.findTransformECC(G, N, M, cv2.MOTION_AFFINE, (3, 200, 1e-6), None, 5)
    except cv2.error: cc = -1
    yy, xx = np.mgrid[0:h, 0:w].astype('float32')
    mx, my = M[0, 0] * xx + M[0, 1] * yy + M[0, 2], M[1, 0] * xx + M[1, 1] * yy + M[1, 2]
    n = cv2.remap(n, mx, my, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
    A, B = (cv2.GaussianBlur(v, (0, 0), 3).reshape(-1, 3) for v in (n, old)); A1 = np.c_[A, A * A / 255, np.ones(len(A))]; ok = np.ones(len(A), bool)
    for _ in range(5):                                           # 整块颜色先对齐（改掉的地方不算进去）
        X = np.linalg.lstsq(A1[ok], B[ok], rcond=None)[0]; r = np.abs(A1 @ X - B).max(1); ok = r <= np.percentile(r, 65)
    n = (np.c_[n.reshape(-1, 3), n.reshape(-1, 3) ** 2 / 255, np.ones(len(A))] @ X).reshape(n.shape).astype('float32')
    d = np.abs(cv2.GaussianBlur(n, (0, 0), 3) - cv2.GaussianBlur(old, (0, 0), 3)).max(2)
    same = d < 14                                                # 没改的地方：量整体色差，抹平
    k = np.stack([np.where(same, old[..., i] - n[..., i], 0) for i in range(3)], -1); ws = same.astype('float32')
    lo = cv2.GaussianBlur(k, (0, 0), 25) / np.maximum(cv2.GaussianBlur(ws, (0, 0), 25), .05)[..., None]; n = n + lo
    d = np.abs(cv2.GaussianBlur(n, (0, 0), 2) - cv2.GaussianBlur(old, (0, 0), 2)).max(2)
    m = (d > 16).astype('uint8'); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), 'uint8'))
    k, l, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(m, np.ones((9, 9), 'uint8')))
    m = np.isin(l, [i for i in range(1, k) if st[i, 4] > 500]).astype('uint8')
    m = cv2.GaussianBlur(cv2.dilate(m, np.ones((9, 9), 'uint8')).astype('float32'), (0, 0), 3)
    e = np.minimum(np.minimum(xx, np.where(x1 >= a.shape[1], 99, w - 1 - xx)), np.minimum(yy, h - 1 - yy)); m = m * (e / 12).clip(0, 1)
    if keep is not None: m = m * (1 - keep[y0:y1, x0:x1])          # 别的小块已经修好的地方不碰
    if note is not None: note[y0:y1, x0:x1] = np.maximum(note[y0:y1, x0:x1], m)
    a[y0:y1, x0:x1] = old * (1 - m[..., None]) + n * m[..., None]
    print('  贴', os.path.basename(f), '对准', round(float(cc), 4), '改了', round(float((m > .5).mean()) * 100, 1), '%'); return a


def home():
    box = json.load(open(f'{IN}/块.json')); it = lambda k: f'{IN}/out/底_{k}.png'
    big = np.asarray(Image.open(f'{IN}/草稿/接好.png').convert('RGB'), 'float32').copy()       # 左 720 + 首页 1080 + 右 720（接边.py 出的）
    big = patch(big, box['边_树干'], it('边_树干')) if os.path.exists(it('边_树干')) else big
    big = patch(big, box['边_长椅'], it('边_长椅')) if os.path.exists(it('边_长椅')) else big      # 长椅、花车改小：房子宽的三分之一
    v = big[:, 720:1800].copy()
    h = np.asarray(Image.open(f'{SP}/base/home_scene_wide.webp').convert('RGB'), 'float32').copy()
    nv, nh = np.zeros(v.shape[:2], 'float32'), np.zeros(h.shape[:2], 'float32')
    for k in ('房', '领', '门', '堡'):     # 城堡最后贴：领奖台那块里还带着城堡旧的白影子；石门修好的火把不许被城堡那块盖回去
        o = lambda n: dict(keep=n) if k == '堡' else dict(note=n) if k == '门' else {}
        if os.path.exists(it('竖_' + k)): v = patch(v, box['竖_' + k], it('竖_' + k), **o(nv))
        if os.path.exists(it('横_' + k)): h = patch(h, box['横_' + k], it('横_' + k), **o(nh))
    import cv2                              # 横版城堡旧影子露在框外的一小条：补成草地
    x0, y0, x1, y1 = 1190, 575, 1266, 672; q = h[y0:y1, x0:x1].copy(); g = np.median(q[(q[..., 1] > q[..., 0]) & (q.sum(2) > 420)], 0)
    m = ((q.sum(2) < g.sum() - 36) & (q[..., 1] > q[..., 2] * 1.1)).astype('uint8'); m = cv2.dilate(m, np.ones((5, 5), 'uint8'))
    yy, xx = np.mgrid[y0:y1, x0:x1]; m[(yy > 664 - (xx - 1210) * .56) | (yy < 594)] = 0; m[:, -1] = 0       # 路边和河边不动
    n = cv2.GaussianBlur(np.random.default_rng(1).normal(0, 9, q.shape[:2]).astype('float32'), (0, 0), 1.6)[..., None] * 2
    w = cv2.GaussianBlur(m.astype('float32'), (0, 0), 1.5)[..., None] * smooth((xx - 1192) / 26.)[..., None]; h[y0:y1, x0:x1] = q * (1 - w) + (g + n) * w
    pic = lambda a: Image.fromarray(a.clip(0, 255).round().astype('uint8'))
    pic(v).save(f'{IN}/草稿/首页_竖.png'); pic(h).save(f'{IN}/草稿/首页_横.png')
    save(pic(v), 'home_day', 86); save(pic(h), 'home_day_wide', 86); save(pic(np.hstack([big[:, :720], big[:, 1800:]])), 'home_day_side', 84)
    import importlib.util
    sp = importlib.util.spec_from_file_location('nm', os.path.join(ROOT, 'scripts/night-home.py')); nm = importlib.util.module_from_spec(sp); sp.loader.exec_module(nm)
    R = '../hall1/'; J = nm.JOBS
    def warm(a):     # 红的、黄的、粉的小花和果子；土路也是暖色，但没这么鲜
        r, g, b = a[..., 0], a[..., 1], a[..., 2]; sat = (r - np.minimum(g, b)) / np.maximum(r, 1)
        m = (r > 150) & (r > g + 14) & (sat > .65) | (b > g + 8) & (r - g > 45) & (r > 170)
        return np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)), 'float32') / 255
    D = os.path.abspath(f'{IN}/草稿') + '/'
    nm.night(D + '首页_竖.png', dict(J['home_scene.webp'], out=R + 'home_eve.webp', keep=warm))
    nm.night(D + '首页_横.png', dict(J['home_scene_wide.webp'], out=R + 'home_eve_wide.webp', keep=warm))
    pic(np.hstack([big[:, :720], big[:, 1800:]])).save(D + '首页_边.png')
    side = dict(bench=[57.5, 39, 67.5, 45], cart=[84.5, 40, 94.5, 46.5], hive=[4, 58, 28, 71], bridge=[13, 46, 30, 56], mill=[12, 10, 21, 17])
    nm.night(D + '首页_边.png', dict(out=R + 'home_eve_side.webp', sky=290, box=side, keep=warm, window=[], lamp=[], fire=[], green=[-900, -900, 95, 125]))


# ---------- 冒险：困难、噩梦几张地图只调颜色 ----------
def tone(im, light=1., sat=1., warm=1.):
    """light 提暗部和中间（最亮的不过曝）；sat 收鲜艳；warm < 1 只收橙黄那一段"""
    a = np.asarray(im.convert('RGB'), 'float32') / 255; y = (a * [.3, .59, .11]).sum(2, keepdims=True)
    k = (1 + (light - 1) * (1 - y) ** .6) if light != 1 else 1
    b = a * k; y2 = (b * [.3, .59, .11]).sum(2, keepdims=True)
    w = ((a[..., :1] - a[..., 2:]) * 2.2).clip(0, 1) * (a[..., :1] >= a[..., 1:2])        # 有多「橙」
    return Image.fromarray(((y2 + (b - y2) * (sat * (1 - w) + sat * warm * w)).clip(0, 1) * 255).round().astype('uint8'))


def adv():
    for n, k in {'hard_tomb': dict(warm=.76, light=1.12), 'hard_night': dict(light=1.75, sat=.94), 'nm_night': dict(light=1.75, sat=.94), 'nm_kaiju': dict(light=1.75, sat=.94)}.items():
        for d in ('tall', 'wide'): save(tone(Image.open(f'{SP}/adventure/{n}_{d}.webp'), **k), f'adv_{n}_{d}', 84)


# ---------- 首页的小件 ----------
def cells(im, cols, rows=1, th=24):
    """按空白切成 cols×rows 格：在等分线附近找最宽的一条空白，切出来的每格都是原图上的框 (x0, y0, x1, y1)"""
    a = np.asarray(im.split()[3]) > th
    def cut(v, n):
        L = len(v); out = [0]
        for i in range(1, n):
            c = L * i // n; r = L // n // 3; best = None; j = max(1, c - r)
            while j < min(L - 1, c + r):
                if v[j]: j += 1; continue
                k = j
                while k < L and not v[k]: k += 1
                if best is None or k - j > best[1] - best[0]: best = (j, k)
                j = k
            out.append((best[0] + best[1]) // 2 if best else c)
            if not best: print('   没有空白，按等分切', i)
        return out + [L]
    ys = cut(a.any(1), rows); res = []
    for r in range(rows):
        xs = cut(a[ys[r]:ys[r + 1]].any(0), cols)
        for c in range(cols):
            q = a[ys[r]:ys[r + 1], xs[c]:xs[c + 1]]; yy, xx = np.where(q)
            res.append((xs[c] + xx.min(), ys[r] + yy.min(), xs[c] + xx.max() + 1, ys[r] + yy.max() + 1))
    return res


def strip(im, boxes, ax, ay, w, h, k):
    """几格排成一行：每格的 (ax, ay) 落在格子的同一点。ax、ay 给每格算出原图上的定点；k 缩放；w、h 一格多大；返回整条"""
    o = Image.new('RGBA', (w * len(boxes), h))
    for i, b in enumerate(boxes):
        c = small(im.crop(b), (round((b[2] - b[0]) * k), round((b[3] - b[1]) * k)))
        o.paste(c, (round(i * w + ax[1] * w - (ax[0](b) - b[0]) * k), round(ay[1] * h - (ay[0](b) - b[1]) * k)))
    return o


def sat(im, k):
    a = np.asarray(im.convert('RGBA'), 'float32'); y = (a[..., :3] * [.3, .59, .11]).sum(2, keepdims=True)
    return Image.fromarray(np.dstack([(y + (a[..., :3] - y) * k).clip(0, 255), a[..., 3:]]).round().astype('uint8'))


def trim(im, th=16): return im.crop(im.split()[3].point(lambda v: 255 * (v > th)).getbbox())
def high(im, h): return small(im, (round(im.width * h / im.height), h))


def bits():
    save(high(sat(trim(new('店摊')), .93), 360), 'b_shop'); save(high(sat(trim(new('任务牌')), .93), 360), 'b_tasks')
    save(high(trim(new('气球_B')), 377), 'b_balloon')
    if os.path.exists(f'{IN}/out/木牌.png'): save(small(trim(new('木牌')), (720, 244)), 'ui_sign')
    im = new('旗子'); b = cells(im, 3); k = 256 / max(q[3] - q[1] for q in b); w = round(max(q[2] - q[0] for q in b) * k) + 6
    fl = strip(im, b, (lambda q: q[0], 3 / w), (lambda q: q[3], 1), w, 256, k); save(fl, 'flag3'); save(small(fl.crop((w, 0, 2 * w, 256)), (round(w / 2), 128)), 'flag')
    im = new('捣蛋标'); b = cells(im, 2, 2)[1]; save(fit(im.crop(b), 128, 128), 'bug_mark')
    save(high(trim(new('空盆')), 260), 'cal_empty')
    save(new('景横_A').convert('RGB').resize((1600, 900), Image.LANCZOS), 'bg_wide', 84)
    save(cover(new('景竖_B'), 828, 1471), 'bg_tall', 84)
    for n, o, k in (('派遣_森林', 'exp_forest', .84), ('派遣_矿洞', 'exp_mine', .92)): save(tone(new(n), sat=k).resize((1024, 576), Image.LANCZOS), o, 84)


# ---------- 课堂、商店、创作：整张的画 ----------
def cover(im, w, h, cy=.5, cx=.5):
    """裁成 w:h 再缩"""
    W, H = im.size; r = w / h; cw, ch = (W, round(W / r)) if W / H < r else (round(H * r), H)
    x, y = round((W - cw) * cx), round((H - ch) * cy); return im.convert('RGB').crop((x, y, x + cw, y + ch)).resize((w, h), Image.LANCZOS)


# 新图名: (原稿, 宽, 高, 竖着裁哪儿, 旧图)
PICS = {k: (k, 768, 432, .5, f'study/cover/{k}') for k in ('m_add m_angle m_big m_chart m_count m_decimal m_div m_fraction m_length m_money m_mul m_shape m_time m_weight '
        'c_char c_idiom c_look c_measure c_pair c_pinyin c_poem c_poly c_word e_abc e_animal e_body e_clothes e_color e_family e_food e_home e_nature e_place e_school e_sport e_time e_weather').split()}
PICS.update({k: (k, 760, 640, .5, 'study/' + k) for k in ('hall_arena', 'hall_review', 'hall_sprint', 'hall_wrong')})
PICS.update({'hall_ask': ('hall_ask', 1200, 400, .22, 'study/hall_ask'), 'head_math': ('顶_数学', 1200, 311, .3, 'study/learn_head_math'),
             'shop_reward': ('店_reward', 1200, 560, .2, 'shop/hall_reward'), 'shop_coupon': ('店_coupon', 760, 640, .5, 'shop/hall_coupon'), 'shop_wish': ('店_wish', 760, 640, .5, 'shop/hall_wish'),
             'shop_skin': ('店_skin', 1200, 400, .5, 'shop/hall_skin'), 'shop_money': ('店_money', 1200, 428, .5, 'shop/hall_money_top'),
             'make_hall': ('创_hall', 900, 440, .5, 'make/hall'), 'make_duel': ('创_duel', 1200, 420, .5, 'make/duel')})
PICS.update({'make_' + k: ('创_' + k, 760, 560, .5, 'make/' + k) for k in ('card', 'skin', 'level', 'lesson')})


PICS.update({k: (k, 720, 339, .5, 'study/cover/' + k) for k in ('q_egg_ask', 'q_spoon_ask')})


ASKC = {'hall_ask': (.58, .47, .8), 'q_egg_ask': (.61, .47, .66), 'q_spoon_ask': (.53, .505, .7),
        'hall_review': (.57, .52, .86), 'hall_sprint': (.57, .53, .86), 'hall_wrong': (.57, .48, .86), 'hall_arena': (.57, .5, .86), 'shop_wish': (.57, .53, .86), 'shop_skin': (.57, .5, .86)}      # 裁近一点：[中心横、中心竖、裁多宽]


def pics():
    for n, (src, w, h, cy, _) in PICS.items():
        if not os.path.exists(f'{IN}/out/{src}.png'): continue
        im = new(src)
        if n in ASKC: x, y, k = ASKC[n]; W, H = im.size; bh = W * k * h / w; im = im.crop((round(W * (x - k / 2)), round(H * y - bh / 2), round(W * (x + k / 2)), round(H * y + bh / 2)))
        save(cover(im, w, h, cy), n, 84)


# 一张里好几样小东西：原稿、几列几行、名字、一格多大
SETS = {'单词_动物': (3, 2, 'w_cat w_dog w_elephant w_lion w_tiger w_wolf', 256), '店_小图': (2, 2, 'cash stamp wait pin', 256), '创_格子': (3, 1, 't_bean t_pit t_bp5', 128),
        '装_1': (3, 2, 'deco_bush deco_deadtree deco_duck deco_flower deco_lantern deco_lilypad', 192), '装_2': (3, 2, 'deco_moon deco_rock deco_star deco_tomb deco_tree deco_volcano', 192)}


def sets():
    for src, (c, r, names, z) in SETS.items():
        if not os.path.exists(f'{IN}/out/{src}.png'): continue
        im = new(src)
        for n, b in zip(names.split(), cells(im, c, r)): save(fit(im.crop(b), 160 if n == 'wait' else z, z, .19 if n == 't_bean' else .03), n)      # 豆子在格子里只占六成，和游戏里一样大
    if os.path.exists(f'{IN}/out/装_3.png'):          # 只用上面三块难度牌；下面那条丝带不接，全站的 ui/ribbon 盘点是「留用」
        im = new('装_3'); al = np.asarray(im.split()[3]) > 24; row = al.any(1); H = im.height; mid = [y for y in range(H // 3, H * 5 // 6) if not row[y]]; y = mid[len(mid) // 2] if mid else H * 6 // 10
        for n, b in zip(('mode_normal', 'mode_hard', 'mode_nm'), cells(im.crop((0, 0, im.width, y)), 3)): save(fit(im.crop(b), 192, 192, .02), n)
    if os.path.exists(f'{IN}/out/站_1.png'):          # 怎么站：三张各在自己那一列的正中，底下对齐
        im = new('站_1'); b = cells(im, 3); o = Image.new('RGBA', (1200, 480)); s = min(370 / max(q[2] - q[0] for q in b), 456 / max(q[3] - q[1] for q in b))
        for i, q in enumerate(b): c = small(im.crop(q), (round((q[2] - q[0]) * s), round((q[3] - q[1]) * s))); o.paste(c, (200 + 400 * i - c.width // 2, 468 - c.height), c)
        save(o, 'guide_stand')
    if os.path.exists(f'{IN}/out/图标_复习.png'): save(fit(new('图标_复习'), 192, 192, .03), 'ic_review')
    if os.path.exists(f'{IN}/out/店_票架.png'): im = trim(new('店_票架')); save(small(im, (997, round(997 * im.height / im.width))), 'coupon_shelf')


# ---------- 冒险：战场、怪 ----------
def loop(im, W=720, H=1354):
    """上下接着铺：头和尾叠一段，沿着最不显眼的一条弯线接"""
    a = np.asarray(im.convert('RGB').resize((W, round(im.height * W / im.width)), Image.LANCZOS), 'float32'); n = a.shape[0] - H
    if n < 24: raise SystemExit('图不够高')
    top, bot = a[:n], a[H:]; d = ((top - bot) ** 2).sum(2); d = d + 1e-3; c = d.copy(); f = np.zeros(d.shape, int)
    for x in range(1, W):
        q = np.pad(c[:, x - 1], 2, constant_values=1e12); o = np.stack([q[i:i + n] + abs(i - 2) * 30 for i in range(5)]); j = o.argmin(0); c[:, x] += o.min(0); f[:, x] = np.arange(n) + j - 2
    y = int(c[6:n - 6, -1].argmin()) + 6; path = np.zeros(W, int)
    for x in range(W - 1, -1, -1): path[x] = y; y = f[y, x]
    m = np.asarray(Image.fromarray(((np.arange(n)[:, None] >= path[None]) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)), 'float32')[..., None] / 255
    out = a[:H].copy(); out[:n] = bot * (1 - m) + top * m          # 开头这一段：上面是尾巴，慢慢换成开头
    mid = np.median(out[:, W // 5:W * 4 // 5], 1); q = np.exp(-(np.arange(-150, 151) / 55.) ** 2 / 2); q /= q.sum()      # 上下明暗抹匀：不然铺长了是一条条横纹
    lo = np.stack([np.convolve(np.r_[mid[-150:, i], mid[:, i], mid[:150, i]], q, 'valid') for i in range(3)], 1); out += ((lo.mean(0) - lo) * .9)[:, None]
    return Image.fromarray(out.clip(0, 255).round().astype('uint8'))


def maps():
    for w in ('day', 'night', 'pool', 'tomb', 'kaiju', 'hard_night'):
        if os.path.exists(f'{IN}/out/图_{w}_竖.png'): save(loop(new(f'图_{w}_竖')), f'adv_{w}_tall', 84)
        if os.path.exists(f'{IN}/out/图_{w}_横.png'): save(cover(new(f'图_{w}_横'), 1600, 900), f'adv_{w}_wide', 84)


WIDE = 1.34     # adv-run.js 的 SIX_W 要一样


BIG = {'mon_centipede': 1.17}      # 按站着的高矮对齐后还显小的，单独放大


def mobs():
    """一行六格：平时、走 A、走 B、出招、挨打、倒下。平时那格和旧图一样高、脚在同一条线上，换图不跳"""
    import glob
    for f in sorted(glob.glob(f'{IN}/out/怪_*.png') + glob.glob(f'{IN}/out/动作_*.png')):
        k = os.path.basename(f)[:-4].split('_', 1)[1]; n = k if k.startswith(('mon_', 'boss_')) else 'boss_wolf_king' if k == 'wolf_king' else 'mon_' + k
        done = f'{OUT}/{n}_6.webp'
        if os.path.exists(done) and os.path.getmtime(done) > os.path.getmtime(f) and 'all' not in sys.argv: continue      # 原稿没变的不重切；改了切法加 all
        old = Image.open(f'{SP}/zombies/{n}_a.webp').convert('RGBA'); Z = old.width; ob = old.split()[3].point(lambda v: 255 * (v > 24)).getbbox()
        im = Image.open(f).convert('RGBA'); b = cells(im, 3, 2); al = np.asarray(im.split()[3]) > 24
        H0 = b[0][3] - b[0][1]; W0 = b[0][2] - b[0][0]; s = min((ob[3] - ob[1]) / H0 * BIG.get(n, 1), Z * .97 / W0)
        s = min(s, *[Z * .98 / (q[3] - q[1]) for q in b]); Y = round(Z * WIDE); s = min(s, *[Y * .99 / (q[2] - q[0]) for q in b])
        o = Image.new('RGBA', (Y * 6, Y)); foot = round(Y * .85 + ob[3] - Z * .85)                    # 一格放宽，伸出去的手和伞不被切；游戏里按「脚在 85% 那条线」换算，大小、脚底和旧图一样
        for i, q in enumerate(b):
            sub = al[q[1]:q[3], q[0]:q[2]]; c = small(im.crop(q), (max(1, round((q[2] - q[0]) * s)), max(1, round((q[3] - q[1]) * s))))
            low = sub[int(sub.shape[0] * .7):] if i in (0, 1, 2, 3) else sub; mx = np.where(low)[1].mean() * s                    # 站着的按脚对齐，挨打、倒下按身子
            cell = i % 3 * (im.width / 3) + im.width / 6; rows = [b[j][3] for j in range(i // 3 * 3, i // 3 * 3 + 3)]
            up = max(rows) - q[3]; y = foot - c.height - round(up * s)                                                         # 跳起来的那格离地多高照原稿
            x = min(max(round(Y / 2 - mx), 1), Y - 1 - c.width)
            t = Image.new('RGBA', (Y, Y)); t.paste(c, (x, max(0, y))); o.paste(t, (i * Y, 0))
        save(o, n + '_6')
        for i, t in ((0, '_a'), (3, '_b')): one = o.crop((i * Y, 0, i * Y + Y, Y)); m = (Y - Z) // 2; dy = foot - ob[3]; save(one.crop((m, dy, m + Z, dy + Z)) if t == '_a' else one, n + t)       # 图鉴、关卡页用的两张


def anim():
    """首页会动的小东西，各排成一行：烟、旗、火从底下的定点长出来，水光、萤火虫按正中"""
    foot = (lambda q: q[3], 1); mid = (lambda q: (q[1] + q[3]) / 2, .5)
    for src, n, num, H, ax, ay in (('动_烟', 'an_smoke', 6, 120, (lambda q: q[0], .1), foot), ('动_绿旗', 'an_flag', 6, 140, (lambda q: q[0], .04), foot),
                                   ('动_火把', 'an_fire', 6, 110, None, foot), ('动_水光', 'an_glint', 8, 30, None, mid), ('动_萤火虫', 'an_fly', 6, 64, None, mid)):
        if not os.path.exists(f'{IN}/out/{src}.png'): continue
        im = new(src); b = cells(im, num); k = H / max(q[3] - q[1] for q in b)
        c = ax or (lambda q: (q[0] + q[2]) / 2, .5); w = round(max(q[2] - q[0] for q in b) * k * (1.14 if ax else 1.06)) + 4
        save(strip(im, b, c, ay, w, H + (4 if ay is mid else 0), k), n)


EW = 768                                  # 一段多宽（横版 1920 宽的 40%）
EX = ((203, 1.3), (772, 1.25))           # 左右两段：从竖版风景的多高开始裁、放大多少
ET = (((800, 210, 1100, 500), (150, 250), 1.05), ((1050, 330, 1270, 545), (150, 965), 1.75))     # 右边接口上放两棵果树，挡住主画里断开的树干和河：[从哪儿抠, 树根放哪儿, 放大多少]


def ext():
    """手机横着、很宽的窗口：首页横版两边还空着，从竖版两边的风景里各裁一段接上（没有房子的草地，避开它自己的河），里面那条边淡出，盖在横版的左右 6% 上"""
    import cv2
    e = round(1920 * .06); cut = {}
    def grass(a):          # 只看草地的颜色：比中间亮一点的那些
        a = a.reshape(-1, 3); g = a[(a[:, 1] > a[:, 0] * 1.02) & (a[:, 1] > a[:, 2] * 1.1)]; u = g.sum(1); return np.median(g[(u > np.percentile(u, 55)) & (u < np.percentile(u, 90))], 0)
    for d in ('day', 'eve'):
        s = Image.open(f'{OUT}/home_{d}_side.webp').convert('RGB'); w = np.asarray(Image.open(f'{OUT}/home_{d}_wide.webp').convert('RGB')).astype(float); o = Image.new('RGBA', (EW * 2, 1080))
        for i, (y, k) in enumerate(EX):
            sw, sh = round(EW / k), round(1080 / k); x = 720 if i else 720 - sw
            a = np.asarray(s.crop((x, y, x + sw, y + sh)).resize((EW, 1080), Image.LANCZOS)).astype(float); q = w[140:940, -400:] if i else w[140:940, :400]
            a = np.clip(a * (grass(q) / grass(a[140:940])), 0, 255); g = np.clip(np.arange(EW) / e, 0, 1); g = g * g * (3 - 2 * g); g = g if i else g[::-1]
            p = Image.fromarray(np.dstack([a, np.repeat(g[None] * 255, 1080, 0)]).astype('uint8'), 'RGBA')
            for n, (b, (tx, ty), z) in enumerate(ET if i else ()):
                c = s.crop(b)
                if n not in cut:       # 白天的抠一次，夜里用同一个轮廓
                    m = np.zeros((c.height, c.width), 'uint8'); r = (12, 8, c.width - 24, c.height - 20); cv2.grabCut(np.asarray(c)[..., ::-1].copy(), m, r, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_RECT); m = ((m == 1) | (m == 3)).astype('uint8')
                    k2, l, st, _ = cv2.connectedComponentsWithStats(m); m = (l == 1 + st[1:, 4].argmax()).astype('uint8'); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), 'uint8')); cut[n] = Image.fromarray(m * 255)
                size = (round(c.width * z), round(c.height * z)); c = c.resize(size, Image.LANCZOS); mm = cut[n].resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(.8)); bb = mm.getbbox()
                sd = Image.new('RGBA', p.size); ImageDraw.Draw(sd).ellipse((tx - size[0] * .34, ty - 24, tx + size[0] * .38, ty + 16), fill=(20, 50, 20, 90)); p.alpha_composite(sd.filter(ImageFilter.GaussianBlur(7)))
                l2 = Image.new('RGBA', p.size); l2.paste(c.convert('RGBA'), (round(tx - (bb[0] + bb[2]) / 2), ty - bb[3]), mm); p.alpha_composite(l2)
            o.paste(p, (i * EW, 0))
        save(o, f'home_{d}_ext', 82)


PARTS = {'anim': anim, 'pics': pics, 'sets': sets, 'maps': maps, 'mobs': mobs, 'bits': bits, 'adv': adv, 'builds': builds, 'home': home, 'ext': ext}
if __name__ == '__main__':
    for p in [x for x in sys.argv[1:] if x != 'all'] or PARTS: PARTS[p]()
