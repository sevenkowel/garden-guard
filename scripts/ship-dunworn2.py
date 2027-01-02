# 雾海传说的拳套、臂铠站直打的新姿势（01-01 主人：「两腿分开太多了，下蹲的太狠了」）：连人带家伙整张画
#   python3 -W ignore scripts/ship-dunworn2.py [哪几款，如 w_glv i_arm] [看]
#   原料 public/_mock/武器重做/成品/戴着站/<款>_<1|2|3|4|r1|r2>.png，一张六格 3×2，每格是哪一张写在 CELL；倒地、飞起来两张（s4、s5）没重画，照搬现在那张 wu_<款> 里的；有 <款>_f.png 的用新画的
#   → sprites/dun/wu_<款>.webp、wu_<款>_s.webp（旧手机） + public/js/dun/stand-art.js（自动生成，别手改）
#   海浪拳套 w_glv、冰火臂铠 i_arm 是底版：两只家伙在哪儿人工标在 scripts/weapon/站手.json（切好那格的像素；拳头、脸、脚底在哪儿）；别的款是照底版一格一格重画的，按裤子和鞋对齐，直接照用
import importlib.util, json, sys; from pathlib import Path; import numpy as np; from PIL import Image, ImageDraw; from scipy import ndimage as nd
sp = importlib.util.spec_from_file_location('w1', Path(__file__).parent / 'ship-dunworn.py'); W1 = importlib.util.module_from_spec(sp); sp.loader.exec_module(W1)
R = W1.R; A = W1.A / '戴着站'; O = W1.O; LOOK = W1.LOOK; J = json.loads((R / 'scripts/weapon/站手.json').read_text()) if (R / 'scripts/weapon/站手.json').exists() else {}; r1 = W1.r1
RUN = {'r1': [f'r{i}' for i in range(6)], 'r2': [f'r{i}' for i in range(6, 12)]}
CELL = {'glv': {'1': ['s0', 'a1', 'a2', 'a3', 'c0', 'c1'], '2': ['c4', 'b2', 'b5', 'a4', 'b0', 'b1'], '3': ['s1', 's2', 's3', 'g0', 'g1', 'l0'], '4': ['a0', 'c2', 'c3', 'c5', 'b3', 'b4'], **RUN}, 'arm': {'1': ['s0', 'a0', 'a1', 'a2', 'a3', 'c0'], '2': ['c1', 'c2', 'c3', 'b4', 'c4', 'c5'], '3': ['s1', 's2', 's3', 'g0', 'g1', 'l0'], '4': ['b0', 'b1', 'b2', 'b3', 'a4', 'a5'], **RUN}}
BASE = {'glv': 'w_glv', 'arm': 'i_arm'}; ST = 465  # 站直多高（连头发），和旧图同一个尺寸
def runx(a):  # 跑步那格头的正中（最上面一截只有头）
    xs = np.where((a[:70, :, 3] > 128).any(0))[0]; return (xs.min() + xs.max()) / 2
def thin(im):  # 跑步十二格分两张画，有的描边粗一圈，跑起来一粗一细地跳：最外面三圈太黑的，往里削到一样细（最多 3 像素，游戏里不到 1）
    b = np.asarray(im).astype(float).copy(); d = nd.distance_transform_edt(b[..., 3] > 128); L = b[..., 0] * .3 + b[..., 1] * .59 + b[..., 2] * .11
    k = min(np.arange(0, 3.1, .25), key=lambda k: abs(L[(d > k) & (d <= k + 3)].mean() - 62)); b[..., 3] = np.minimum(b[..., 3], nd.gaussian_filter(np.clip(d - k + .5, 0, 1), .8) * 255) if k else b[..., 3]; return Image.fromarray(b.round().astype('uint8'))
