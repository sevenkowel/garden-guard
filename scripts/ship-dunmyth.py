# 雾海传说：神话武器「破晓」（27-1-2，TAI-125；手里的、背包图标、铁匠铺大图都从同一张原图切）：python3 -W ignore scripts/ship-dunmyth.py [看] [种类…]   （约 10 秒）
#   原图 art-inbox/2027-01-02-武器外形/画/out/（不进仓库）→ sprites/dun/my_m_<种类>.webp 手里那把、im_<职业>.webp 图标（一排，顺序同 items.js 的 WT）、fm_<职业>_<格>.webp 铁匠铺大图
#   位置写进 public/js/dun/myth-art.js（自动生成，别手改；写法同 wk-art.js 的 held）。线上那些武器的图和位置一样都不碰
#   手到尖多长照线上同一种的（L），变了普攻就够不到 / 伸太长。原图画得偏细，缩到手机上看不清，所以按段放粗（warp）：护手、宝石不拉扁
import json, sys; from pathlib import Path; import numpy as np; from PIL import Image, ImageDraw, ImageFilter; from scipy import ndimage as N
R = Path(__file__).resolve().parents[1]; A = R / 'art-inbox/2027-01-02-武器外形/画/out'; O = R / 'public/sprites/dun'; J = R / 'public/js/dun/myth-art.js'; TMP = A.parents[1] / '中间/神话'; P = 6; INK = (34, 26, 24)
ROW = {'sword': ['katana', 'great', 'mace', 'beam'], 'fist': ['glove', 'arm', 'tonfa', 'claw'], 'gun': ['revolver', 'rifle', 'cannon', 'bow']}
def clean(n):  # 去掉背景里看不见的碎点，只留大块
    a = np.array(Image.open(A / f'{n}.png').convert('RGBA')); l, k = N.label(a[..., 3] > 30); z = N.sum(np.ones_like(l), l, range(1, k + 1)); keep = N.binary_dilation(np.isin(l, [i + 1 for i in range(k) if z[i] > 20000]), iterations=3); a[..., 3] = np.where(keep, np.where(a[..., 3] > 250, 255, a[..., 3]), 0); a[a[..., 3] < 8] = 0; return a
def rs(im, s, t=None): return im.convert('RGBa').resize((max(1, round(im.width * s)), max(1, round(im.height * (t or s)))), Image.LANCZOS).convert('RGBA')
def pm(a): f = a.astype(float); f[..., :3] *= f[..., 3:] / 255; return f
def un(f): f = f.clip(0, 255); al = f[..., 3:]; f[..., :3] = (f[..., :3] * 255 / np.maximum(al, 1)).clip(0, 255); f[f[..., 3] < 10] = 0; return f.round().astype(np.uint8)
def warp(a, xs, us, c, ky, e=None):  # 横着：原图的 xs 走到 us（已经是手里那张的像素）；竖着：中线 c 上下按 ky 倍（每个 xs 一个）。e：只放粗离中线这么近的（原图像素），外面的尖角不动。返回图、中线在第几行
    S = 3; W = round(us[-1]); up = int(max(c, a.shape[0] - c) * max(ky)) + 4; X = (np.arange(W * S) + .5) / S; x = np.interp(X, us, xs); k = np.interp(x, xs, ky)[None]; Y = ((np.arange(2 * up * S) + .5) / S - up)[:, None]; y = Y / k
    if e: k0 = e[1]; lim = np.interp(x, xs, e[0])[None]; y = np.where(np.abs(Y) <= lim * k, Y / k, Y / k0)
    f = pm(a); q = np.stack([N.map_coordinates(f[..., i], [y + c, np.broadcast_to(x[None], y.shape)], order=1) for i in range(4)], -1); return Image.fromarray(un(q.reshape(2 * up, S, W, S, 4).mean((1, 3)))), up
def fat(im, r):  # 描边加粗：缩小以后线才和别的武器一样粗
    b = Image.new('RGBA', (im.width + 2 * r, im.height + 2 * r)); b.alpha_composite(im, (r, r)); a = b.getchannel('A').filter(ImageFilter.MaxFilter(2 * r + 1)).filter(ImageFilter.GaussianBlur(.6)); o = Image.new('RGBA', b.size, (*INK, 255)); o.putalpha(a); o.alpha_composite(b); return o
