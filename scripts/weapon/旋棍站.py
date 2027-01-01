# 旋棍站直打的新姿势（同 手爪站.py）：out/B_ton2_a|b.png → 成品/人/ton2_*.webp、成品/手/ton2_*.webp + 数据.json 的 ton2；再跑 头.py ton2、ship-dunweapon.py ton2
# 在 art-inbox/2026-12-31-weapon 里跑。ANG 每只手两个数：小臂朝哪边（手的样子跟着它）、棍子长的那头朝哪边（收着时贴小臂往回，打出去时朝前）
import json, os, subprocess, sys; from PIL import Image, ImageFilter; import numpy as np; from scipy import ndimage as nd
sys.path.insert(0, os.getcwd()); from look2 import aff
NM = ['s0', 'a0', 'd0', 'a1', 'a2', 'a3', 'a4', 'a5', 'b0', 'b3', 'b4', 'b5']
ANG = {'s0': ((-5, 175), (-65, 115)), 'a0': ((45, 225), (-60, 120)), 'd0': ((180, 0), (-15, 165)), 'a1': ((170, -8), (100, 280)), 'a2': ((62, 78), (105, 285)), 'a3': ((0, 0), (115, 295)),
       'a4': ((-20, 160), (-20, 160)), 'a5': ((165, 165), (0, 0)), 'b0': ((-45, 135), (-135, 45)), 'b3': ((15, 10), (5, -6)), 'b4': ((-10, 40), (-15, 10)), 'b5': ((-5, 175), (-65, 115))}
Z = {'a4': (-1, -1), 'a1': (-1, -1), 'd0': (1, -1)}  # 1 在身子前面、-1 在后面；没写的近手在前、远手在后
def tint(im, p):  # 手边沾着的标记色（绿、紫）去掉，只留明暗
    a = np.array(im).astype(int); yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    for s in 'nf':
        if s not in p: continue
        d = np.hypot(xx - p[s][0], yy - p[s][1]) < 52; m = d & (g > np.maximum(r, b) + 3); a[m, 1] = np.maximum(r, b)[m]; m = d & (np.minimum(r, b) - g > 16) & (abs(r - b) < 70) & (r > 80); a[m, 0] = np.minimum(r, g + 14)[m]; a[m, 2] = np.minimum(b, g + 4)[m]
    return Image.fromarray(a.astype('uint8'))
NARROW = {'a5': 14, 'b4': 11, 'b5': 14}  # 两脚各往里收几个像素：画出来比 45% 宽一点
def narrow(im, fx, px):  # 膝盖往下慢慢斜进去，鞋子整只平移，不压扁
    a = np.array(im).astype(float); h, w = a.shape[:2]; al = a[..., 3:] / 255; a[..., :3] *= al; yy, xx = np.mgrid[:h, :w].astype(float); u = np.clip((yy / h - .56) / .36, 0, 1); u = u * u * (3 - 2 * u); half = 45.
    sx = xx + px * u * np.clip((xx - fx) / half, -1, 1); o = np.stack([nd.map_coordinates(a[..., i], [yy, sx], order=1, cval=0) for i in range(4)], -1); o[..., :3] /= np.maximum(o[..., 3:] / 255, 1e-3); return Image.fromarray(np.clip(o, 0, 255).astype('uint8'))
MOVE = {'a1n': (36, -12)}  # 从背后看，拳头在胸前被身子挡着，棍头从肘下面顶出去
def patch(im, x, y):  # 拳头挡在身子上的：抠掉以后背上有个洞，用旁边衣服的颜色补上
    a = np.array(im); al = a[..., 3] > 200; yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]; d = np.hypot(xx - x, yy - y); ho = nd.binary_closing(np.pad(al, 40), iterations=26)[40:-40, 40:-40] & (d < 34) & ~al & (xx < x + 16)
    ho = nd.binary_dilation(ho, iterations=3) & (d < 38); ring = al & (d < 60) & ~ho & (a[..., 2] > a[..., 0] + 8) & (a[..., 2] > 50) & (a[..., 1] < 95); sk = al & ~ho & (a[..., 0].astype(int) - a[..., 2] > 50) & (a[..., 1] > 90); _, (iy, ix) = nd.distance_transform_edt(~ring, return_indices=True); f = a[iy, ix]; m = Image.fromarray(f).filter(ImageFilter.GaussianBlur(3)); f = np.array(m); a[ho] = f[ho]; a[ho, 3] = 255; a[ho & nd.binary_dilation(sk, iterations=2), :3] = (30, 24, 34); g = (d < 70) & (a[..., 3] > 0) & (a[..., 1].astype(int) > np.maximum(a[..., 0], a[..., 2]).astype(int) + 4); a[g, :3] = (30, 26, 34); return Image.fromarray(a)
S = json.load(open('比例.json')); S.update({'ton2_a': 1.075, 'ton2_b': 1.2}); json.dump(S, open('比例.json', 'w'))
subprocess.run([sys.executable, 'cut2.py', 'ton2'], check=True, capture_output=True)
J = json.load(open('tmp/b/ton2.json')); O = '../../public/_mock/武器重做/成品/'; D = json.load(open(O + '数据.json')); P = {}
for i, n in enumerate(NM):
    c = f'{"ab"[i // 6]}{i % 6}'
    if c not in J: continue
    p = J[c]; im = Image.open(f'tmp/b/ton2_{c}.png').convert('RGBA'); im = patch(im, *p['n'][:2]) if n in ('d0', 'a1') else im; im = tint(im, p); im = narrow(im, p['fx'], NARROW[n]) if n in NARROW else im; im.save(f'{O}人/ton2_{n}.webp', quality=90, method=3); H = Image.new('RGBA', im.size); z = Z.get(n, (1, -1)); P[n] = {'w': p['w'], 'h': p['h'], '脚': round(p['fx'], 1)}
    for s, (arm, bat), zz, pic in zip('nf', ANG[n], z, '00'):
        if s not in p: print('!', n, s, '没认出手'); continue
        x, y = p[s][:2]; dx, dy = MOVE.get(n + s, (0, 0)); x += dx; y += dy; P[n][s] = [round(x, 1), round(y, 1), bat]
        if zz > 0: h = Image.open(f'tmp/手{pic}.png'); H.alpha_composite(aff(h, h.width * .6, h.height * .5, 46 / h.width, arm, abs((arm + 180) % 360 - 180) > 90, x, y, H.size))
        else:  # 手在身子后面：直接画进人里，垫在身子底下
            h = Image.open(f'tmp/手{pic}.png'); b = Image.new('RGBA', im.size); b.alpha_composite(aff(h, h.width * .6, h.height * .5, 46 / h.width, arm, abs((arm + 180) % 360 - 180) > 90, x, y, H.size)); b.alpha_composite(im); im = b; im.save(f'{O}人/ton2_{n}.webp', quality=90, method=3)
    P[n]['z'] = {'n': z[0], 'f': z[1]}; H.save(f'{O}手/ton2_{n}.webp', quality=90, method=3)
D['种类']['ton2'] = {**D['种类']['ton'], '姿势': P}; json.dump(D, open(O + '数据.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(P)
