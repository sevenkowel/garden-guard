"""雾海传说「怎么玩」四步图（TAI-110）：画好的场景（没有按钮）+ 真按钮 + 手指、箭头，合成 public/sprites/howto/dun_<职业><第几步>.webp（960×640）
用法：python3 -W ignore scripts/ship-dunhow.py [职业…] [草稿|看]（「看」只存到 草稿/正式_*.jpg，不进游戏）
  场景：art-inbox/2027-01-01-how/out/<职业>_<1-4>.png（3:2，Codex 画的）；写「草稿」就用真游戏里抓的画面 ref/ 顶着，存到 草稿/
  按钮：art-inbox/2027-01-01-how/btn/<职业>_<atk|skill|dodge|joy|go>.png，是 抓画面.mjs 用游戏自己的 hud.js、town.js 画出来的，所以和真的一模一样；改了按钮重抓、重出
  手指、箭头和别的「怎么玩」同一只（howto-scenes.py）。四张图一个规矩：人在左边、中间，按钮在右下（摇杆在左下），互相不压
"""
import sys, os, importlib.util
from PIL import Image, ImageDraw, ImageFilter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = f'{R}/art-inbox/2027-01-01-how/'; W, H = 960, 640
sp = importlib.util.spec_from_file_location('hs', f'{R}/scripts/howto-scenes.py'); hs = importlib.util.module_from_spec(sp); sys.argv, av = ['x'], sys.argv; sp.loader.exec_module(hs); sys.argv = av
DRAFT = '草稿' in av; who = [a for a in av[1:] if a in ('sword', 'fist', 'gun')] or ['sword', 'fist', 'gun']
# 草稿里从抓到的画面裁哪一块：(左, 上, 宽)，按 844×390 算，高 = 宽 × 2/3
CUT = {1: (300, 90, 300), 2: (0, 90, 300), 3: (0, 90, 300), 4: (392, 60, 330)}


def scene(w, n):
    if not DRAFT: return Image.open(f'{D}out/{w}_{n}.png').convert('RGB').resize((W, H), Image.LANCZOS)
    i = Image.open(f'{D}ref/{w}_{n}.png').convert('RGB'); k = i.width / 844; x, y, cw = CUT[n]
    if n < 4: x = int(open(f'{D}ref/{w}_{n}.x').read()) - (86 if n == 2 else 110 if n == 1 else 120)
    x = max(0, min(844 - cw, x)); return i.crop((int(x * k), int(y * k), int((x + cw) * k), int((y + cw * 2 / 3) * k))).resize((W, H), Image.LANCZOS)


def put(o, p, x, y, h):
    """正中放在 (x, y)，高 h"""
    p = p.resize((round(p.width * h / p.height), round(h)), Image.LANCZOS); o.alpha_composite(p, (round(x - p.width / 2), round(y - p.height / 2)))


def ring(o, x, y, r):
    """要按的那颗：外面两圈金光，里面不压"""
    g = Image.new('RGBA', o.size); d = ImageDraw.Draw(g); d.ellipse((x - r - 14, y - r - 14, x + r + 14, y + r + 14), outline=(255, 214, 90, 255), width=12); g = g.filter(ImageFilter.GaussianBlur(7)); o.alpha_composite(g); d = ImageDraw.Draw(o); d.ellipse((x - r - 9, y - r - 9, x + r + 9, y + r + 9), outline=(255, 232, 150, 255), width=6)


def btn(w, k): return Image.open(f'{D}btn/{w}_{k}.png').convert('RGBA')  # 130×130 单位，圆心在正中


CAP = {'sword': 448, 'fist': 424, 'gun': 420}  # 第 4 张：船长的帽子在哪儿，箭头对准它


def press(o, x, y, r, h, deg=32, inn=0.84):
    """手指尖点在圆钮右下的边上：deg 是从右边往下转多少度，inn 是离圆心多远（1 = 正好在边上），图案露在外面"""
    import math
    p = hs.hand(); a = p.split()[3].point(lambda v: 255 * (v > 128)); q = a.crop((0, 0, p.width, max(1, p.height // 12))); b = a.getbbox(); t = a.crop((0, b[1], p.width, b[1] + max(2, p.height // 10))).getbbox(); k = h / p.height; tx, ty = (t[0] + t[2]) / 2 * k, (b[1] + (t[3] - t[1]) * 0.55) * k
    X, Y = x + math.cos(math.radians(deg)) * r * inn, y + math.sin(math.radians(deg)) * r * inn; put(o, p, X - tx + p.width * k / 2, Y - ty + h / 2, h)


def make(w, n):
    o = scene(w, n).convert('RGBA'); B = lambda k, x, y, r, r0: put(o, btn(w, k), x, y, 130 * r / r0)
    if n == 1: B('joy', 150, 470, 122, 52); press(o, 221, 470, 51, 138, 60, 0.7); put(o, hs.arrow(-90), 800, 350, 120)
    if n == 2: ring(o, 752, 452, 104); B('atk', 752, 452, 104, 42); B('skill', 562, 540, 68, 27); press(o, 752, 452, 104, 136)
    if n == 3: ring(o, 776, 456, 98); B('dodge', 776, 456, 98, 27); press(o, 776, 456, 98, 134)
    if n == 4: ring(o, 745, 454, 98); put(o, btn(w, 'go'), 745, 478, 130 * 98 / 32); press(o, 745, 454, 98, 146, 20); put(o, hs.arrow(180), CAP[w], 92, 116)
    return o.convert('RGB')


os.makedirs(f'{D}草稿', exist_ok=True); TRY = '看' in av
for w in who:
    for n in (1, 2, 3, 4):
        if not DRAFT and not os.path.exists(f'{D}out/{w}_{n}.png'): print('还没画：', w, n); continue
        make(w, n).save(f'{D}草稿/{w}{n}.jpg' if DRAFT else f'{D}草稿/正式_{w}{n}.jpg' if TRY else f'{R}/public/sprites/howto/dun_{w}{n}.webp', quality=92 if TRY else 88, method=4)
    print(w)
