"""万象进化：每只怪一行的朝向总表。左边是主角在左，右边是主角在右，怪都要朝着主角。
先录：SNAP=文件夹 FOES=rat,king1 node scripts/mini-test/evo-film.mjs face 输出.mp4（可以分几次录，存进同一个文件夹）
再拼：python3 scripts/evo-face-sheet.py 文件夹 输出.jpg [怪,怪]"""
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1:3]; only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
js = "import('./public/js/evo/data.js').then(d=>{const r=[];const a=(k,D,t)=>r.push([k,D.n,t,D.mv?[...new Set(D.mv)]:0]);for(const k in d.POOL)a(k,d.POOL[k],'小怪');for(const k in d.BIG)a(k,d.BIG[k],d.BIG[k].boss?'大王':'强力怪');for(const k in d.DUNS)a(k,d.DUNS[k].big,'副本大王');console.log(JSON.stringify(r))})"
rows = [r for r in json.loads(subprocess.check_output(['node', '-e', js], cwd=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))) if not only or r[0] in only]
NAME = {'walk': '走', 'hurt': '挨打', 'down': '倒下', 'bolt': '落雷', 'ring': '放一圈', 'goo': '丢泥', 'swing': '挥', 'dash': '冲', 'charge': '冲', 'call': '叫帮手', 'pack': '叫狼群', 'dark': '关灯', 'split': '分身', 'pull': '流沙', 'coil': '盘成圈', 'dive': '钻出来'}
TWO = {'bolt', 'ring', 'goo', 'swing', 'dash', 'charge'}
def cells(r):
    if not r[3]: return ['walk', 'hurt', 'down']
    return ['walk'] + [f'{m}{i}' for m in r[3] for i in range(2 if m in TWO else 1)]
CW, CH, LB, GAP = 186, 140, 130, 26
cols = max(len(cells(r)) for r in rows); small = lambda r: not r[3]; cw = lambda r: 264 if small(r) else CW; n_ = lambda r: 3 if small(r) else cols # 小怪的格子宽一点、拉近一点
W = LB + max(cw(r) * n_(r) for r in rows) * 2 + GAP; font = lambda n: ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', n)
S = Image.new('RGB', (W, 44 + CH * len(rows)), '#23323a'); d = ImageDraw.Draw(S); miss = []
d.text((LB + 10, 10), '主角在左边，怪要朝左', font=font(22), fill='#ffd977'); d.text((LB + cw(rows[0]) * n_(rows[0]) + GAP + 10, 10), '主角在右边，怪要朝右', font=font(22), fill='#ffd977')
for y, r in enumerate(rows):
    top = 44 + y * CH
    if y and small(rows[y - 1]) and not small(r): d.rectangle((0, top - 2, W, top + 2), fill='#ffd977')
    d.line((0, top, W, top), fill='#4b6470'); d.text((8, top + 40), r[1], font=font(18), fill='white'); d.text((8, top + 66), f'{r[2]} {r[0]}', font=font(12), fill='#9fb6c0')
    for s, side in enumerate('LR'):
        for x, c in enumerate(cells(r)):
            f = os.path.join(src, f'{r[0]}_{side}_{c}.jpg')
            if not os.path.exists(f): miss.append(os.path.basename(f)); continue
            im = Image.open(f).convert('RGB'); w, h = im.size; C = cw(r); k = min(w * (0.4 if small(r) else 0.74), h * C / CH) # 只留主角和怪这半边
            hh = k * CH / C; Q = 0.2 if small(r) else 0.32; x0 = w / 2 - k * Q if side == 'L' else w / 2 - k * (1 - Q); y0 = max(0, min(h - hh, h * 0.68 - hh * 0.8)); im = im.crop(tuple(map(int, (x0, y0, x0 + k, y0 + hh)))).resize((C - 3, CH - 3), Image.LANCZOS)
            px = LB + s * (C * n_(r) + GAP) + x * C; S.paste(im, (px, top + 2)); t = NAME.get(c.rstrip('01'), c); d.rectangle((px, top + 2, px + 14 * len(t) + 8, top + 20), fill='#23323a'); d.text((px + 4, top + 4), t, font=font(13), fill='white')
S.save(out, quality=88); print(f'{"✗ 少 " + str(len(miss)) + " 格：" + " ".join(miss[:12]) if miss else "✓ 一格不少"}，{len(rows)} 行 → {out}'); sys.exit(1 if miss else 0)
