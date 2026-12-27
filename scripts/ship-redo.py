#!/usr/bin/env python3
"""怪物重画和技能动效（2026-12-25，codex 画，任务单 9 起）：art-inbox/2026-12-25-redo/ → 先切到 public/_mock/sample9/ 看样子
python3 scripts/ship-redo.py [名字…]（不写就切文件夹里全部，约 10 秒）
怪物一张图两个姿势 → <名字>_a.webp（平时）、_b.webp（出招）；fx_* 四格黑底 → <名字>.webp，横着 4 格，每格中心就是原来那格的中心；
fx_aura_*（除了作废的 fx_aura_sun）一个正圆 → 320×320，圆心对准正中，代码里压扁、转动"""
import sys, os, glob, importlib.util
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{ROOT}/art-inbox/2026-12-25-redo'; OUT = f'{ROOT}/public/_mock/sample9'
def load(n):
    sp = importlib.util.spec_from_file_location(n, f'{ROOT}/scripts/{n}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
AD = load('ship-adv2'); AD.SRC = SRC; FX = load('ship-dgfx')
def cut(a, soft):  # 黑底 → 透明：soft 是纯光（越亮越实），别的有深棕描边，要留住描边、去掉缝里的黑
    a = a.astype(np.float32); mx = a.max(2); al = np.clip((mx - 12) / 120, 0, 1) if soft else np.clip((mx - 24) / 42, 0, 1)
    return np.dstack([np.where(al[..., None] > .02, np.minimum(255, a / np.maximum(al[..., None], .35)), 0), al * 255]).astype(np.uint8)
def fx(name):
    rgb = np.asarray(Image.open(f'{SRC}/{name}.png').convert('RGB')); H, W = rgb.shape[:2]; ch, cw = H // 2, W // 2
    cells = [cut(rgb[j * ch:(j + 1) * ch, i * cw:(i + 1) * cw], name.startswith('fx_aura') or (name == 'fx_el_fire' and j * 2 + i == 3)) for j in (0, 1) for i in (0, 1)]
    out = list(cells)
    for a, b in ((0, 1), (2, 3)):  # 图案没有正好画在格子正中的，上下挪正（弹道看两格、命中看两格）
        ys = np.nonzero(np.maximum(out[a][..., 3], out[b][..., 3]).max(1) > 60)[0]; d = round(ch / 2 - (ys.min() + ys.max()) / 2)
        for k in (a, b):
            c = np.zeros_like(out[k]); s = out[k]; c[max(0, d):ch + min(0, d)] = s[max(0, -d):ch - max(0, d)]; out[k] = c
    sheet = Image.new('RGBA', (1280, 320))
    for k, c in enumerate(out): sheet.paste(FX.shrink(Image.fromarray(c), 320), (320 * k, 0))
    return sheet
def ring(name):  # 光环：从正上方看的一个正圆，按实际圆心裁正（代码里转着画，偏一点就会晃），金光很薄，透明度提一档草地上才看得清
    a = np.asarray(Image.open(f'{SRC}/{name}.png').convert('RGB')).astype(np.float32); mx = a.max(2); y, x = np.nonzero(mx > 90)
    cx, cy = np.linalg.lstsq(np.c_[2 * x, 2 * y, np.ones(len(x))], x ** 2 + y ** 2, rcond=None)[0][:2] if len(x) else (0, 0); q = int(np.hypot(x - cx, y - cy).max()) + 8
    al = np.clip((mx - 14) / 110, 0, 1); im = Image.fromarray(np.dstack([np.minimum(255, a / np.maximum(mx, 1)[..., None] * np.maximum(mx, 225)[..., None]), al * 255]).astype(np.uint8))
    x0, y0 = round(cx - q), round(cy - q); return FX.shrink(im.crop((x0, y0, x0 + 2 * q, y0 + 2 * q)), 320), f' 圆心 {cx:.0f},{cy:.0f} 半径 {q}'
def ship(name):
    os.makedirs(OUT, exist_ok=True)
    if name.startswith('fx_aura_') and name != 'fx_aura_sun': im, msg = ring(name); f = f'{OUT}/{name}.webp'; im.save(f, quality=86, method=6); return f'✓ {name} {os.path.getsize(f) // 1024}KB{msg}'
    if name.startswith('fx_'): f = f'{OUT}/{name}.webp'; fx(name).save(f, quality=86, method=6); return f'✓ {name} {os.path.getsize(f) // 1024}KB'
    (a, b), msg = AD.two(name, 384 if name.startswith('boss_') else 256)
    for im, x in ((a, 'a'), (b, 'b')): im.save(f'{OUT}/{name}_{x}.webp', quality=86, method=6)
    return f'✓ {name}{msg}'
if __name__ == '__main__':
    names = sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{SRC}/*.png'))
    with ProcessPoolExecutor(4) as p:
        for r in p.map(ship, names): print(r)
