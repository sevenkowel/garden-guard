# 花园行动走路图、图标（12-22）：art-inbox/2026-12-22-walk/ 里的白底图 → 去底、按连通区域找出每个小人、同一个缩放、脚底对齐、合上 5 把枪 → webp
#   python3 scripts/raid-walk.py                 只切到 /tmp/raid-walk 看效果，不动项目（--out 换地方）
#   python3 scripts/raid-walk.py --write         写进 public/sprites/raid/，并重写 public/js/learn/raid-art.js（有哪些图，游戏里按它决定用不用）
#   python3 scripts/raid-walk.py op_scout        只切这几张
# 12-25：codex 按亮色重画的在 art-inbox/2026-12-25-ui（walk_op_*）和 2026-12-25-redo（walk_*），有就优先用；去底和新旧对比页同一个办法（scripts/compare-redo.py + redo-keep.json）；左右腿是分开画的，不再压暗
# 出来的格式：一行排开，干员 6 格（1 站、2～5 跑、6 翻滚，脸朝右），怪 4 格（脸朝左）；每格一样大，
#   站着的身高 = 格子高的 FIG，地面线在格子高的 GROUND 处，身体中线在格子正中。干员每把枪一张：walk_<干员>_<枪>.webp；怪：walk_<怪>.webp
import importlib.util
import sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'art-inbox/2026-12-22-walk'
DST = ROOT / 'public/sprites/raid'
FIG, GROUND = 0.84, 0.94
OPS = ['assault', 'scout', 'medic', 'rookie']
# 枪：扳机后面的手心在枪图里的位置、枪画多长（和 raid-op-guns.py 共用，身高按 272 算）；后三把是特制枪
GUNS = {'rifle': (170, 112, 138), 'smg': (175, 85, 120), 'shotgun': (175, 60, 142), 'sniper': (165, 88, 168), 'lmg': (165, 75, 148), 'fire': (170, 72, 144), 'ice': (172, 95, 124), 'bolt': (165, 118, 140)}
# 站姿那一格里的手：t 扣扳机的手心、ang 枪往下斜几度、fist 盖在枪上面的拳头、palm 托枪的手指（都是占身高的比例，从小人外框左上角量）
HAND = {
    'assault': dict(t=(0.24, 0.497), ang=9, fist=[(0.192, 0.462), (0.228, 0.452), (0.292, 0.455), (0.298, 0.475), (0.276, 0.52), (0.25, 0.532), (0.205, 0.53), (0.19, 0.5)], palm=[(0.37, 0.522), (0.475, 0.497), (0.475, 0.545), (0.41, 0.568), (0.365, 0.56)]),
    'scout': dict(t=(0.325, 0.512), ang=1, fist=[(0.262, 0.478), (0.31, 0.468), (0.382, 0.474), (0.386, 0.495), (0.362, 0.54), (0.32, 0.55), (0.262, 0.54)], palm=[(0.408, 0.515), (0.5, 0.505), (0.49, 0.535), (0.45, 0.548), (0.41, 0.545)]),
    'medic': dict(t=(0.342, 0.538), ang=-3, fist=[(0.298, 0.51), (0.33, 0.494), (0.385, 0.502), (0.4, 0.525), (0.388, 0.565), (0.345, 0.582), (0.3, 0.572)], palm=[(0.42, 0.528), (0.515, 0.515), (0.505, 0.548), (0.46, 0.562), (0.42, 0.555)]),
    'rookie': dict(t=(0.275, 0.508), ang=5, fist=[(0.232, 0.47), (0.262, 0.455), (0.325, 0.458), (0.328, 0.48), (0.315, 0.54), (0.28, 0.552), (0.235, 0.54)], palm=[(0.42, 0.53), (0.53, 0.5), (0.52, 0.545), (0.46, 0.572), (0.415, 0.565)]),
}
NEW = [ROOT / 'art-inbox/2026-12-25-ui', ROOT / 'art-inbox/2026-12-25-redo']


def fresh(name):
    """12-25 重画的那张；没有就是 None"""
    return next((p for p in (d / f'walk_{name}.png' for d in NEW) if p.exists()), None)


