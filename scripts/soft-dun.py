#!/usr/bin/env python3
"""雾海传说战斗背景调淡（12-30 主人从三种里选的「甲」：只把颜色调淡，不加亮边、不压暗、构图不变；以前背景和人一样艳，把人和技能压住了）。
python3 scripts/soft-dun.py [名字开头…]   约 5 秒：从 dun/<图>.webp 出一张 dun/soft_<图>.webp，原图不动（线上旧版本还在用）
45 张调色、5 条路面重画（PAINT）：路面上的光斑、水纹、岩浆亮缝是画死在图里的，调色只会变成方块印子，Codex 照原图重画了一份干净的，原稿在 art-inbox/2026-12-30-softbg/new_<图>.png；电脑上没有原稿时这 5 张跳过，不动仓库里的成品。
**金色别直接降鲜艳，会发绿变土黄**：在 OKLab 里调，黄色都往同一个暖金色收（tone 的 y）。每个地方收多少写在 RULE；人、怪、技能、城镇、觉醒试炼的湖面不调。
换了背景原图要重跑；线上已经有同名的 soft_ 图时，要换个名字开头（view.js 的 SP 一起改）。背景的鲜艳程度要比人和怪低一截（做的时候 15 处平均从 20 降到 12，人和怪是 28）"""
import glob, os, re, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageFilter
np.seterr(all='ignore')
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'; D = ROOT + 'public/sprites/dun/'; NEW = ROOT + 'art-inbox/2026-12-30-softbg/'
# 地方：(颜色留多少, 明暗差留多少)。没写的按 BASE；原来就淡的（云梯、钟楼、码头、冰坡）少收，最艳的（鲸腹洞窟、金色地纹的大王场地）多收
BASE = (0.66, 0.84); RULE = {'s1': (0.8, 0.9), 's2': (0.72, 0.86), 'w1': (0.76, 0.88), 'i1': (0.74, 0.88), 'w2': (0.6, 0.84), 'z2': (0.64, 0.86), 'bg_boss': (0.6, 0.8), 's_boss': (0.5, 0.76), 'w_boss': (0.55, 0.8), 'i_boss': (0.5, 0.8), 'z_boss': (0.5, 0.78)}
GREEN = ('bg', 'front', 'gate', 'props', 'w1', 'z1')  # 草和叶子多的地方，黄绿色原样，不往金色收
PAINT = {'bg_road': 1, 'bg_cave_road': 0.95, 's1_road': 0.8, 'w2_road': 0.8, 'i2_road': 0.85}  # 重画的路面：颜色再留多少，和旁边调色的中景配成一套
SEAM = {'bg_road': 26, 'bg_cave_road': 26, 's1_road': 26, 'w2_road': 26, 'i2_road': 26}  # 从实心那一行往下多少像素开始换成重画的地面
FRONT = {'s': 0.94, 'i': 0.94, 'w': 0.8}  # 近处的东西压暗多少：叶子、墓碑按 0.68；云和雪压暗了会像乌云、脏雪，只压一点点
R = '[swiz]'; KIND = [(f'({R}_)?front', 'front'), (f'props|gate|{R}_(props|door)', 'prop'), (f'bg_boss|{R}_boss', 'boss'), (f'(bg|bg_cave|{R}[12])_(far|mid|road)', 'bg')]  # 和 view.js 的 SOFT 是同一份名单
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]]); M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
def lab(f): c = f / 255; return np.cbrt(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) @ M1.T) @ M2.T
def rgb(o): v = np.clip(((o @ np.linalg.inv(M2).T) ** 3) @ np.linalg.inv(M1).T, 0, 1); return 255 * np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055)
def tone(a, sat, con, bright=1, cap=0.075, knee=0.72, gold=1):
    """颜色收一收（太艳的再多收一点），明暗差收一收，高光压下来"""
    m = a[..., 3] > 128; o = lab(a[..., :3]); L = o[..., 0]; C = np.hypot(o[..., 1], o[..., 2]); h = np.degrees(np.arctan2(o[..., 2], o[..., 1]))
    y = np.clip((h - 48) / 14, 0, 1) * np.clip((124 - h) / 22, 0, 1) * np.clip(C / 0.04, 0, 1); h = np.radians(h + (76 - h) * 0.72 * y * y * (3 - 2 * y) * gold); L = np.where(L > knee, knee + (L - knee) * 0.45, L); mu = L[m].mean(); L = (L - mu) * con + mu
    C = C * sat; C = np.where(C > cap, cap + (C - cap) * 0.35, C); b = a.copy(); b[..., :3] = np.clip(rgb(np.dstack([L, C * np.cos(h), C * np.sin(h)])) * bright, 0, 255); return b
