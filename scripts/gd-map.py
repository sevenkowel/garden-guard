#!/usr/bin/env python3
# 主角和小游戏新怪的图登记：python3 -W ignore scripts/gd-map.py（约 5 秒；ship-gd.py、gd-hand.py 重跑以后要跟着跑）
#   从 public/sprites/gd/map.json、hand.json 写成 public/js/play/gd-map.js（别手改）：GD {图名: [几格, 一格宽, 一格高, 脚底中间 x, 脚底 y, [每一格头顶离脚底多高]]}，GRIP {图名: [每一格握武器的拳头 [x, y, 角度] 或 0]}
import json
from pathlib import Path
import numpy as np
from PIL import Image
R=Path(__file__).resolve().parent.parent;D=R/'public/sprites/gd';M=json.loads((D/'map.json').read_text());J=json.loads((D/'hand.json').read_text());G={}
for n,m in sorted(M.items()):
    a=np.asarray(Image.open(D/f'{n}.webp').convert('RGBA'))[:,:,3]>90;T=[]
    for i in range(m['n']):
        y=np.where(a[:,i*m['w']:(i+1)*m['w']].any(1))[0];T.append(int(m['ay']-y[0]) if len(y) else 0)
    G[n]=[m['n'],m['w'],m['h'],m['ax'],m['ay'],T]
P={n:[[round(h[0]),round(h[1]),h[2]] if h else 0 for h in L] for n,L in sorted(J.items())}
js=lambda o:'{\n'+''.join(f"  {k}: {json.dumps(v,separators=(', ',': '))},\n" for k,v in o.items())+'}'
(R/'public/js/play/gd-map.js').write_text(f"// 由 scripts/gd-map.py 生成，别手改：图在 public/sprites/gd/，怎么用看 gd.js\nexport const GD = {js(G)};\nexport const GRIP = {js(P)};\n");print(len(G),'张',len(P),'张有握位')
