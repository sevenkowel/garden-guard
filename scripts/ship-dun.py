#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""新地下城的图（12-27）：python3 -W ignore scripts/ship-dun.py [fig|sword|key|fx|scene|red|orange|plain …]，不写就全做（约 20 秒）
从 art-inbox/2026-12-27-dgstep1（人、怪、大王）和 dgstep2（场景、按键、掉落）切成 public/sprites/dun/*.webp，零件位置和关节写进 public/js/dun/parts.js（别手改）。
关节坐标就是原图里的像素，看着接头量的；k 是这一件照标准像该缩多少；怪的原图朝左，切的时候翻成朝右，程序里一律按朝右算。
原图不在仓库里：默认找这个目录的 art-inbox，也可以用环境变量 DUN_ART 指"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageEnhance as IE
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
ART = next((p for p in (os.environ.get('DUN_ART', ''), R + 'art-inbox/') if p and os.path.isdir(p + '/2026-12-27-dgstep1')), '')
A1, A2, OUT = ART + '/2026-12-27-dgstep1/', ART + '/2026-12-27-dgstep2/', R + 'public/sprites/dun/'; A3 = ART + '/2026-12-27-dgstep3/'  # dgstep3：打击感和大招（任务单 65）
H, B, L = 'sword_head', 'sword_body', 'sword_limb'
hd = lambda x, y: ((x, y, 436, 468), [(x + 196, y + 372), (x + 300, y + 200)])
# 每件：(原图, 框, 关节点们, k, 另外的)；第一个点是转轴
FIG = {
 'sword': dict(fig=.40, mir=0, parts={
  'head': (H, *hd(64, 14), .74), 'head2': (H, *hd(544, 14), .74), 'head3': (H, *hd(1024, 14), .74), 'head4': (H, *hd(64, 526), .74), 'head5': (H, *hd(544, 526), .74), 'head6': (H, *hd(1024, 526), .74),
  'torso': (B, (69, 30, 270, 421), [(230, 418), (205, 96), (128, 178), (300, 178)], .92), 'hip': (B, (438, 109, 371, 299), [(640, 150), (640, 330), (560, 345), (715, 345)], .84),
  'scarf': (B, (873, 122, 346, 232), [(1050, 215)], .80), 'cape': (B, (1282, 25, 365, 428), [(1622, 53), (1386, 421)], 1.45, dict(rot=32.7)), 'ribbon': (B, (845, 503, 367, 413), [(1172, 531), (903, 912)], 1.15, dict(rot=35.2)),
  'skirt': (B, (21, 562, 376, 285), [(212, 575), (212, 840)], 1.08), 'skirtb': (B, (440, 562, 371, 266), [(626, 575), (626, 820)], 1.05),
  'uarm': (L, (66, 11, 283, 392), [(236, 150), (187, 366)], .80), 'farm': (L, (538, 16, 169, 380), [(626, 62), (628, 362)], .74), 'fist': (L, (959, 92, 177, 226), [(1020, 124), (1054, 250)], .74),
  'uarmf': (L, (112, 439, 161, 347), [(196, 480), (192, 745)], .78), 'farmf': (L, (538, 439, 161, 350), [(610, 485), (652, 755)], .74), 'hand': (L, (943, 471, 227, 299), [(1000, 508), (1075, 654)], .62),
  'thigh': (L, (101, 818, 182, 424), [(207, 865), (171, 1200)], .90), 'calf': (L, (546, 819, 146, 423), [(628, 860), (622, 1205)], .84), 'foot': (L, (905, 916, 307, 226), [(978, 950), (1204, 1138)], .76),
  'blade': ('sword_blade', (15, 97, 2135, 540), [(330, 367), (2140, 367), (610, 367)], .52)}),
 'grunt': dict(fig=1.3, mir=1, parts={
  'head': ('mob_grunt', (29, 60, 261, 298), [(172, 318), (80, 220)], .66), 'head2': ('mob_grunt', (338, 60, 266, 296), [(481, 318), (390, 220)], .66), 'head3': ('mob_grunt', (653, 60, 263, 295), [(796, 318), (705, 220)], .66),
  'cape': ('mob_grunt', (950, 80, 278, 248), [(972, 262), (1215, 110)], .58, dict(rot=-121.2)), 'torso': ('mob_grunt', (34, 463, 234, 334), [(163, 745), (110, 505), (196, 556), (70, 570)], .60),
  'hip': ('mob_grunt', (332, 495, 284, 289), [(458, 516), (458, 760), (505, 640), (425, 640)], .55), 'uarm': ('mob_grunt', (692, 486, 201, 267), [(752, 548), (850, 706)], .52), 'farm': ('mob_grunt', (993, 502, 181, 251), [(1135, 545), (1035, 712)], .50),
  'fist': ('mob_grunt', (25, 949, 268, 214), [(262, 1010), (186, 1082), (30, 955)], .60), 'thigh': ('mob_grunt', (369, 879, 213, 325), [(542, 922), (410, 1160)], .42), 'calf': ('mob_grunt', (698, 879, 162, 322), [(814, 922), (732, 1160)], .40), 'foot': ('mob_grunt', (987, 932, 219, 224), [(1152, 966), (990, 1152)], .46)}),
 'stump': dict(fig=1.25, mir=1, parts={
  'head': ('mob_stump', (38, 67, 265, 311), [(163, 350), (80, 290)], .72), 'head2': ('mob_stump', (350, 67, 265, 312), [(475, 350), (392, 290)], .72), 'head3': ('mob_stump', (648, 69, 277, 309), [(793, 350), (700, 290)], .72),
  'torso': ('mob_stump', (27, 445, 280, 332), [(163, 748), (146, 490), (240, 560), (66, 548)], .80), 'hip': ('mob_stump', (354, 518, 302, 210), [(495, 548), (495, 720), (576, 668), (400, 668)], .72),
  'uarm': ('mob_stump', (713, 467, 182, 270), [(850, 508), (772, 700)], .62), 'farm': ('mob_stump', (955, 466, 264, 260), [(1160, 508), (1016, 656)], .62),
  'thigh': ('mob_stump', (61, 837, 211, 299), [(218, 885), (120, 1095)], .52), 'calf': ('mob_stump', (317, 836, 246, 347), [(477, 885), (468, 1050)], .54, dict(clip=(836, 1064))), 'foot': ('mob_stump', (317, 836, 246, 347), [(468, 1050), (322, 1180)], .54, dict(clip=(1030, 1184))),
  'shield': ('mob_stump', (627, 852, 304, 336), [(780, 1020)], .74), 'blade': ('mob_stump', (976, 826, 243, 368), [(1114, 1100), (1097, 830), (1100, 925)], .74)}),
 'shaman': dict(fig=1.25, mir=1, parts={
  'hat': ('mob_shaman', (28, 122, 306, 227), [(172, 318), (170, 130)], .66), 'head': ('mob_shaman', (385, 127, 222, 212), [(520, 312), (430, 272), (495, 190)], .56), 'head2': ('mob_shaman', (672, 124, 221, 214), [(807, 312), (745, 285), (782, 188)], .56), 'head3': ('mob_shaman', (987, 120, 209, 217), [(1118, 310), (1050, 270), (1090, 186)], .56),
  'torso': ('mob_shaman', (30, 438, 283, 340), [(145, 660), (140, 475), (205, 530), (85, 540), (165, 745), (110, 745)], .56),
  'uarm': ('mob_shaman', (687, 463, 234, 291), [(815, 520), (725, 680)], .42), 'farm': ('mob_shaman', (991, 498, 219, 211), [(1155, 545), (1030, 625)], .44), 'fist': ('mob_shaman', (76, 938, 187, 146), [(232, 1025), (135, 1012)], .38),
  'thigh': ('mob_shaman', (372, 886, 199, 233), [(520, 935), (418, 1072)], .42), 'calf': ('mob_shaman', (642, 873, 201, 273), [(797, 912), (800, 1068)], .44, dict(clip=(873, 1080))), 'foot': ('mob_shaman', (642, 873, 201, 273), [(800, 1068), (650, 1140)], .44, dict(clip=(1050, 1147))),
  'blade': ('mob_shaman', (1002, 800, 166, 413), [(1118, 1010), (1065, 805), (1068, 840)], .74)}),
 'boss': dict(fig=1.05, mir=1, parts={
  'head': ('boss_tree', (15, 14, 355, 283), [(186, 236), (75, 205)], 1.34), 'head2': ('boss_tree', (366, 15, 349, 286), [(537, 238), (425, 220)], 1.34), 'head3': ('boss_tree', (705, 17, 317, 291), [(872, 244), (760, 240)], 1.34),
  'gem': ('boss_tree', (1121, 60, 171, 221), [(1206, 170)], .74), 'moss': ('boss_tree', (1376, 67, 274, 181), [(1513, 160)], .8),
  'torso': ('boss_tree', (13, 324, 346, 271), [(153, 560), (180, 372), (275, 415), (62, 405), (152, 450)], 1.62), 'belly': ('boss_tree', (400, 372, 245, 184), [(519, 420), (519, 530)], 1.05), 'hip': ('boss_tree', (712, 357, 284, 224), [(850, 392), (850, 540), (925, 505), (775, 505)], 1.24),
  'uarm': ('boss_tree', (1102, 334, 165, 237), [(1208, 385), (1143, 530)], 1.14, dict(wx=1.12)), 'farm': ('boss_tree', (1412, 321, 183, 251), [(1532, 368), (1440, 530)], 1.16, dict(wx=1.1)), 'fist': ('boss_tree', (47, 643, 248, 223), [(262, 785), (140, 756)], .92), 'hand': ('boss_tree', (347, 621, 289, 255), [(603, 778), (490, 745)], .88),
  'thigh': ('boss_tree', (731, 602, 162, 307), [(855, 650), (824, 865)], .92, dict(wx=1.3)), 'calf': ('boss_tree', (1097, 602, 146, 307), [(1161, 650), (1163, 862)], .88, dict(wx=1.32)), 'foot': ('boss_tree', (1347, 675, 302, 212), [(1505, 712), (1350, 882)], .84)}),
 'bee': dict(fig=.9, mir=1, parts={'head': ('mob_bee', (10, 5, 400, 405), [(234, 325), (108, 274)], 0.5, dict(one=1)), 'head2': ('mob_bee', (440, 5, 400, 405), [(655, 325), (519, 285)], 0.5, dict(one=1)), 'head3': ('mob_bee', (865, 5, 385, 405), [(1083, 325), (958, 274)], 0.5, dict(one=1)), 'chest': ('mob_bee', (15, 440, 390, 350), [(197, 730), (222, 477), (342, 621), (68, 602)], 0.42, dict(one=1)), 'belly': ('mob_bee', (445, 435, 370, 375), [(490, 593), (630, 766)], 0.42, dict(one=1)), 'sting': ('mob_bee', (860, 485, 360, 280), [(904, 646), (1163, 748)], 0.42, dict(one=1)), 'wing': ('mob_bee', (20, 865, 390, 305), [(66, 1100), (388, 883)], 0.6, dict(one=1)), 'leg': ('mob_bee', (510, 830, 205, 415), [(673, 876), (584, 1220)], 0.3, dict(one=1))}),
}
def blue(p):  # 12-27 用户定：主角和剑光不要绿色。绿、青绿换成深蓝、电蓝，肤色、金边、皮革不动
    a = np.array(p); h = np.array(p.convert('RGB').convert('HSV')).astype(float); H = h[..., 0] * 360 / 255; w = np.clip((H - 56) / 16, 0, 1) * np.clip((200 - H) / 14, 0, 1) * np.clip((h[..., 1] - 34) / 40, 0, 1)
    n = h.copy(); n[..., 0] = (222 - np.clip((H - 70) / 100, 0, 1) * 16) * 255 / 360; n[..., 1] = h[..., 1] * .96; n[..., 2] = np.clip(h[..., 2] * 1.08, 0, 255)
    q = np.array(Image.fromarray(n.astype('uint8'), 'HSV').convert('RGB')).astype(float); a[..., :3] = (a[..., :3] * (1 - w[..., None]) + q * w[..., None]).astype('uint8'); return Image.fromarray(a)
BLUE = {'sword_head', 'sword_body', 'sword_limb', 'sword_blade', 'sword_key1', 'sword_key2', 'sword_turn', 'fx_slash', 'fx_hit', 'fx_skill', 'pad_btn'}
def load(n, d=None):
    for p in ((d,) if d else (A1, A2, A3)):
        if os.path.exists(p + n + '.png'): im = Image.open(p + n + '.png').convert('RGBA'); return blue(im) if n in BLUE else im
def crop(im, r, clip=None, m=7, one=0):  # 抠出这一件：框里中心落在里面的几块都留，隔壁伸过来的角不要
    x, y, w, h = r; x0, y0 = max(0, x - m), max(0, y - m); p = im.crop((x0, y0, min(im.width, x + w + m), min(im.height, y + h + m))); a = np.array(p); lab, n = nd.label(a[..., 3] > 10, np.ones((3, 3)))
    if n > 1:
        size = nd.sum(np.ones_like(lab), lab, range(1, n + 1)); top = int(np.argmax(size)) + 1; keep = [top]
        for i, (cy, cx) in enumerate(nd.center_of_mass(np.ones_like(lab), lab, range(1, n + 1)), 1):
            if not one and i != top and size[i - 1] < size[top - 1] * .5 and m + 4 < cx < p.width - m - 4 and m + 4 < cy < p.height - m - 4: keep.append(i)
        a[..., 3] = np.where(np.isin(lab, keep), a[..., 3], 0); p = Image.fromarray(a)
    if clip: c = p.copy(); p = Image.new('RGBA', p.size); y1, y2 = clip[0] - y0, clip[1] - y0; q = c.crop((0, max(0, y1), c.width, min(c.height, y2))); p.paste(q, (0, max(0, y1)))
    return p, x0, y0
def piece(im, r, pts, z, mir=0, rot=0, clip=None, one=0, wx=1):
    p, x0, y0 = crop(im, r, clip, 18 if one else 7, one); P = [(x - x0, y - y0) for x, y in pts]
    if rot:
        w, h = p.size; q = p.rotate(rot, Image.BICUBIC, expand=True); c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot)); P = [((x - w / 2) * c + (y - h / 2) * s + q.width / 2, -(x - w / 2) * s + (y - h / 2) * c + q.height / 2) for x, y in P]; p = q
    b = p.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); p = p.crop(b); P = [(x - b[0], y - b[1]) for x, y in P]
    if mir: p = p.transpose(Image.FLIP_LEFT_RIGHT); P = [(p.width - x, y) for x, y in P]
    p = p.resize((max(1, round(p.width * z * wx)), max(1, round(p.height * z))), Image.LANCZOS); return p, [round(v * z * (1 if i else wx), 1) for q in P for i, v in enumerate(q)]
def pack(got, name, W=1000, q=90):  # 一排排摆进一张大图
    x = y = h = 0; at = {}
    for n in sorted(got, key=lambda n: -got[n][0].height):
        p = got[n][0]
        if x + p.width > W: x = 0; y += h + 10; h = 0
        at[n] = (x, y); x += p.width + 10; h = max(h, p.height)
    S = Image.new('RGBA', (W, y + h)); [S.alpha_composite(got[n][0], at[n]) for n in got]; S.save(f'{OUT}{name}.webp', quality=q, method=6); print(name, S.size, os.path.getsize(f'{OUT}{name}.webp') // 1024, 'KB')
    return {n: [*at[n], *got[n][0].size, *got[n][1]] for n in got}
# 三个主角的身材（12-27，用户：没脖子、腿缩着）：照标准像，头小一点、腿长一截；脖子的转轴往下挪，头就抬起来露出脖子。{件: (宽几倍, 高几倍, 转轴往下挪几成)}
TALL = {**{f'head{i}': (.88, .88, .2) for i in ('', 2, 3, 4, 5, 6)}, 'thigh': (1.04, 1.26, 0), 'calf': (1.04, 1.26, 0), 'scarf': (.9, .78, -.32), 'tail': (.92, .92, 0)}
def tall(got):
    for n, (zx, zy, dn) in TALL.items():
        if n not in got: continue
        p, P = got[n]; p = p.resize((round(p.width * zx), round(p.height * zy)), Image.LANCZOS); P = [round(v * (zy if i % 2 else zx), 1) for i, v in enumerate(P)]; P[1] = round(P[1] + p.height * dn, 1); got[n] = (p, P)
    return got
# 剑客的腿（12-27，用户：腿太细，不协调）：上粗下细，顺着骨头往两边撑。{件: (关节上头宽几倍, 下头宽几倍)}
LEG = {'thigh': (1.46, 1.3), 'calf': (1.36, 1.16), 'foot': (1.12, 1.12)}
def thick(got):
    for n, (z0, z1) in LEG.items():
        p, P = got[n]; a = np.array(p).astype(float); a[..., :3] *= a[..., 3:] / 255; h, w = a.shape[:2]; m = int(w * .3) + 2; W = w + m * 2; X = np.arange(W) - m; out = np.zeros((h, W, 4))
        for y in range(h):
            u = min(1, max(0, (y - P[1]) / (P[3] - P[1]))); cx = P[0] + (P[2] - P[0]) * u if n != 'foot' else P[0]; z = z0 + (z1 - z0) * u; q = cx + (X - cx) / z
            for k in range(4): out[y, :, k] = np.interp(q, np.arange(w), a[y, :, k], left=0, right=0)
        out[..., :3] = np.where(out[..., 3:] > 0, out[..., :3] * 255 / np.maximum(out[..., 3:], 1), 0); got[n] = (Image.fromarray(np.clip(out, 0, 255).astype('uint8')), [round(v + (0 if i % 2 else m), 1) for i, v in enumerate(P)])
        if n == 'foot': got[n][1][2] = round(P[0] + (P[2] - P[0]) * z0 + m, 1)
    return got
def figs(only=None):
    o = {}
    for f, S in FIG.items():
        if only and f != only: continue
        got = {}
        for n, (sheet, r, pts, k, *more) in S['parts'].items(): got[n] = piece(load(sheet), r, pts, k * S['fig'], S['mir'], **(more[0] if more else {}))
        if f == 'sword': thick(tall(got))
        o[f] = pack(got, f, 1100 if f in ('sword', 'boss') else 760)
    return {'FIG': o}
# 关键姿势：框、站的地方（两脚中间的地面，跳起来的写身子底下）、放大多少（和零件人一样高）
KEY = {
}  # 剑客不用整张的（12-27）；大王的大动作在 ship-dunboss.py
def keys():
    o = {}
    for f, (mir, fig, l) in KEY.items(): o[f] = pack({str(i): piece(load(s), r, [pt], fig * k, mir, one=1) for i, (s, r, pt, k) in enumerate(l)}, f, 1500)
    if load('sword_turn', A2):
        im = load('sword_turn', A2); w = im.width; got = {}
        for i in (0, 1):
            c = im.crop((i * w // 2, 0, (i + 1) * w // 2, im.height)); b = c.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox(); got[str(i)] = piece(c, (b[0], b[1], b[2] - b[0], b[3] - b[1]), [((b[0] + b[2]) / 2, b[3] - 8)], 500 / (b[3] - b[1]))
        o['turn'] = pack(got, 'turn', 1100)
    return {'KEY': o}
# 特效：一行几格，每格按自己的分隔线切，摆成一样大的格子；[行的 y 范围, 竖线, 每格多宽(成品), 锚点 y（格子高的几成，地面的贴底）]
FX = [
 ('slash', 'fx_slash', (0, 570), (371, 778, 1170), 'c'), ('spin', 'fx_slash', (570, 1024), (360, 774, 1160), 'c'), ('hit', 'fx_hit', (0, 330), (295, 753, 1162), 'c'), ('boom', 'fx_hit', (330, 690), (276, 748, 1153), 'b'), ('dust', 'fx_hit', (690, 1024), (262, 758, 1188), 'b')]
FX2 = [('thrust', 'fx_skill', 0, 3, 'c'), ('smash', 'fx_skill', 1, 3, 'b'), ('wave', 'fx_skill', 2, 3, 'c'), ('quake', 'fx_boss', 0, 3, 'b'), ('root', 'fx_boss', 1, 3, 'b'), ('orb', 'fx_boss', 2, 3, 'c')]
def gaps(im, n, y0, y1):  # 找最空的竖线
    a = np.array(im.getchannel('A').crop((0, y0, im.width, y1))).astype(float).sum(0); w = im.width; out = []
    for i in range(1, n): c = int(w * i / n); r = int(w / n * .24); s = np.convolve(a, np.ones(9), 'same')[c - r:c + r]; m = np.flatnonzero(s <= s.min() + 1); out.append(c - r + int(m[np.argmin(abs(m - r))]))
    return out
def rowcut(im, rows):
    a = np.array(im.getchannel('A')).astype(float).sum(1); h = im.height; out = [0]
    for i in range(1, rows): c = h * i // rows; r = int(h / rows * .24); s = np.convolve(a, np.ones(9), 'same')[c - r:c + r]; m = np.flatnonzero(s <= s.min() + 1); out.append(c - r + int(m[np.argmin(abs(m - r))]))
    return out + [h]
def strip(name, im, y0, y1, xs, mode, H=230):
    cells = []
    for a, b in zip((0, *xs), (*xs, im.width)):
        c = im.crop((a, y0, b, y1)); bb = c.getchannel('A').point(lambda v: 255 if v > 14 else 0).getbbox() or (0, 0, 2, 2); cells.append(c.crop(bb))
    w = max(c.width for c in cells); h = max(c.height for c in cells); z = H / h; W, S = round(w * z), Image.new('RGBA', (round(w * z) * 4, H))
    for i, c in enumerate(cells): c = c.resize((max(1, round(c.width * z)), max(1, round(c.height * z))), Image.LANCZOS); S.alpha_composite(c, (i * W + (W - c.width) // 2, H - c.height if mode == 'b' else (H - c.height) // 2))
    S.save(f'{OUT}fx_{name}.webp', quality=86, method=6); print('fx', name, S.size, os.path.getsize(f'{OUT}fx_{name}.webp') // 1024, 'KB')
def fx():
    for n, s, (y0, y1), xs, m in FX: strip(n, load(s, A1), y0, y1, xs, m)
    for n, s, r, rows, m in FX2:
        im = load(s, A2)
        if im: ys = rowcut(im, rows); strip(n, im, ys[r], ys[r + 1], gaps(im, 4, ys[r], ys[r + 1]), m, 300)
    for n, m, h in (('burst', 'c', 330), ('pillar', 'b', 420), ('ice', 'b', 380), ('rage', 'b', 380)):
        im = load('fx_' + n, A3)
        if im and n == 'ice':  # 第二根冰的尖伸进第三格：按一块一块的中心分格，先挪开再切
            xs = [0, *gaps(im, 4, int(im.height * .8), im.height), im.width]; a = np.array(im); lab, k = nd.label(a[..., 3] > 14, np.ones((3, 3))); ob = nd.find_objects(lab); T = Image.new('RGBA', (im.width * 4, im.height))
            for q, sl in enumerate(ob, 1):
                c = np.bincount(np.flatnonzero((lab[sl] == q).any(0)), (lab[sl] == q).sum(0)[(lab[sl] == q).any(0)]); cx = sl[1].start + (c * np.arange(len(c))).sum() / c.sum(); j = max(i for i in range(4) if xs[i] <= cx or i == 0); p = a[sl].copy(); p[lab[sl] != q] = 0; T.alpha_composite(Image.fromarray(p), (sl[1].start + j * im.width, sl[0].start))
            strip(n, T, 0, im.height, [im.width, im.width * 2, im.width * 3], m, h); continue
        if im: strip(n, im, 0, im.height, gaps(im, 4, 0, im.height), m, h)
    im = load('fx_line', A3)
    if im:  # 四道剑光一行一道
        g = grid(im, 1, 4); h = max(p.height for p in g) + 8; W = max(p.width for p in g); S = Image.new('RGBA', (W, h * 4)); [S.alpha_composite(p, ((W - p.width) // 2, i * h + (h - p.height) // 2)) for i, p in enumerate(g)]; sv(S.resize((1200, round(h * 1200 / W) * 4), Image.LANCZOS), 'fx_line')
    im = load('fx_crack', A3)
    if im: g = grid(im, 1, 2); w = max(p.width for p in g); h = max(p.height for p in g); S = Image.new('RGBA', (w * 2, h)); [S.alpha_composite(p, (i * w + (w - p.width) // 2, (h - p.height) // 2)) for i, p in enumerate(g)]; sv(S.resize((1200, round(h * 600 / w)), Image.LANCZOS), 'fx_crack')
    im = load('fx_iceblock', A3)
    if im: g = grid(im, 2, 1); w = max(p.width for p in g); h = max(p.height for p in g); S = Image.new('RGBA', (w * 2, h)); [S.alpha_composite(p, (i * w + (w - p.width) // 2, h - p.height)) for i, p in enumerate(g)]; sv(S.resize((800, round(h * 400 / w)), Image.LANCZOS), 'fx_iceblock')
    im = load('fx_end', A3)
    if im: g = grid(im, 2, 2); w = max(p.width for p in g); h = max(p.height for p in g); S = Image.new('RGBA', (w * 4, h)); [S.alpha_composite(p, (i * w + (w - p.width) // 2, (h - p.height) // 2)) for i, p in enumerate(g)]; sv(S.resize((2800, round(h * 700 / w)), Image.LANCZOS), 'fx_end', 82)
def sv(im, name, q=86): im.save(f'{OUT}{name}.webp', quality=q, method=6); print(name, im.size, os.path.getsize(f'{OUT}{name}.webp') // 1024, 'KB')
def tidy(p):  # 隔壁伸过来的一小角不要
    a = np.array(p); lab, n = nd.label(a[..., 3] > 10, np.ones((3, 3)))
    if n < 2: return p
    size = nd.sum(np.ones_like(lab), lab, range(1, n + 1)); top = size.max(); edge = set(np.unique(np.concatenate([lab[:, 0], lab[:, -1], lab[0], lab[-1]])))
    bad = [i for i in range(1, n + 1) if i in edge and size[i - 1] < top * .2]; a[..., 3] = np.where(np.isin(lab, bad), 0, a[..., 3]); return Image.fromarray(a)
def grid(im, c, r):  # 几行几列的图，一件件抠出来
    out = []; ys = rowcut(im, r)
    for j in range(r):
        xs = [0, *gaps(im, c, ys[j], ys[j + 1]), im.width]
        for i in range(c): q = im.crop((xs[i], ys[j], xs[i + 1], ys[j + 1])); q = tidy(q); out.append(q.crop(q.getchannel('A').point(lambda v: 255 if v > 14 else 0).getbbox()))
    return out
def fitin(p, s): z = s / max(p.size); q = p.resize((round(p.width * z), round(p.height * z)), Image.LANCZOS); S = Image.new('RGBA', (s, s)); S.alpha_composite(q, ((s - q.width) // 2, (s - q.height) // 2)); return S
def calm(im, b, s): return IE.Brightness(IE.Color(im).enhance(s)).enhance(b)  # 背景退后一点，人才跳得出来
def red():
    """双刀（12-27，照血气那种深红）：刀光、横扫、身上的气都从现成的换色，不另外出图"""
    for a0, b0 in (('fx_slash', 'fx_rslash'), ('fx_spin', 'fx_rspin'), ('fx_rage', 'fx_raura')):
        a = np.array(Image.open(f'{OUT}{a0}.webp').convert('RGBA')).astype(float); r, g, b = (a[..., i].copy() for i in range(3))
        v = np.clip((r * .3 + g * .5 + b * .2) / 255, 0, 1)
        for k, q in enumerate(([36, 112, 196, 246, 255], [0, 2, 10, 44, 190], [12, 20, 38, 66, 190])): a[..., k] = np.interp(v, [0, .28, .52, .78, 1], q)
        sv(Image.fromarray(a.astype('uint8')), b0)

def orange():
    """大王转圈的刀光（12-27）：和怪的刀光 fx_slash2 一样的橙红，别和剑客的蓝光混"""
    a = np.array(Image.open(f'{OUT}fx_spin.webp').convert('RGBA')).astype(float); r, g, b = (a[..., i].copy() for i in range(3)); a[..., 0] = np.maximum(r, b); a[..., 1] = r * .75 + g * .15; a[..., 2] = r * .9; sv(Image.fromarray(a.astype('uint8')), 'fx_spin2')

def plain():
    """普攻用的（12-27，用户定：刚开始就是普通的黄铜子弹，开了技能才有特效）：黄铜子弹、小光球、淡白的刀风。每张只有一格"""
    from PIL import ImageDraw as ID, ImageFilter as IF
    K = 4; W, H0 = 150 * K, 40 * K; cy = H0 // 2
    def tail(x0, x1, half, col, top):  # 后面拖的一小道，越远越淡
        a = np.zeros((H0, W, 4), 'uint8'); X = np.arange(W); u = np.clip((X - x0) / (x1 - x0), 0, 1) * (X <= x1); y = np.abs(np.arange(H0) - cy)[:, None]; a[..., :3] = col; a[..., 3] = np.clip(1 - y / np.maximum(half * u, .01), 0, 1) * u ** 1.6 * top; return Image.fromarray(a)
    S = tail(6 * K, 104 * K, 5 * K, (255, 236, 190), 120)
    x0, x1, r = 92 * K, 144 * K, 9 * K; nose = [(x1 - 22 * K + i * K * 22 / 20, r * (1 - (i / 20) ** 2.2)) for i in range(21)]
    pts = lambda g: [(x0 - g, cy - r - g)] + [(x + g * (i / 20), cy - h - g * .9) for i, (x, h) in enumerate(nose)] + [(x + g * (i / 20), cy + h + g * .9) for i, (x, h) in reversed(list(enumerate(nose)))] + [(x0 - g, cy + r + g)]
    ID.Draw(S).polygon(pts(1.7 * K), fill=(74, 40, 12, 255)); m = Image.new('L', S.size, 0); ID.Draw(m).polygon(pts(0), fill=255)
    v = np.clip((np.arange(H0) - (cy - r)) / (2 * r), 0, 1); a = np.zeros((H0, W, 4), 'uint8'); a[..., 3] = 255
    for k, (case, tip) in enumerate((([176, 255, 232, 188, 118], [150, 246, 206, 150, 92]), ([120, 240, 178, 126, 70], [78, 190, 122, 78, 42]), ([40, 176, 74, 40, 20], [40, 150, 70, 38, 20]))):
        a[:, :, k] = np.interp(v, [0, .26, .5, .78, 1], case)[:, None]; a[:, x1 - 24 * K:, k] = np.interp(v, [0, .26, .5, .78, 1], tip)[:, None]
    S.paste(Image.fromarray(a), (0, 0), m); d = ID.Draw(S); d.line([(x1 - 24 * K, cy - r), (x1 - 24 * K, cy + r)], fill=(96, 54, 18, 255), width=int(1.4 * K)); d.line([(x0 + 6 * K, cy - r), (x0 + 6 * K, cy + r)], fill=(120, 74, 24, 255), width=int(1.4 * K))
    sv(S.resize((W // 2, H0 // 2), Image.LANCZOS), 'fx_brass', 92)
    S = tail(20 * K, 122 * K, 11 * K, (206, 190, 246), 170); X, Y = np.meshgrid(np.arange(W), np.arange(H0)); q = np.hypot(X - 124 * K, Y - cy) / (14 * K); a = np.zeros((H0, W, 4), 'uint8')
    for k, c in enumerate(([255, 246, 206, 150, 110], [255, 240, 186, 116, 78], [255, 255, 246, 214, 176])): a[..., k] = np.interp(q, [0, .35, .65, .9, 1], c)
    a[..., 3] = np.clip((1 - q) * 9, 0, 1) * 255; S.alpha_composite(Image.fromarray(a)); sv(S.resize((W // 2, H0 // 2), Image.LANCZOS), 'fx_mote', 92)
    for a0, b0 in (('fx_slash', 'fx_swish'), ('fx_spin', 'fx_swirl'), ('fx_thrust', 'fx_poke')):  # 只要最细的那一格，蓝的洗成淡白
        im = Image.open(f'{OUT}{a0}.webp').convert('RGBA'); a = np.array(im.crop((0, 0, im.width // 4, im.height))).astype(float); v = np.clip((a[..., 0] * .3 + a[..., 1] * .5 + a[..., 2] * .2) / 255, 0, 1)
        for k, q in enumerate(([150, 206, 255], [164, 216, 255], [182, 228, 255])): a[..., k] = np.interp(v, [0, .5, 1], q)
        a[..., 3] *= np.interp(v, [0, .3, .8], [.25, .6, .95]); sv(Image.fromarray(a.astype('uint8')), b0)

def scene():
    o = {}
    a = np.array(Image.open(f'{OUT}fx_slash.webp').convert('RGBA')).astype(float); r, g = a[..., 0].copy(), a[..., 1].copy(); b = a[..., 2].copy(); a[..., 0] = np.maximum(r, b); a[..., 1] = r * .75 + g * .15; a[..., 2] = r * .9; sv(Image.fromarray(a.astype('uint8')), 'fx_slash2'); v = np.clip((r * .3 + g * .5 + b * .2) / 255, 0, 1); [a.__setitem__((..., k), np.interp(v, [0, .3, .5, .72, 1], q)) for k, q in enumerate(([52, 120, 226, 255, 255], [8, 24, 120, 214, 252], [96, 190, 90, 70, 225]))]; sv(Image.fromarray(a.astype('uint8')), 'fx_slash3')  # 怪的刀光是橙红的，和自己的分开
    red(); orange(); plain()
    im = load('ult_full', A3)
    if im: im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 14 else 0).getbbox()); sv(im.resize((1300, round(im.height * 1300 / im.width)), Image.LANCZOS), 'ult_full', 86)
    for n, w in (('bg_far', 1400), ('bg_cave_far', 1400), ('bg_boss', 1680), ('boss_card', 1280), ('poster', 1280)):
        im = load('poster2', A3) if n == 'poster' and load('poster2', A3) else load(n, A2)
        if im: im = im.convert('RGB'); im = calm(im, .88, .8) if n == 'bg_boss' else im; sv(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), n, 84)
    for n, w in (('bg_mid', 1600), ('bg_cave_mid', 1600), ('bg_road', 1500), ('bg_cave_road', 1500)):
        im = load(n, A2)
        if im: b = im.getchannel('A').point(lambda v: 255 if v > 14 else 0).getbbox(); im = im.crop((0, b[1], im.width, b[3])); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); im = calm(im, *((.93, .82) if 'mid' in n else (.95, .84))); sv(im, n); o[n] = im.size
    q, _, _ = crop(load('sword_head', A1), (1024, 526, 436, 467)); fc = fitin(q, 260); sv(fc, 'face', 88)
    im = load('pad_btn', A2)
    if im:
        l = grid(im, 4, 2) + grid(load('btn3', A3), 3, 1) + (grid(load('btn4', A3), 4, 1) if load('btn4', A3) else []); l.append(load('btn5', A3) or l[2].transpose(Image.FLIP_LEFT_RIGHT)); S = Image.new('RGBA', (len(l) * 168, 168)); [S.alpha_composite(fitin(p, 164), (i * 168 + 2, 2)) for i, p in enumerate(l)]; sv(S, 'btn', 90)  # 8 崩山 9 突进 10 大招 11 剑舞 12 冰刃 13 邪光 14 双刀 15 后跳（没到图先用闪避的翻过来）
    im = load('loot', A2)
    if im: S = Image.new('RGBA', (12 * 148, 148)); [S.alpha_composite(fitin(p, 140), (i * 148 + 4, 4)) for i, p in enumerate(grid(im, 4, 3))]; sv(S, 'loot', 90)
    im = load('bg_front', A2)
    if im: o['front'] = pack({str(i): (p.resize((round(p.width * .5), round(p.height * .5)), Image.LANCZOS), []) for i, p in enumerate(grid(im, 3, 2))}, 'front', 1000)
    im = load('props', A2)
    if im: o['props'] = pack({str(i): (p.resize((round(p.width * .46), round(p.height * .46)), Image.LANCZOS), []) for i, p in enumerate(grid(im, 4, 2))}, 'props', 900)
    im = load('gate', A2)
    if im: o['gate'] = pack({str(i): (p.resize((round(p.width * .62), round(p.height * .62)), Image.LANCZOS), []) for i, p in enumerate(grid(im, 2, 1))}, 'gate', 900)
    im = load('fx_drop', A2)
    if im: g = grid(im, 4, 1); S = Image.new('RGBA', (4 * 240, 380)); [S.alpha_composite((q := p.resize((round(p.width * 380 / p.height), 380), Image.LANCZOS)).crop((max(0, (q.width - 240) // 2), 0, max(0, (q.width - 240) // 2) + min(240, q.width), 380)), (i * 240 + max(0, (240 - q.width) // 2), 0)) for i, p in enumerate(g)]; sv(S, 'fx_drop')
    return {'SC': o}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); f = R + 'public/js/dun/parts.js'; old = json.loads(open(f, encoding='utf8').read().split('ART = ')[1].rstrip().rstrip(';')) if os.path.exists(f) else {}
    todo = sys.argv[1:] or ['fig', 'key', 'fx', 'scene']
    for n in todo: r = {'fig': figs, 'sword': lambda: figs('sword'), 'key': keys, 'fx': fx, 'scene': scene, 'red': red, 'orange': orange, 'plain': plain}[n]() or {}; r = {**r, 'FIG': {**old.get('FIG', {}), **r['FIG']}} if 'FIG' in r else r; old.update(r)  # 别的脚本切的人和怪留着
    for n in ('fx_slash', 'fx_slash3', 'fx_draw', 'fx_end', 'fx_fall', 'fx_pillar', 'fx_wave'):  # 12-27 剑客特效重做后不用了；重切别的时带出来的也删掉
        if os.path.exists(f'{OUT}{n}.webp'): os.remove(f'{OUT}{n}.webp')
    if not set(todo) <= {'red', 'orange', 'plain'}: open(f, 'w', encoding='utf8').write('// 自动生成（scripts/ship-dun.py、ship-dunall.py、ship-duncls.py），别手改。每件：在大图里的 x y 宽 高，再接着是关节点（一对一对，离这件左上角多远）\nexport const ART = {' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v, separators=(',', ':')) for k, v in old.items()) + '};\n')
