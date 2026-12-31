#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海小怪新图和规则对不对得上（只量，不改；约 5 秒）：python3 -W ignore scripts/foe-check.py [怪…]
数字都是手机横屏上的像素。规则里的数抄自 public/js/dun/core.js 的 FOE（只读）：h 多高、w 多宽、sp 走多快、box 出手够得着多远；血条画在离脚 h+12 的地方
打印：身子从脚中间往前、往后各多宽（新 / 旧）；规则认到哪里（孩子的刀尖到怪的脚中间，w*0.6）；出招那一下武器伸到哪、规则打到哪；哪几张高过血条；走路每张脚踩住的地方差几个像素"""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = Path(__file__).resolve().parent.parent; F = {'grunt': dict(h=104, w=24, sp=96, box=104), 'stump': dict(h=136, w=32, sp=62, box=126), 'shaman': dict(h=132, w=24, sp=74, box=0)}; ORD = 'fswiz'; LH = {'grunt': 150, 'stump': 180, 'shaman': 180}
def wide(A, x0):  # 身子（去掉细的武器）离 x0 往后、往前多远
    m = nd.binary_opening(A, iterations=max(3, A.shape[0] // 34)); m = m if m.any() else A; q = m.sum(0); c = np.where(q > A.shape[0] * 0.12)[0]; return x0 - c.min(), c.max() - x0
def old(w):
    k = w.split('_')[1]; a = np.array(Image.open(R / f'scripts/mini-test/out/dun/look/{k}.jpg').convert('RGB')).astype(int); ch = LH[k] * 1.45; cw = LH[k] * 1.45; r = ORD.index(w[0]); q = a[int(r * ch) + 16:int((r + 1) * ch) - int(LH[k] * .12) - 2, :int(cw)]; A = np.abs(q - np.array([143, 174, 158])).sum(-1) > 70; l, f = wide(A, cw / 2); s = F[k]['h'] / LH[k]; return l * s, f * s
def one(w):
    T = json.loads((R / f'scripts/dunfoe/{w}.json').read_text()); P = T['P']; k = w.split('_')[1]; q = F[k]; z = q['h'] / T['H']; im = np.array(Image.open(R / f'public/sprites/dun/mp_{w}.webp').convert('RGBA'))[..., 3] > 128
    g = lambda n: im[P[n][2]:P[n][2] + P[n][4], P[n][1]:P[n][1] + P[n][3]]; b, f = (v * z for v in wide(g('i0'), P['i0'][5])); ob, of = old(w); out = [f"{w} 身子往前 {f:.0f}（旧 {of:.0f}）往后 {b:.0f}（旧 {ob:.0f}）；规则认前后各 {q['w'] * .6:.0f}"]
    if 'a2' in P: out.append(f"出招伸到 {(P['a2'][3] - P['a2'][5]) * z:.0f}" + (f"，规则打到 {q['box']}" if q['box'] else ''))
    hi = [(n, round(p[6] * z - q['h'])) for n, p in P.items() if n[0] in 'iwtaobgcx' and p[6] * z > q['h'] + 8]; out.append('高过血条：' + (' '.join(f'{n}+{v}' for n, v in hi) or '没有'))
    if 'w0' in P: st = [((abs(P[n][8] - P[n][7]))) * z for n in ('w0', 'w3')]; out.append(f'步子 {st[0]:.0f}、{st[1]:.0f}，走一圈 {sum(st) / q["sp"]:.2f} 秒')
    print(' | '.join(out))
if __name__ == '__main__': [one(w) for w in (sys.argv[1:] or sorted(f.stem for f in (R / 'scripts/dunfoe').glob('?_[gs]*.json')))]
