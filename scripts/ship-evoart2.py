#!/usr/bin/env python3
"""万象进化第二批新图（2027-01-01）：python3 -W ignore scripts/ship-evoart2.py [名字…] 从 art-inbox/2027-01-01-evo2/out/ 切，不写就全切（约 40 秒）
每张画了两三版，用哪版写在那个文件夹的 pick.json：{"propA": "b"} 整张用 b；{"propA": "aabbabab"} 一格一格挑。没写就用 a。
名字：propA propB propC gates swirl ground signs cards blessA blessB drops posterV posterH home gearA gearB gearC stats plates board stage2 medals hall stage
全是新名字，旧图不动（线上旧版本还在用）"""
import importlib.util, json, os, sys
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = f'{R}/art-inbox/2027-01-01-evo2'; OUT = f'{R}/public/sprites/evo'
sys.dont_write_bytecode = True; sp = importlib.util.spec_from_file_location('sp', f'{R}/scripts/ship-evopose.py'); S = importlib.util.module_from_spec(sp); sp.loader.exec_module(S); S.SRC = SRC
PICK = json.load(open(f'{SRC}/pick.json')) if os.path.exists(f'{SRC}/pick.json') else {}
DUN = ['tomb', 'wreck', 'stable', 'jade', 'moon', 'deep']; SETS = ['pharaoh', 'captain', 'night', 'jade', 'wolf', 'beacon']; PART = ['cap', 'shell', 'boot', 'badge']; LINE = ['pea', 'nut', 'fire', 'mush', 'star', 'sun', 'ice', 'blade', 'fam']
BLESS = 'multi rate power pierce bounce back crit fire ice thunder boom orbit dashHit dashCd hp shield leech ult team melt storm life'.split(); AURA = 'atk haste run armor regen thorn chill undead'.split()
MED = 'k1 k5 k20 o3 o5 f10 f30 f72 z1 z5 z18 c1 c5 w1 w10 w30 l3 l5 l7 l10 d1 d6 d20 s1'.split(); RIM = dict(k1=0, k5=1, k20=2, o3=0, o5=2, f10=0, f30=1, f72=2, z1=0, z5=1, z18=2, c1=0, c5=2, w1=0, w10=1, w30=2, l3=0, l5=1, l7=1, l10=2, d1=0, d6=2, d20=2, s1=1)
got = {}
def sheet(n, c, r):
    """n 这张大图的每一格（挑好版本的），裁到东西的边"""
    p = PICK.get(n, 'a'); p = p * (c * r) if len(p) == 1 else p; out = []
    for i in range(c * r):
        k = f'{n}_{p[i]}'
        if k not in got:
            got[k], w = S.cells(S.load(k), c, r)
            if w: print(k, w)
        b, x0, y0, x1, y1, *_ = got[k][i]; out.append(Image.fromarray(b[y0:y1, x0:x1]))
    return out
def small(im, w, h):
    k = min(w / im.width, h / im.height); return im.convert('RGBa').resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS).convert('RGBA')
