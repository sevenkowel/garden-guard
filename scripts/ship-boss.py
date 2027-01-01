#!/usr/bin/env python3
"""老 Boss 重画的图接进游戏（2026-12-31，任务单 docs/design/2026-12-31-老Boss重画.md）
用法：python3 scripts/ship-boss.py [名字…]        原图在 art-inbox/2026-12-31-boss/（别处用 BOSS_SRC=文件夹）；不写名字就把到了的全切一遍
      python3 scripts/ship-boss.py 看 [名字…]     只拼检查图到 scripts/mini-test/out/boss/，不写进游戏
原图：out/姿势A_<名字>.png（3×2：待机、走路 1～4、挨打）、out/姿势B_<名字>.png（蓄力、砸下、收回、发怒、大吼、倒下），已经是透明底
      冰箱大王（ice）走路第 4 格 2027-01-01 重画过：原稿用 art-inbox/2027-01-01-skin/bosssrc/（BOSS_SRC 指过去），别拿老的姿势A_ice.png 重切
      每周那 8 个不上场打，只有 out/两张_<名字>.png（左右两格：平时、出招）
出图：sprites/<zombies|dungeon>/boss_<名字>_own.webp（待机）、_own_b.webp（砸下，给只认两张图的地方用）、_own_<姿势>.webp；然后登记进 redraw.js 和 boss-pose.js
大小：待机的身高、脚底（85%）、居中都和老图一样；别的姿势和待机同一个比例，伸出去的就把画布放大一圈，脚还在 85%。旧图不盖、不删"""
import os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = os.environ.get('BOSS_SRC') or f'{ROOT}/art-inbox/2026-12-31-boss'; SP = f'{ROOT}/public/sprites'; OUT = f'{ROOT}/scripts/mini-test/out/boss'
Z = 'king nightcap snail pillow phone tv chips bat mech giant batking kraken houqing hanba yinggou jiangchen clipper curlhorn stonefist bluemail'.split(); DG = 'cellar mush ice lava castle'.split()
A = ['idle', 'w1', 'w2', 'w3', 'w4', 'hurt']; B = ['wind', 'slam', 'rec', 'rage', 'roar', 'down']
N = 384; FOOT = 0.849; TALL = 0.79; WIDE = 0.92  # 和老图一样：高最多 0.79、宽最多 0.92、脚在 0.849
KB = {'mush': 0.9, 'king': 0.94, 'cellar': 0.93, 'ice': 1.04, 'lava': 0.855, 'castle': 0.81, 'houqing': 0.82, 'yinggou': 0.9, 'jiangchen': 0.9, 'hanba': 0.83}     # 第二张图里的人整体画大画小了：名字 → 再乘几倍，才和第一张一样大
SIZE = {('snail', 'slam'): 1.07, ('houqing', 'w1'): 0.88, ('houqing', 'w2'): 0.88, ('houqing', 'w4'): 0.87}   # 只有某一格画大了：(名字, 姿势) → 再乘几倍
MOVE = {('cellar', 'slam'): (0, 16), ('batking', 'hurt'): (72, 0), ('kraken', 'slam'): (-40, 0), ('kraken', 'rec'): (-45, 0), ('houqing', 'w3'): (0, -22), ('giant', 'slam'): (-30, 0), ('jiangchen', 'slam'): (-30, 0)}   # (名字, 姿势) → (往右几个像素, 往下几个像素)，按 384 的画布算；默认脚底贴地、身子中心对准
WIPE = {('mush', 'w4'): [(98, 248, 108, 253)]}   # 改图留下的小毛刺：(名字, 姿势) → 要擦掉的几块（成品图上的像素）
TONE = {('yinggou', 'w4'): 'w2'}   # 改图以后某一格颜色偏亮：(名字, 姿势) → 照哪一格调（紫、金、白三种颜色分开对平均值）
FAR = {('yinggou', 'w4'): ([(108, 383), (160, 380), (186, 362), (214, 386), (218, 400), (214, 460), (108, 460)], .84)}   # 远侧那条腿没压暗：(名字, 姿势) → (那一块的边，按原图一格 512 算；乘几倍)
# 2027-01-01 小游戏里也要打的 10 个补齐姿势（原图 art-inbox/2027-01-01-rest/out/姿A_<名>.png、姿B_<名>.png）：站着、出招那两张（_own、_own_b）不动，别的姿势照站着那张的身高、脚底对齐
MORE = 'snail pillow phone tv chips mech clipper curlhorn stonefist bluemail'.split(); SRC2 = f'{ROOT}/art-inbox/2027-01-01-rest'
TWO = 'nightcap bat'.split()  # 每周大王不上场打，只有平时、出招（两张_<名字>.png，左右两格）
FOLD = lambda k: 'dungeon' if k in DG else 'zombies'

