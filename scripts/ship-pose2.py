#!/usr/bin/env python3
"""示范动作的小园丁（2027-01-01 换成新主角，codex 画）：art-inbox/2027-01-01-last/out/<动作>_<boy|girl>_<版>.png → public/sprites/adventure/
python3 -W ignore scripts/ship-pose2.py [动作_性别…]（不写就全部，约 10 秒；后面加 看 只拼一张预览，不存）
原图 1024×1536，2×2 四个姿势；切成横着 4 格，每格 320×470，和以前一样大：pose2_<动作>_<性别>.webp、mood2_<性别>.webp（四种样子）。
姿势按动作识别（public/js/learn/pose.js）要的关节位置画，动作表在 docs/design/2027-01-01-示范动作表.md；换了图跑 node scripts/mini-test/pose-read.mjs 用真的识别模型验一遍。"""
import importlib.util, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{ROOT}/art-inbox/2027-01-01-last/out'; OUT = f'{ROOT}/public/sprites/adventure'
CW, CH, STAND, FOOT = 320, 470, 400, 460
# 挑中的版本；没写的用 A
PICK = {'rise_girl': 'B'}
MOVES = ['jack', 'squat', 'arms', 'knee', 'side', 'cross', 'rise', 'mood']
SHIFT = {'squat': -20, 'rise': -16}  # 手往前伸的，整套一起往左挪一点，手才不出格
AIR = {('jack', 1): 12, ('mood', 2): 26}  # 跳起来的那一格离地多高
HEAD = ('knee', 'cross')  # 单脚站的按帽子对齐，不按脚，不然身子左右跳
sp = importlib.util.spec_from_file_location('ss', f'{ROOT}/scripts/ship-sport.py'); SS = importlib.util.module_from_spec(sp); sp.loader.exec_module(SS)


def cells(f):
    a = np.asarray(Image.open(f).convert('RGBA')).copy(); a[..., 3] = np.where(a[..., 3] < 20, 0, a[..., 3]); h, w = a.shape[0] // 2, a.shape[1] // 2
    lab, n = ndimage.label(ndimage.binary_dilation(a[..., 3] > 40, iterations=2)); sz = np.bincount(lab.ravel()); out = []
    for i in range(4):  # 每一格只留最大的那一块（人），按整块拿，伸过格子线的手也不会被切掉
        q = lab[i // 2 * h:(i // 2 + 1) * h, i % 2 * w:(i % 2 + 1) * w]; k = np.bincount(q[q > 0]).argmax(); p = a.copy(); p[lab != k] = 0; ys, xs = np.nonzero(p[..., 3] > 40); out.append(p[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    return out


def hat(p):  # 帽子最宽的地方：看每格头是不是一样大
    return max((lambda x: x.max() - x.min() + 1)(np.nonzero(r)[0]) if r.any() else 0 for r in p[int(p.shape[0] * .1):int(p.shape[0] * .22), :, 3] > 128)


def cut(name):
    mv, g = name.split('_'); C = cells(f'{SRC}/{name}_{PICK.get(name, "A")}.png'); k = STAND / C[0].shape[0]; sheet = Image.new('RGBA', (CW * 4, CH)); msg = ''
    for i, p in enumerate(C):
        h, w = p.shape[:2]; im = SS.shrink(Image.fromarray(p), (round(w * k), round(h * k))); a = np.asarray(im)[..., 3] > 60
        if mv in HEAD or (mv == 'mood'): r = a[:round(h * k * .2)]; x = np.nonzero(r.any(0))[0]
        else: x = np.nonzero(a[int(a.shape[0] * .93):].any(0))[0]
        L = round(CW / 2 - (x.min() + x.max()) / 2 + SHIFT.get(mv, 0)); T = FOOT - im.height - AIR.get((mv, i), 0)
        if L < 0 or L + im.width > CW or T < 0: msg += f' ✗ 第 {i + 1} 格出格 左{L} 右{CW - L - im.width} 上{T}'; L = max(0, min(CW - im.width, L))
        c = Image.new('RGBA', (CW, CH)); c.paste(im, (L, max(0, T))); sheet.paste(c, (CW * i, 0))
    return sheet, msg


if __name__ == '__main__':
    arg = [x for x in sys.argv[1:] if x != '看']; names = arg or [f'{m}_{g}' for g in ('boy', 'girl') for m in MOVES]; S = []
    for n in names:
        s, msg = cut(n); S.append(s); f = f'{OUT}/{"mood2_" + n[5:] if n.startswith("mood") else "pose2_" + n}.webp'
        if '看' not in sys.argv: s.save(f, quality=86, method=6); os.chmod(f, 0o644)
        print('✗' if msg else '✓', n, PICK.get(n, 'A'), msg)
    v = Image.new('RGB', (2 * 1280 // 2, -(-len(S) // 2) * 240), (200, 215, 190)); [v.paste(s.resize((640, 235)), (i % 2 * 640, i // 2 * 240), s.resize((640, 235))) for i, s in enumerate(S)]; v.save(f'{ROOT}/art-inbox/2027-01-01-last/看/pose2.jpg', quality=88)
