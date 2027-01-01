#!/usr/bin/env python3
# 豆园迷宫第 50 关「暗夜虫王」的动作（2027-01-01）：python3 -W ignore scripts/pac-night.py [看]（约 3 秒），再跑 gd-map.py
#   只有一张正面的星星甲虫（创作格子图 hall1/t_bp5 的原稿），拆成腿、触角、王冠、眼睛、头、两片壳，再摆出 12 格 → sprites/gd/pc_night.webp：
#   0 1 朝右走、2 3 朝下走、4 5 朝上走（看不见脸）、6 7 8 张开壳要冲（右、下、上）、9 害怕、10 挨咬、11 翻倒
#   有整套画好的以后，直接换掉这一张，格子顺序不变；加「看」只拼一张预览，不写进 sprites
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
R = Path(__file__).resolve().parent.parent; SRC = R / 'art-inbox/2027-01-02-packing/创_格子.png'; GD = R / 'public/sprites/gd'
W, H = 450, 500; AX = 221.5; P = 60; CW, CH = W + P * 2, H + P * 2          # 一格的大图：四边多留 60，壳张开、腿伸出去都装得下
INK = (60, 27, 6, 255); NAVY = (53, 51, 84, 255); HI = (77, 74, 136, 255); K = .36
A = Image.open(SRC).convert('RGBA').crop((1000, 270, 1000 + W, 270 + H)); A.putalpha(A.split()[3].point(lambda v: max(0, min(255, (v - 200) * 5))))   # 去掉外面那圈黄光


def blank(): return Image.new('RGBA', (W, H))
def poly(pts, soft=.8):
    m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon(pts, fill=255); return m.filter(ImageFilter.GaussianBlur(soft))
def cut(im, m): o = im.copy(); o.putalpha(Image.fromarray((np.asarray(im.split()[3], 'float32') * np.asarray(m, 'float32') / 255).astype('uint8'))); return o
def mirror(im): return im.transform(im.size, Image.AFFINE, (-1, 0, 2 * AX, 0, 1, 0), Image.BICUBIC)
def draw(fn, k=4):                                                       # 画细的东西：放大 4 倍画，再缩回来
    o = Image.new('RGBA', (W * k, H * k)); d = ImageDraw.Draw(o); fn(d, lambda *v: [x * k for x in v], k); return o.resize((W, H), Image.LANCZOS)
def line(d, pts, w, k, c=INK):
    pts = [(x * k, y * k) for x, y in pts]; d.line(pts, fill=c, width=round(w * k), joint='curve')
    for x, y in (pts[0], pts[-1]): d.ellipse([x - w * k / 2, y - w * k / 2, x + w * k / 2, y + w * k / 2], fill=c)


# ---------- 拆 ----------
LEG = [cut(A, poly(p)) for p in ([(98, 232), (40, 226), (8, 270), (8, 322), (45, 322), (66, 296), (98, 288)], [(92, 322), (40, 326), (12, 380), (14, 424), (54, 424), (84, 382), (110, 372)], [(112, 384), (84, 388), (70, 420), (72, 480), (118, 480), (122, 438), (146, 426)])]
ROOT = [(88, 258), (84, 350), (118, 410)]
FEEL = cut(A, poly([(36, 15), (146, 15), (147, 60), (170, 78), (186, 115), (191, 140), (186, 155), (172, 159), (158, 152), (154, 130), (145, 110), (130, 100), (110, 120), (36, 120)]))
CROWN = cut(A, poly([(202, 112), (222, 72), (218, 50), (227, 32), (242, 26), (258, 32), (267, 48), (260, 68), (264, 81), (277, 80), (281, 66), (298, 58), (313, 66), (319, 80), (313, 95), (318, 113), (332, 110), (345, 106), (362, 112), (367, 130), (359, 147), (343, 152), (333, 163), (326, 179), (315, 181), (295, 176), (270, 167), (240, 150), (214, 128)]))
hp = [(79, 236), (82, 212), (92, 189), (110, 167), (133, 147), (155, 133), (188, 121), (221.5, 117)]; lo = [(84, 243), (97, 257), (120, 267), (150, 276), (180, 282), (221.5, 285)]
HEADM = poly(hp + [(2 * AX - x, y) for x, y in hp[::-1]] + [(2 * AX - x, y) for x, y in lo] + lo[::-1])
def plain():                                                             # 没有触角、王冠、眼睛的头：左半边补好，右半边照着翻
    def f(d, q, k):
        d.polygon([(x * k, y * k) for x, y in [(100, 176), (133, 147), (155, 133), (188, 121), (226, 117), (226, 180), (100, 180)]], fill=NAVY)
        d.polygon([(x * k, y * k) for x, y in [(118, 168), (135, 152), (157, 138), (190, 127), (226, 123), (226, 150), (205, 153), (188, 149), (165, 152), (140, 160)]], fill=HI)
        d.polygon([(x * k, y * k) for x, y in [(98, 196), (108, 180), (116, 168), (140, 160), (165, 152), (188, 149), (205, 153), (226, 152), (226, 270), (98, 270)]], fill=NAVY); line(d, [(104, 176), (118, 163), (135, 149), (156, 137), (189, 125), (224, 122)], 12, k)
    o = A.copy(); p = draw(f); m = poly([(112, 168), (133, 142), (150, 120), (224, 105), (224, 266), (112, 266)], .6); o.paste(p, (0, 0), m); o.paste(mirror(o), (0, 0), poly([(AX, 0), (W, 0), (W, H), (AX, H)], 0)); return cut(o, HEADM)