def paint(p, n):
    """地面用重画的，顶边那排草、栏杆还是原图调色的（边缘干净，和别处一套）；在草根底下接上"""
    src = Image.open(p).convert('RGBA'); a = np.asarray(src).astype(float); q = np.asarray(Image.open(f'{NEW}new_{n}.png').convert('RGB').resize(src.size, Image.LANCZOS)).astype(float); b = a.copy(); b[..., :3] = q
    top = tone(a, *RULE.get(n.split('_')[0], BASE), gold=n.split('_')[0] not in GREEN or 0.15); low = tone(b, PAINT[n], 1, cap=0.1, knee=1, gold=0); al = a[..., 3] / 255; g = int(np.argmax((al > 0.6).mean(1) > 0.985)); w = np.clip((np.arange(len(a)) - g - SEAM[n]) / 10, 0, 1)[:, None, None]
    low[..., 3] = 255; o = top.copy(); o[..., :3] = top[..., :3] * (1 - w) + low[..., :3] * w; return o
def trim(a):
    """林间近处的藤蔓、树枝，原图右边被裁成一条直边（走动时看得见）：收成圆头，补上描边"""
    Y, X = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(float)
    for x0, x1, y0, y1, edge in ((196, 227, 0, 46, np.where(Y < 17, 223 - ((Y - 8) / 9) ** 2 * 6, 224 - np.abs(Y - 27) * 0.75)), (915, 932, 44, 66, 930 - np.abs(Y - 58) * 0.6)):
        q = (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1); d = edge - X; k = np.where(q, np.clip(d + 0.5, 0, 1), 1); a[..., 3] *= k; ink = np.where(q, np.clip(2.6 - d, 0, 1), 0)[..., None]; a[..., :3] = a[..., :3] * (1 - ink) + np.array([14, 16, 14]) * ink
    return a
def kind(n): return next((k for r, k in KIND if re.fullmatch(r, n)), '')
def one(p):
    n = os.path.basename(p)[:-5]; k = kind(n); o = D + f'soft_{n}.webp'; s, con = RULE.get(n if k == 'boss' else n.split('_')[0], BASE)
    if n in PAINT:
        if not os.path.exists(f'{NEW}new_{n}.png'): print('没有重画的原稿，跳过', n); return os.path.getsize(p), os.path.getsize(o)
        a = paint(p, n)
    else:
        a = np.asarray(Image.open(p).convert('RGBA')).astype(float); a = tone(a, 0.6, 0.8, FRONT.get(n[0], 0.68), gold=0.15) if k == 'front' else tone(a, 0.78, 0.92, cap=0.12, knee=0.85, gold=n not in GREEN or 0.15) if k == 'prop' else tone(a, s, con, cap=0.055 if k == 'boss' else 0.075, gold=n.split('_')[0] not in GREEN or 0.15)
    if n == 'front': a = trim(a)
    Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(o, quality=86, method=4); return os.path.getsize(p), os.path.getsize(o)
if __name__ == '__main__':
    l = [p for p in sorted(glob.glob(D + '*.webp')) if kind(os.path.basename(p)[:-5]) and (not sys.argv[1:] or os.path.basename(p).startswith(tuple(sys.argv[1:])))]
    with Pool(4) as q: r = q.map(one, l)
    print(f'✓ {len(l)} 张：原来 {sum(x for x, _ in r) // 1024}KB → 现在 {sum(x for _, x in r) // 1024}KB')
