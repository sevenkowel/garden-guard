#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""小游戏限定植物的图接进游戏（任务单 40、51，原图在 art-inbox/2026-12-26-gameplants/）
用法: python3 scripts/ship-gameplants.py [名字…]（不写就切全部） [--src 原图文件夹] [--out 输出文件夹] [--sheet 预览图.jpg]
  gp_<x>.png         → sprites/plants/gp_<x>.webp（平时）、gp_<x>_b.webp（出招）
  awaken_gp_<x>.png  → sprites/awaken/gp_<x>_a.webp、gp_<x>_b.webp
  ult_gp_<x>.png     → sprites/awaken/ult_gp_<x>.webp
  别的植物也能切：点名写出来就行，原图放同一个文件夹、按代号起名（pomegranate.png → plants/pomegranate.webp、_b.webp）
切完会列出 art.js 里 GP_IMG、GP_AWK 要写哪些名字。被误挖的白、没挖掉的空隙：写进下面的 KEEP / DIG（原图上的坐标）。"""
import sys, os, glob, importlib.util
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load(n):
    sp = importlib.util.spec_from_file_location(n.replace('-', '_'), f'{ROOT}/scripts/{n}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
KEEP = {  # 眼白、牙、高光、白头巾、雪：看着像空隙，其实是画的
    'awaken_gp_all': [(1270, 122), (302, 158), (1198, 250), (1502, 294)], 'awaken_gp_bubble2': [(425, 533), (272, 535)],
    'awaken_gp_match2': [(400, 263), (1290, 267), (1150, 273), (1230, 465)], 'awaken_gp_pac2': [(1170, 102)], 'awaken_gp_plane2': [(1274, 387)], 'awaken_gp_snow2': [(1318, 86), (106, 462)],
    'gp_brick2': [(482, 202), (792, 265), (1550, 388), (1179, 488), (362, 508)], 'gp_bubble2': [(442, 514), (290, 519)],
    'gp_go': [(284, 328), (1101, 360), (231, 454), (393, 460), (1073, 502), (46, 590), (762, 684)], 'gp_jungle': [(1082, 400), (222, 406), (1293, 430), (432, 437)],
    'gp_link': [(325, 204), (1270, 202), (1156, 263), (1070, 350), (387, 410), (1318, 417)], 'gp_mush': [(840, 663)], 'gp_pac': [(216, 357)], 'gp_pac2': [(264, 214)],
    'gp_plane2': [(1144, 308), (279, 398), (1074, 408), (1262, 431)], 'gp_run': [(1142, 393), (230, 414), (883, 417)], 'gp_run2': [(1171, 484)], 'gp_sudoku': [(1104, 388), (1366, 420)],
}
DIG = {  # 太小、自动认不出的空隙：点名挖
    'awaken_gp_bomb2': [(68, 558)], 'awaken_gp_bubble2': [(186, 565)], 'gp_all': [(903, 322), (1027, 403)], 'gp_bomb': [(246, 274)], 'gp_bomb2': [(167, 688)], 'gp_brick2': [(546, 502)],
    'gp_bubble2': [(309, 327)], 'gp_go': [(134, 486)], 'gp_gold': [(992, 545), (209, 665)], 'gp_jungle': [(620, 709)], 'gp_link': [(459, 209), (1413, 220)], 'gp_mush': [(1268, 473), (487, 768)], 'gp_slice': [(1018, 555)], 'gp_moto': [(524, 148), (1318, 168)],
}
WHOLE = {'gp_race', 'gp_duo', 'gp_pipe', 'gp_jump'}  # 里面围起来的白全是画的（格子旗、眼白、脸），一处都不自动挖
GLOW = {'gp_bubble2'}  # 大招图里透明的：越暗越透明
SOLID = {'gp_bomb2'}  # 里面是实心的：只去外面的黑底
DARK = {'gp_tank2', 'gp_run2'}  # 自己就有很暗的地方：只去和画边连着的纯黑，边上按亮度收一收
def dark(rgb):
    import numpy as np; from scipy import ndimage as N
    mx = rgb.max(2); lab, _ = N.label(mx < 16); e = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); out = N.binary_opening(np.isin(lab, e[e > 0]), iterations=2)
    l2, _ = N.label(~out); sz = np.bincount(l2.ravel()); out |= (sz < 400)[l2]  # 黑底上的噪点不要
    al = np.where(out, 0.0, 1.0); al = np.minimum(al, N.gaussian_filter(al, 1.2) * 1.0); return np.dstack([rgb, (np.clip((al - 0.35) / 0.6, 0, 1) * 255).astype(np.uint8)])
def opt(a, k, d):
    if k not in a: return d
    i = a.index(k); v = a[i + 1]; del a[i:i + 2]; return v
def job(t):
    k, src, out = t; T = load('ship-1225'); C, AW = T.C, T.AD.AW; f = f'{src}/{k}.png'
    try:
        if not k.startswith(('awaken_', 'ult_')):
            AW.unwhite = lambda rgb, **o: C.RAW(rgb, KEEP.get(k, ()), dig=DIG.get(k, ()), **{**{a: b for a, b in o.items() if a not in ('keep', 'dig')}, **({'solid': True} if k in WHOLE else {})})
            T.SP = out; msg = T.two(k, f, f'plants/{k}', 384); return f'✓ {k} {msg or ""}', [f'{out}/plants/{k}.webp', f'{out}/plants/{k}_b.webp']
        A = load('ship-awaken'); A.SRC = src; A.OUT = f'{out}/awaken'; A.KEEP.update(KEEP); A.DIG.update(DIG); A.GLOW |= GLOW; A.SOLID |= SOLID; U = A.unblack; A.unblack = lambda rgb, glow, key='': dark(rgb) if key in DARK else U(rgb, glow, key); r = A.one(k + '.png')
        for p, _ in r: os.chmod(p, 0o644)
        return f'✓ {k}', [p for p, _ in r]
    except Exception as e: return f'✗ {k} {e!r}', []
if __name__ == '__main__':
    a = sys.argv[1:]; src = opt(a, '--src', f'{ROOT}/art-inbox/2026-12-26-gameplants'); out = opt(a, '--out', f'{ROOT}/public/sprites'); sheet = opt(a, '--sheet', '')
    ks = [os.path.basename(f)[:-4] for f in sorted(glob.glob(f'{src}/*.png'))]; ks = [k for k in ks if (k in a if a else k.startswith(('gp_', 'awaken_gp_', 'ult_gp_')))]
    for d in ('plants', 'awaken'): os.makedirs(f'{out}/{d}', exist_ok=True)
    with ProcessPoolExecutor(6) as p: rs = list(p.map(job, [(k, src, out) for k in ks]))
    ps = [p for _, l in rs for p in l]; print('\n'.join(m for m, _ in rs)); print(f'切好 {sum(m[0] == "✓" for m, _ in rs)}/{len(ks)} 张原图')
    have = lambda d, s: sorted(os.path.basename(f)[:-len(s)] for f in glob.glob(f'{out}/{d}/gp_*{s}') if s != '.webp' or not f.endswith('_b.webp'))
    print('art.js 里：GP_IMG =', have('plants', '.webp')); print('art.js 里：GP_AWK =', have('awaken', '_a.webp'))
    if sheet and ps:
        n, W = 8, 220; c = Image.new('RGB', (W * n, W * ((len(ps) + n - 1) // n)), (70, 120, 80))
        for i, p in enumerate(ps): m = Image.open(p).convert('RGBA'); m.thumbnail((W, W)); c.paste(m, ((i % n) * W, (i // n) * W), m)
        c.save(sheet, quality=88)
