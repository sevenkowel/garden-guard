#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""技能页左边站着的主角，大一倍的零件图（12-31）：python3 -W ignore scripts/ship-dunbig.py [sword|gun|fist …]（约 10 秒）
平板上人画出来比 sword.webp、gun.webp、fist.webp 里的原尺寸大，硬放大会糊，所以从同一批原图再出一张 <职业>_x2.webp。
排法和小的那张一模一样，坐标正好乘 2，不用另记表：每一件按转轴对齐贴上去。重切了小的，要跟着重跑。只有技能页在屏幕够大时才下（ui.js 的 ui.hero）
原图不在仓库里：默认找 art-inbox，也可以用环境变量 DUN_ART 指"""
import importlib.util, json, os, sys
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
sp = importlib.util.spec_from_file_location('duncls', R + 'scripts/ship-duncls.py'); C = importlib.util.module_from_spec(sp); sp.loader.exec_module(C); S = C.S
P = json.loads(open(R + 'public/js/dun/parts.js', encoding='utf8').read().split('ART = ')[1].rstrip().rstrip(';'))['FIG']; Z = 2; NOW = ''
def pack(got, name, W=1000, q=90):  # 换掉切图脚本最后「排成一张」那一步：照小图的位置贴
    sm = Image.open(f'{S.OUT}{NOW}.webp').convert('RGBA'); T = Image.new('RGBA', (sm.width * Z, sm.height * Z))
    for n, (p, pt) in got.items():
        if n not in P[NOW]: continue
        o = P[NOW][n]; T.alpha_composite(p, (max(0, round(Z * (o[0] + o[4]) - pt[0])), max(0, round(Z * (o[1] + o[5]) - pt[1]))))
        d = max(abs((pt[i] - pt[i % 2]) - Z * (o[4 + i] - o[4 + i % 2])) for i in range(min(len(pt), len(o) - 4)))
        if d > 4: print('  ✗', NOW, n, '关节对不上，差', round(d, 1))
    f = f'{S.OUT}{NOW}_x2.webp'; T.save(f, quality=86, method=6)
    a = np.array(T.resize(sm.size, Image.LANCZOS)).astype(float); b = np.array(sm).astype(float); m = (a[..., 3] > 200) & (b[..., 3] > 200); print(NOW, T.size, os.path.getsize(f) // 1024, 'KB，和小图每个点平均差', round(abs(a - b)[m][:, :3].mean(), 1)); return P[NOW]
def main():
    global NOW
    S.pack = pack; S.FIG['sword']['fig'] *= Z  # 三个人的零件都是照剑客那一件的大小缩的，这一个数放大一倍就都大一倍
    for k in sys.argv[1:] or ['sword', 'gun', 'fist']:
        NOW = k
        if k == 'sword': S.figs(k); continue
        F = C.FIX[k].get('extra', {}); F.update({q: F[q] * Z for q in ('w', 'len') if q in F}); C.WP[k][0] = (C.WP[k][0][0] * Z, *C.WP[k][0][1:]); C.fig(k)
if __name__ == '__main__': main()