LINE = {'tv': .455}   # 两张的分界不在正中（出招那张的爆米花飘过来了）：在整张图宽的几分之几
def cells(f, C=3, R=2, line=0):
    """按一块一块归格（重心落在哪格算哪格的），不按直线切：伸过线的手也完整"""
    m = np.asarray(Image.open(f).convert('RGBA')).copy(); a = m[:, :, 3]; a[a < 14] = 0; H, W = a.shape; L, n = nd.label(a > 40, np.ones((3, 3))); sz = nd.sum(a > 40, L, range(1, n + 1)); com = nd.center_of_mass(a > 40, L, range(1, n + 1)); out = []; grow = nd.grey_dilation(L, size=(5, 5))
    for i in range(C * R):
        r, c = divmod(i, C); ok = [j + 1 for j in range(n) if sz[j] >= 24 and int(com[j][0] * R / H) == r and (int(com[j][1] > W * line) if line else int(com[j][1] * C / W)) == c]; keep = np.isin(L, ok) | (np.isin(grow, ok) & (L == 0)); q = m.copy(); q[~keep] = 0; im = Image.fromarray(q); b = im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()
        if not b: sys.exit(f'✗ {f} 第 {i + 1} 格是空的')
        out.append((im, b))
    return out

def tone(im, ref):  # 颜色对到参照那一格：按色相分成紫 / 金 / 白，各自把深浅分布对齐（亮的对亮的、暗的对暗的）；深描边不动
    def part(m):
        h = np.asarray(Image.fromarray(m[:, :, :3]).convert('HSV')).astype(int); o = (m[:, :, 3] > 200) & (h[:, :, 2] > 90); s = h[:, :, 1]; q = (h[:, :, 0] > 185) & (h[:, :, 0] < 235); return [o & (s > 45) & q, o & (s > 90) & (h[:, :, 0] > 15) & (h[:, :, 0] < 45), o & (s < 46) & ~(q & (s > 45))]
    m = np.asarray(im).copy(); r = np.asarray(ref); d = np.zeros(m.shape[:2] + (3,)); w = np.zeros(m.shape[:2]); z = np.linspace(0, 100, 101)
    for x, y in zip(part(m), part(r)):
        if x.sum() > 200 and y.sum() > 200:
            w[x] = 1
            for c in range(3): v = m[:, :, c][x].astype(float); d[:, :, c][x] = np.interp(v, np.maximum.accumulate(np.percentile(v, z) + z * 1e-6), np.percentile(r[:, :, c][y], z)) - v
    k = nd.gaussian_filter(w, 1); d = np.stack([nd.gaussian_filter(d[:, :, c] * w, 1) / np.maximum(k, .05) * np.minimum(1, k) for c in range(3)], 2)  # 边上过渡一点，不出硬边
    m[:, :, :3] = np.clip(m[:, :, :3] + d, 0, 255); return Image.fromarray(m)

