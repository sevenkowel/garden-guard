#!/usr/bin/env python3
"""新地下城的海边镇子（12-29 用户选的 A1，远处加城堡）：python3 -W ignore scripts/dun-town.py [名字…]   约 6 秒
从 art-inbox/2026-12-29-townart/ 切成 public/sprites/dun/th_<谁>.webp（十间铺子、gate 城门、castle 城堡、far 天和海、road 地面、rail 栏杆）。
H 是画面里多高（390 高的单位），存的时候放大 Z 倍；town.js 的 HK = 1 / Z。洋红底抠掉，边上沾的粉色也去掉；紫窗户离底远，不动。"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); S = 'art-inbox/2026-12-29-townart/'; D = 'public/sprites/dun/th_'; Z = 2.4
H = {'guard': 195, 'sage': 265, 'smith': 252, 'trader': 190, 'maker': 200, 'gem': 218, 'witch': 300, 'keeper': 215, 'chief': 275, 'captain': 196, 'gate': 312, 'castle': 150, 'rail': 44}
only = sys.argv[1:]; rd = lambda n: np.asarray(Image.open(S + n + '.png').convert('RGB')).astype(float)
def key(f, n):
    m = np.minimum(f[..., 0], f[..., 2]) - f[..., 1]; core = m > 190; far = nd.distance_transform_edt(~core); R = np.full(m.shape, 4.)
    if n == 'smith': R[:int(m.shape[0] * .2)] = 40  # 烟是半透明的，整团都去粉
    e = far <= R; al = np.where(core, 0, np.where(e, 1 - np.clip((m - 12) / 200, 0, 1), 1)); ex = np.where(e, np.maximum(m, 0), 0)[..., None]
    g = np.where(ex > 0, f - ex * np.array((1, 0, 1)), f); al = np.where(far <= 1.2, al * .55, al); return np.dstack([g, al * 255])
for n, h in H.items():
    if only and n not in only: continue
    f = rd(n); f = f[264:452, 160:2016] if n == 'rail' else f; a = key(f, n); lb, c = nd.label(a[..., 3] > 60); z = nd.sum(a[..., 3] > 60, lb, range(1, c + 1)); a[..., 3] *= np.isin(lb, [0] + [i + 1 for i in range(c) if z[i] > 300])
    y = np.where((a[..., 3] > 60).sum(1) > 3)[0]; x = np.where((a[..., 3] > 60).sum(0) > 3)[0]; x0, x1 = (0, a.shape[1]) if n == 'rail' else (x[0], x[-1] + 1); a = a[y[0]:y[-1] + 1, x0:x1]
    a[..., :3] *= a[..., 3:] / 255; k = h * Z / a.shape[0]; q = np.dstack([np.asarray(Image.fromarray(a[..., i].astype(np.float32)).resize((round(a.shape[1] * k), round(h * Z)), Image.LANCZOS)) for i in range(4)]); q[..., :3] /= np.maximum(q[..., 3:] / 255, .02)
    Image.fromarray(q.clip(0, 255).astype(np.uint8)).save(D + n + '.webp', quality=88, method=6); print(n, q.shape[1], q.shape[0], '宽', round(q.shape[1] / Z))
if not only or 'far' in only: Image.open(S + 'far.png').convert('RGB').resize((1900, 633), Image.LANCZOS).save(D + 'far.webp', quality=88, method=6)
if not only or 'road' in only:  # 石板缝再收一点（用户嫌花）：明暗差留七成；左右深浅抹匀，两头叠着过渡，接起来看不出缝
    f = rd('road')[264:]; b = nd.gaussian_filter(f, (30, 60, 0)); m = b.mean(1, keepdims=True); f[22:] = (m + (f - b) * .7)[22:]; n = 150; t = np.linspace(0, 1, n)[None, :, None]; f[:, :n] = f[:, -n:] * (1 - t) + f[:, :n] * t; f = f[:, :-n]; Image.fromarray(f.clip(0, 255).astype(np.uint8)).resize((1676, 381), Image.LANCZOS).save(D + 'road.webp', quality=88, method=6)