def clean(p, one=False):
    """重画的图去底：白衣服、眼白记在 redo-keep.json 里，不会被挖掉。one：单个站着的（立绘）"""
    sp = importlib.util.spec_from_file_location('cmp', ROOT / 'scripts/compare-redo.py')
    C = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(C)
    k = p.stem
    a = np.asarray(Image.open(p).convert('RGB'))
    im = C.RAW(a, C.KEEP.get(k, ()), solid=k not in C.KEEP) if one else C.RAW(a, C.KEEP.get(k, ()))
    return im if isinstance(im, Image.Image) else Image.fromarray(np.asarray(im))


WHITE = {'mob_ice_snowman', 'mob_snow_yeti', 'mob_snow_husky', 'mob_ice_walrus', 'mob_ice_sprite', 'mob_ice_hedgehog', 'boss_ice'}  # 身上本来就有白色：封闭的白块不当背景抠
NOLEG = {'zombie_bat', 'mob_ice_sprite', 'mob_ice_snowman'}  # 飞的、没有两条腿的，不压
ICONS = ('nade_', 'tune_', 'eq_', 'st_', 'dept_')


def cut(im, holes=True, loose=False):
    """loose：走路图用，手和腿之间、耳麦旁边那种小洞也挖（颜色和白底一样、紧挨着深色描边）；图标上有高光，用严的那种
    白底 → 透明：从四边往里找相连的白色；边上一圈按混了多少白算透明度"""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    lo = a.min(2)
    lab, n = nd.label(lo >= 236)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, edge[edge > 0])
    if holes and n:  # 手臂和身体中间那种封闭的白块
        hl, m = nd.label((lo >= 246) & ~bg)
        if loose:
            hl, m = nd.label((np.abs(a - np.median(a[bg], 0)).max(2) <= 6) & ~bg)
        size = nd.sum(np.ones_like(lo), hl, np.arange(1, m + 1))
        for i, (s, b) in enumerate(zip(size, nd.find_objects(hl)), 1):
            if s < (8 if loose else 30):
                continue
            w = tuple(slice(max(0, v.start - 9), v.stop + 9) for v in b)
            one = hl[w] == i
            ring = nd.binary_dilation(one, iterations=7) & ~nd.binary_dilation(one, iterations=3)
            near = nd.binary_dilation(one, iterations=5) & ~nd.binary_dilation(one, iterations=2)
            if (lo[w][near] < 110).mean() > 0.5 if loose else np.median(lo[w][ring]) < 90:  # 外面一圈是深色描边才是洞；白色高光外面是浅色，留着（和 ship-awaken.py 一个办法）
                bg |= nd.binary_dilation(hl == i, iterations=2) & (lo > 236)
    al = np.where(bg, 0.0, 1.0)
    band = nd.binary_dilation(bg, iterations=3) & ~bg
    mix = np.clip((250 - lo) / 150, 0, 1)
    al[band] = mix[band]
    k = np.maximum(al, 0.05)[..., None]
    rgb = np.where(band[..., None], np.clip((a - 255 * (1 - k)) / k, 0, 255), a)
    return Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8))


def figures(im, cols, rows):
    """按连通区域找小人：最大的 cols × rows 块，零碎的（掉出来的小片）归给最近的那一块；再按行、列排好"""
    al = np.asarray(im.getchannel('A')) > 40
    lab, n = nd.label(nd.binary_dilation(al, iterations=2))
    size = nd.sum(al, lab, np.arange(1, n + 1))
    need = cols * rows
    big = [int(i) + 1 for i in np.argsort(size)[::-1][:need]]
    if len(big) < need or size[big[-1] - 1] < size[big[0] - 1] * 0.25:
        raise SystemExit(f'只找到 {sum(size > size.max() * 0.25)} 个小人，要 {need} 个（可能连在一起了，或者少画了）')
    box = nd.find_objects(lab)
    mid = lambda i: ((box[i - 1][1].start + box[i - 1][1].stop) / 2, (box[i - 1][0].start + box[i - 1][0].stop) / 2)
    own = {i: [i] for i in big}
    for i in range(1, n + 1):
        if i in own or size[i - 1] < 12:
            continue
        near = min(big, key=lambda b: abs(mid(b)[0] - mid(i)[0]) + abs(mid(b)[1] - mid(i)[1]))
        own[near].append(i)
    big.sort(key=lambda i: mid(i)[1])
    order = [i for r in range(rows) for i in sorted(big[r * cols:(r + 1) * cols], key=lambda i: mid(i)[0])]
    A = np.asarray(im)
    out = []
    for i in order:
        m = np.isin(lab, own[i])
        ys, xs = np.where(m & al)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        f = A[y0:y1, x0:x1].copy()
        f[..., 3] = np.where(m[y0:y1, x0:x1], f[..., 3], 0)
        out.append(dict(im=Image.fromarray(f), x=int(x0), y=int(y0), w=int(x1 - x0), h=int(y1 - y0), top=int(y0), bot=int(y1)))
    return out


