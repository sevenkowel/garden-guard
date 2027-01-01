#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""雾海传说主角的零件，照新画的普攻那个人重画的一套（12-31，主人的要求：普攻和技能要是同一个人）：python3 -W ignore scripts/ship-dunhero.py [sword …] [看]（约 5 秒）
原图 art-inbox/2026-12-31-weapon/out/Z_<哪种武器的人>_limb|body|head.png（透明底，一件一件分开），切成 public/sprites/dun/<名字>.webp，位置和关节写进 public/js/dun/parts.js 的 FIG（别手改）。
加「看」只存到 art-inbox/…/tmp/，不动游戏里的。原图不在仓库里。
每件：(哪张, 大概的框, [关节点…], 缩多少, 横着再放大几倍)；第一个点是转轴。缩多少是照新人量的：站直 400 像素 = 零件里的 640 左右"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; A = os.environ.get('DUN_ART', R + 'art-inbox') + '/2026-12-31-weapon/'; OUT = R + 'public/sprites/dun/'
hd = lambda x, y: ('head', (x, y, 398, 404), [(x + 203, y + 380), (x + 180, y + 235)], .40, 1)
HERO = {
 'sword': dict(art='kat', img='hs_sword', hold='a_katana', W=1150, k=1.045, hk=.95, tone=[('s0_pose', 'hs_s0'), ('s4_pose', 'hs_s4'), ('rs_s0', 'hs_s_s0'), ('rs_s0s', 'hs_s_s0s'), ('rs_s0w', 'hs_s_s0w'), ('rs_s1', 'hs_s_s1'), ('rs_s1s', 'hs_s_s1s'), ('rs_s1w', 'hs_s_s1w')], parts={
  'head': hd(59, 35), 'head2': hd(571, 35), 'head3': hd(1082, 35), 'head4': hd(58, 547), 'head5': hd(570, 547), 'head6': hd(1082, 547),
  'torso': ('body', (146, 79, 265, 357), [(298, 405), (282, 128), (203, 215), (388, 205)], .44, 1),
  'hip': ('body', (612, 133, 307, 263), [(772, 165), (772, 385), (700, 318), (846, 318)], .42, 1),
  'skirt': ('body', (1078, 121, 363, 287), [(1254, 132), (1254, 400)], .40, 1.36), 'skirtb': ('body', (98, 632, 377, 280), [(287, 645), (287, 905)], .40, 1.28),
  'cape': ('cape', (480, 20, 540, 985), [(764, 52), (764, 985)], .36, 1.12), 'ribbon': ('body', (1200, 531, 118, 450), [(1268, 570), (1254, 976)], .5, 1),
  'uarm': ('limb', (71, 53, 231, 399), [(188, 140), (160, 415)], .355, 1), 'farm': ('limb', (397, 46, 163, 401), [(480, 82), (497, 412)], .27, 1.05), 'fist': ('limb', (687, 144, 187, 229), [(766, 178), (786, 318)], .275, 1),
  'uarmf': ('limb', (974, 63, 168, 375), [(1064, 98), (1062, 405)], .285, 1), 'farmf': ('limb', (1285, 59, 162, 387), [(1360, 108), (1386, 412)], .285, 1), 'fistf': ('limb', (96, 653, 150, 256), [(151, 690), (172, 835)], .275, 1), 'hand': ('limb', (373, 647, 187, 303), [(437, 685), (462, 850)], .255, 1),
  'thigh': ('limb', (662, 556, 200, 441), [(762, 592), (757, 962)], .36, 1.36), 'calf': ('limb', (973, 553, 162, 441), [(1056, 592), (1054, 958)], .355, 1.14), 'foot': ('limb', (1218, 688, 287, 209), [(1298, 726), (1492, 892)], .385, 1)}),
 'gun': dict(art='gun', img='hs_gun', hold='a_revolver', W=1300, k=1.0885, hk=.85, parts={
  **{n: ('head', (x, y, 387, 439), [(x + 179, y + 388), (x + 184, y + 217)], .365, 1) for n, x, y in (('head', 86, 33), ('head2', 594, 33), ('head3', 1101, 33), ('head4', 86, 546), ('head5', 594, 546), ('head6', 1101, 546))},
  'torso': ('body', (85, 48, 240, 363), [(225, 372), (228, 95), (122, 178), (302, 172)], .45, 1.04), 'hip': ('body', (427, 128, 304, 246), [(590, 148), (590, 365), (533, 318), (655, 318)], .44, 1),
  'skirt': ('body', (800, 94, 320, 266), [(963, 105), (963, 350)], .47, 1.2), 'skirtb': ('body', (1184, 94, 320, 257), [(1343, 105), (1343, 345)], .47, 1.16),
  'tail': ('body', (86, 530, 234, 483), [(272, 588), (258, 1000)], .54, 1.05), 'ribbon': ('body', (523, 539, 116, 451), [(577, 578), (604, 980)], .5, 1),
  'uarm': ('limb', (80, 59, 205, 379), [(176, 135), (170, 405)], .345, 1.16), 'farm': ('limb', (410, 51, 137, 396), [(479, 95), (480, 415)], .285, 1.22), 'fist': ('limb', (696, 207, 143, 201), [(757, 238), (780, 372)], .32, 1),
  'uarmf': ('limb', (971, 52, 171, 394), [(1057, 128), (1051, 410)], .33, 1.08), 'farmf': ('limb', (1288, 51, 122, 397), [(1348, 95), (1355, 412)], .285, 1.15), 'fistf': ('limb', (107, 655, 144, 190), [(165, 684), (186, 815)], .32, 1), 'hand': ('limb', (384, 647, 166, 247), [(440, 676), (460, 825)], .28, 1),
  'thigh': ('limb', (684, 516, 157, 473), [(763, 570), (760, 938)], .43, 1.2), 'calf': ('limb', (981, 515, 151, 474), [(1062, 570), (1064, 942)], .365, 1.06), 'foot': ('limb', (1245, 679, 251, 208), [(1312, 718), (1490, 880)], .44, 1)}),
 'fist': dict(art='fist', img='hs_fist', hold='a_glove', W=1400, k=1.1197, hk=.86, parts={
  **{n: ('head', (x, y, 379, 420), [(x + 180, y + 382), (x + 185, y + 225)], .405, 1) for n, x, y in (('head', 90, 20), ('head2', 570, 20), ('head3', 1050, 20), ('head4', 90, 532), ('head5', 570, 532), ('head6', 1050, 532))},
  'torso': ('body', (106, 48, 321, 416), [(270, 430), (272, 108), (168, 200), (398, 192)], .39, 1), 'hip': ('body', (589, 80, 356, 346), [(768, 128), (768, 415), (690, 345), (852, 345)], .36, 1),
  'skirt': ('body', (1087, 99, 367, 317), [(1271, 40), (1271, 405)], .35, 1.22), 'skirtb': ('body', (84, 616, 374, 299), [(271, 560), (271, 905)], .35, 1.18),
  'cape': ('body', (651, 526, 177, 476), [(771, 565), (790, 985)], .5, .9), 'ribbon': ('body', (1211, 546, 108, 386), [(1269, 582), (1248, 920)], .52, 1),
  'uarm': ('limb', (78, 67, 228, 386), [(195, 150), (194, 420)], .37, 1.12), 'farm': ('limb', (401, 68, 140, 385), [(484, 115), (497, 425)], .28, 1.3), 'fist': ('limb', (689, 85, 159, 350), [(756, 225), (782, 385)], .33, 1.05),
  'uarmf': ('limb', (981, 79, 155, 370), [(1052, 140), (1055, 418)], .335, 1.15), 'farmf': ('limb', (1264, 85, 137, 362), [(1337, 130), (1358, 420)], .285, 1.25), 'fistf': ('limb', (106, 579, 147, 315), [(163, 700), (186, 850)], .33, 1.05), 'hand': ('limb', (369, 578, 193, 370), [(434, 695), (462, 850)], .3, 1),
  'thigh': ('limb', (636, 523, 224, 448), [(750, 560), (742, 940)], .39, 1.6), 'calf': ('limb', (942, 533, 164, 427), [(1030, 562), (1036, 935)], .355, 1.34), 'foot': ('limb', (1195, 654, 292, 214), [(1264, 690), (1480, 864)], .40, 1)}),
}
CAP = {'sword': {'foot': (680, 752), 'calf': (930, 1000)}, 'fist': {'thigh': (500, 990), 'calf': (520, 620)}}  # 关节那一圈画成了别的颜色，露出来像个球：剑客脚踝染成靴子的棕色，格斗家裤腿两头的肤色染成米白
CUT = {('gun', 'torso'): 374, **{('gun', f'head{n}'): (447 if n in ('', 2, 3) else 960) for n in ('', 2, 3, 4, 5, 6)}}  # 这一行往下多画的一圈不要
def cut(f, r, pts, z, wx, who, n):
    im = np.array(Image.open(f).convert('RGBA')); cap = CAP.get(who, {}).get(n)
    if cap:
        x, y, w, h = r; q = im[cap[0]:cap[1], x:x + w, :3].astype(float); L = q.mean(-1, keepdims=True); on, C = (q[..., 2:3] > q[..., :1] * .92, [1.32, .92, .72]) if who == 'sword' else (q[..., :1] - q[..., 2:3] > 48, [1.24, 1.17, 1.06]); im[cap[0]:cap[1], x:x + w, :3] = np.where(on, L * C, q).clip(0, 255).astype('uint8')
    if (who, n) in CUT: x, y, w, h = r; im[CUT[who, n]:y + h + 4, x:x + w, 3] = 0
    lab, _ = nd.label(im[..., 3] > 24); x, y, w, h = r; c = lab[y:y + h, x:x + w]; k = np.bincount(c[c > 0]).argmax(); a = im.copy(); a[..., 3] = np.where(nd.binary_dilation(lab == k, iterations=2), a[..., 3], 0); ys, xs = np.where(lab == k); x0, y0, x1, y1 = xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3
    x0 = max(0, x0); y0 = max(0, y0); p = a[y0:y1, x0:x1].astype(float); al = p[..., 3:] / 255; p[..., :3] *= al  # 先乘透明度再缩，边上不会发白
    W, H = round((x1 - x0) * z * wx), round((y1 - y0) * z); q = np.stack([np.array(Image.fromarray(p[..., i].astype('float32')).resize((W, H), Image.LANCZOS)) for i in range(4)], -1); q[..., :3] = np.where(q[..., 3:] > 1, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0)
    return Image.fromarray(np.clip(q, 0, 255).astype('uint8')), [round((v - (y0 if i % 2 else x0)) * z * (1 if i % 2 else wx), 1) for P in pts for i, v in enumerate(P)]