HEAD = plain()
def eye():                                                               # 只留和头不一样颜色的
    m = poly([(112, 168), (140, 166), (214, 208), (212, 228), (195, 262), (150, 266), (116, 240)], .5); a = np.asarray(A, 'int32')[..., :3]; far = np.abs(a - np.array(NAVY[:3])).sum(2); k = np.clip((far - 30) * 6, 0, 255); return cut(A, Image.fromarray((np.asarray(m) * (k / 255)).astype('uint8')))
EYE = eye()
SHELL = A.copy(); SHELL.paste((0, 0, 0, 0), (0, 0, W, 236)); SHELL = cut(SHELL, poly([(100, 236), (80, 262), (68, 290), (65, 318), (70, 350), (80, 374), (100, 398), (135, 424), (160, 440), (190, 452), (221, 456)] + [(2 * AX - x, y) for x, y in [(221, 456), (190, 452), (160, 440), (135, 424), (100, 398), (80, 374), (70, 350), (65, 318), (68, 290), (80, 262), (100, 236)]]))
WING = cut(A, poly([(100, 236), (80, 262), (68, 290), (65, 318), (70, 350), (80, 374), (100, 398), (138, 424), (160, 422), (184, 404), (205, 375), (219, 346), (222, 300), (221.5, 268)]))
def belly():                                                             # 壳张开以后露出来的肚子
    def f(d, q, k):
        d.ellipse(q(96, 250, 347, 456), fill=INK); d.ellipse(q(107, 261, 336, 445), fill=(128, 99, 166, 255))
        for i, y in enumerate((300, 340, 380, 418)): d.arc(q(60, y - 150, 383, y + 26), 20, 160, fill=(100, 76, 140, 255), width=9 * k)
        d.ellipse(q(97, 251, 346, 455), outline=INK, width=12 * k)
    return cut(draw(f), poly([(AX + 124 * np.cos(t), 353 + 102 * np.sin(t)) for t in np.linspace(0, 6.28, 90)]))
BELLY = belly(); FLY = draw(lambda d, q, k: (d.ellipse(q(22, 276, 205, 440), fill=(226, 222, 255, 255), outline=INK, width=9 * k), line(d, [(190, 300), (70, 385)], 5, k, (170, 160, 225, 255)), line(d, [(185, 320), (125, 415)], 5, k, (170, 160, 225, 255))))


# ---------- 摆 ----------
def put(o, im, dx=0, dy=0, r=0, at=(AX, 250), sx=1, sy=1, flip=False):    # r 顺时针（度），绕 at 转；flip 左右翻（绕正中）
    if flip: im = mirror(im); at = (2 * AX - at[0], at[1]); r = -r
    t = np.radians(r); c, s = np.cos(t), np.sin(t); X, Y = at[0] + P + dx, at[1] + P + dy      # 目标 → 原图
    o.alpha_composite(im.transform((CW, CH), Image.AFFINE, (c / sx, s / sx, at[0] - (c * X + s * Y) / sx, -s / sy, c / sy, at[1] + (s * X - c * Y) / sy), Image.BICUBIC))
