#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海传说三种小个子怪换颜色（12-30 主人看过对比图定的）：python3 -W ignore scripts/ship-dunmob.py [s_grunt z_grunt grunt]，约 8 秒
毛病在颜色不在画：石头兵是灰的，站在灰石板上；骷髅小兵穿紫衣服，站在紫地上。所以线条、造型、零件位置一笔不动，只换颜色：
  齿轮小兵 灰石头 → 陶土红（匕首刀刃的铜绿、牙、眼睛不变）；骷髅小兵 紫外套 → 赭黄、皮肤提亮（帽子、头发、补丁、刀不变）；尖帽小鬼 棕衣服提亮一点
在没缩小的原图上换，再用 ship-dun.py / ship-dunall.py 原来的切法切小，边缘才干净；直接改切好的 webp 会把描边染红、起锯齿。
出 dun/hue_<怪>.webp，原来的不动（线上旧版本还在用）；游戏里取图的换名写在 view.js 的 HUE。零件坐标和原来必须一样，不一样会停下来。
原图不在仓库里：art-inbox/2026-12-27-dgall/{s,z}_grunt.png、2026-12-27-dgstep1/mob_grunt.png，也可以用环境变量 DUN_ART 指"""
import functools, importlib.util, json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
np.seterr(all='ignore'); R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
sp = importlib.util.spec_from_file_location('dall', R + 'scripts/ship-dunall.py'); D = importlib.util.module_from_spec(sp); sp.loader.exec_module(D); S = D.S
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]]); M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
def lab(f): c = f / 255; return np.cbrt(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) @ M1.T) @ M2.T
def rgb(o): v = np.clip(((o @ np.linalg.inv(M2).T) ** 3) @ np.linalg.inv(M1).T, 0, 1); return 255 * np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055)
def sm(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hue(h, lo, hi, s=8): h = (h - lo + 90) % 360 + lo - 90; return sm(h, lo - s, lo) * (1 - sm(h, hi, hi + s))
def soft(k): return nd.gaussian_filter(nd.median_filter(k, 5), .7)  # 去掉零星的点，边上软一点
def box(shape, *l): m = np.zeros(shape, bool); [m.__setitem__((slice(y0, y1), slice(x0, x1)), True) for x0, y0, x1, y1 in l]; return m
def area(shape, *p): m = Image.new('1', shape[::-1]); ImageDraw.Draw(m).polygon(p, 1); return np.array(m)
def recolor(a, f):
    """f(L, C, h, 一层层往上盖的 put)；put(选中多少, 新的明暗, 新的鲜艳, 新的色相)。描边和最深的影子原样"""
    o = lab(a[..., :3].astype(float)); L, C, h = o[..., 0], np.hypot(o[..., 1], o[..., 2]), np.degrees(np.arctan2(o[..., 2], o[..., 1])) % 360; out = [o]
    def put(k, l2, c2, h2): r = np.radians(h2); w = (np.clip(k, 0, 1) * sm(L, .2, .36))[..., None]; out[0] = out[0] * (1 - w) + np.stack([np.clip(l2, 0, 1), c2 * np.cos(r), c2 * np.sin(r)], -1) * w
    f(L, C, h, put); b = a.copy(); b[..., :3] = np.clip(rgb(out[0]), 0, 255).round(); return b
def gear(L, C, h, put):  # 齿轮小兵
    keep = [area(L.shape, *q) for q in (((10, 918), (62, 930), (114, 972), (149, 1019), (122, 1036), (98, 1060), (80, 1063), (38, 1010)),  # 匕首刀刃；下面四块是牙
        ((81, 250), (92, 247), (98, 242), (108, 241), (120, 248), (127, 257), (115, 256), (100, 254), (87, 254)), ((375, 222), (385, 216), (393, 213), (402, 213), (408, 220), (400, 223), (385, 226), (375, 229)),
        ((387, 261), (398, 262), (413, 257), (423, 252), (426, 253), (424, 260), (410, 268), (397, 271), (388, 270)), ((691, 248), (698, 244), (708, 238), (718, 235), (730, 236), (737, 243), (742, 254), (738, 256), (725, 253), (710, 252), (698, 253), (692, 252)))]; keep = nd.gaussian_filter(np.any(keep, 0).astype(float), .7)
    gold = soft(hue(h, 58, 92) * sm(C, .062, .078)); blue = soft(hue(h, 215, 285) * sm(C, .05, .07)); clay = soft(1 - np.maximum(hue(h, 58, 92) * sm(C, .062, .078), hue(h, 215, 285) * sm(C, .05, .07))) * (1 - keep); hi = sm(L, .72, .9)
    put(clay, .62 + (L - .62) * 1.1 - .1 * (1 - hi), .138 * sm(L, .16, .5) * (1 - hi) + .05 * hi, 29 + 30 * hi); put(gold, L + .03, C * 1.22, h); put(blue, L + .02, C * 1.12, h)
def bone(L, C, h, put):  # 骷髅小兵
    y = np.arange(len(L))[:, None]; coat = soft(hue(h, 290, 362) * sm(C, .01, .018) * (y > 400) * ~box(L.shape, (0, 900, 160, 1110))); skin = soft(hue(h, 108, 150, 6) * sm(C, .026, .036)); red = soft(hue(h, 22, 42, 5) * sm(C, .1, .12) * ~box(L.shape, (0, 900, 160, 1110)))
    put(coat, .45 + (L - .45) * 1.15 + .17, .122 * sm(L, .14, .4), 71); put(skin, L + .085 * sm(L, .25, .5), C * 1.95, h + 1); put(red, L + .02, C * 1.12, h)
def imp(L, C, h, put):  # 尖帽小鬼
    cloth = soft(hue(h, 38, 66) * sm(C, .03, .045) * (1 - sm(C, .125, .14))); skin = soft(hue(h, 104, 134) * sm(C, .05, .062)); red = soft(hue(h, 14, 32, 5) * sm(C, .1, .12))
    put(cloth, L + .085 * sm(L, .2, .4), C * 1.33, h - 4); put(skin, L + .04, C * 1.1, h); put(red, L + .03, C * 1.08, h)
DYE = {'s_grunt': gear, 'z_grunt': bone, 'grunt': imp}
def dyed(im, n): a = np.asarray(im); return Image.fromarray(recolor(a, DYE[n]).astype('uint8'))
def one(n):
    P = json.loads(open(R + 'public/js/dun/parts.js', encoding='utf8').read().split('ART = ')[1].rstrip().rstrip(';'))['FIG']; made = {}; save, size, op, load = Image.Image.save, os.path.getsize, D.op, S.load
    def keep(im, p, **k): made[os.path.basename(p)[:-5]] = im.copy()  # 切图程序想存盘时先接住，不盖原来的图
    D.op = lambda k: (lambda i: i and dyed(i, k))(op(k)); S.load = (lambda k, d=None: dyed(load(k, d), 'grunt')) if n == 'grunt' else load; S.load = functools.lru_cache(None)(S.load); Image.Image.save = keep; S.print = lambda *k: None
    at = S.figs('grunt')['FIG'][n] if n == 'grunt' else D.fig(n, 'grunt'); Image.Image.save = save
    if json.dumps(at) != json.dumps(P[n]): return f'✗ {n} 的零件坐标和游戏里的对不上，没有写'
    o = f'{S.OUT}hue_{n}.webp'; made[n].save(o, quality=90, method=6); return f'✓ hue_{n} {made[n].size} {size(S.OUT + n + ".webp") // 1024}KB → {size(o) // 1024}KB'
if __name__ == '__main__':
    with Pool(3) as q: print('\n'.join(q.map(one, sys.argv[1:] or list(DYE))))
