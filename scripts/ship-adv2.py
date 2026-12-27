#!/usr/bin/env python3
"""冒险困难 / 噩梦的图（2026-12-24，codex 画，任务单 8）：art-inbox/2026-12-24-adv2/ → public/sprites/
python3 scripts/ship-adv2.py [名字…]（不写就切文件夹里有的全部，约 1 分钟）
pose_<动作>_<boy|girl> → adventure/，和旧动作一样横着 4 格；mon_* / boss_* → zombies/<名字>_a.webp（平时）、_b.webp（出招），两张同一个比例、脚底对齐；
<hard|nm>_<世界>_tall / _head / _wide → adventure/。一张地图的竖版、横幅、3 只小怪、Boss 都到齐了，自动写进 data.js 的 ADV_READY（没齐的还用普通难度的样子）；横版写进 ADV_WIDE。"""
import sys, os, glob, re, importlib.util
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{ROOT}/art-inbox/2026-12-24-adv2'; ADV = f'{ROOT}/public/sprites/adventure'; ZOM = f'{ROOT}/public/sprites/zombies'
def load(name):
    sp = importlib.util.spec_from_file_location(name, f'{ROOT}/scripts/{name}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
SP = load('ship-sport'); SP.SRC = SRC; AW = load('ship-awaken')
# 高抬腿第三格要换另一条腿，原图两格抬的是同一条：把第二格脖子以下左右翻过来，头不动。(领口中线 x, 下巴那条线)，是切好的一格 320×470 里的位置
NECK = {'pose_knee_boy': (202, [(0, 187), (150, 187), (165, 191), (180, 195), (200, 197), (215, 196), (232, 189), (243, 187), (319, 187)]),
        'pose_knee_girl': (203, [(0, 212), (106, 212), (112, 224), (134, 223), (142, 216), (150, 210), (155, 204), (157, 193), (166, 193), (180, 197), (200, 198), (215, 197), (228, 193), (231, 200), (236, 208), (242, 213), (250, 216), (257, 213), (264, 188), (319, 175)])}
def pose(name):
    sheet, msg = SP.pose(name)
    if NECK.get(name):
        cx, chin = NECK[name]; a = np.asarray(sheet.crop((320, 0, 640, 470))).copy(); X = np.arange(320); line = np.interp(X, [p[0] for p in chin], [p[1] for p in chin]); up = np.arange(470)[:, None] < line[None]
        body = a.copy(); body[up] = 0; flip = np.zeros_like(a); s = 2 * cx - X; ok = (s >= 0) & (s < 320); flip[:, X[ok]] = body[:, s[ok]]
        head = a.copy(); head[~up] = 0; out = Image.fromarray(flip); out.alpha_composite(Image.fromarray(head)); sheet.paste(out, (640, 0))
    if 'knee' in name or 'cross' in name:  # 单脚站的几格：按帽子对齐，不按脚（不然身子左右跳）
        at = []
        for j in range(4): al = np.asarray(sheet.crop((320 * j, 0, 320 * j + 320, 470)))[..., 3] > 40; ys = np.nonzero(al.any(1))[0]; xs = np.nonzero(al[ys.min():ys.min() + 110].any(0))[0]; at.append((xs.min() + xs.max()) / 2)
        out = Image.new('RGBA', sheet.size)
        for j in range(4):
            c = sheet.crop((320 * j, 0, 320 * j + 320, 470)); b = c.getbbox(); d = round(160 - at[j]); msg += '' if b[0] + d >= 0 and b[2] + d <= 320 else f' ✗ 第 {j + 1} 格挪出去了 {b[0] + d} {b[2] + d}'; out.paste(c.crop((max(0, -d), 0, min(320, 320 - d), 470)), (320 * j + max(0, d), 0))
        sheet = out
    return sheet, msg
def two(name, S):  # 一张图两个姿势 → 两张 S×S：同一个比例，脚底在同一条线，身子居中
    rgb = np.asarray(Image.open(f'{SRC}/{name}.png').convert('RGB')); a = np.asarray(AW.unwhite(rgb)).copy(); on = a[..., 3] > 40; W = on.shape[1]
    col = on.sum(0); mid = min(range(int(W * .36), int(W * .66)), key=lambda x: (col[max(0, x - 6):x + 7].sum(), abs(x - W / 2))); msg = '' if col[mid] == 0 else f' 中间没有完全空开（{col[mid]}）'
    ims = []
    for x0, x1 in ((0, mid), (mid, W)):
        p = a[:, x0:x1].copy(); lab, n = ndimage.label(ndimage.binary_dilation(p[..., 3] > 40, iterations=3)); sz = np.bincount(lab.ravel())[1:]
        for i, v in enumerate(sz, 1):  # 从另一边伸过来的碎块、噪点
            ys, xs = np.nonzero(lab == i)
            if v < sz.max() * .002 or (v < sz.max() * .06 and (xs.min() <= 4 and x0 or xs.max() >= x1 - x0 - 5 and not x0)): p[lab == i] = 0
        ys, xs = np.nonzero(p[..., 3] > 40); ims.append(Image.fromarray(p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]))
    k = min((S - 12) / max(i.width for i in ims), (S - 16) / max(i.height for i in ims)); out = []
    for im in ims:
        q = SP.shrink(im, (max(1, round(im.width * k)), max(1, round(im.height * k)))); c = Image.new('RGBA', (S, S)); c.paste(q, ((S - q.width) // 2, S - 8 - q.height)); out.append(c)
    return out, msg
def tall(name):  # 竖版地图会上下接着铺：底下 6% 慢慢变成顶上那一段，接缝就看不出来
    im = np.asarray(Image.open(f'{SRC}/{name}.png').convert('RGB').resize((720, 1440), Image.LANCZOS)).astype(np.float32); o = 86; t = np.linspace(0, 1, o)[:, None, None]; t = t * t * (3 - 2 * t)
    out = im[o:].copy(); out[-o:] = im[-o:] * (1 - t) + im[:o] * t; return Image.fromarray(out.clip(0, 255).astype(np.uint8))
def ship(name):
    try:
        if name.startswith('pose_'): im, msg = pose(name); todo = [(im, f'{ADV}/{name}.webp', 84)]
        elif name.startswith(('mon_', 'boss_')): (a, b), msg = two(name, 384 if name.startswith('boss_') else 256); todo = [(a, f'{ZOM}/{name}_a.webp', 86), (b, f'{ZOM}/{name}_b.webp', 86)]
        elif name.endswith('_tall'): msg = ''; todo = [(tall(name), f'{ADV}/{name}.webp', 78)]
        elif name.endswith('_head'):
            msg = ''; im = Image.open(f'{SRC}/{name}.png').convert('RGB'); w, h = im.size; hh = round(w * 338 / 900); y = round((h - hh) * .5); todo = [(im.crop((0, max(0, y), w, max(0, y) + min(h, hh))).resize((900, 338), Image.LANCZOS), f'{ADV}/{name}.webp', 82)]
        elif name.endswith('_wide'): msg = ''; todo = [(Image.open(f'{SRC}/{name}.png').convert('RGB').resize((1600, 900), Image.LANCZOS), f'{ADV}/{name}.webp', 78)]
        else: return f'· {name} 还没写怎么切'
        for im, f, q in todo: im.save(f, quality=q, method=6); os.chmod(f, 0o644)
        return f'{"✗" if "✗" in msg else "✓"} {name} {" + ".join(f"{os.path.getsize(f) // 1024}KB" for _, f, _ in todo)}{msg}'
    except Exception as e: return f'✗ {name} {e!r}'
def ready():  # 哪些地图的图到齐了
    f = f'{ROOT}/public/js/data.js'; s = open(f).read(); m = re.search(r'export const ADV2 = \{(.*?)\n\};', s, re.S)
    if not m: return
    rows = re.findall(r"^  (\w+): \{.*?z: '(.*?)', boss: '(\w+)'", m[1], re.M); has = lambda p: os.path.exists(f'{ROOT}/public/sprites/{p}.webp')
    ok = [k for k, z, b in rows if has(f'adventure/{k}_tall') and has(f'adventure/{k}_head') and has(f'zombies/boss_{b}_b') and all(has(f'zombies/mon_{x}_b') for x in z.split())]
    wide = [k for k, _, _ in rows if has(f'adventure/{k}_wide')]; t = s
    for n, l in (('ADV_READY', ok), ('ADV_WIDE', wide)): t = re.sub(rf"(export const {n} = new Set\(')[^']*('\.split\(' '\)\);)", lambda q: q[1] + ' '.join(l) + q[2], t)
    if t != s: open(f, 'w').write(t)
    print('图到齐的：', ' '.join(ok) or '还没有', '｜横版：', ' '.join(wide) or '还没有')
if __name__ == '__main__':
    names = sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{SRC}/*.png'))
    if names != ['ready']:
        with ProcessPoolExecutor(4) as p:
            for r in p.map(ship, names): print(r)
    ready()