def yaw(im, deg, rim=12):                                                # 往右转头、转身：边上的描边不动，里面的花纹像在球面上一样转过去，远的那只眼睛自然变窄
    a = np.asarray(im, 'float32'); al = a[..., 3] > 128; o = a.copy(); t = np.radians(deg); inn = np.asarray(Image.fromarray((al * 255).astype('uint8')).filter(ImageFilter.MinFilter(2 * rim + 1))) > 128
    for y in range(a.shape[0]):
        x = np.where(inn[y])[0]
        if len(x) < 40: continue
        l, r = x[0], x[-1]; n = np.arange(l, r + 1); u = (2 * n - l - r) / (r - l); g = np.arcsin(u) - t; g = np.where(g < -np.pi / 2, -np.pi - g, g); s = (np.sin(g) * (r - l) + l + r) / 2; i = np.clip(np.floor(s).astype(int), 0, a.shape[1] - 2); f = (s - i)[:, None]; o[y, l:r + 1] = a[y, i] * (1 - f) + a[y, i + 1] * f
    return Image.fromarray(o.clip(0, 255).astype('uint8'))
def frame(view='d', step=0, open_=0, eyes='mad', crown=(0, 0, 0), spread=0, lean=0, feel=0):
    o = Image.new('RGBA', (CW, CH)); side = view == 'r'; q = 16 if side else 0
    for i in range(3):
        for f in (0, 1):
            s = step * (1 if (i + f) % 2 == 0 else -1); put(o, LEG[i], dx=6 * s if side else 0, dy=0 if side else 8 * s, r=13 * s * (1 if f == 0 else -1) + spread * (1 if i == 0 else -.3 if i == 1 else -1), at=ROOT[i], flip=bool(f))
    if open_:
        for f in (0, 1): put(o, FLY, r=open_ * 1.3 + 12, at=(205, 290), flip=bool(f), dx=q * .5)
        put(o, BELLY, dx=q * .5)
        for f in (0, 1): put(o, WING, r=open_, at=(208, 282), flip=bool(f), dx=q * .5)
    else: put(o, yaw(SHELL, 24) if side else SHELL)
    put(o, FEEL, dx=34 if side else 0, r=feel, at=(173, 150)); put(o, FEEL, dx=20 if side else 0, r=feel, at=(173, 150), flip=True)
    h = HEAD.copy()
    if view != 'u':
        if eyes == 'mad': h.alpha_composite(EYE); h.alpha_composite(mirror(EYE))
        else: h.alpha_composite(draw(FACE[eyes]))
    put(o, yaw(h, 24) if side else h, dx=6 if side else 0)
    if crown: put(o, CROWN, dx=crown[0] + (20 if side else 0), dy=crown[1] + (6 if side else 0), r=crown[2] + (6 if side else 0), at=(265, 130))
    return o.rotate(-lean, Image.BICUBIC, center=(AX + P, 300 + P)) if lean else o
def face_scare(d, q, k):
    for s in (-1, 1):
        x = AX + s * 52; d.ellipse(q(x - 35, 170, x + 35, 240), fill=INK); d.ellipse(q(x - 27, 178, x + 27, 232), fill=(255, 255, 255, 255)); d.ellipse(q(x - 11 - s * 6, 196, x + 11 - s * 6, 220), fill=INK); d.ellipse(q(x - 7 - s * 6, 199, x - s * 6, 206), fill=(255, 255, 255, 255)); line(d, [(x - s * 22, 156), (x, 158), (x + s * 26, 170)], 9, k)
    line(d, [(AX - 30, 254), (AX - 18, 247), (AX - 6, 256), (AX + 6, 247), (AX + 18, 256), (AX + 30, 249)], 7, k)
def face_hurt(d, q, k):
    for s in (-1, 1): x = AX + s * 54; line(d, [(x + s * 26, 184), (x - s * 20, 208), (x + s * 26, 232)], 13, k, (255, 225, 20, 255))
    d.ellipse(q(AX - 20, 228, AX + 20, 266), fill=INK); d.ellipse(q(AX - 11, 246, AX + 11, 262), fill=(226, 92, 92, 255))
