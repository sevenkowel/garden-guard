#!/usr/bin/env python3
"""量植物、皮肤六格：站着那格和原来差多少、动作幅度够不够
  python3 -W ignore scripts/plant-measure.py [名字…]   皮肤写 皮_名字；不写就量全部登记过的
高 = 站着那格比原来高几成；身 = 面积开方比原来大几成（拿长枪、举旗子的看这个）；动 = 轮廓有多少变了（站→蓄满、蓄满→出手、站→出手，0 是完全一样），最大那个不到 0.34 的手机上看不出在动"""
import json, os, re, sys
import numpy as np
from PIL import Image
S = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; P = S + 'public/sprites/'; SK = {s['k']: s['p'] for s in json.load(open(S + 'scripts/plant-skins.json'))}
t = open(S + 'public/js/learn/foe-art.js').read(); own = set(re.findall(r"'plants/([a-z0-9_]+)'", open(S + 'public/js/redraw.js').read()))
A = sys.argv[1:] or re.findall(r'(\w+): \[', re.search(r'PLANTS = \{(.*?)\};', t)[1]) + ['皮_' + k for k in re.findall(r'(\w+): \[', (re.search(r'SKINS = \{(.*?)\};', t) or [0, ''])[1])]
def al(f, Z):  # 摆到同一块大画布上（脚底线对齐）
    a = np.asarray(Image.open(f).convert('RGBA'))[..., 3] > 60; n = a.shape[0]; o = np.zeros((900, 900), bool); y = 760 - round(n * .85); x = 450 - n // 2; o[y:y + n, x:x + n] = a; return o
V2 = set(re.search(r"V2 = new Set\('([^']*)'", open(S + 'public/js/learn/foe-pose.js').read())[1].split())  # 又重画过的存成 <名字>_v2_p0…
bad = []
for k in A:
    b = f"skins/{k[2:]}_{SK[k[2:]]}" if k.startswith('皮_') else f'plants/{k}'; old = b + ('_idle' if k.startswith('皮_') else ('_own2' if k == 'clay_nut' else '_own') if k in own else '') + '.webp'
    Z = Image.open(P + old).width; O = al(P + old, Z); F = [al(f'{P}{b}{"_v2" * (k in V2)}_p{i}.webp', Z) for i in range(6)]; h = lambda m: np.ptp(np.nonzero(m.any(1))[0]) + 1
    d = lambda a, c: 1 - (a & c).sum() / (a | c).sum(); hh = h(F[0]) / h(O) - 1; ss = np.sqrt(F[0].sum() / O.sum()) - 1; m = [d(F[0], F[2]), d(F[2], F[3]), d(F[0], F[3])]
    w = (' 大小' if abs(hh) > .03 or abs(ss) > .04 else '') + (' 动得少' if max(m) < .34 else ''); print(f'{k:22s} 高 {hh:+.1%} 身 {ss:+.1%} 动 ' + ' '.join(f'{v:.2f}' for v in m) + w); w and bad.append(k)
print('要看', bad)
