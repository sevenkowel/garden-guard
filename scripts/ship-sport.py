#!/usr/bin/env python3
"""运动界面的图（2026-12-24，codex 画，任务单 6）：art-inbox/2026-12-24-sport/ → public/sprites/adventure/
python3 scripts/ship-sport.py [名字…]（不写就切文件夹里有的全部）
pose_<动作>_<boy|girl>：一行 4 格（站好、一半、到位、收回），每格 320×470，双脚的中间对准格子中线，第一格站直统一 420 高；
train_tall / train_wide：战场底图；house_<世界>：家门口，裁紧、底边对齐；新图放进文件夹重跑就行。"""
import sys, os, glob, importlib.util
import numpy as np
from PIL import Image, ImageEnhance
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{ROOT}/art-inbox/2026-12-24-sport'; OUT = f'{ROOT}/public/sprites/adventure'
CW, CH, STAND, FOOT = 320, 470, 420, 462
def load(name):
    sp = importlib.util.spec_from_file_location(name, f'{ROOT}/scripts/{name}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
def shrink(im, size):  # 先乘透明度再缩，边缘不发白
    a = np.asarray(im).astype(np.float32); a[..., :3] *= a[..., 3:] / 255; b = np.dstack([np.asarray(Image.fromarray(a[..., i]).resize(size, Image.LANCZOS)) for i in range(4)])
    b[..., :3] = np.where(b[..., 3:] > 1, b[..., :3] * 255 / np.maximum(b[..., 3:], 1), 0); return Image.fromarray(np.clip(b, 0, 255).astype(np.uint8))
# 围起来的白底要挖的地方（辫子和袖子之间、手指缝、两腿之间），原图里的 (y, x)；写在这里的图只挖这些，毛巾、袜子、眼白都不动
HOLES = {
    'pose_jack_girl': [(517, 725), (517, 1722), (519, 1832), (519, 834), (792, 309)],
    'pose_squat_girl': [(532, 829), (582, 1298), (619, 253)],
    'pose_arms_girl': [(553, 777), (552, 1723), (553, 1772), (553, 857)],
    'pose_arms_boy': [], 'mood_boy': [],
    'mood_girl': [(482, 1217), (507, 1827), (508, 1709), (514, 332), (508, 718), (532, 1645), (691, 1284)],
}
def clear(name):  # 白底抠掉；围起来的白要分清：两腿之间、胳膊和身子之间的缝要挖，袜子、眼白、牙齿不能挖
    rgb = np.asarray(Image.open(f'{SRC}/{name}.png').convert('RGB')); un = load('ship-awaken').unwhite; a = np.asarray(un(rgb, solid=True)).copy()
    if name.startswith(('house', 'score', 'cam', 'clock', 'guide')): return a
    ys = np.nonzero((a[..., 3] > 40).any(1))[0]; low = ys.max() - (ys.max() - ys.min()) * .24; b = np.asarray(un(rgb)); mn = rgb.min(2)
    lab, n = ndimage.label((mn > 236) & (a[..., 3] > 200))
    for i, (y, x) in enumerate(ndimage.find_objects(lab), 1):
        one = lab[y, x] == i; h, w = one.shape; tall = h > w * 3 and h > 30
        dug = (b[y, x][..., 3][one] < 40).mean() > .5
        if any(lab[q] == i for q in HOLES[name]) if name in HOLES else tall or (dug and y.start < low):
            Y = slice(max(0, y.start - 3), y.stop + 3); X = slice(max(0, x.start - 3), x.stop + 3); m = ndimage.binary_dilation(lab[Y, X] == i, iterations=3) & (mn[Y, X] > 120); a[Y, X, 3] = np.where(m, np.minimum(a[Y, X, 3], np.clip((250 - mn[Y, X].astype(int)) * 2, 0, 255)), a[Y, X, 3])
    return a
def pose(name):
    a = clear(name); lab, n = ndimage.label(ndimage.binary_dilation(a[..., 3] > 40, iterations=4)); sz = np.bincount(lab.ravel())[1:]
    ids = [i + 1 for i in range(n) if sz[i] > sz.max() * .3]; msg = '' if len(ids) == 4 else f'✗ 不是 4 个人：{len(ids)}'
    ids = sorted(ids, key=lambda i: ndimage.center_of_mass(lab == i)[1])[:4]; box = []
    for i in ids: ys, xs = np.nonzero((lab == i) & (a[..., 3] > 40)); box.append((ys.min(), ys.max() + 1, xs.min(), xs.max() + 1))
    base = max(b[1] for b in box); k = (394 if 'arms' in name else STAND) / (box[0][1] - box[0][0]); sheet = Image.new('RGBA', (CW * 4, CH))
    for j, (i, (y0, y1, x0, x1)) in enumerate(zip(ids, box)):
        p = a[y0:y1, x0:x1].copy(); p[..., 3] = np.where(lab[y0:y1, x0:x1] == i, p[..., 3], 0); h, w = p.shape[:2]
        fx = np.nonzero((p[int(h * .93):, :, 3] > 40).any(0))[0]; foot = (fx.min() + fx.max()) / 2; im = shrink(Image.fromarray(p), (round(w * k), round(h * k)))
        L = round(CW / 2 - foot * k); T = round(FOOT - (base - y0) * k); msg += '' if L >= 0 and L + im.width <= CW and T >= 0 else f' ✗ 第 {j + 1} 格放不下 {L} {L + im.width} {T}'
        cell = Image.new('RGBA', (CW, CH)); cell.paste(im, (L, T)); sheet.paste(cell, (CW * j, 0))
    return sheet, msg
def ship(name):
    msg = ''; q = 84
    if name.startswith(('pose_', 'mood_')): im, msg = pose(name)
    elif name.startswith('train_') and name != 'train_banner':  # 草地原图太艳，压一点，僵尸才跳得出来
        im = Image.open(f'{SRC}/{name}.png').convert('RGB'); im = im.resize((720, 1280) if im.height > im.width else (1280, 720), Image.LANCZOS); im = ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(.8)).enhance(.95); q = 80
    elif name.startswith('house_'):
        a = clear(name); ys = np.nonzero((a[..., 3] > 128).mean(1) > .02)[0]; y0, y1 = ys.min(), ys.max() + 1; full = (a[y1 - 8:y1 - 3, :, 3] > 128).all(); msg = '' if full else '✗ 底边没画满'
        im = shrink(Image.fromarray(a[y0:y1 - 1]), (1024, round((y1 - 1 - y0) / 2)))
    elif name == 'guide_stand':  # 三个小场景：按中间的空白分开，每格 400×360
        a = clear(name); on = (a[..., 3] > 40).any(0); runs = []; x = 0
        while x < len(on):
            if on[x]:
                e = x
                while e < len(on) and on[e:e + 60].any(): e += 1
                runs.append((x, e)); x = e
            x += 1
        msg = '' if len(runs) == 3 else f'✗ 不是 3 个场景：{len(runs)}'; im = Image.new('RGBA', (1200, 360))
        for j, (x0, x1) in enumerate(runs[:3]):
            ys = np.nonzero((a[:, x0:x1, 3] > 40).any(1))[0]; p = Image.fromarray(a[ys.min():ys.max() + 1, x0:x1]); k = min(384 / p.width, 350 / p.height); c = shrink(p, (round(p.width * k), round(p.height * k)))
            im.paste(c, (400 * j + (400 - c.width) // 2, 355 - c.height))
    elif name in ('clock_wake', 'score_board', 'cam_frame'):  # 裁紧；相框中间也挖空
        a = clear(name)
        if name == 'cam_frame':
            rgb = np.asarray(Image.open(f'{SRC}/{name}.png').convert('RGB')); lab, n = ndimage.label(rgb.min(2) > 225); m = lab == lab[a.shape[0] // 2, a.shape[1] // 2]; m = ndimage.binary_dilation(m, iterations=3); a[..., 3] = np.where(m, np.minimum(a[..., 3], np.clip((250 - rgb.min(2).astype(int)) * 2, 0, 255)), a[..., 3])
        ys, xs = np.nonzero(a[..., 3] > 40); p = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); W = {'clock_wake': 200, 'score_board': 640, 'cam_frame': 400}[name]; im = shrink(p, (W, round(p.height * W / p.width)))
    elif name == 'cam_desk': im = Image.open(f'{SRC}/{name}.png').convert('RGB').resize((1024, 576), Image.LANCZOS)
    elif name == 'train_banner': im = Image.open(f'{SRC}/{name}.png').convert('RGB'); w, h = im.size; im = im.crop((0, round(h * .22), w, round(h * .74))).resize((1024, 300), Image.LANCZOS)
    else: return f'· {name} 还没写怎么切'
    f = f'{OUT}/{name}.webp'; im.save(f, quality=q, method=6); return f'{"✗" if "✗" in msg else "✓"} {name} {im.size} {os.path.getsize(f) // 1024}KB {msg}'
if __name__ == '__main__':
    for n in sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{SRC}/*.png')): print(ship(n))