def face_ko(d, q, k):
    for s in (-1, 1):
        x = AX + s * 54
        for e in (-1, 1): line(d, [(x - 22, 206 - e * 20), (x + 22, 206 + e * 20)], 13, k, (255, 225, 20, 255))
    line(d, [(AX - 24, 250), (AX - 8, 244), (AX + 8, 252), (AX + 24, 246)], 8, k); d.ellipse(q(AX + 4, 246, AX + 26, 274), fill=(226, 92, 92, 255), outline=INK, width=5 * k)
FACE = {'scare': face_scare, 'hurt': face_hurt, 'ko': face_ko}
def pale(im):                                                            # 害怕：和另外四只一样变成浅紫，描边、眼白不变
    a = np.asarray(im, 'float32'); c = a[..., :3]; g = c @ np.array([.3, .59, .11], 'float32'); ink = np.clip((c[..., 2] - c[..., 0] + 30) / 30, 0, 1); ink = np.where(g > 110, 1, ink)[..., None]; t = np.clip((g - 40) / 190, 0, 1)[..., None] ** .8
    n = np.array([128, 130, 214]) * (1 - t) + np.array([226, 226, 255]) * t; w = (c.min(2) > 235)[..., None]; return Image.fromarray(np.dstack([np.where(w, c, n * ink + c * (1 - ink)), a[..., 3:]]).clip(0, 255).astype('uint8'))


F = [frame('r', 1, lean=7), frame('r', -1, lean=7), frame('d', 1), frame('d', -1), frame('u', 1), frame('u', -1), frame('r', open_=26, lean=13, spread=10), frame('d', open_=26, spread=10), frame('u', open_=26, spread=10),
     pale(frame('d', eyes='scare', spread=-14, feel=-14, crown=(0, -4, 8))), frame('d', eyes='hurt', spread=22, feel=-20, crown=(22, -34, 24)), frame('d', eyes='ko', open_=14, spread=26, feel=16, crown=None)]
def small(im, k):
    a = np.asarray(im, 'float32'); al = a[..., 3:] / 255; z = (round(im.width * k), round(im.height * k)); b = np.asarray(Image.fromarray(np.dstack([a[..., :3] * al, a[..., 3:]]).round().astype('uint8')).resize(z, Image.LANCZOS), 'float32'); q = np.maximum(b[..., 3:] / 255, 1 / 255); return Image.fromarray(np.dstack([(b[..., :3] / q).clip(0, 255), b[..., 3:]]).round().astype('uint8'))
B = [f.getbbox() for f in F]; x0, y0, x1, y1 = min(b[0] for b in B), min(b[1] for b in B), max(b[2] for b in B), max(b[3] for b in B); print('一格', x1 - x0, y1 - y0)
half = max(AX + P - x0, x1 - AX - P); box = tuple(round(v) for v in (AX + P - half, y0, AX + P + half, y1)); C = [small(f.crop(box), K) for f in F]; w, h = C[0].size; o = Image.new('RGBA', (w * len(C), h))
for i, c in enumerate(C): o.paste(c, (i * w, 0))
if '看' in sys.argv:
    s = Image.new('RGBA', (6 * 300, 2 * 320), (222, 203, 150, 255))
    for i, f in enumerate(F): c = small(f.crop(box), .55); s.alpha_composite(c, (i % 6 * 300 + 150 - c.width // 2, i // 6 * 320 + 160 - c.height // 2))
    s.convert('RGB').save(R / 'art-inbox/2027-01-02-packing/v_night.jpg', quality=90); print('只看'); raise SystemExit
o.save(GD / 'pc_night.webp', quality=90, method=6); m = json.loads((GD / 'map.json').read_text()); foot = round((476 + P - box[1]) * K); m['pc_night'] = {'n': len(C), 'w': w, 'h': h, 'ax': w // 2, 'ay': foot}; (GD / 'map.json').write_text(json.dumps(m, ensure_ascii=False, sort_keys=True, separators=(',', ':'))); print('pc_night', m['pc_night'], (GD / 'pc_night.webp').stat().st_size // 1024, 'KB')