def trim(im, gx, gy): b = im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); return im.crop(b), gx - b[0], gy - b[1]
# ---------- 一把一把 ----------
def katana():  # 刀身、柄放粗三成多，日出石不拉扁
    a = clean('晨光太刀2'); q = a[..., :3].astype(float); xx = np.arange(a.shape[1])[None]; m = np.clip((q[..., 0] - q[..., 2] - 95) / 60, 0, 1) * np.clip((q[..., 0] - 165) / 50, 0, 1) * np.clip((xx - 600) / 60, 0, 1) * np.clip((1440 - xx) / 60, 0, 1); ed = N.distance_transform_edt(a[..., 3] > 200); m *= np.clip((ed - 26) / 10, 0, 1); g = (N.gaussian_filter(m, 9) * 2.2).clip(0, 1)[..., None] * (a[..., 3:] > 200); a[..., :3] = (q * (1 - g * .5) + np.array((255, 120, 30.)) * g * .62 + np.array((255, 200, 110.)) * m[..., None] * .35).clip(0, 255).astype(np.uint8)  # 刀身上那道朝霞晕开、提亮，手机上才看得见
    k = .48; xs = [38, 130, 325, 575, 1500]; d = [38, 72, 118]; us = [0]
    for v in d: us.append(us[-1] + v)
    gx = us[1] + 46; us.append(gx + 441 + 2); im, c = warp(a, xs, us, 515, [k, k * 1.02, k * 1.02, k, k]); return fat(im, 1), gx + 1, c + 1, 441, 437
def great():  # 剑身加宽一成半，护手的翅膀不动（翅膀和剑身中间有空）
    a = clean('晨门巨剑2'); H, W = a.shape[:2]; x = np.arange(W); k = np.interp(x, [585, 690, 1420, 1508], [1, 1.15, 1.15, 1.1]); E = np.interp(x, [585, 640, 684, 686], [133, 125, 140, 600]); y = np.arange(H)[:, None] - 525.; kk = k[None]; src = np.where(np.abs(y) <= E[None] * kk, y / kk, y); f = pm(a)
    o = un(np.dstack([N.map_coordinates(f[..., i], [src + 525, np.broadcast_to(x[None], src.shape)], order=3) for i in range(4)])); im = Image.fromarray(np.where((x[None, :, None] < 585), a, o)); im, gx, gy = trim(im, 250, 525); s = 627 / (im.width - 1 - gx); return rs(im, s), gx * s, gy * s, 627, None
def mace():  # 柄放粗、放长一点，锤头收小一点
    a = clean('灯塔大锤2'); h = .243; xs = [36, 240, 690, 850, 1510]; L = 306.5; us = [0, 54]; w = (1510 - 690) * h; us += [97 + L - w, 97 + L - w + 160 * h, 97 + L]; im, c = warp(a, xs, us, 509, [.262, .315, .3, h, h]); return fat(im, 1), 98, c + 1, L, None
def beam():  # 原图只有握把，光是这里画的：从出光口长出来，宽、直、尖，白芯金边
    a = clean('启明光剑2'); s = .165; xs = [58, 265, 740, 1165, 1470]; us = [0, 34, 106, 106 + 425 * s, 106 + 425 * s + 30]; im, c = warp(a, xs, us, 508, [s, s * 1.42, s * 1.3, s, s * 1.25], ([330, 90, 100, 500, 120], s)); gx = 64; L = 660; S = 3; x0 = us[-1] - 5; W = gx + L + 24; H = im.height; C = np.zeros((H * S, int(W) * S, 4))
    X = (np.arange(C.shape[1]) + .5) / S; u = (X - x0) / (gx + L - x0); hw = np.interp(u, [0, .03, .075, .11, .5, .86, .93, 1], [9, 13, 20, 21.5, 19.5, 17.5, 12, 0]) * ((u >= 0) & (u <= 1)); Y = (np.arange(H * S) + .5) / S - c; M = np.abs(Y[:, None]) < hw[None]; e = N.distance_transform_edt(M) / S; o, m, wh = (np.array(q, float) for q in ((214, 70, 20), (255, 150, 44), (255, 244, 206)))
    ss = lambda p, q: (lambda v: v * v * (3 - 2 * v))(np.clip((e - p) / (q - p), 0, 1))[..., None]; rgb = o * (1 - ss(1.5, 5)) + m * ss(1.5, 5); rgb = rgb * (1 - ss(8, 13)) + wh * ss(8, 13); al = N.gaussian_filter(M.astype(float), .7); g = N.gaussian_filter(al, 3.6 * S) * .62
    A1 = al[..., None]; G1 = g[..., None] * (1 - A1); oa = A1 + G1; C[..., :3] = (rgb * A1 + np.array((255, 122, 34.)) * G1) / np.maximum(oa, 1e-6); C[..., 3:] = oa * 255; C[..., 3] *= np.clip((X - x0 + 1) / 3, 0, 1)[None]; b = Image.fromarray(un(pm(C).reshape(H, S, int(W), S, 4).mean((1, 3)))); im = fat(im, 1); q = Image.new('RGBA', (b.width + 2, b.height + 2)); q.alpha_composite(b, (1, 1)); q.alpha_composite(im); return q, gx + 1, c + 1, L, None