def legs(f, face, front, k=0.7):
    """原图里两步迈的像同一条腿：把一条腿压暗当「远的那条」，两步各压一条，看着就是左右腿轮流迈。
    face：脸朝哪边（1 右、-1 左）；front：压前面那条还是后面那条。两腿之间的空当往上找到裤裆，从那里分开，往上慢慢淡掉"""
    A = np.asarray(f['im']).astype(np.float32)
    al = A[..., 3] > 110
    h, w = al.shape
    under = np.array([h - 1 - np.argmax(al[::-1, x]) if al[:, x].any() else -1 for x in range(w)])  # 每一列最低的那个点
    foot = np.where(al[int(h * 0.88):].any(0))[0]
    lo = np.where(al[int(h * 0.7):].any(0))[0]
    x0, x1 = lo.min(), lo.max()
    mid = [x for x in range(int(x0 + (x1 - x0) * 0.2), int(x0 + (x1 - x0) * 0.8)) if under[x] > h * 0.5]
    if not mid or not len(foot):
        return f
    cx = min(mid, key=lambda x: (under[x], abs(x - (x0 + x1) / 2)))
    cy = int(under[cx])
    if cy > h * 0.86:  # 两条腿并着，没有空当
        print('  !', '两腿之间没有空当，没压暗')
        return f
    side = face if front else -face
    m = np.zeros((h, w), np.float32)
    top = int(cy - h * 0.09)
    for y in range(top, h):
        x = cx
        if y > cy:  # 从空当往这边走，碰到腿，一直到腿的外沿
            while 0 <= x < w and not al[y, x]:
                x += side
        n = 0
        while 0 <= x < w and al[y, x] and n < w * 0.36:
            m[y, x] = min(1, (y - top) / (h * 0.11))
            x += side
            n += 1
    m = nd.gaussian_filter(m, 3) * al
    A[..., :3] *= (1 - (1 - k) * m)[..., None]
    f['im'] = Image.fromarray(np.clip(A, 0, 255).astype(np.uint8))
    return f


def shift(ref, f, part=0.46):
    """上半身对齐：在第一格里取头和肩膀的轮廓，找它在这一格里挪了多少（比中心点稳，不受迈腿影响）"""
    def top(o):
        a = np.asarray(o['im'].getchannel('A')).astype(np.float32) / 255
        return a[:int(ref['h'] * part)]
    A, B = top(ref), top(f)
    best, bd = 0, -1
    pa = np.pad(A, ((0, 0), (B.shape[1], B.shape[1])))
    h = min(A.shape[0], B.shape[0])
    for d in range(0, pa.shape[1] - B.shape[1] + 1, 2):
        s = (pa[:h, d:d + B.shape[1]] * B[:h]).sum()
        if s > bd:
            bd, best = s, d
    return best - B.shape[1]  # 这一格左边在第一格坐标里的位置