def pack(got, W, Z=1):
    x = y = h = 0; at = {}
    for n in sorted(got, key=lambda n: -got[n][0].height):
        p = got[n][0]
        if x + p.width > W * Z: x = 0; y += h + 10 * Z; h = 0
        at[n] = (x, y); x += p.width + 10 * Z; h = max(h, p.height)
    S = Image.new('RGBA', (W * Z, y + h)); [S.alpha_composite(got[n][0], at[n]) for n in got]; return S, {n: [*at[n], *got[n][0].size, *got[n][1]] for n in got}
# 银光落刃、崩山是整张画的姿势，身材本来就一样，只是披风发暗、肩上膝上有绿叶子：把颜色调到和新人一样，原来那张不动
def tone(n, o):
    im = Image.open(f'{OUT}{n}.webp').convert('RGBA'); a = np.array(im); c = a[..., :3].astype(float) / 255; mx = c.max(-1); d = mx - c.min(-1) + 1e-6; r, g, b = c[..., 0], c[..., 1], c[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60; s = d / np.maximum(mx, 1e-6); v = mx.copy(); on = s > .22; blue = on & (h > 206) & (h < 236) & (v < .6); leaf = on & (h > 120) & (h <= 206) & (v < .6); gold = on & (h > 34) & (h < 75)
    h = np.where(blue, h + 5, np.where(leaf, 224, np.where(gold, np.minimum(h, 48) - 3, h))); s = np.where(blue, s * 1.26, np.where(leaf, s * 1.05, np.where(gold, s * 1.08, s))).clip(0, 1); v = np.where(blue, v * 1.26, np.where(leaf, v * 1.1, np.where(gold, v * 1.22, v))).clip(0, 1)
    k = (h / 60) % 6; i = np.floor(k); f = k - i; p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f)); T = [(v, t, p), (q, v, p), (p, v, t), (p, q, v), (t, p, v), (v, p, q)]; a[..., :3] = (np.stack([np.choose(i.astype(int) % 6, [w[j] for w in T]) for j in range(3)], -1) * 255 + .5).astype('uint8')
    Image.fromarray(a).save(f'{OUT}{o}.webp', quality=88, method=6); print(o, im.size, os.path.getsize(f'{OUT}{o}.webp') // 1024, 'KB')
def main():
    see = '看' in sys.argv; hold = json.JSONDecoder().raw_decode(open(R + 'public/js/dun/wk-art.js', encoding='utf8').read().split('/*D*/', 1)[1])[0]['held']
    for c in [a for a in sys.argv[1:] if a in HERO] or HERO:
        H = HERO[c]; w = hold[H['hold']]
        for Z in (1, 2):  # _x2：技能页平板上用的大一倍那张，排法一模一样，坐标正好乘 2
            got = {n: cut(f"{A}out/Z_{H['art']}_{s}.png", r, pts, z * Z * H['k'], wx, c, n) for n, (s, r, pts, z, wx) in H['parts'].items()}; b = Image.open(f"{OUT}wd_{H['hold']}.webp").convert('RGBA').crop((w[0], w[1], w[0] + w[2], w[1] + w[3])); got['blade'] = (b.resize((w[2] * Z, w[3] * Z), Image.LANCZOS), w[4:10])  # 出发时送的那把：换的武器还没下到时先拿着
            if Z == 1:
                S, F = pack(got, H['W']); F['hk'] = H['hk']  # 头发高，不全算进身高，画出来才和普攻的人一样大
                if see: S.save(f"{A}tmp/{H['img']}.webp", quality=90, method=6); json.dump(F, open(f"{A}tmp/{H['img']}.json", 'w')); print('只看', S.size); break
                p = R + 'public/js/dun/parts.js'; t = open(p, encoding='utf8').read(); a, q = t.split('ART = ', 1); D, n = json.JSONDecoder().raw_decode(q); D['FIG'][c] = F; open(p, 'w', encoding='utf8').write(a + 'ART = ' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + q[n:])
            else:
                S1 = S; S = Image.new('RGBA', (S1.width * 2, S1.height * 2)); [S.alpha_composite(p, (F[n][0] * 2, F[n][1] * 2)) for n, (p, _) in got.items()]
            f = f"{OUT}{H['img']}{'_x2' if Z > 1 else ''}.webp"; S.save(f, quality=90 if Z == 1 else 86, method=6); print(c, S.size, os.path.getsize(f) // 1024, 'KB')
        if not see:
            from multiprocessing import Pool
            with Pool(3) as P: P.starmap(tone, [q for q in H.get('tone', []) if '调色' in sys.argv or not os.path.exists(f'{OUT}{q[1]}.webp')])  # 调过的不再调，要重调加「调色」
if __name__ == '__main__': main()
