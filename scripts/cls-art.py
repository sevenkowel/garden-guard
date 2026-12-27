# -*- coding: utf-8 -*-
# 小节课（public/js/cls/）的图：python3 scripts/cls-art.py [名字…]（约 3 秒）
#   画好的（任务单 42）放 art-inbox/2026-12-26-cls/<名字>.png，跑一遍就换上；没到的用现成素材先拼一张顶着
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SP = os.path.join(R, 'public/sprites'); IN = os.path.join(R, 'art-inbox/2026-12-26-cls')
op = lambda n: Image.open(os.path.join(SP, n + '.webp')).convert('RGBA')
def cover(im, w, h, px=.5, py=.5):
    k = max(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x = round((im.width - w) * px); y = round((im.height - h) * py); return im.crop((x, y, x + w, y + h))
def rnd(im, r):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), r, fill=255); im = im.copy(); im.putalpha(ImageChops.multiply(im.getchannel('A'), m)); return im
def put(bg, im, x, y, w):
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); sh = Image.new('RGBA', bg.size, (0, 0, 0, 0)); s = Image.new('RGBA', im.size, (60, 30, 5, 110)); s.putalpha(im.getchannel('A').point(lambda v: v * 110 // 255)); sh.paste(s, (x + 4, y + 7), s); bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6))); bg.alpha_composite(im, (x, y)); return bg
def room():
    bg = op('room/bg_wide').crop((560, 0, 1560, 900)); board = rnd(op('rank/arena_wide').crop((512, 108, 1082, 372)), 14); put(bg, board, 462, 130, 300)
    door = op('base/b_house'); door = rnd(door.crop((68, 226, 126, 296)), 8); put(bg, door, 790, 150, 200)
    wood = op('ui/topwood'); top = rnd(cover(wood, 420, 60), 12); leg = rnd(cover(wood, 38, 150), 6)
    for x in (330, 660): put(bg, leg, x, 640, 38)
    put(bg, top, 304, 590, 420); return bg.resize((1100, 990), Image.LANCZOS)
def poem(i):
    im = op('study/hall_chn') if i < 3 else op('study/cover/c_poem'); im = cover(im, 1000, 1000, [.9, 1, .8, 1][i - 1], [.15, .55, .2, .8][i - 1])
    tint = [(255, 140, 60, 70), (60, 150, 120, 60), (20, 40, 110, 150), (20, 50, 100, 120)][i - 1]; im.alpha_composite(Image.new('RGBA', im.size, tint)); return im
def tank():
    im = cover(op('ui/ob_bg'), 1100, 1000, .5, .3); im = im.filter(ImageFilter.GaussianBlur(5)); return im
def orange():
    im = op('play/fruit_a').crop((160, 0, 320, 160)); g = im.crop((12, 26, 148, 150)); m = Image.new('L', g.size, 0); ImageDraw.Draw(m).ellipse((8, 6, 126, 120), fill=255)
    f = ImageEnhance.Brightness(ImageEnhance.Color(g.filter(ImageFilter.GaussianBlur(3))).enhance(.75)).enhance(1.25); f.putalpha(m); d = ImageDraw.Draw(f)
    for a in (28, 48, 67, 86, 106): d.arc((67 - abs(a - 67), 6, 67 + abs(a - 67) + 1, 120), 90 if a < 67 else -90, 270 if a < 67 else 90, fill=(255, 240, 205, 255), width=3)
    return f.resize((272, 248), Image.LANCZOS)
def curio():
    im = cover(op('study/cover/e_nature'), 760, 640, .55, .6); put(im, op('play/fruit_a').crop((0, 0, 160, 160)), 330, 300, 250); return im
def dust():
    im = op('lab/lab_puff'); im.thumbnail((200, 200)); big = Image.new('RGBA', (260, 260), (170, 150, 120, 0)); a = Image.new('L', (260, 260), 0); a.paste(im.getchannel('A'), ((260 - im.width) // 2, (260 - im.height) // 2)); big.putalpha(a.filter(ImageFilter.GaussianBlur(20))); return big
def cloth():  # 拿抹布的手：从「擦桌子」图标原图里沿着描边剪下来
    im = Image.open(os.path.join(R, 'art-inbox/2026-12-25-ui/task_table.png')).convert('RGBA').crop((351, 150, 1254, 1065))
    P = [(455, 203), (505, 212), (535, 245), (546, 300), (578, 332), (625, 365), (655, 415), (655, 460), (648, 487), (690, 500), (725, 545), (744, 577), (775, 590), (800, 615), (806, 650), (780, 700), (720, 775), (660, 840), (625, 850), (590, 835), (545, 790), (525, 772), (480, 755), (445, 715), (400, 728), (340, 732), (280, 712), (240, 680), (215, 640), (170, 622), (105, 612), (72, 580), (64, 540), (80, 495), (115, 450), (130, 395), (155, 350), (200, 328), (260, 315), (330, 250), (390, 215)]
    q = []; n = len(P)
    for i in range(n):  # 点和点之间走圆滑的线
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % n], P[(i + 2) % n]
        for t in (0, .25, .5, .75): q.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon([(x * 1.0033, y * 1.0033) for x, y in q], fill=255); im.putalpha(m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))); im = im.crop(im.getbbox()); im.thumbnail((320, 320), Image.LANCZOS); return im
JOBS = {'room': (room, (1100, 990)), 'poem_1': (lambda: poem(1), (1000, 1000)), 'poem_2': (lambda: poem(2), (1000, 1000)), 'poem_3': (lambda: poem(3), (1000, 1000)), 'poem_4': (lambda: poem(4), (1000, 1000)), 'curio': (curio, (760, 640)), 'lab': (tank, (1100, 1000)), 'orange_in': (orange, None), 'dust': (dust, None), 'cloth': (cloth, None)}
os.makedirs(os.path.join(SP, 'cls'), exist_ok=True)
for n in sys.argv[1:] or JOBS:
    f, size = JOBS[n]; src = os.path.join(IN, n + '.png'); new = os.path.exists(src)
    im = Image.open(src).convert('RGBA') if new else f()
    if new and not size and im.getchannel('A').getextrema()[0] > 200: # 白底的：从四角往里挖掉
        w = im.convert('RGB'); [ImageDraw.floodfill(w, xy, (255, 0, 255), thresh=40) for xy in ((0, 0), (w.width - 1, 0), (0, w.height - 1), (w.width - 1, w.height - 1))]; im.putalpha(Image.eval(ImageChops.difference(w, Image.new('RGB', w.size, (255, 0, 255))).convert('L'), lambda v: 255 if v else 0).filter(ImageFilter.GaussianBlur(1)))
    if new and size: im = cover(im, *size)
    if new and not size: im = im.crop(im.getbbox()); im.thumbnail((280, 280), Image.LANCZOS)
    (im if not size else im.convert('RGB')).save(os.path.join(SP, 'cls', n + '.webp'), quality=86, method=6); print(n, '画好的' if new else '拼的', im.size)
