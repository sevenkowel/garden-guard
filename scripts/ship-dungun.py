#!/usr/bin/env python3
"""弩放出去以后的样子（2027-01-01）：从手里那张弩图（wd_<款>_bow）上擦掉弦、箭羽、箭头，存成 wb_<款>_bow；弦由游戏自己画，能弹、能颤、能拉回来
再把手炮、步枪、弩的火光、子弹、打中从上一版整张画的三张大图里挑出来，拼成一张小的 gf_gun。那三张大图不进仓库，放在 art-inbox/2027-01-01-枪手上一版/（wk_can|rfl|xbo.webp，格子在 位置.json）
  python3 -W ignore scripts/ship-dungun.py      约 2 秒；弩图换了、武器图重切了要重跑。位置写进 public/js/dun/big-art.js（别手改）"""
from PIL import Image, ImageDraw
import numpy as np, os, json
from scipy.ndimage import label, binary_dilation
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'sprites', 'dun')
OLD = os.path.join(R, '..', '..', '..', 'art-inbox', '2027-01-01-枪手上一版'); lack = [n for n in ('位置.json', 'wk_can.webp', 'wk_rfl.webp', 'wk_xbo.webp') if not os.path.exists(os.path.join(OLD, n))]
if lack: raise SystemExit('✗ 缺原料，什么都没改：art-inbox/2027-01-01-枪手上一版/ 里少了 ' + '、'.join(lack) + '。这是枪手上一版的大图，不进仓库，要从留着原图的那台电脑拷过来')
Y = {'b': 132, 'f': 179.5, 's': 189, 'w': 175, 'i': 181, 'z': 182}  # 箭杆在哪一条线上
# 弦：上头挂在哪儿、上头卡在哪儿、下头卡在哪儿、下头挂在哪儿
S = {'b': [(232, 16), (157, 116), (164, 172), (232, 281)], 'f': [(215, 25), (152, 166), (160, 224), (215, 368)], 's': [(200, 26), (152, 174), (157, 238), (200, 384)], 'w': [(199, 17), (152, 159), (157, 220), (199, 367)], 'i': [(212, 19), (153, 161), (158, 225), (212, 368)], 'z': [(202, 15), (152, 165), (157, 224), (202, 378)]}
BOW = {}
for g in 'bfswiz':
    im = Image.open(f'{R}/wd_{g}_bow.webp').convert('RGBA'); a = np.array(im); h, w = a.shape[:2]; y = Y[g]; t0, n0, n1, t1 = S[g]
    m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m); at = lambda p, q, u: (p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u)
    L = np.hypot(t0[0] - n0[0], t0[1] - n0[1]); u = 10 / L
    d.line([at(t0, n0, u), at(t0, n0, 1.04)], fill=255, width=17); d.line([at(t1, n1, u), n1], fill=255, width=17)
    # 箭羽盖住的枪托：把下面的木纹往上挪一截补上，再描一道深色边
    yi = int(y); x0, x1 = 118, 178; a[yi + 5:yi + 16, x0:x1] = np.where(a[yi + 16:yi + 27, x0:x1, 3:] > 200, a[yi + 16:yi + 27, x0:x1], a[yi + 5:yi + 16, x0:x1]); a[yi + 4:yi + 7, x0:x1] = [28, 22, 24, 255]
    d.polygon([(112, y - 22), (174, y - 22), (178, y - 6), (178, y + 3), (112, y + 3)], fill=255)  # 箭羽
    d.polygon([(319, y - 17), (382, y - 9), (382, y + 9), (319, y + 17)], fill=255)  # 箭头
    d.rectangle([98, y + 3, 118, y + 6], fill=0)
    k = np.array(m) > 0
    a[k, 3] = 0; lb, n = label(a[..., 3] > 60); big = np.bincount(lb.ravel())[1:].argmax() + 1; a[~binary_dilation(lb == big, iterations=2), 3] = 0; out = Image.fromarray(a); out.save(f'{R}/wb_{g}_bow.webp', quality=90, method=6)
    mx, my = at(t0, n0, 0.5); q = np.array(im)[int(my) - 3:int(my) + 4, int(mx) - 3:int(mx) + 4, :3].reshape(-1, 3); c = [int(v) for v in q[q.sum(1).argsort()[-8:]].mean(0)]
    BOW[g] = [t0[0] - 6, t0[1] - 6, t1[1] - 6, n0[0] - 6, round(y - 6, 1), '%d,%d,%d' % tuple(c)]
art = json.load(open(os.path.join(OLD, '位置.json'))); Z = 0.75; cells = []
for k in ('can', 'rfl', 'xbo'):
    fx = art[k]['fx']; im = Image.open(f'{OLD}/wk_{k}.webp').convert('RGBA')
    for n, (x, y, w, h) in enumerate(fx): cells.append((k, n, im.crop((x, y, x + w, y + h)).resize((round(w * Z), round(h * Z)), Image.LANCZOS)))
W = 1200; x = y = row = 2; FX = {}; at = []
for k, n, c in sorted(cells, key=lambda q: -q[2].height):
    if x + c.width + 2 > W: x = 2; y += row + 4; row = 0
    at.append((c, x, y)); FX.setdefault(k, {})[n] = [x, y, c.width, c.height]; row = max(row, c.height); x += c.width + 4
S2 = Image.new('RGBA', (W, y + row + 2)); [S2.paste(c, (x, y)) for c, x, y in at]; S2.save(f'{R}/gf_gun.webp', quality=88, method=6)
js = '// 手炮、步枪、弩的火光和子弹在 gf_gun 的哪儿，弩的弦挂在哪儿：scripts/ship-dungun.py 自动写的，别手改\nexport const GFX = ' + json.dumps({k: [v[i] for i in range(len(v))] for k, v in FX.items()}, separators=(',', ':')) + ';\nexport const BOW = ' + json.dumps(BOW, separators=(',', ':')) + '; // 弦：x、上头、下头、拉满卡在哪儿、箭杆那条线、颜色\n'
open(os.path.join(R, '..', '..', 'js', 'dun', 'big-art.js'), 'w').write(js); print(S2.size, js)