def tonfa():  # 棍身放粗，竖着的柄单独放粗、放长，拳头和小臂才有地方
    a = clean('风车旋棍2'); q = a[..., :3].astype(float); k = np.clip((q[..., 0] - q[..., 2] - 130) / 60, 0, 1) * np.clip((q[..., 0] - 200) / 30, 0, 1); k = (k + N.gaussian_filter(k, 5) * .5).clip(0, 1)[..., None]; a[..., :3] = (q * (1 - k) + np.minimum(q * [1.25, 1.22, 1.0] + [20, 24, 0], 255) * k).astype(np.uint8); b = a.copy(); b[:551, 440:670] = 0; h = a.copy(); h[575:] = 0; h[:, :462] = 0; h[:, 650:] = 0; yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]; h[(yy > 548) & (np.abs(xx - 555) > 92 - (yy - 548) * .6)] = 0
    im, c = warp(b, [44, 415, 1492], [0, 66, 248], 672, [.24, .24, .24]); q = Image.fromarray(h[130:575, 455:655]); q = rs(q, .235, .215); o = Image.new('RGBA', (im.width, im.height + 200)); o.alpha_composite(im, (0, 100)); top = 100 + c - round((672 - 551) * .24) - round((551 - 130) * .215) + 1; o.alpha_composite(q, (81 - q.width // 2, top)); return fat(o, 1), 81, top + (392 - 130) * .215 + 1, 167, 'c%f' % (100 + c + 1)
def claw():  # 竖着四格：近手、远手、只有近手的手、只有远手的手（强化光盖在武器上，手最后再盖回来）
    ns = {'__file__': str(R / 'scripts/weapon/手爪.py')}; exec((R / 'scripts/weapon/手爪.py').read_text().replace('\nmain()', '\n'), ns); a = clean('金羽手爪3'); cs = []
    for x0, x1 in ((0, 762), (762, 1536)): q = a[:, x0:x1]; i = Image.fromarray(q); b = i.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox(); q = q[b[1]:b[3], b[0]:b[2]]; m, h = ns['hand'](q); cs.append((Image.fromarray(q), m, h))
    W = 256; k = W / max(c[0].width for c in cs); cy = [(c[2][1] + c[2][3]) / 2 for c in cs]; up = max(cy); dn = max(c[0].height - y for c, y in zip(cs, cy)); H = round((up + dn) * k); cell = []
    for (i, m, h), y in zip(cs, cy):
        box = (i.width - W / k, y - up, i.width, y - up + H / k); f = lambda q: q.transform((W * 2, H * 2), Image.EXTENT, box, Image.BICUBIC); qq = f(i.convert('RGBa')).convert('RGBA'); mm = f(Image.fromarray((m * 255).astype('uint8'))).filter(ImageFilter.GaussianBlur(1)); z = qq.copy(); z.putalpha(Image.fromarray(np.minimum(np.asarray(qq.getchannel('A')), np.asarray(mm)))); cell.append((rs(qq, .5), rs(z, .5)))
    c = Image.new('RGBA', (W + 2 * P, (H + 2 * P) * 4)); [c.paste(i, (P, P + (H + 2 * P) * j)) for j, i in enumerate([cell[0][0], cell[1][0], cell[0][1], cell[1][1]])]; gy = round(up * k, 1); return c, [P, P, W, H, 44.3, gy, 254.8, gy, 128.0, gy, round(gy + 13, 1), H + 2 * P], cs[0][0]
def worn(n, w, k):  # 拳套、臂铠：设计图左边那只斜侧着的。宽和线上同一种差不多，指节到握处一样远；戴在身上的样子在 ship-dunworn2.py
    a = clean(n); a[:, 965:] = 0; im = Image.fromarray(a); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()); im = fat(rs(im, (w - 2) / im.width), 1); return im, im.width - 1.2 - k, im.height / 2, k, None
def glove(): return worn('朝阳拳套', 196, 73.4)
def arm(): return worn('破雾臂铠', 334, 125.8)
GUNS = {'revolver': ('晨星左轮', [6, 6, 225, 151, 45.6, 100.1, 223.8, 100.1, 112.5, 100.1, 38.6]), 'rifle': ('望海步枪', [6, 6, 489, 154, 132.1, 86.5, 487.8, 86.5, 244.5, 86.5, 66.9]), 'cannon': ('日出手炮', [6, 6, 489, 189, 49.9, 109.9, 487.8, 109.9, 244.5, 109.9, 79.4]), 'bow': ('双雁连弩', [6, 6, 368, 397, 114, 232.2, 366.8, 232.2, 184, 232.2, 182.2])}
def gun(t):  # 枪是拿线上 z 款（弩是 s 款）的大图换的样子（scripts/weapon/神话枪.py），大小、握处照抄那一款
    n, q = GUNS[t]; q = [*q]; ns = {'__file__': str(R / 'scripts/weapon/神话枪.py'), '__name__': 'x'}; exec((R / 'scripts/weapon/神话枪.py').read_text(), ns); up, dn = ns['PAD'].get(n, (0, 0)); im = Image.open(A / f'{n}.png').convert('RGBA'); sy = q[3] / (im.height - up - dn); u = round(up * sy); q[3] += u + round(dn * sy)  # 上面多出来的太阳、金翅：图变高，握处跟着往下挪，枪口、握把在画面里不动
    for i in (5, 7, 9, 10): q[i] = round(q[i] + u, 1)
    fit = lambda i: (lambda c: (c.paste(rs(i, q[2] / i.width, q[3] / i.height), (P, P)), c)[1])(Image.new('RGBA', (q[2] + 2 * P, q[3] + 2 * P))); c = fit(im)
    if t == 'bow':  # 放出去以后没有弦和箭的那张：照 s 款擦掉的地方擦
        w = np.full((q[3] + 2 * P, q[2] + 2 * P), 0, np.uint8); w[u:u + 409] = np.asarray(Image.open(O / 'wb_s_bow.webp').convert('RGBA'))[..., 3]; old = np.zeros_like(w); old[u:u + 409] = np.asarray(Image.open(O / 'wd_s_bow.webp').convert('RGBA'))[..., 3]; yy, xx = np.mgrid[:w.shape[0], :w.shape[1]]; gold = (old < 200) & (xx > 205) & (abs(yy - u - 205) > 90); w = np.where(gold, 255, w)  # 金翅是新长出来的，不擦
        b = np.array(fit(Image.open(A / f'{n}_空.png').convert('RGBA'))); yi = 189 + u; x0, x1 = 118, 178; b[yi + 5:yi + 16, x0:x1] = np.where(b[yi + 16:yi + 27, x0:x1, 3:] > 200, b[yi + 16:yi + 27, x0:x1], b[yi + 5:yi + 16, x0:x1]); b[yi + 4:yi + 7, x0:x1] = [28, 22, 24, 255]; b[..., 3] = np.minimum(b[..., 3], w); b = Image.fromarray(b); b.alpha_composite(fit(Image.open(A / f'{n}_阳.png').convert('RGBA'))); b.save(O / 'wb_m_bow.webp', quality=90, method=4); print('wb_m_bow', b.size, '往下', u)
    return c, q, im
ALL = {'katana': katana, 'great': great, 'mace': mace, 'beam': beam, 'glove': glove, 'arm': arm, 'tonfa': tonfa, 'claw': claw, **{k: (lambda k=k: gun(k)) for k in GUNS}}
def spark():  # 光剑身上的电丝、切痕：日晷光剑那套金的换成晨光橙，两把才分得开
    for s in ('', '_s'):
        a = np.array(Image.open(O / f'lt_s{s}.webp').convert('RGBA')).astype(float); mx = a[..., :3].max(-1, keepdims=True); k = np.clip((1 - a[..., 2:3] / np.maximum(mx, 1)) * 1.25, 0, 1); a[..., :3] = mx * (1 - k) + mx * k * np.array((1, .5, .24)); Image.fromarray(a.clip(0, 255).round().astype(np.uint8)).save(O / f'lt_m{s}.webp', quality=84, alpha_quality=100, method=4)
def tilt(im, z, box, line):  # 斜 45 度放进格子，缩小后描边补粗
    q = Image.fromarray(pm(np.array(im)).round().astype(np.uint8)).rotate(45, Image.BICUBIC, expand=True); q = q.crop(q.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox()); f = z / max(q.size); q = q.resize((round(q.width * f), round(q.height * f)), Image.LANCZOS); q = fat(Image.fromarray(un(np.array(q).astype(float))), line); o = Image.new('RGBA', (box, box)); o.alpha_composite(q, ((box - q.width) // 2, (box - q.height) // 2)); return o
def main():
    want = [a for a in sys.argv[1:] if a in ALL] or list(ALL); held = json.loads(J.read_text().split('/*D*/')[1]) if J.exists() else {}; save = lambda im, n, q: (im.save(O / n, quality=q, alpha_quality=100, method=4), print(n, im.size, (O / n).stat().st_size // 1024, 'KB'))
    for t in want:
        cls = next(c for c in ROW if t in ROW[c]); r = ALL[t](); i = ROW[cls].index(t)
        if t == 'beam': spark()
        if t == 'claw' or t in GUNS: c, q, im = r
        else:
            im, gx, gy, L, tip = r; im, gx, gy = trim(im, gx, gy); c = Image.new('RGBA', (im.width + 2 * P, im.height + 2 * P)); c.paste(im, (P, P)); f = lambda v: round(float(v), 1); al = np.asarray(im)[..., 3]; ty = gy
            if t == 'katana': ty = float(np.nonzero(al[:, -6] > 60)[0].mean())
            if t == 'tonfa': ty = gy + (672 - 551) * .24 + (551 - 392) * .215
            q = [P, P, im.width, im.height, f(gx), f(gy), f(gx + L), f(gy), f(im.width / 2), f(gy), f(ty)]
        save(c, f'my_m_{t}.webp', 92); held[t] = q; TMP.mkdir(exist_ok=True); tilt(im, 134, 148, 1).save(TMP / f'图标_{t}.png'); sh = Image.new('RGBA', (888, 148)); [sh.paste(Image.open(TMP / f'图标_{n}.png'), (j * 148, 0)) for j, n in enumerate(ROW[cls]) if (TMP / f'图标_{n}.png').exists()]; save(sh, f'im_{cls}.webp', 90); save(tilt(im, 224, 240, 2), f'fm_{cls}_{i}.webp', 86); print(t, q)
    J.write_text('// 自动生成（scripts/ship-dunmyth.py），别手改。神话武器「破晓」：手里那把的位置，写法同 wk-art.js 的 held；图叫 my_m_<种类>（第 4 个字是款，wk-view.js 的 reg 照它取颜色）\nexport const MYA = /*D*/' + json.dumps(held, separators=(',', ':')) + '/*D*/;\n', encoding='utf8')
    if '看' in sys.argv:
        o = Image.new('RGB', (1560, 1500), (120, 128, 124)); x = y = 5; h = 0
        for t in ALL:
            if t not in held: continue
            g = Image.open(O / f'my_m_{t}.webp').convert('RGBA'); g = g.crop((0, 0, g.width, held[t][11])) if t == 'claw' else g
            if x + g.width > 1560: x = 5; y += h + 5; h = 0
            o.paste(g, (x, y), g); d = ImageDraw.Draw(o); hx, hy = x + P + held[t][4], y + P + held[t][5]; d.line([hx - 5, hy, hx + 5, hy], fill=(0, 255, 255)); d.line([hx, hy - 5, hx, hy + 5], fill=(0, 255, 255)); x += g.width + 5; h = max(h, g.height)
        o.save(R / 'art-inbox/2027-01-02-武器外形/中间/看_神话.jpg', quality=93)
if __name__ == '__main__': main()
