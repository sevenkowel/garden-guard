#!/usr/bin/env python3
"""新地下城统一调色（12-27 用户：饱和度太高、装备看着都太好太炫）。
python3 scripts/tone-dun.py [名字开头…]   约 20 秒；切完图再跑，压过的记在 tone-dun.json，不会压两遍
越艳的压得越多，灰的不动；技能特效（fx_*）、大招不动，让它们是画面里最亮的。改力度改 RULE（要从没压过的图重来：先重切或从 git 拿回原图）"""
import sys, json, hashlib, glob, os
import numpy as np
from PIL import Image
D = 'public/sprites/dun/'; LOG = 'scripts/tone-dun.json'
# 名字开头：(颜色收多少, 亮度乘多少)。先写的先算
RULE = [
    (('ui_slot',), 'slot'), (('ui_btn_',), (0.52, 0.86)), (('ui_panel_',), 'panel'),
    (('ic_base', 'ic_skill', 'btn'), (0.18, 1)), (('ic_mat', 'ic_medal', 'loot'), (0.34, 0.96)), (('ic_z',), (0, 1.38)), (('ic_',), (0, 1.14)), (('wp_',), (0.4, 0.95)),
    (('pg_',), (0.5, 0.66)), (('map',), (0.46, 0.88)), (('t_',), (0.42, 0.88)), (('npc_',), (0.3, 0.96)),
    (('bg_', 'f1_', 'f2_', 'i1_', 'i2_', 's1_', 's2_', 'w1_', 'w2_', 'z1_', 'z2_'), (0.42, 0.9)),
    (('front', 'props', 'gate', 'i_front', 's_front', 'w_front', 'z_front', 'i_props', 's_props', 'w_props', 'z_props', 'i_door', 's_door', 'w_door', 'z_door'), (0.38, 0.92)),
]
# 格子：全用最素的那个铁框，只染一点颜色分品质（和 ui.js 的 QCOL 一个色）；没有宝石、翅膀、彩虹
QC = [None, (92, 142, 196), (140, 108, 190), (196, 104, 146), (206, 128, 62), (214, 178, 78), (112, 196, 196)]
def tone(a, k, v):
    f = a[..., :3].astype(float); g = (f * (0.3, 0.59, 0.11)).sum(-1, keepdims=True); mx = f.max(-1, keepdims=True); s = (mx - f.min(-1, keepdims=True)) / np.maximum(mx, 1)
    a[..., :3] = np.clip((g + (f - g) * (1 - k * (0.45 + 0.55 * s))) * v, 0, 255); return a
def slot(a):
    h = a.shape[0]; n = a.shape[1] // h; base = a[:, :h].copy(); out = a.copy()
    for q in range(n):
        c = base.copy()
        if q < len(QC) and QC[q]:
            g = (c[..., :3] * (0.3, 0.59, 0.11)).sum(-1, keepdims=True); y, x = np.mgrid[0:h, 0:h]; rim = (g[..., 0] > 38)[..., None]
            c[..., :3] = np.where(rim, np.clip(g / 150 * np.array(QC[q]) * 0.92 + 8, 0, 255), c[..., :3])
            d = np.maximum(abs(x - h / 2), abs(y - h / 2)) / (h / 2); m = (~rim[..., 0] & (c[..., 3] > 200)); c[..., :3] = np.where(m[..., None], np.clip(np.array(QC[q]) * (0.1 + 0.2 * d[..., None] ** 3) + (12, 14, 20), 0, 255), c[..., :3])
        elif q == 0:
            m = (c[..., :3].max(-1) < 38) & (c[..., 3] > 200); c[..., :3] = np.where(m[..., None], (22, 25, 33), c[..., :3])
        else: c = tone(a[:, q * h:(q + 1) * h].copy(), 0.4, 0.9)
        out[:, q * h:(q + 1) * h] = c
    return out
def panel(a):
    f = a[..., :3].astype(float); navy = (f[..., 2] > f[..., 0] * 1.6) & (f.max(-1) < 95); a = tone(a, 0.52, 0.86); g = f[..., 2][..., None] / 60
    a[..., :3] = np.where(navy[..., None], np.clip(np.array((24, 28, 39)) * (0.75 + 0.25 * g), 0, 255), a[..., :3]); return a
def md(p): return hashlib.md5(open(p, 'rb').read()).hexdigest()
log = json.load(open(LOG)) if os.path.exists(LOG) else {}; only = sys.argv[1:]; n = 0
for p in sorted(glob.glob(D + '*.webp')):
    k = os.path.basename(p)[:-5]; r = (0.4, 0.92) if k.endswith('_card') else next((r for q, r in RULE if k.startswith(q)), None)
    if not r or (only and not k.startswith(tuple(only))) or log.get(k) == md(p): continue
    im = Image.open(p); al = im.mode == 'RGBA'; a = np.array(im.convert('RGBA')); a = slot(a) if r == 'slot' else panel(a) if r == 'panel' else tone(a, *r)
    Image.fromarray(a if al else a[..., :3]).save(p, quality=88 if al else 84, method=5); log[k] = md(p); n += 1
json.dump(dict(sorted(log.items())), open(LOG, 'w'), indent=0); print(f'✓ 调了 {n} 张')