def find(ref, f, bx, near):
    """拿第一格里手的那一块，在这一格里找同样的一块（跑起来手会跟着身体挪几像素）"""
    x0, y0, x1, y1 = bx
    t = np.asarray(ref['im'].convert('L')).astype(np.float32)[y0:y1, x0:x1]
    g = np.asarray(f['im'].convert('L')).astype(np.float32)
    best, bd = near, 1e18
    for dy in range(near[1] - 22, near[1] + 23, 2):
        for dx in range(near[0] - 22, near[0] + 23, 2):
            X, Y = x0 + dx, y0 + dy
            if X < 0 or Y < 0 or X + t.shape[1] > g.shape[1] or Y + t.shape[0] > g.shape[0]:
                continue
            e = np.abs(g[Y:Y + t.shape[0], X:X + t.shape[1]] - t).mean()
            if e < bd:
                bd, best = e, (dx, dy)
    return best


def arm(im, H, gun, h, off):
    """把枪合到这一格上：身体 → 枪 → 拳头和托枪的手指盖回来。H：身高（像素）；off：手挪了多少"""
    pad = int(H * 0.5)
    C = Image.new('RGBA', (im.width + pad * 2, im.height + pad * 2))
    C.paste(im, (pad, pad))
    at = lambda p: (pad + p[0] * H + off[0], pad + p[1] * H + off[1])
    body = C.copy()
    tx, ty, L = GUNS[gun]
    gi = Image.open(DST / f'gun_{gun}.webp').convert('RGBA')
    s = L / 272 * H / gi.width
    gi = gi.resize((round(gi.width * s), round(gi.height * s)), Image.LANCZOS)
    R = max(gi.size) * 2 + 20
    T = Image.new('RGBA', (R, R))
    T.paste(gi, (round(R / 2 - tx * s), round(R / 2 - ty * s)))
    T = T.rotate(-h['ang'], Image.BICUBIC)
    X, Y = at(h['t'])
    G = Image.new('RGBA', C.size)
    G.paste(T, (round(X - R / 2), round(Y - R / 2)))
    al = G.getchannel('A').filter(ImageFilter.GaussianBlur(H * 0.008)).point(lambda v: int(v * .5))
    sh = Image.new('RGBA', C.size, (10, 14, 10, 0))
    inside = C.getchannel('A')
    sh.putalpha(Image.fromarray(np.minimum(np.roll(np.asarray(al), 4, 0), np.asarray(inside))))
    C.alpha_composite(sh)
    C.alpha_composite(G)
    for part in ('fist', 'palm'):
        m = Image.new('L', C.size, 0)
        ImageDraw.Draw(m).polygon([at(p) for p in h[part]], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(1.2))
        o = Image.new('RGBA', C.size)
        o.paste(body, (0, 0), m)
        C.alpha_composite(o)
    return C, pad


