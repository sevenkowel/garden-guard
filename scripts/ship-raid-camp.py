#!/usr/bin/env python3
"""花园行动新图（12-27）：python3 -W ignore scripts/ship-raid-camp.py [大图名…]，从 art-inbox/2026-12-27-raid/ 切到 public/sprites/raid/（约 10 秒）
一张大图里几列几行、每格叫什么写在 SHEET；枪的扳机圈、提把里的白底要挖掉（hole），头像、建筑不挖。加了新枪再跑 raid-op-guns.py、raid-walk.py --write"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{R}/art-inbox/2026-12-27-raid'; OUT = f'{R}/public/sprites/raid'
SHEET = {  # 名字: (列, 行, 每格的名字, 最长边, 挖不挖围起来的白底)
    'guns1': (2, 3, ['gun_ak47', 'gun_m4a1', 'gun_qbz95', 'gun_mp5', 'gun_uzi', 'gun_tommy'], 512, 1),
    'guns2': (2, 3, ['', 'gun_aa12', 'gun_98k', 'gun_awm', '', 'gun_m249'], 512, 1),
    'guns3': (3, 2, ['gun_gatling', 'gun_deagle', 'gun_rpg7', 'ex_c4', 'ex_clay', 'ex_tnt'], 512, 1),
    'guns4': (1, 2, ['gun_m870', 'gun_barrett'], 512, 1),
    'build1': (3, 2, ['bd_gun', 'bd_cannon', 'bd_ice', 'bd_volt', 'bd_fence', 'bd_bag'], 256, 0),
    'build2': (3, 3, ['bd_spike', 'bd_mud', 'bd_spring', 'bd_barrel', 'camp_tree', 'camp_bench', 'mt_wood', 'mt_iron', 'mt_powder'], 256, 0),
    'face': (2, 2, ['face_cap', 'face_eng', 'face_radio', 'face_knight'], 300, 0),
}
SMALL = {'mt_wood': 96, 'mt_iron': 96, 'mt_powder': 96, 'ex_c4': 160, 'ex_clay': 160, 'ex_tnt': 160}
def cut(im, hole):
    a = np.asarray(im.convert('RGB')).astype(np.float32); low = a.min(2); white = low > 236; lab, n = nd.label(white); edge = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1]); edge.discard(0)
    bg = np.isin(lab, list(edge))
    if hole:
        size = nd.sum(white, lab, range(1, n + 1)); bg |= np.isin(lab, [i + 1 for i, s in enumerate(size) if s > 60])
    big, m = nd.label(~bg); s = nd.sum(~bg, big, range(1, m + 1)); keep = np.isin(big, [i + 1 for i, v in enumerate(s) if v > max(s) * 0.002]); bg |= ~keep
    d = nd.distance_transform_edt(~bg); al = np.clip(d / 1.6, 0, 1); al[bg] = 0
    e = (al > 0) & (al < 1); al[e] = np.minimum(1, np.maximum(al[e], (255 - low[e]) / 150)); rgb = a.copy(); q = al[..., None]; rgb = np.where(q > 0, np.clip((a - 255 * (1 - q)) / np.maximum(q, 0.05), 0, 255), 0)
    return Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA')
for name in sys.argv[1:] or SHEET:
    f = f'{SRC}/{name}.png'
    if not os.path.exists(f): print('还没到：', name); continue
    c, r, names, big, hole = SHEET[name]; full = cut(Image.open(f), hole); w, h = full.size; A = np.asarray(full); lab, n = nd.label(A[..., 3] > 0); mid = nd.center_of_mass(A[..., 3] > 0, lab, range(1, n + 1)); cell = np.array([-1] + [int(y * r // h) * c + int(x * c // w) for y, x in mid]) # 一块一块按中心落在哪格来分，几行高矮不一样也不会切到隔壁
    for i, k in enumerate(names):
        if not k: continue
        m = cell[lab] == i; o = A.copy(); o[~m] = 0; o = Image.fromarray(o, 'RGBA'); o = o.crop(o.getbbox()); t = SMALL.get(k, big); s = min(1.0, t / max(o.size)) if not k.startswith('gun_') else 512 / o.width
        o = o.resize((round(o.width * s), round(o.height * s)), Image.LANCZOS); o.save(f'{OUT}/{k}.webp', quality=88, method=6); print(k, o.size, os.path.getsize(f'{OUT}/{k}.webp') // 1024, 'KB')
