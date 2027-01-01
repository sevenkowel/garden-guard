#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海传说的技能图标统一颜色：主动金色、被动绿色（12-31 主人定）。  python3 scripts/skill-icons.py [看]  约 5 秒
哪张图放哪几格写在 public/js/dun/skic.js 的 SK_ART（只有这一份表）：sk_pas2 开头的是被动（绿，一个职业一张），别的都是主动（金）。只出某几张：后面写表名（sk_pas2_s …），别的图不动。
每一格先找 scripts/skill-art/<表>_<格>.webp（重画的，黑底白图，只看明暗）；没有就拿老图标那一格，去掉原来的颜色再上色。
以后换新图（被动整套重做也一样）：
  1. 画一张方的、黑底白图、没有框没有字的图，主体占七八成，粗线条，缩到 40 像素还认得出；
  2. 存成 scripts/skill-art/<表>_<格>.webp（512 见方就够），是新名字就在 SK_ART 那一行末尾加上；
  3. 跑这个脚本，再看 /tmp/skill-icons.png（加「看」才出：真实大小、放大、黑白、红绿色弱各一排）。
颜色只改 GOLD、GREEN 两行。绿的要一直比金的暗一档：黑白看、红绿看不清的孩子才分得出，脚本会量，差得不够就报错。
发出去过的图，改了要换名字（同名的手机不会重下）。"""
import json, os, re, sys
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = ROOT + '/public/sprites/dun/'; NEW = ROOT + '/scripts/skill-art/'; Z = 168; L3 = Image.LANCZOS
GOLD = [(0, (22, 10, 4)), (.2, (92, 42, 8)), (.48, (236, 140, 22)), (.74, (255, 212, 78)), (1, (255, 252, 228))]
GREEN = [(0, (3, 34, 21)), (.22, (5, 54, 32)), (.5, (14, 104, 56)), (.76, (44, 160, 88)), (1, (150, 226, 160))]
yy, xx = np.mgrid[:Z, :Z]; R = np.hypot(xx - 83.5, yy - 83.5)
def cell(n, k): i = Image.open(D + n + '.webp').convert('RGBA'); s = i.height if i.width >= i.height else i.width; return np.asarray(i.crop((k * s, 0, k * s + s, s)).resize((Z, Z), L3)).astype(float)
def lum(a): return (a[..., 0] * .3 + a[..., 1] * .5 + a[..., 2] * .2) / 255  # 蓝色照人眼算太暗，抬一点
def ramp(v, g): return np.stack([np.interp(v, [q[0] for q in g], [q[1][c] for q in g]) for c in range(3)], -1)
def fit(f, rad):
    """重画的：按主体的外接圆放到正中，最远的角离中心 rad 像素（圈里能画到 63）"""
    i = Image.open(f).convert('L'); a = np.asarray(i).astype(float); ys, xs = np.where(a > 95); cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    for _ in range(300): d = np.hypot(xs - cx, ys - cy); j = d.argmax(); cx += (xs[j] - cx) * .02; cy += (ys[j] - cy) * .02
    s = np.percentile(np.hypot(xs - cx, ys - cy), 99.8) * Z / rad; w, h = i.size; p = Image.new('L', (w * 3, h * 3), 0); p.paste(i, (w, h)); cx += w; cy += h
    return np.asarray(p.crop([round(v) for v in (cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2)]).resize((Z, Z), L3)).astype(float) / 255
WIDE = {'ic_skill_4': 73, 'ic_skill_12': 71, 'wu_icon_0': 66, 'gun_icon3_1': 73}  # 细长的：角上空，可以放大一点；喷冰枪的喷嘴伸到圈后面去
def make(name, pas):
    n, k = (re.match(r'(.+)_(\d+)$', name) or re.match(r'(.+)_(\w+)$', name)).groups(); f = NEW + name + '.webp'; new = os.path.exists(f)
    if new: v = np.clip(fit(f, WIDE.get(name, 64 if pas else 63)) * 1.04, 0, 1)
    else: v = lum(cell(n, int(k))); a, b = np.percentile(v[R < 64], [6, 98.5]); v = np.clip((v - a) / max(b - a, .05), 0, 1)
    if pas:  # 图往上让，底下留给「被动」两个字
        if not new: v = v * np.clip((57.5 - R) / 7, 0, 1)  # 老图原来那圈的印子去干净
        w = round(Z * (.69 if new else .73)); t = Image.new('L', (Z, Z), 0); t.paste(Image.fromarray((np.where(R < 66, v, 0) * 255).astype(np.uint8)).resize((w, w), L3), ((Z - w) // 2, (Z - w) // 2 - 20)); v = (np.asarray(t) / 255.) * np.clip((65 - R) / 5, 0, 1)
        v = v ** .8
    g = GREEN if pas else GOLD; body = ramp(v, g); rg = cell('ic_skill', 7); rg[..., 3] *= np.clip((R - 63) / 2.5, 0, 1)  # 公用的圈
    if pas: rg[..., :3] = ramp(np.clip((np.clip(lum(rg) * 1.15, 0, 1) - .12) * 1.1, 0, 1), g) * .9
    al = rg[..., 3:] / 255; return np.dstack([np.clip(body * (1 - al) + rg[..., :3] * al, 0, 255), np.where(R < 66, 255, rg[..., 3])]).astype(np.uint8)
def light(a): a = a[..., :3] / 255.; a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); y = a @ [.2126, .7152, .0722]; return np.where(y > .008856, 116 * np.cbrt(y) - 16, 903.3 * y)
js = open(ROOT + '/public/js/dun/skic.js', encoding='utf-8').read(); TAB = {k: re.findall(r"'([^']+)'", l) for k, l in re.findall(r'^  (sk_\w+): \[(.*?)\],$', js, re.M)}
ONLY = [a for a in sys.argv[1:] if a.startswith('sk_')]; ALL = {}; B = {0: [], 1: []}
for sh, l in TAB.items():
    pas = sh.startswith('sk_pas2'); o = Image.new('RGBA', (Z * len(l), Z))
    for i, q in enumerate(l):
        if q.endswith('='): n, k = re.match(r'(.+)_(\d+)=$', q).groups(); a = cell(n, int(k)).astype(np.uint8)
        else: a = make(q, pas); v = light(a)[R < 62]; B[pas].append((np.percentile(v, 90), v.mean(), q)); ALL[q] = (a, pas)
        o.paste(Image.fromarray(a), (i * Z, 0))
    if ONLY and sh not in ONLY: continue
    o.save(D + sh + '.webp', quality=90, method=6); print(sh, len(l), '格', os.path.getsize(D + sh + '.webp') // 1024, 'KB')
au, gr = [sorted(x[0] for x in B[i]) for i in (0, 1)]; print(f'最亮的一成有多亮（0～100）：金 {au[0]:.0f}～{au[-1]:.0f}，中间 {np.median(au):.0f}；绿 {gr[0]:.0f}～{gr[-1]:.0f}，中间 {np.median(gr):.0f}')
if '看' in sys.argv:
    M = {'原样': np.eye(3), '红弱': [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]], '绿弱': [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]], '黑白': [[.2126, .7152, .0722]] * 3}
    N = len(ALL); c = 20; rows = -(-N // c); W = c * 92; s = Image.new('RGB', (W, rows * 4 * 60 + rows * 96), (22, 25, 34)); y = 0
    for r in range(rows):
        part = list(ALL.values())[r * c:r * c + c]
        for i, (a, _) in enumerate(part): t = Image.fromarray(a).resize((88, 88), L3); s.paste(t, (i * 92 + 2, y + 4), t)
        y += 96
        for m in M.values():
            for i, (a, _) in enumerate(part):
                x = a[..., :3] / 255.; x = np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4) @ np.array(m).T; x = np.clip(x, 0, 1); x = np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055); t = Image.fromarray(np.dstack([x * 255, a[..., 3]]).astype(np.uint8)).resize((54, 54), L3); s.paste(t, (i * 92 + 19, y + 3), t)
            y += 60
    s.save('/tmp/skill-icons.png'); print('/tmp/skill-icons.png')
if np.median(au) - np.median(gr) < 18: sys.exit(f'✗ 金和绿的明暗差得不够：金最暗的是 {min(B[0])[2]}，绿最亮的是 {max(B[1])[2]}')
print('✓')
