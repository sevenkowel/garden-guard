#!/usr/bin/env python3
"""任务单 54（2026-12-26 晚）：旧特效 8、旧装备 10、青青世界地图底 3。
  python3 -W ignore scripts/ship-fill.py [名字…]      几张一起切，约 20 秒，原图在 art-inbox/2026-12-26-fill/
特效：黑底四格切成 <名字>_f0…f3，同名那张 = BEST 里最满的一格（画法见 art.js 的 FXF）。装备：抠白底，圈里、绳子里的白也挖掉。"""
import sys, os, importlib.util
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SP = f'{ROOT}/public/sprites'; LAN = Image.LANCZOS
SRC = next((p for p in (f'{ROOT}/art-inbox/2026-12-26-fill', (os.environ.get('GG_MAIN') or os.path.dirname(os.popen(f'git -C "{ROOT}" rev-parse --path-format=absolute --git-common-dir 2>/dev/null').read().strip())) + '/art-inbox/2026-12-26-fill') if os.path.isdir(p)), '')
def load(n):
    sp = importlib.util.spec_from_file_location(n.replace('-', '_'), f'{ROOT}/scripts/{n}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
# 名字 → (同名那张用第几格, 裁法, 上下翻)。sq 围着正中心裁成方的；wide 贴地的一圈，按每格自己的中心对齐；foot 从上到下的，底边对齐
FX = dict(fx_poof=(1, 'sq', 0), fx_slash=(1, 'sq', 1), fx_slash_crit=(1, 'sq', 0), fx_ground_ring=(2, 'wide', 0), fx_mf_crack=(1, 'sq', 0), fx_mf_sweep=(1, 'sq', 0), fx_mf_bolt=(1, 'foot', 0), fx_mf_wave=(2, 'sq', 0))
EQ = 'cloth_cloak hat_flower neck_acorn neck_seed ring_flower ring_leaf ring_seed shoe_boots weapon_can weapon_slingshot'.split()
def save(im, f, q=86): im.save(f'{SP}/{f}.webp', quality=q, method=6); os.chmod(f'{SP}/{f}.webp', 0o644)
def fx(k):
    best, how, flip = FX[k]; a = np.asarray(Image.open(f'{SRC}/{k}.png').convert('RGB')); H, W = a.shape[0] // 2, a.shape[1] // 2
    cs = [Image.fromarray(C.cut(a[j * H:(j + 1) * H, i * W:(i + 1) * W].copy(), False)) for j in (0, 1) for i in (0, 1)]
    if flip: cs = [c.transpose(Image.FLIP_TOP_BOTTOM) for c in cs]
    bs = [c.getchannel('A').point(lambda v: 255 if v > 50 else 0).getbbox() for c in cs]
    if how == 'wide':  # 每格按自己那一圈的中心放
        w = max(b[2] - b[0] for b in bs) + 8; h = max(b[3] - b[1] for b in bs) + 8; box = [((b[0] + b[2] - w) // 2, (b[1] + b[3] - h) // 2) for b in bs]
    elif how == 'foot': w = int(max(max(W / 2 - b[0], b[2] - W / 2) for b in bs) * 2 + 8); top = min(b[1] for b in bs) - 4; h = max(b[3] for b in bs) + 4 - top; box = [((W - w) // 2, top)] * 4
    else: w = h = int(max(max(W / 2 - b[0], b[2] - W / 2, H / 2 - b[1], b[3] - H / 2) for b in bs) * 2 + 8); box = [((W - w) // 2, (H - h) // 2)] * 4
    s = 384 / max(w, h); out = []
    for c, (x, y) in zip(cs, box): q = Image.new('RGBA', (w, h)); q.paste(c, (-x, -y)); out.append(q.resize((round(w * s), round(h * s)), LAN))
    save(out[best], f'battle/{k}'); [save(im, f'battle/{k}_f{i}', 84) for i, im in enumerate(out)]; return f'{k} {out[0].size}'
def eq(k):
    im = RD.clear('eq_' + k); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()); s = 184 / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), LAN)
    q = Image.new('RGBA', (192, 192)); q.alpha_composite(im, ((192 - im.width) // 2, (192 - im.height) // 2)); save(q, f'icons/eq_{k}', 88); return 'eq_' + k
def job(n): return fx(n) if n in FX else eq(n[3:])
C = load('ship-1225').C; RD = load('ship-road'); RD.SRC = SRC
if __name__ == '__main__':
    pick = sys.argv[1:]; ok = lambda n: os.path.exists(f'{SRC}/{n}.png') and (not pick or n in pick)
    with ProcessPoolExecutor(5) as p: print(*p.map(job, [k for k in [*FX, *('eq_' + e for e in EQ)] if ok(k)]), sep='\n')
    if any(ok('mb_' + n) for n in ('land', 'sky', 'deep')): print('地图底图在 scripts/dig-map.py 里切')
