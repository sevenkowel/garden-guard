#!/usr/bin/env python3
"""成就勋章（2026-12-23，codex 画）：art-inbox/2026-12-23-medal/medal_XX.png（一张 4 枚）→ public/sprites/medal/<成就 key>.webp
python3 scripts/ship-medal.py [01 02…]（不写就切全部，约 1 分钟）
哪一枚是哪个成就：按出图任务单 4 的表（位置 + 名字）对 data.js 的 BADGES。每枚裁紧、放进 224 方图正中。"""
import sys, os, re, glob, json, subprocess, importlib.util
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{ROOT}/art-inbox/2026-12-23-medal'; OUT = f'{ROOT}/public/sprites/medal'
S = 224
def load(name):
    sp = importlib.util.spec_from_file_location(name, f'{ROOT}/scripts/{name}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
def table():
    doc = '\n'.join(open(glob.glob(f'{ROOT}/docs/design/{n}*.md')[0]).read() for n in ('2026-12-23-出图任务单4', '2026-12-26-出图任务单33', '2026-12-26-出图任务单44', '2026-12-26-出图任务单51', '2026-12-27-出图任务单60'))  # 44～47 是小游戏屋的，48 是阳光银行的，49 是小游戏第二辑的，50 是造桥的
    js = f"import {{ BADGES }} from '{ROOT}/public/js/data.js'; console.log(JSON.stringify(BADGES.map((b) => [b.key, b.name, b.tier])))"
    by = {n: (k, t) for k, n, t in json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js]))}
    out = {}
    for sec in re.split(r'^### ', doc, flags=re.M)[1:]:
        m = re.match(r'(?:\d+\. )?medal_(\d+)', sec)
        if not m: continue  # 任务单 44 里别的图也有「左上右上」的表
        ls = re.findall(r'^\| (左上|右上|左下|右下) \| (.+?) \| (.+?) \|', sec, re.M); ti = re.match(r'(?:\d+\. )?medal_\d+[\s　]+(.+)', sec)
        if not ls and ti: ls = [(q, n, by.get(n, ('', ''))[1]) for q, n in zip(('左上', '右上', '左下', '右下'), ti[1].strip().split('、'))]  # 没有表的（任务单 51）按标题里的先后
        for pos, name, tier in ls:
            if name not in by: print('✗ 没有这个成就', m[1], name); continue
            if by[name][1] != tier: print('✗ 档次不一样', name, tier, by[name])
            out.setdefault(m[1], {})[('左上', '右上', '左下', '右下').index(pos)] = by[name][0]
    return out
def src(no): return f"{ROOT}/art-inbox/{'2026-12-27-medal' if no == '50' else '2026-12-26-bank' if no == '48' else '2026-12-26-medal' if int(no) > 43 else '2026-12-23-medal'}/medal_{no}.png"
def cut(job):
    no, keys = job; aw = load('ship-awaken'); fx = load('ship-dgfx')
    rgb = np.asarray(Image.open(src(no)).convert('RGB')); a = np.asarray(aw.unwhite(rgb, solid=True)); H, W = a.shape[:2]
    lab, n = ndimage.label(a[..., 3] > 40); sz = np.bincount(lab.ravel()); cs = ndimage.center_of_mass(np.ones_like(lab), lab, range(1, n + 1)); q = np.zeros(n + 1, int) - 1; msg = []
    for i, (cy, cx) in enumerate(cs, 1):
        if sz[i] >= 30: q[i] = (cy > H / 2) * 2 + (cx > W / 2)
    for k, key in sorted(keys.items()):
        m = ndimage.binary_dilation(q[lab] == k, iterations=2); ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        p = a[y0:y1, x0:x1].copy(); p[..., 3] = np.where(m[y0:y1, x0:x1], p[..., 3], 0); h, w = p.shape[:2]
        if max(h, w) > W * .56: msg.append(f'✗ {key} 太大，可能粘在一起')
        d = max(h, w); c = Image.new('RGBA', (d, d)); c.paste(Image.fromarray(p), ((d - w) // 2, (d - h) // 2)); im = fx.shrink(c, S)
        im.save(f'{OUT}/{key}.webp', quality=86, method=6)
    return f'✓ {no} ' + ' '.join(keys[k] for k in sorted(keys)) + ' ' + ' '.join(msg)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); t = table(); jobs = [(n, k) for n, k in sorted(t.items()) if os.path.exists(src(n)) and (not sys.argv[1:] or n in sys.argv[1:])]
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(cut, jobs): print(r)