def sheet(name, out):
    new = fresh(name)
    im = None if new else Image.open(SRC / f'{name}.png')
    op = name[3:] if name.startswith('op_') else None
    cols, rows = (3, 2) if op else (2, 2)
    fs = figures(clean(new) if new else cut(im, name not in WHITE, True), cols, rows)
    dark = {1: False, 3: True} if op else {0: False, 2: True}  # 迈开的两步：一步压后面的腿，一步压前面的腿
    if name not in NOLEG and not new:
        for i, fr in dark.items():
            legs(fs[i], 1 if op else -1, fr)
    walk = fs[:5] if op else fs
    ref = fs[0]
    H = ref['h'] if op else max(f['h'] for f in fs)
    big = name in ('mob_castle_knight', 'boss_ice')
    cell = 280 if op else 300 if big else 236
    k = cell * FIG / H
    fly = name in ('zombie_bat', 'mob_ice_sprite')
    left = [shift(ref, f) for f in fs]
    base = [max(f['bot'] for f in walk if f in fs[r * cols:(r + 1) * cols]) for r in range(rows)]
    lift = [0 if op and i == 5 else min(base[i // cols] - f['bot'], H * (0.2 if fly or 'snowman' in name else 0.055)) for i, f in enumerate(fs)]  # 腾空的那几步保留离地的高度，别硬按到地上
    mid = ref['w'] / 2
    res = {}
    for gun in (GUNS if op else [None]):
        fr = []
        for i, f in enumerate(fs):
            pic, pad, x = f['im'], 0, left[i]
            if gun and i < 5:
                h = HAND[op]
                bx = [int(v * ref['h']) for v in (h['t'][0] - 0.06, h['t'][1] - 0.05, h['t'][0] + 0.09, h['t'][1] + 0.05)]
                d = (0, 0) if i == 0 else find(ref, f, bx, (-left[i], 0))
                pic, pad = arm(pic, ref['h'], gun, h, d)
            if op and i == 5:
                x = ref['w'] / 2 - f['w'] / 2  # 翻滚是绕中心转的，放正中
            fr.append((pic, pad, x, lift[i]))
        # 格子宽：放得下最宽的一帧（枪会伸出去）
        def ext(t):
            b = t[0].getchannel('A').getbbox()
            return b[0] - t[1] + t[2] - mid, b[2] - t[1] + t[2] - mid
        half = max(max(-a, b) for a, b in map(ext, fr))
        cw = int(np.ceil(max(cell * 0.7, half * k * 2 + 8) / 4) * 4)
        S = Image.new('RGBA', (cw * len(fr), cell))
        for i, (pic, pad, x, up) in enumerate(fr):
            p = pic.resize((round(pic.width * k), round(pic.height * k)), Image.LANCZOS)
            X = cw * i + cw / 2 + (x - pad - mid) * k
            Y = cell * GROUND - (pic.height - pad + up) * k
            C = Image.new('RGBA', (cw, cell))
            C.alpha_composite(p.crop((max(0, -round(X - cw * i)), max(0, -round(Y)), p.width, p.height)), (max(0, round(X - cw * i)), max(0, round(Y))))
            S.paste(C, (cw * i, 0))
        fn = f'walk_{op}_{gun}' if gun else f'walk_{name}'
        S.save(out / f'{fn}.webp', quality=86, method=6)
        res[fn] = S.size
    return res


def icon(name, out):
    im = cut(Image.open(SRC / f'{name}.png'))
    b = im.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()
    im = im.crop(b)
    s = 248 / max(im.size)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    C = Image.new('RGBA', (256, 256))
    C.alpha_composite(im, ((256 - im.width) // 2, (256 - im.height) // 2))
    C.save(out / f'{name}.webp', quality=86, method=6)
    return {name: C.size}


def manifest(folder, to):
    """有哪些图写成一张表：游戏里表上没有的就用老图、老晃法"""
    l = sorted(p.stem for p in folder.glob('*.webp') if p.stem.startswith(('walk_',) + ICONS) and p.stem not in ('st_bench', 'st_med', 'st_range', 'st_store'))
    to.write_text("// 自动生成（python3 scripts/raid-walk.py --write），别手改：public/sprites/raid/ 里已经有的走路图和新图标。没列出来的，游戏里用老图顶着\nexport const HAVE = new Set([" + ', '.join(f"'{x}'" for x in l) + "]);\n")
    return l


def one(job):
    name, out = job
    try:
        r = icon(name, out) if name.startswith(ICONS) else sheet(name, out)
        return True, f'✓ {name} → ' + '，'.join(f'{k} {w}×{h} {(out / (k + ".webp")).stat().st_size // 1024}KB' for k, (w, h) in r.items())
    except (Exception, SystemExit) as e:
        return False, f'✗ {name} {e}'


if __name__ == '__main__':
    av = sys.argv[1:]
    write = '--write' in av
    out = DST if write else Path(av[av.index('--out') + 1]) if '--out' in av else Path('/tmp/raid-walk')
    skip = {av.index('--out') + 1} if '--out' in av else set()
    want = [a for i, a in enumerate(av) if not a.startswith('--') and i not in skip]
    out.mkdir(parents=True, exist_ok=True)
    bad = 0
    names = [p.stem for p in sorted(SRC.glob('*.png')) if not want or p.stem in want]
    with Pool(min(6, len(names) or 1)) as pool:
        for ok, line in pool.imap(one, [(n, out) for n in names]):
            print(line)
            bad |= not ok
    l = manifest(out, ROOT / 'public/js/learn/raid-art.js' if write else out / 'raid-art.js')
    print(f'一共 {len(l)} 张，放在 {out}')
    sys.exit(int(bad))