def one(key, D, look):
    看 = []
    r, k = key.split('_'); base = BASE[k]; B = D.get(base) if base != key else None; l = []; M = {}; OF = J.get('挪', {})
    for t, names in CELL[k].items():
        f = A / f'{key}_{t}.png'
        if not f.exists(): print('没有', f.name); continue
        m = J['大小'][t]; C = W1.cells(W1.clean(Image.open(f))); up = lambda a, m: (lambda im: im.resize((round(im.width * m), round(im.height * m)), Image.LANCZOS))(Image.fromarray(a))
        if B is None:
            for i, n in enumerate(names):
                im = up(C[i], m); im = thin(im) if t in RUN else im; l.append((n, im)); q = f'{k}_{n}'; g = J['手'][q]; e = J['脸'][q]; o = [runx(C[i]) * m - 32, J['地'][int(n[1:])] * m] if n[0] == 'r' else [J['脚'][q][0] * m - J['脚'][q][1], im.height + J['脚'][q][2]]
                M[n] = {'p': [0, 0, *im.size, 0, 0], 'o': [r1(v) for v in o], 'e': [r1(v * m) for v in e], 'n': [0, 0, 0], 'g': [v and [round(z * m) for z in v] for v in g]}; M[n]['n'] = [*M[n]['g'][1][2:], 0]; 看.append((n, im, M[n]))
        else:  # 照底版对齐：同一格的裤子、鞋
            BC = W1.cells(W1.clean(Image.open(A / f'{base}_{t}.png'))); F = [W1.fit(C[i], BC[i], np.arange(.9, 1.12, .02)) for i in range(6)]; w = [q[0] for q in F]; z = float(np.median([q[1] for q in F if q[0] > np.median(w) - .02])); F = [W1.fit(C[i], BC[i], [z]) for i in range(6)]; print(key, t, '放大', round(z, 2), '像', [round(float(q[0]), 2) for q in F])
            for i, n in enumerate(names):
                im = up(C[i], m / z); im = thin(im) if t in RUN else im; l.append((n, im)); q = B[n]; ex, ey = OF.get(f'{key}_{n}', [0, 0]); dx = F[i][2] * m - q['p'][4] + ex; dy = F[i][3] * m - q['p'][5] + ey; mv = lambda p: [r1(p[0] + dx), r1(p[1] + dy), *p[2:]]
                M[n] = {'p': [0, 0, *im.size, 0, 0], **{y: mv(q[y]) for y in 'oen'}, 'g': [v and [round(v[0] + dx), round(v[1] + dy), round(v[2] + dx), round(v[3] + dy)] for v in q['g']]}; 看.append((n, im, M[n]))
    fly = A / f'{key}_f.png'; o1 = D[base if fly.exists() else key]; im0 = Image.open(O / f'wu_{key}.webp').convert('RGBA') if not fly.exists() else None
    if fly.exists():  # 有新画的倒飞：一张两格（s4、s5），照底版那张原样大小画的，差几像素按底版的位置挪
        cut = lambda p, i: (lambda c: (c, c.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()))(Image.fromarray(W1.clean(Image.open(p).convert('RGBA').crop((i * 768, 0, i * 768 + 768, 512))))); o2 = {}
        for i, n in enumerate(('s4', 's5')):
            (c, b), (_, v) = cut(fly, i), cut(A / f'{base}_f.png', i); im = c.crop(b); q = o1[n]; dx, dy = v[0] - b[0], v[1] - b[1]; o2[n] = im; mv = lambda p: [r1(p[0] + dx), r1(p[1] + dy), *p[2:]]
            l.append((n, im)); M[n] = {**{z: mv(q[z]) for z in 'oen'}, 'p': [0, 0, *im.size, 0, 0], 'g': [[round(v[0] + dx), round(v[1] + dy), round(v[2] + dx), round(v[3] + dy)] for v in q['g']]}; 看.append((n, im, M[n]))
    for n in ('s4', 's5') if im0 else (): p = o1[n]['p']; l.append((n, im0.crop((p[0], p[1], p[0] + p[2], p[1] + p[3])))); q = o1[n]; M[n] = {**{z: ([r1(q[z][0] - p[4]), r1(q[z][1] - p[5]), *q[z][2:]]) for z in 'oen' if z in q}, 'p': [0, 0, p[2], p[3], 0, 0], 'g': [[v[0] - p[4], v[1] - p[5], v[2] - p[4], v[3] - p[5]] for v in q['g']]}
    if look:  # 每格画上脚底（红）、脸（绿）、两只家伙（黄远、蓝近），标得准不准一眼看完
        S = Image.new('RGBA', (8 * 420, -(-len(看) // 8) * 560), (150, 160, 168, 255)); d = ImageDraw.Draw(S)
        for i, (n, im, q) in enumerate(看):
            x = i % 8 * 420 + 190 - round(q['o'][0]); y = i // 8 * 560 + 530 - round(q['o'][1]); S.alpha_composite(im, (max(0, x), max(0, y))); c = lambda p, t, r=7: d.ellipse((p[0] + x - r, p[1] + y - r, p[0] + x + r, p[1] + y + r), fill=t); c(q['o'], 'red'); c(q['e'], 'lime'); d.text((i % 8 * 420 + 4, i // 8 * 560 + 4), n, fill='black'); d.line((i % 8 * 420, i // 8 * 560 + 530, i % 8 * 420 + 420, i // 8 * 560 + 530), fill=(255, 0, 0, 120))
            for v, t in zip(q['g'], ('yellow', 'blue')):
                if v: d.line((v[0] + x, v[1] + y, v[2] + x, v[3] + y), fill=t, width=5); c(v[2:], t)
        S.convert('RGB').resize((S.width // 2, S.height // 2), 1).save(LOOK / f'站_{key}.jpg', quality=88)
    im, pos = W1.pack(l)
    for n, m in M.items(): m['p'][:2] = pos[n]
    im.save(O / f'wu_{key}.webp', quality=86, alpha_quality=100, method=4); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(O / f'wu_{key}_s.webp', quality=86, alpha_quality=100, method=4); print(key, im.size, (O / f'wu_{key}.webp').stat().st_size // 1024, 'KB'); return M
# 位置表一格一行数：图里 x y 宽 高、脚 x y、脸 x y、近手 x y 角度、近的那只家伙四个数、远的那只四个数（看不见就没有）；字段名不写进文件，少占 25KB
def row(q): return [*q['p'][:4], *q['o'], *q['e'], *q['n'], *q['g'][1], *(q['g'][0] or [])]
def unrow(a): return {'p': [*a[:4], 0, 0], 'o': a[4:6], 'e': a[6:8], 'n': a[8:11], 'g': [a[15:] or None, a[11:15]]}
if __name__ == '__main__':
    f = R / 'public/js/dun/stand-art.js'; D = {k: {n: unrow(a) for n, a in v.items()} for k, v in json.loads(f.read_text().split('/*D*/')[1]).items()} if f.exists() else {}; have = sorted({p.stem.rsplit('_', 1)[0] for p in A.glob('*.png')}); w = [a for a in sys.argv[1:] if a in have] or have
    for key in sorted(w, key=lambda v: v not in BASE.values()): D[key] = one(key, D, '看' in sys.argv)
    f.write_text('// 自动生成（scripts/ship-dunworn2.py），别手改。拳套、臂铠站直打的整个人，一款一张 wu_<款>.webp；展开以后写法同 wk-art.js 的 p，g 是两只家伙 [护腕口 x, y, 拳尖 x, y]，先远手后近手\nconst D = /*D*/' + json.dumps({k: {n: row(q) for n, q in v.items()} for k, v in D.items()}, separators=(',', ':')) + '/*D*/;\nexport const STAND = {}; for (const k in D) { STAND[k] = {}; for (const n in D[k]) { const a = D[k][n]; STAND[k][n] = { p: [...a.slice(0, 4), 0, 0], o: a.slice(4, 6), e: a.slice(6, 8), n: a.slice(8, 11), g: [a.length > 15 ? a.slice(15) : null, a.slice(11, 15)] }; } }\n')
