#!/usr/bin/env python3
"""图标和零散旧图重画（TAI-97）：把 art-inbox/2027-01-01-icons/out/ 的大图切成游戏用的图。
新图一律用新名字（老名字后面加 _v2），不盖旧图。
用法：python3 -W ignore scripts/ship-icons27.py [大图名…]        切好放进 public/sprites/
      python3 -W ignore scripts/ship-icons27.py 比 [大图名…]     只拼新旧对比，存 public/_mock/图标零散重画/比_<大图名>.jpg
一张大图画了两版（名字 和 名字@b）时，哪一格用哪一版写在 PICK。"""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); IN = f'{R}/art-inbox/2027-01-01-icons/out/'; SP = f'{R}/public/sprites/'; MO = f'{R}/public/_mock/图标零散重画/'
# 大图名: (列, 行, 出多大, [老名字…])，空的格子写 None
S = {
 '图标_锁勾': (3, 2, 256, ['ui/ui_lock_s', 'ui/lv_check', 'ui/gt_node', 'ui/ui_swap', 'ui/week_rosette', 'ui/wh_seal']),
 '图标_属性1': (3, 2, 256, ['ui/st_atk', 'ui/st_def', 'ui/st_hp', 'ui/st_spd', 'ui/st_crit', 'ui/st_critdmg']),
 '图标_属性2': (3, 2, 256, ['ui/st_range', 'ui/st_dodge', 'ui/st_heal', 'ui/st_aura', 'ui/zd_stat_hp', 'ui/zd_stat_power']),
 '图标_圆钮': (3, 2, 256, ['ui/zd_stat_speed', 'ui/tier_bronze', 'ui/tier_silver', 'ui/tier_gold', 'ui/medal', 'ui/medal_boss']),
 '图标_大炮': (3, 2, 256, ['ui/btn_cannon', 'ui/btn_cannon_bomber', 'ui/btn_cannon_fire', 'ui/btn_cannon_frost', 'ui/btn_cannon_laser', 'ui/btn_cannon_water']),
 '图标_元素': (3, 2, 256, ['cards/el_' + x for x in 'earth fire ice light poison thunder'.split()]),
 '图标_定位': (3, 2, 256, ['cards/' + x for x in 'role_bomb role_heal role_shield role_shot role_stun card_star_off'.split()]),
 '任务_1': (3, 2, 256, ['icons/task_' + x for x in 'admit calm chess clothes_ready cook_together craft'.split()]),
 '任务_2': (3, 2, 256, ['icons/task_' + x for x in 'dishes egg eye_ex laundry money play_sibling'.split()]),
 '任务_3': (3, 2, 256, ['icons/' + x for x in 'task_rubik task_teach_back cat_life move_arms pop_plan pop_retry'.split()]),
 '任务_4': (3, 2, 256, ['icons/' + x for x in 'reward_weekend_60 sport_badminton sport_walk_fast ui_dungeon_key ui_key_study ui_vs'.split()]),
 '任务_5': (3, 2, 256, ['icons/' + x for x in 'piggy_empty piggy_half piggy_full world_tomb cat_star sport_tennis'.split()]),
 '圆牌_1': (3, 2, 256, ['icons/' + x for x in 'affix_big'.split()] + [None] * 5),
 '对名_1': (3, 2, 256, ['icons/' + x for x in 'node_elite node_boss node_camp node_shop mskill_stone sskill_quest'.split()]),
 '对名_2': (3, 2, 256, ['icons/ex_weapon_frost_hoe', 'icons/ex_token_base'] + ['=tale/it_' + x for x in 'potato bun cone umbrella'.split()]),
 '木剑_1': (3, 2, 256, ['=tale/it_' + x for x in 'tassel_leaf tassel_bell tassel_bolt cape cotton copper'.split()]),
 '木剑_2': (3, 2, 256, ['=tale/it_' + x for x in 'lotus rainbow cloud stick jacket mallet'.split()]),
 '木剑_3': (3, 2, 256, ['=tale/it_' + x for x in 'windshoe sandal firefly lens bell warmer'.split()]),
 '木剑_4': (3, 2, 256, ['=tale/it_' + x for x in 'dandelion friend string pebble moon meteor'.split()]),
 '木剑_5': (3, 2, 256, ['=tale/it_' + x for x in 'herb dew mint honey resin button'.split()]),
 '木剑_6': (3, 2, 256, ['=tale/it_' + x for x in 'millkey kettle fishlamp ladle gear letter'.split()]),
 '羁绊_1': (3, 2, 256, ['icons/' + x for x in 'bond_bounce bond_grassroots bond_wall skill_spring skill_star'.split()] + [None]),
 '装备_1': (3, 2, 256, [None] + ['icons/ex_' + x for x in 'weapon_comet_can weapon_sun_staff weapon_thunder_rake weapon_vine_whip'.split()] + [None]),
 '装备_2': (3, 2, 256, ['icons/set_' + x for x in 'frost_hat frost_shoe nut_cloth seedheart_ring scarecrow_hat seedheart_neck'.split()]),
 '装备_3': (3, 2, 256, ['icons/' + x for x in 'eq_cloth_vest eq_hat_straw eq_neck_clover eq_weapon_staff chest_gold_open chest_silver_open'.split()]),
 '行动_雪地1': (3, 2, 384, ['raid/sn_' + x for x in 'board dead gate green lantern rock'.split()]),
 '行动_雪地2': (3, 2, 320, ['raid/sn_ice', 'raid/sn_ice2', 'raid/sn_sled', 'raid/sn_sled2', 'raid/sn_tomb', 'raid/star_rock']),
 '行动_雪地3': (3, 2, 384, ['raid/sn_' + x for x in 'bench med range store tower pine'.split()]),
 '图标_杂': (3, 2, 256, ['raid/mt_iron', 'raid/mt_wood', 'raid/mt_powder', 'chess/ft_slot', 'lab/lab_ing_plus', 'lab/lab_puff']),
 '棋局_1': (3, 2, 320, ['chess/star_pad_3', 'chess/star_pad_2', 'chess/star_tag_2', 'chess/star_tag_3', 'chess/star_glow_3b', None]),
 '图标_档案': (3, 2, 256, ['ui/gx_growth', 'ui/gx_sport', 'ui/gx_praise', None, None, None]),
 '框_格子': (3, 2, 256, ['ui/bag_slot', 'ui/bt_q_btn', None, None, 'ui/ui_mvp_glow', None]),
 '青青_1': (3, 3, 0, ['dig/' + x for x in 'far near paw back jump lock map say unlock'.split()]),
 '实验_罐子': (3, 2, 320, ['lab/lab_jar_' + x for x in 'pea sunflower nut star broom'.split()] + [None]),
 '实验_蛋': (3, 2, 320, ['lab/' + x for x in 'lab_egg lab_egg_crack lab_secret_done lab_pedestal lab_pedestal_on lab_rune_ring'.split()]),
}
SOFT = {('棋局_1', 5), ('框_格子', 5)}
WIDE = ('chess/star_tag_2', 'chess/star_tag_3', 'chess/star_glow_3b')  # 按宽度对齐的
PICK = {(n, i): 'b' for n, q in {'图标_元素': (1, 2, 3, 4, 5, 6), '任务_3': (2, 5), '羁绊_1': (1, 3, 4, 5), '装备_1': (2, 3, 4, 5), '装备_3': (3, 4), '图标_大炮': (4,), '对名_1': (1, 2, 3, 4, 5, 6)}.items() for i in q}  # (大图名, 第几格 1～6): 'b'
def op(n): return Image.open(n).convert('RGBA')
def cells(n, ver=''):
    """按一块一块归格（不按直线切，不会切出直边），每格裁到贴边"""
    c, r, size, names = S[n]; im = op(f'{IN}{n}{ver}.png'); a = np.asarray(im).copy(); al = a[..., 3].astype(int)
    raw = al; al = np.clip((al - 40) * 255 // 190, 0, 255); lb, k = nd.label(al > 60, np.ones((3, 3))); H, W = al.shape; out = []
    box = nd.find_objects(lb); area = nd.sum(al > 60, lb, range(1, k + 1)); own = np.zeros(k + 1, int) - 1
    for i in range(k):
        if area[i] < 60: continue
        s = box[i]; cy = (s[0].start + s[0].stop) / 2; cx = (s[1].start + s[1].stop) / 2; own[i + 1] = min(r - 1, int(cy * r / H)) * c + min(c - 1, int(cx * c / W))
    near = nd.distance_transform_edt(lb == 0, return_distances=False, return_indices=True); full = own[lb[near[0], near[1]]]
    for q in range(c * r):
        m = np.where(full == q, al, 0); ys, xs = np.where(m > 60)
        if not len(ys): out.append(None); continue
        y0, y1, x0, x1 = max(0, ys.min() - 2), ys.max() + 3, max(0, xs.min() - 2), xs.max() + 3
        if (n, q + 1) in SOFT:  # 光：边上慢慢淡掉，不能照实心的东西收紧
            g = np.where(np.arange(W)[None] * c // W + (np.arange(H)[:, None] * r // H) * c == q, np.clip((raw - 5) * 255 // 250, 0, 255), 0); ys, xs = np.where(g > 6); out.append(Image.fromarray(np.dstack([a[..., :3], g.astype('uint8')])[ys.min():ys.max() + 1, xs.min():xs.max() + 1])); continue
        o = a[y0:y1, x0:x1].copy(); o[..., 3] = m[y0:y1, x0:x1]; out.append(bleed(Image.fromarray(o)))
    return out
def bleed(im):
    """透明的地方填上最近的颜色，缩小时边上不会带出黑边、白边"""
    a = np.asarray(im).copy(); s = a[..., 3] > 200; i = nd.distance_transform_edt(~s, return_distances=False, return_indices=True); t = a[..., 3] < 120; a[t, :3] = a[i[0][t], i[1][t], :3]; return Image.fromarray(a)
def fit(im, size, sq=True):
    if not size: return im
    p = im.convert('RGBa'); k = size / max(im.size); p = p.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS).convert('RGBA')
    if not sq: return p
    b = Image.new('RGBA', (size, size)); b.paste(p, ((size - p.width) // 2, (size - p.height) // 2)); return b
AS = {'lab/lab_jar_nut': 'lab/lab_jar_pea'}  # 五个罐子要一样大：坐同一个框
PROP = ('行动_', '实验_', '棋局_')  # 这几张是摆在地上的东西：脚底对齐老图的脚底
def seat(im, nm, size, prop):
    if nm[0] == '=': return fit(im, size)
    """坐进老图的框：画布比例、四边留白和老图一样，换名字就能用，位置不会跳"""
    o = oldpic(AS.get(nm, nm)); a = np.asarray(o)[..., 3] > 60; ys, xs = np.where(a); W, H = o.size; z = size / max(W, H) if size else 1
    if not size: z = max(1, im.width / W)
    x0, x1, y0, y1 = xs.min() * z, (xs.max() + 1) * z, ys.min() * z, (ys.max() + 1) * z; CW, CH = round(W * z), round(H * z)
    if prop: k = min((y1 - y0) / im.height, (CW - 4) / im.width, (x1 - x0) / im.width * 1.18) if nm not in WIDE else (x1 - x0) / im.width
    else: k = min(max(x1 - x0, y1 - y0) / max(im.size), (CW - 2) / im.width, (CH - 2) / im.height)
    p = im.convert('RGBa').resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS).convert('RGBA'); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    CH = max(CH, p.height + 2) if nm in WIDE else CH
    x = min(max(0, round(cx - p.width / 2)), CW - p.width); y = min(round(y1 - p.height) if y1 >= p.height else 1, CH - p.height) if prop else min(max(0, round(cy - p.height / 2)), CH - p.height)
    b = Image.new('RGBA', (CW, CH)); b.paste(p, (x, max(0, y))); return b
def capline(p, h=11):
    """裁在半截的东西（只画了腿）：上沿补一道和别处一样粗的描边"""
    a = np.asarray(p).copy(); m = a[..., 3] > 120; c = m & ~np.roll(m, h, 0); c[h + 14:] = False; a[c, :3] = (61, 26, 8); return Image.fromarray(a)
FIX = {('任务_4', 3): capline}
def oldpic(n): return Image.new('RGBA', (64, 64)) if n[0] == '=' else op(glob.glob(f'{SP}{n}.webp')[0] if glob.glob(f'{SP}{n}.webp') else glob.glob(f'{SP}{n}.png')[0])
def compare(n):
    """一行一件：旧的大图、新的各版大图，再是手机上的大小（深绿底和奶白底，三种尺寸）"""
    vers = [v for v in ['', '@b', '@c'] if os.path.exists(f'{IN}{n}{v}.png')]; cs = [cells(n, v) for v in vers]; names = S[n][3]; K = 200; w = K * (1 + len(vers)) + 2 * 230 + 20
    im = Image.new('RGB', (w * 2, -(-len(names) // 2) * (K + 8)), (226, 220, 202))
    for i, nm in enumerate(names):
        if not nm: continue
        X, Y = i % 2 * w, i // 2 * (K + 8); im.paste((200, 211, 192), (X, Y, X + K, Y + K)); im.paste((214, 224, 206), (X + K, Y, X + K * (1 + len(vers)), Y + K)); im.paste((74, 130, 111), (X + w - 480, Y, X + w - 250, Y + K)); im.paste((255, 250, 235), (X + w - 250, Y, X + w - 20, Y + K))
        for j, p in enumerate([oldpic(nm)] + [c[i] and seat(c[i], nm, S[n][2], n.startswith(PROP)) for c in cs]):
            if not p: continue
            q = fit(p, K - 16); im.paste(q, (X + j * K + 8, Y + 8), q)
            for g in (0, 1):
                xx = X + w - 480 + g * 230 + 8
                for z in (22, 44, 60): q = fit(p, z); im.paste(q, (xx, Y + 8 + j * 64 + (60 - z) // 2), q); xx += z + 14
    os.makedirs(MO, exist_ok=True); im.save(f'{MO}比_{n}.jpg', quality=90)
if __name__ == '__main__':
    av = sys.argv[1:]; cmp = av[:1] == ['比']; av = av[1:] if cmp else av
    for n in av or [k for k in S if os.path.exists(f'{IN}{k}.png')]:
        if cmp: compare(n); print('比', n); continue
        got = {}
        for i, nm in enumerate(S[n][3]):
            v = PICK.get((n, i + 1), ''); got.setdefault(v, cells(n, '@' + v if v else ''))
            g = FIX.get((n, i + 1), lambda q: q)(got[v][i])
            if nm: seat(g, nm, S[n][2], n.startswith(PROP)).save(f'{SP}{nm[1:] if nm[0] == "=" else nm + "_v2"}.webp', quality=92, method=6); print(nm)