def far(im, i, poly, v):  # 远侧那条腿压暗
    g = Image.new('L', im.size); ImageDraw.Draw(g).polygon([(x + i % 3 * 512, y + i // 3 * 512) for x, y in poly], fill=255); k = nd.gaussian_filter(np.asarray(g) / 255., 1.2)[:, :, None]; m = np.asarray(im).copy(); m[:, :, :3] = m[:, :, :3] * (1 - k * (1 - v)); return Image.fromarray(m)

def mid(im, b):  # 身子中心：不透明像素的横向中位数，伸出去的手、尾巴影响小
    a = np.asarray(im.getchannel('A'))[b[1]:b[3]] > 60; w = a.sum(0).cumsum(); return float(np.searchsorted(w, w[-1] / 2))

def feet(im, b):  # 脚的中心：最底下一成那一条
    a = np.asarray(im.getchannel('A')) > 60; h = b[3] - b[1]; w = a[b[3] - max(4, h // 10):b[3]].sum(0).cumsum(); return float(np.searchsorted(w, w[-1] / 2))

def cut(k):
    two = k in TWO; fa, f = ((f'{SRC2}/out/姿A_{k}.png', f'{SRC2}/out/姿B_{k}.png') if k in MORE else (f'{SRC}/out/姿势A_{k}.png', f'{SRC}/out/姿势B_{k}.png')); P = dict(zip(['idle', 'slam'], cells(f'{SRC}/out/两张_{k}.png', 2, 1, LINE.get(k, 0)))) if two else dict(zip(A, cells(fa)))
    if not two and os.path.exists(f): P.update(zip(B, cells(f)))
    for (n, p), r in TONE.items():
        if n == k and p in P: P[p] = (tone(P[p][0], P[r][0]), P[p][1])
    for (n, p), (poly, v) in FAR.items():
        if n == k and p in P: P[p] = (far(P[p][0], A.index(p), poly, v), P[p][1])
    b = P['idle'][1]; s = min(N * TALL / (b[3] - b[1]), N * WIDE / (b[2] - b[0])); res = {}; off = mid(*P['idle']) - (b[0] + b[2]) / 2; ft = FOOT
    if k in MORE: o = Image.open(f'{SP}/{FOLD(k)}/boss_{k}_own.webp').convert('RGBA'); q = o.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox(); s = (q[3] - q[1]) / o.height * N / (b[3] - b[1]); ft = q[3] / o.height; off = (mid(o, q) - o.width / 2) * N / o.width / s
    for p, (im, b) in P.items():
        q = s * (KB.get(k, 1) if p in B else 1) * SIZE.get((k, p), 1); dx, dy = MOVE.get((k, p), (0, 0)); cx = (mid(im, b) if p[0] in 'wi' and p != 'wind' else feet(im, b) * .6 + mid(im, b) * .4) - off
        l, r, up = (cx - b[0]) * q - dx, (b[2] - cx) * q + dx, (b[3] - b[1]) * q - dy
        S = max(N, int(np.ceil(max(max(l, r) * 2 + 8, (up + 4) / ft)))); S += S % 2
        o = im.crop(b).convert('RGBa').resize((max(1, round((b[2] - b[0]) * q)), max(1, round((b[3] - b[1]) * q))), Image.LANCZOS).convert('RGBA'); c = Image.new('RGBA', (S, S)); c.alpha_composite(o, (max(0, round(S / 2 - l)), max(0, round(S * ft - up)))); res[p] = c
    for (n, p), L in WIPE.items():
        if n == k and p in res:
            for b in L: res[p].paste((0, 0, 0, 0), b)
    return res

def look(k, R):
    os.makedirs(OUT, exist_ok=True); W = Image.new('RGB', (6 * 400, 2 * 440), '#9fc77a'); d = ImageDraw.Draw(W)
    for i, p in enumerate(A + B):
        if p not in R: continue
        m = R[p]; x = i % 6 * 400 + 200; y = i // 6 * 440 + 370; W.paste(m, (x - m.width // 2, round(y - m.height * FOOT)), m); d.line((x - 190, y, x + 190, y), fill='#c33'); d.text((x - 190, y + 20), p, fill='#000')
    W.save(f'{OUT}/{k}.jpg', quality=88)
    if 'w1' not in R: return
    # 走路排成动图：看连着跳不跳
    fr = []
    for p in ['w1', 'w2', 'w3', 'w4']: c = Image.new('RGB', (480, 460), '#9fc77a'); m = R[p]; c.paste(m, (240 - m.width // 2, round(400 - m.height * FOOT)), m); fr.append(c)
    fr[0].save(f'{OUT}/{k}_walk.gif', save_all=True, append_images=fr[1:], duration=260, loop=0)

def reg(f, name, add):
    t = open(f, encoding='utf8').read(); m = re.search(name + r' = new Set\(\[(.*?)\]\)', t); s = set(re.findall(r"'([^']+)'", m.group(1))) | set(add); open(f, 'w', encoding='utf8').write(t.replace(m.group(0), f"{name} = new Set([{', '.join(repr(x) for x in sorted(s))}])"))

def main():
    a = sys.argv[1:]; only = bool(a) and a[0] == '看'; a = a[1:] if only else a; bad = [k for k in a if k not in Z + DG]
    if bad: sys.exit('✗ 不认识：' + ' '.join(bad))
    todo = [k for k in (a or Z + DG) if os.path.exists(f'{SRC2}/out/姿A_{k}.png' if k in MORE else f"{SRC}/out/{'两张' if k in TWO else '姿势A'}_{k}.png")]; full = []
    for k in todo:
        R = cut(k); look(k, R); print(('看 ' if only else '✓ ') + k, ' '.join(f'{p}{m.width}' for p, m in R.items()))
        if only: continue
        if 'slam' not in R: print('  姿势 B 还没到，先不登记'); continue
        for p, m in R.items():
            if (k in TWO and p == 'slam') or (k in MORE and p == 'idle'): continue
            m.save(f"{SP}/{FOLD(k)}/boss_{k}_own{'' if p == 'idle' else '_' + p}.webp", quality=88, method=4, alpha_quality=92)
        if k not in MORE: R['slam'].save(f'{SP}/{FOLD(k)}/boss_{k}_own_b.webp', quality=88, method=4, alpha_quality=92)
        full.append(k)
    if full: reg(f'{ROOT}/public/js/redraw.js', 'OWN_ART', [f'{FOLD(k)}/boss_{k}' for k in full]); reg(f'{ROOT}/public/js/boss-pose.js', 'BOSS_POSED', [k for k in full if k not in TWO]); print('登记好', len(full), '个。接着跑 ./scripts/sync-core.sh')
if __name__ == '__main__': main()