def box(im, w, h=0, fit=0.94, foot=0):
    """放进 w×h 的透明框正中；foot=1 贴着底边"""
    h = h or w; t = small(im, w * fit, h * fit); o = Image.new('RGBA', (w, h)); o.paste(t, ((w - t.width) // 2, h - t.height - round(h * (1 - fit) / 2) if foot else (h - t.height) // 2)); return o
def save(im, n, q=88): im.save(f'{OUT}/{n}.webp', quality=q, method=6, alpha_quality=90); print(n, im.size, os.path.getsize(f'{OUT}/{n}.webp') // 1024, 'KB')
def pic(n): return Image.open(f'{SRC}/out/{n}_{PICK.get(n, "a")}.png').convert('RGB')
def cover(im, w, h, cx=.5, cy=.5):
    k = max(w / im.width, h / im.height); t = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x = round((t.width - w) * cx); y = round((t.height - h) * cy); return t.crop((x, y, x + w, y + h))
def tone(a, sat, con, lift):
    """调淡：往自己的平均色收，鲜艳度、明暗差都降一点，再提亮"""
    m = a.mean((0, 1)); a = m + (a - m) * con; g = a @ np.array([.3, .59, .11]); a = g[..., None] + (a - g[..., None]) * sat; return a + (255 - a) * lift
def props(n, a, b):
    for i, im in enumerate(sheet(n, 4, 2)): save(small(im, 230, 280), f'pr2_{(a, b)[i // 4]}{i % 4}', 84)
def icons(n, names, c, r):
    for im, k in zip(sheet(n, c, r), names): save(box(im, 96), k)
SIGN = 'stable2 stable1 moon0 moon4 wreck2 wreck4 jade0 jade4 deep2 deep4 tomb1 tomb4'.split()  # 紫水晶、紫火灯、蓝蘑菇、月光花、珊瑚礁、宝箱、香炉、小狮子、路灯、海葵、彩罐、蓝甲虫
J = {
    'propA': lambda: props('propA', 'tomb', 'wreck'), 'propB': lambda: props('propB', 'stable', 'jade'), 'propC': lambda: props('propC', 'moon', 'deep'),
    'signs': lambda: [save(small(im, 230, 280), f'pr2_{k}', 84) for im, k in zip(sheet('signs', 4, 3), SIGN)],  # 有颜色的代表物，要在 prop 后面切：换掉同号的灰摆件，新号是多出来的
    'gates': lambda: gates(), 'swirl': lambda: save(Image.open(f'{SRC}/out/swirl_{PICK.get("swirl", "a")}.png').convert('RGBa').resize((320, 320), Image.LANCZOS).convert('RGBA'), 'gate_swirl', 80),
    'blessA': lambda: icons('blessA', [f'ib_{k}' for k in BLESS[:15]], 5, 3), 'blessB': lambda: icons('blessB', [f'ib_{k}' for k in BLESS[15:]] + [f'ia_{k}' for k in AURA], 5, 3),
    'cards': lambda: cards(),
    'posterV': lambda: save(cover(pic('posterV'), 800, 1200).convert('RGB'), 'poster3', 84), 'posterH': lambda: save(cover(pic('posterH'), 1200, 676, .5, .5), 'poster3_w', 84),
    'board': lambda: save(small(sheet('board', 1, 1)[0], 720, 480), 'ui_board2'),  # 羊皮纸板，游戏里九宫格拉大（ui.js 的 board9，角 140）
    'stage2': lambda: save(small(sheet('stage2', 1, 1)[0], 520, 420), 'ui_stage2'),  # 主角站的石台
    'stats': lambda: stats(), 'plates': lambda: plates(), 'medals': lambda: medals(), 'ground': lambda: ground(), 'drops': lambda: drops(), 'home': lambda: home(),
    'hall': lambda: (save(cover(pic('hallV2'), 800, 1200), 'bg_hall2', 80), save(cover(pic('hallH2'), 1400, 788, .5, .6), 'bg_hall2_wide', 80)),
    'stage': lambda: [save(pic(f'{p}_{k}').resize((760, 760), Image.LANCZOS), f'sc_{p}_{k}', 80) for p, l in (('st', SETS), ('ln', LINE)) for k in l if os.path.exists(f'{SRC}/out/{p}_{k}_{PICK.get(f"{p}_{k}", "a")}.png')],
}
for g, (a, b) in dict(gearA=(0, 1), gearB=(2, 3), gearC=(4, 5)).items():
    J[g] = lambda g=g, a=a, b=b: [save(box(im, 200), f'eq2_{SETS[(a, b)[i // 4]]}_{PART[i % 4]}') for i, im in enumerate(sheet(g, 4, 2))]
def gates():
    """门洞抠空：里面的底色、流动的光、大王都由游戏画在门框后面。门洞的形状（从洞中间往外量 32 个方向）写进 gate-art.js"""
    from scipy import ndimage as nd
    tab = {}
    for im, k in zip(sheet('gates', 3, 2), DUN):
        t = np.array(box(im, 284 * 2, 300 * 2, .98, 1)); H, W = t.shape[:2]; rgb = t[..., :3].astype(float); lum = rgb @ np.array([.3, .59, .11]); cy, cx = int(H * (.62 if k != 'jade' else .55)), W // 2
        ref = np.median(rgb[cy - 20:cy + 20, cx - 20:cx + 20].reshape(-1, 3), 0); near = (np.abs(rgb - ref).max(-1) < 62) & (t[..., 3] > 200); near = nd.binary_opening(near, iterations=2); lab, _ = nd.label(near); hole = nd.binary_fill_holes(lab == lab[cy, cx]); hole = nd.binary_opening(hole, iterations=5)
        solid = nd.binary_dilation(hole, iterations=3); keep = nd.gaussian_filter((~solid).astype(float), 1.1)
        # 挂在洞里的小锚、月亮要留着：洞里颜色和底色差得远的一整块
        odd = solid & (np.abs(rgb - ref).max(-1) > 75); odd = nd.binary_opening(odd, iterations=2); odd = nd.binary_dilation(odd, iterations=2) & solid; keep = np.maximum(keep, nd.gaussian_filter(odd.astype(float), .8))
        by = np.where(hole)[0].max(); bx = np.where(hole[by - 12])[0]; t[by - 2:, bx.min() + 4:bx.max() - 3, 3] = 0  # 门槛那条细线也去掉
        t[..., 3] = (t[..., 3] * keep).clip(0, 255).astype(np.uint8); save(Image.fromarray(t).convert('RGBa').resize((284, 300), Image.LANCZOS).convert('RGBA'), f'gate2_{k}')
        ys, xs = np.where(hole); x0, y0 = xs.mean(), (ys.min() + ys.max()) / 2; out = []; big = nd.binary_dilation(hole, iterations=9); big[ys.max() + 2:] = 0
        for i in range(32):
            a = i * np.pi / 16; r = 0
            while 0 <= int(y0 + np.sin(a) * r) < H and 0 <= int(x0 + np.cos(a) * r) < W and big[int(y0 + np.sin(a) * r), int(x0 + np.cos(a) * r)]: r += 1
            out += [round((x0 + np.cos(a) * r - W / 2) / W, 3), round((y0 + np.sin(a) * r - H) / W, 3)]
        tab[k] = [round((x0 - W / 2) / W, 3), round((y0 - H) / W, 3), round((xs.max() - xs.min()) / W, 3), round((ys.max() - ys.min()) / W, 3), out]; print(k, tab[k][:4])
    open(f'{R}/public/js/evo/gate-art.js', 'w').write('// 自动生成：python3 -W ignore scripts/ship-evoart2.py gates，别手改。六扇传送门的门洞：[中间 x, 中间 y, 宽, 高, 一圈 32 个点]，都按门的宽算，原点是门底边正中\nexport const GATE = ' + json.dumps(tab, separators=(',', ':')).replace('"', '') + ';\n')
def cards():
    """三档卡框（cards3：普通绿、史诗紫、传说金，一档比一档高级）和卡背（cards 的第 4 格）。牌身正好 300×400；史诗、传说头上的装饰往上多出一截，画的时候底边对齐"""
    for im, k in list(zip(sheet('cards3', 3, 1), ['cd2_0', 'cd2_1', 'cd2_2'])) + [(sheet('cards', 4, 1)[3], 'cd2_back')]:
        a = np.array(im)[..., 3] > 128; top = int(np.argmax(a.sum(1) > im.width * .8)); q = 400 / (im.height - top); save(im.convert('RGBa').resize((300, round(im.height * q)), Image.LANCZOS).convert('RGBA'), k, 90)
def plates():
    """普通奶白、史诗紫、传说金边奶油、觉醒金边橙红，和卡框、字一个规矩"""
    l = [small(im, 560, 200) for im in sheet('plates', 2, 2)]; a = np.array(l[3]); H, W = a.shape[:2]; t = a.copy(); p = a[..., :3].astype(float); g = p @ np.array([.3, .59, .11])
    from scipy import ndimage as nd
    m = g > 188; lab, _ = nd.label(m); m = nd.binary_fill_holes(lab == lab[H // 2, W // 2]); m = nd.binary_closing(np.pad(m, 20), iterations=16)[20:-20, 20:-20]; m = nd.binary_dilation(m, iterations=3); w = nd.gaussian_filter(m.astype(float), 1)[..., None]
    t[..., :3] = (p * (1 - w) + np.array([176, 88, 52]) * (g / 222)[..., None] * w).clip(0, 255); [save(im, f'plate_{i}') for i, im in enumerate([l[0], l[2], l[3], Image.fromarray(t)])]
def stats():
    o = Image.new('RGBA', (480, 480)); [o.paste(box(im, 96, fit=.86), (i % 5 * 96, i // 5 * 96)) for i, im in enumerate(sheet('stats', 5, 5))]; save(o, 'stats2')
def drops():
    l = sheet('drops', 4, 2); o = Image.new('RGBA', (512, 128)); [o.paste(box(l[i], 128, fit=.9), (i * 128, 0)) for i in range(4)]; save(o, 'item3'); save(box(l[4], 96), 'heart2'); save(box(l[5], 96), 'ui_lock2'); save(box(l[6], 200, fit=1), 'btn_ult2'); save(box(l[7], 200, fit=1), 'btn_dash2')
def home():
    l = sheet('home', 4, 2); [save(box(im, 128), f'hi2_{k}') for im, k in zip(l, ['book', 'ach', 'stat', 'gear'])]; save(box(l[4], 220, fit=1), 'ui_slot2'); save(box(l[5], 220, fit=1), 'ui_slot2_on'); save(small(l[6], 180, 180), 'ui_ped'); save(small(l[7], 180, 180), 'ui_ped_on')
def medals():
    """三档外圈（rims2：铜、银、金，一档比一档大）：圆盘一样大、圆心放在同一个位置，月桂和花冠往外多出来"""
    from scipy import ndimage as nd
    rim = []
    for im in sheet('rims2', 3, 1):
        a = np.array(im); d = nd.binary_opening((a[..., 3] > 200) & (a[..., :3].max(2) < 140), iterations=4); lab, n = nd.label(d); k = 1 + int(np.argmax(nd.sum(d, lab, range(1, n + 1)))); ys, xs = np.where(nd.binary_fill_holes(lab == k))
        q = 134 / ((xs.max() - xs.min() + ys.max() - ys.min()) / 2); t = im.convert('RGBa').resize((round(im.width * q), round(im.height * q)), Image.LANCZOS).convert('RGBA')
        o = Image.new('RGBA', (220, 220)); o.paste(t, (round(110 - (xs.min() + xs.max()) / 2 * q), round(122 - (ys.min() + ys.max()) / 2 * q))); rim.append(o)
    for im, k in zip(sheet('motifA', 4, 3) + sheet('motifB', 4, 3), MED): o = rim[RIM[k]].copy(); t = small(im, 128, 122); o.alpha_composite(t, ((220 - t.width) // 2, 122 - t.height // 2)); save(o, f'md2_{k}')
def seam(a):
    """四条边的深浅抹到接得上。只抹大片的深浅（沿着边先揉开），花纹不动，不然边上会拖出一道道细线"""
    from scipy import ndimage as nd
    for ax in (0, 1): b = np.moveaxis(a, ax, 0); d = nd.gaussian_filter1d((b[0] - b[-1]) / 2, 14, axis=0, mode='wrap'); w = np.linspace(1, 0, 60)[:, None, None]; b[:60] -= d * w; b[-60:] += d * w[::-1]
    return a
# 副本地面：明暗差收小，颜色留着（2027-01-01 协调人：沉船湾要有海的青蓝，马场要紫，月光森林要夜里的蓝绿，深海是水里的蓝，玉龙山有青苔和玉色）
# 每张：原图、收多少鲜艳度、明暗差、提亮多少。沙漠那张是把老图调淡
GROUND = {'tomb': ('', .92, .62, .2, (-2, 3, -10)), 'wreck': ('hWreck', .92, .82, .08), 'stable': ('hStable', .92, .7, .16), 'jade': ('gJade', .62, .62, .16), 'moon': ('hMoon', 1.1, .85, .13, (-4, -2, 8)), 'deep': ('gDeep', .95, .66, .12)}  # 原图、颜色留多少、明暗差留多少、提亮多少、（红绿蓝各加几）
def ground():
    for k, (s, *q) in GROUND.items():
        add = q.pop() if isinstance(q[-1], tuple) else (0, 0, 0)
        if s and not os.path.exists(f'{SRC}/out/{s}_{PICK.get(s, "a")}.png'): continue
        a = np.array(pic(s) if s else Image.open(f'{OUT}/g_tomb.webp').convert('RGB')).astype(float); a = tone(seam(a) if s else a, *q) + np.array(add)
        save(Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((800, 800), Image.LANCZOS), f'g2_{k}', 84)
if __name__ == '__main__':
    for n in sys.argv[1:] or J: J[n]()
