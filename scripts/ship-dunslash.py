# 雾海传说剑客四种武器普攻的画面（12-31 主人第二次说剑客不好，照剑魂的出招路子整套重画）：连人带剑一整张的姿势 + 绕着身子转的刀光
#   python3 -W ignore scripts/ship-dunslash.py [哪几款，如 b_kat]      姿势：成品/挥剑/<款>_<第几张>.png（一张四格 2×2）→ sprites/dun/ws_<款>.webp、_s（旧手机），位置写进 slash-art.js
#   python3 -W ignore scripts/ship-dunslash.py fx                      刀光：现算的 → sprites/dun/sl_<种类>.webp、_s
#   挥剑位.json 里：p 每格的位置（null 不要这格）；b 靴子要改成棕色的小框；l 剑身改成多长 [护手外沿 x, y, 半宽, 长, 上半宽, 1 剑后面没东西]；h 锤头缩多少 [左, 上, 右, 下, 接木柄的点 x, y, 倍数]；z 光剑画弯了的：[直的朝几度, 压着靴子的小框加从第几格补（没有写 0）, 圈住弯剑身的几个点…]
#   每张姿势站在哪儿、手和剑尖在哪儿、头在哪儿，人工标在 scripts/weapon/挥剑位.json（格子里的像素），标尺图 python3 … 标尺 b_kat → art-inbox 的 tmp/看/
import json, sys; from pathlib import Path; import numpy as np; from PIL import Image, ImageDraw; from scipy import ndimage as nd
R = Path(__file__).resolve().parents[1]; A = R / 'public/_mock/武器重做/成品/挥剑'; O = R / 'public/sprites/dun'; LOOK = R / 'art-inbox/2026-12-31-weapon/tmp/看'; ART = R / 'public/js/dun/slash-art.js'
# ---- 刀光：在「角度 × 半径」里算好一条带尾巴的弧，再卷成圆；游戏里压扁、转方向，身后一半画在人后面，身前一半画在人前面
N = 512; rng = np.random.default_rng(12)
yy, xx = np.mgrid[0:N, 0:N]; X = (xx + .5) / N * 2 - 1; Y = (yy + .5) / N * 2 - 1; RR = np.hypot(X, Y); TH = np.arctan2(Y, X) % (2 * np.pi)  # 0 朝右，往下为正
BACK = (-TH) % (2 * np.pi) / (2 * np.pi)  # 离刀头多远（往回数，0～1 圈）
def noise(k, n=64):  # 沿着弧拉长的细丝：只跟半径有关，再慢慢变
    a = rng.random((n, k)); a = nd.gaussian_filter(a, (2.2, .8), mode='wrap'); a = (a - a.min()) / (a.max() - a.min()); u = BACK * n; r = np.clip((RR - .3) / .7, 0, .999) * (k - 1); return nd.map_coordinates(a, [u, r], order=1, mode='wrap')
def line(r0, w, tail, head=.012, sp=0., pw=1.4):  # 一根细弧：r0 半径、w 刀头那儿多粗、tail 尾巴多长（圈）、sp 往里卷多少
    u = BACK; t = np.clip(1 - u / tail, 0, 1); W = w * (t ** pw) + 1e-4; r = r0 - sp * u; d = (RR - r) / W; b = np.exp(-(d ** 2) * 2.2) * (t > 0) * np.clip(u / head, 0, 1); return b * np.clip(t * 3, 0, 1), d
def ribbon(r1, w, tail, head=.02, pw=.9, seed=1):  # 一条宽带：外沿利，里面一丝一丝淡进去
    u = BACK; t = np.clip(1 - u / tail, 0, 1); W = w * t ** pw + 1e-4; d = (r1 - RR) / W; e = np.clip((r1 - RR) * N / 5, 0, 1); b = np.where((d >= 0) & (d <= 1), (1 - d) ** 1.3, 0) * e * np.clip(u / head, 0, 1); n = noise(90); return b * (.35 + .9 * np.clip(n * 1.7 - .45, 0, 1)) * np.clip(t * 2.2, 0, 1), d
def ink(parts):  # [(浓淡, 颜色)] 从下往上盖
    out = np.zeros((N, N, 4))
    for a, c in parts:
        a = np.clip(a, 0, 1)[..., None]; c = np.array(c, float)[None, None] / 255; oa = a + out[..., 3:] * (1 - a); out[..., :3] = np.where(oa > 0, (c * a + out[..., :3] * out[..., 3:] * (1 - a)) / np.maximum(oa, 1e-6), 0); out[..., 3:] = oa
    return Image.fromarray((out * 255).round().astype(np.uint8), 'RGBA')
def lines(L, col, mid, core, k=1.):
    p = [];
    for r0, w, tail, sp in L: p += [(line(r0, w * 2.6 * k, tail, sp=sp)[0] * .42, col), (line(r0, w * 1.5 * k, tail, sp=sp)[0] * .8, mid), (line(r0, w * .72 * k, tail * .8, sp=sp)[0], core)]
    return ink(p)
def fx():
    D = {}; S = {}
    W_ = (255, 255, 255)
    # 厚月牙（01-01 主人那边说细线圈像呼啦圈，整套重画）：剑尖那头又宽又实、白芯，往尾巴渐薄渐淡，最后散成一根根光丝
    #   w 最宽处占半径几成、tail 尾巴多长（圈）、hd 刀头斜多少、br 散成丝的程度（0 整片，1 全是丝）、th 浓淡；C = (里面的深色, 中间, 白芯, 最外的亮边)
    def moon(w, tail, C, br=.3, th=1., hd=.022, pk=.08, core=.34, r1=.968, k=90, soft=1.):
        u = BACK - hd * np.clip((r1 - RR) / w, 0, 1.4) ** 1.5; t = np.clip(u / tail, 0, 1); f = np.where(t < pk, .8 + .2 * np.sin(np.clip(t / pk, 0, 1) * np.pi / 2), np.clip((1 - t) / (1 - pk), 0, 1) ** .95); W = w * f + 1e-4; x = (r1 - .012 * t - RR) / W; on = np.clip(u * 2 * np.pi * RR * N / 2 / 2.2, 0, 1) * (t < 1); e = np.clip(x * W * N / 2 / 1.3 + .5, 0, 1)
        n = noise(k); n2 = noise(26); s_ = np.clip((t - .30) / .62, 0, 1) * (1 - br) + br; hole = np.clip((n * .7 + n2 * .3 - (.26 + .27 * s_)) / .13, 0, 1); br_ = np.clip(s_ * 1.25 - .12, 0, 1); g = (1 - br_) + br_ * hole  # 越往尾巴，丝和丝之间的缝越大
        inn = np.clip((1 - x) / soft, 0, 1); fade = np.clip((1 - t) * 2.1, 0, 1) ** .9
        A = e * on * (x > -.3) * inn ** .6 * (.8 + .4 * n) * g * fade * th; B = e * on * np.clip(1 - x / .66, 0, 1) ** .7 * (.75 + .4 * n2) * g * fade * th; q = np.clip(1 - t / .82, 0, 1); O_ = e * on * np.exp(-((x - .17) / (core * (.45 + .55 * q))) ** 2 * 1.6) * q ** .4 * (1.05 + .25 * n) * (1 - br_ * .8 * (1 - hole)) * min(1, th * 1.1); d = x * W; E = np.exp(-((d - .008) / .0085) ** 2) * on * np.clip(1 - t / .7, 0, 1) ** .7 * th
        return ink([(A * .9, C[0]), (B, C[1]), (O_, C[2]), (E, C[3])])
    def edge(tail, C, w=.02, th=1., r1=.968):  # 画在怪前面的那一道亮边：细，只留刀头那一截
        l = line(r1 - .01, w, tail, pw=.8)[0]; g = line(r1 - .012, w * 2.4, tail, pw=.8)[0]; return ink([(g * .5 * th, C[1]), (l * th, C[3])])
    def five(w, tail, C, ew=.02, **o): return [moon(w, tail, C, **o), moon(w * .86, tail * 1.3, C, br=.42, th=.9, **o), moon(w * .78, tail * 1.42, C, br=.8, th=.85, **o), edge(tail * .5, C, ew), edge(tail * .62, C, ew * .8, .75)]
    # 太刀：四种里最细最快。半透明的光面，前端厚一点
    S['kat'] = five(.3, .44, ((34, 118, 190), (108, 208, 240), (244, 254, 255), (250, 255, 255)), .018, core=.24)
    # 光剑：有宽度的光面，白芯加蓝边，最宽差不多半把剑
    S['lit'] = five(.44, .46, ((30, 66, 214), (64, 178, 250), (250, 254, 255), (214, 246, 255)), .022, core=.4)
    # 巨剑：最宽最厚，灰白的一大片风
    S['grt'] = five(.46, .56, ((96, 108, 124), (186, 192, 198), (252, 249, 240), (255, 252, 244)), .026, core=.36, k=70)
    # 钝器：几道并排的蓝白爪痕；另配一圈橙色的
    def cres(r0, w, u0, u1, pk=.2):  # 一弯月牙：从离刀头 u0 到 u1，两头尖，外沿利、往里慢慢淡掉
        t = np.clip((BACK - u0) / (u1 - u0), 0, 1); W = w * np.where(t < pk, np.sin(np.clip(t / pk, 0, 1) * np.pi / 2) ** 1.2, np.clip((1 - t) / (1 - pk), 0, 1) ** 1.25) + 1e-4; d = (r0 - .02 * t - RR) / W; e = np.clip(d * W * N / 3 + .5, 0, 1); return np.where((d > -.4) & (d < 1), np.clip(1 - d, 0, 1) ** 1.5, 0) * e * np.clip(W / .008, 0, 1) * (t > 0) * (t < 1), t
    def claw(k, w, tail, c1, c2, c3, th=1.):  # 大小、长短、起头都错开的几弯月牙叠成一扇
        p = []; J = [(.965, 1.25, 0, 1), (.9, .62, .07, .8), (.83, 1.05, .03, .92), (.74, .5, .1, .7), (.68, .85, .05, .8), (.6, .45, .12, .62)]
        for r, m, u0, L in J[:k][::-1]: n = noise(70); a, t = cres(r, w * m, u0, u0 + tail * L); p += [(a * .85 * th * (.7 + .5 * n), c1), (cres(r, w * m * .5, u0 + .004, u0 + tail * L * .9)[0] * th, c2), (cres(r, w * m * .2, u0 + .012, u0 + tail * L * .7)[0] * 1.6, c3)]
        return ink(p)
    BL = ((30, 84, 220), (70, 176, 250), W_); OR = ((190, 62, 18), (250, 146, 40), (255, 236, 170))
    S['mac'] = [claw(6, .26, .4, *BL), claw(6, .2, .56, *BL, .85), claw(5, .08, .62, *BL, .7)]; S['maco'] = [claw(5, .22, .5, *OR), claw(5, .17, .74, *OR, .85), claw(4, .07, .8, *OR, .7)]
    for k in ('mac', 'maco'): C = (BL if k == 'mac' else OR); S[k] += [edge(.3, (*C, C[2])), edge(.4, (*C, C[2]), .016, .75)]
    for k, l in S.items():
        Q = 384; im = Image.new('RGBA', (Q * 5, Q))
        for i, p in enumerate(l): im.paste(p.resize((Q, Q), Image.LANCZOS), (i * Q, 0))
        im.save(O / f'sl_{k}.webp', quality=88, alpha_quality=96, method=4); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(O / f'sl_{k}_s.webp', quality=88, alpha_quality=96, method=4); print(k, (O / f'sl_{k}.webp').stat().st_size // 1024, 'KB')
    LOOK.mkdir(parents=True, exist_ok=True); W = Image.new('RGB', (384 * 5, 384 * 5), (74, 92, 86))
    for i, k in enumerate(S): im = Image.open(O / f'sl_{k}.webp'); W.paste(im, (0, i * 384), im)
    W.save(LOOK / '刀光.jpg', quality=88)
# ---- 姿势
POS = R / 'scripts/weapon/挥剑位.json'
def clean(im):
    a = np.array(im.convert('RGBA')); al = a[..., 3].astype(int); al[al < 24] = 0; al[al > 236] = 255; a[..., 3] = al; lab, n = nd.label(al > 0, np.ones((3, 3))); sz = nd.sum(al > 0, lab, range(1, n + 1)); a[np.isin(lab, [i + 1 for i, v in enumerate(sz) if v < 40])] = 0; a[a[..., 3] == 0] = 0; return a
def cells(a):  # 四格；按一整块归格，伸过格子线的剑尖不会被切断
    H, W = a.shape[:2]; lab, n = nd.label(a[..., 3] > 0, np.ones((3, 3))); out = [np.zeros_like(a) for _ in range(4)]
    for i, (cy, cx) in enumerate(nd.center_of_mass(a[..., 3] > 0, lab, range(1, n + 1))): q = int(cy >= H / 2) * 2 + int(cx >= W / 2); m = lab == i + 1; out[q][m] = a[m]
    return out
def boots(a, B, x0, y0):  # 有几格靴子上多画了蓝丝带，一换姿势就闪：挥剑位.json 的 b 里点名框出来（格子里的 [左, 上, 右, 下]），染成靴子的棕色
    for l, t, r_, d in B:
        q = a[y0 + t:y0 + d, x0 + l:x0 + r_]; r, g, b = (q[..., i].astype(int) for i in range(3)); m = nd.binary_dilation((b > r + 14) & (b > 48), iterations=1) & (q[..., 3] > 0) & (b > r); k = np.clip(q[..., :3].astype(float) @ [.3, .5, .2] / 78, .12, 1.5)[..., None]; q[..., :3] = np.where(m[..., None], np.clip(np.array([104, 70, 52]) * k, 0, 255), q[..., :3])
def blade(a, g, t, hw, L, up=0, bare=0, tip=50):  # 同一把剑几张画得长短不一：护手外沿 g 到剑尖 t 这一截改成 L 长；剑尖那 tip 像素不拉，只拉剑身。bare=1：剑后面没有别的东西，先擦掉原来那截（弯的剑不会留个尖）。返回新图、新剑尖
    up = up or hw; d = np.subtract(t, g).astype(float); l0 = np.hypot(*d); d /= l0; H, W = a.shape[:2]; Y, X = np.mgrid[0:H, 0:W].astype(float); u = (X - g[0]) * d[0] + (Y - g[1]) * d[1]; v = (Y - g[1]) * d[0] - (X - g[0]) * d[1]
    s = np.where(u > L - tip, u - L + l0, u * (l0 - tip) / (L - tip)); f = a.astype(float); f[..., :3] *= f[..., 3:] / 255; out = f.copy(); m = (u >= 0) & (u <= max(L, l0) + 6) & (v <= up) & (v >= -hw)
    sy = g[1] + s * d[1] + v * d[0]; sx = g[0] + s * d[0] - v * d[1]; q = np.stack([nd.map_coordinates(f[..., i], [sy[m], sx[m]], order=1) for i in range(4)], -1); b = np.where((u[m] > L - tip - 16)[:, None] if L < l0 else (u[m] > 6)[:, None] & bool(bare), 0, f[m]); out[m] = q + b * (1 - q[:, 3:] / 255)
    k = out[..., 3:]; out[..., :3] = np.where(k > 0, out[..., :3] * 255 / np.maximum(k, 1), 0); return np.clip(out + .5, 0, 255).astype(np.uint8), (g[0] + d[0] * L, g[1] + d[1] * L)
def straight(a, poly, x0, y0, keep=0, C=None):  # 光剑挥得最快那几张画成了弯钩：poly 里亮的剑身擦掉，游戏里再接上手里那把直的。keep 这个小框里剑压着靴子：从第 keep[4] 格（腿的样子一样）找最对得上的位置，把靴子补回来
    M = Image.new('L', (a.shape[1], a.shape[0]), 0); ImageDraw.Draw(M).polygon([(x + x0, y + y0) for x, y in poly], fill=255); M = np.array(M) > 0; r, g, b = (a[..., i].astype(int) for i in range(3)); lit = lambda k: M & (a[..., 3] > 0) & (((b > r + k) & (b > 96)) | (r + g + b > 690) | (a[..., 3] < 250)); m = nd.binary_dilation(lit(8), iterations=3) & M
    if keep:
        l, t, r_, d, src = keep; H, W = a.shape[:2]; sx0 = src % 2 * W // 2; sy0 = src // 2 * H // 2; q = a[y0 + t:y0 + d, x0 + l:x0 + r_].astype(int); w = ~nd.binary_dilation(m[y0 + t:y0 + d, x0 + l:x0 + r_], iterations=2); best = min(((np.abs(q - C[src][sy0 + t + v:sy0 + d + v, sx0 + l + u:sx0 + r_ + u].astype(int)).sum(-1) * w).mean(), u, v) for u in range(-60, 100) for v in range(-24, 25)); _, u, v = best; print('靴子对到', best)
        P = C[src][sy0 + t + v:sy0 + d + v, sx0 + l + u:sx0 + r_ + u].astype(float); A = nd.gaussian_filter((~w).astype(float), 1.2)[..., None]; A = np.where(~w[..., None], 1, np.minimum(A * 2, 1)); a[y0 + t:y0 + d, x0 + l:x0 + r_] = (P * A + q * (1 - A)).round(); m[y0 + t:y0 + d, x0 + l:x0 + r_] = False
    a[m] = 0; return clean(Image.fromarray(a))
SRC = {'b_grt': [(44, 162), (124, 106), (351, 110), (351, 181), (300, 184), (127, 199)]}  # 借剑身的那一格里，剑身的外框
def graft(a, Z, x0, y0, key):  # 剑甩弯了的那一格（镰刀形）：poly 里弯的剑擦掉，从别的图里借一截干净的直剑身，左右翻过来、转好，垫在护手底下。Z：[哪张图, 第几格, 左, 上, 右, 下, 剑身根部中间的 y, 接到哪儿 x, y, 朝几度, 几倍长, 圈住弯剑身的点…]
    sh, i, l, t, r, b, cy, dx, dy, deg, k, *poly = Z; M = Image.new('L', (a.shape[1], a.shape[0]), 0); ImageDraw.Draw(M).polygon([(x + x0, y + y0) for x, y in poly], fill=255); a[np.array(M) > 0] = 0
    im = Image.fromarray(clean(Image.open(A / f'{key}_{sh}.png'))); W, H = im.size; u = i % 2 * W // 2; v = i // 2 * H // 2; q = im.crop((u + l, v + t, u + r, v + b)); m = Image.new('L', q.size, 0); ImageDraw.Draw(m).polygon([(x - l, y - t) for x, y in SRC[key]], fill=255); q.putalpha(Image.fromarray(np.minimum(np.array(m), np.array(q.getchannel('A'))))); q = q.transpose(Image.FLIP_LEFT_RIGHT); d = np.radians(deg); c, n = np.cos(d) / k, np.sin(d) / k; X, Y = dx + x0, dy + y0  # 根部中间 (0, cy - t) 落在 (X, Y)
    g = q.convert('RGBa').transform((a.shape[1], a.shape[0]), Image.AFFINE, (c, n, -c * X - n * Y, -n, c, n * X - c * Y + cy - t), Image.BICUBIC).convert('RGBA'); g.alpha_composite(Image.fromarray(a)); return clean(g)
def head(a, box, at, k):  # 锤头大小不一：box（左上右下）里的缩成 k 倍，at 是锤头接木柄的那一点，不动
    x0, y0, x1, y1 = (round(v) for v in box); f = a.astype(float); f[..., :3] *= f[..., 3:] / 255; Y, X = np.mgrid[y0:y1, x0:x1].astype(float); sx = at[0] + (X - at[0]) / k; sy = at[1] + (Y - at[1]) / k; m = (sx >= x0) & (sx < x1) & (sy >= y0) & (sy < y1)
    q = np.stack([nd.map_coordinates(f[..., i], [sy, sx], order=1) for i in range(4)], -1) * m[..., None]; f[y0:y1, x0:x1] = q; al = f[..., 3:]; f[..., :3] = np.where(al > 0, f[..., :3] * 255 / np.maximum(al, 1), 0); return np.clip(f + .5, 0, 255).astype(np.uint8)
def ruler(key):  # 标尺：每 50 像素一条线，照着填 挥剑位.json
    LOOK.mkdir(parents=True, exist_ok=True)
    for f in sorted(A.glob(f'{key}_*.png')):
        im = Image.open(f); W, H = im.size; g = Image.new('RGBA', im.size, (70, 78, 90, 255)); g.alpha_composite(Image.fromarray(clean(im))); d = ImageDraw.Draw(g)
        for q in range(4):
            x0 = q % 2 * W // 2; y0 = q // 2 * H // 2
            for v in range(0, W // 2, 50): d.line([(x0 + v, y0), (x0 + v, y0 + H // 2)], fill=(255, 255, 255, 70 if v % 100 else 150)); v % 100 or d.text((x0 + v + 2, y0 + 1), str(v), fill='yellow')
            for v in range(0, H // 2, 50): d.line([(x0, y0 + v), (x0 + W // 2, y0 + v)], fill=(255, 255, 255, 70 if v % 100 else 150)); v % 100 or d.text((x0 + 1, y0 + v + 1), str(v), fill='yellow')
        g.convert('RGB').save(LOOK / f'尺_{f.stem}.jpg', quality=90); print(LOOK / f'尺_{f.stem}.jpg')
def pack(l, W=2048):
    l = sorted(l, key=lambda t: -t[1].height); x = y = h = 0; pos = {}
    for n, im in l:
        if x + im.width + 2 > W: x = 0; y += h + 2; h = 0
        pos[n] = (x, y); x += im.width + 2; h = max(h, im.height)
    assert y + h <= 4096, y + h; out = Image.new('RGBA', (W, y + h)); [out.paste(im, pos[n]) for n, im in l]; return out, pos
def one(key):
    T = json.loads(POS.read_text())[key]; l = []; M = {}; r1 = lambda v: round(float(v), 1)
    for sh, Q in T.items():
        im = Image.open(A / f'{key}_{sh}.png'); W, H = im.size; C = cells(clean(im)); s = Q.get('s', .88)
        for i, q in enumerate(Q['p']):
            if not q: continue
            n = f'x{sh}{i}'; x0 = i % 2 * W // 2; y0 = i // 2 * H // 2; boots(C[i], Q.get('b', [[]] * 4)[i], x0, y0); l1 = Q.get('l', [None] * 4)[i]
            if l1: x0 += 160; y0 += 160; C[i], (nx, ny) = blade(np.pad(C[i], ((160, 160), (160, 160), (0, 0))), (l1[0] + x0, l1[1] + y0), (q[4] + x0, q[5] + y0), *l1[2:]); q = [*q[:4], nx - x0, ny - y0, *q[6:]]
            z1 = Q.get('z', [None] * 4)[i]
            if z1: C[i] = straight(C[i], z1[2:], x0, y0, z1[1], C); d = np.radians(z1[0]); q = [*q[:4], q[2] + 240 * np.cos(d), q[3] + 240 * np.sin(d), *q[6:]]
            g1 = Q.get('g', [None] * 4)[i]
            if g1: x0 += 160; y0 += 160; C[i] = np.pad(C[i], ((160, 160), (160, 160), (0, 0))); C[i] = graft(C[i], g1, x0, y0, key); d = np.radians(g1[9]); L1 = (g1[4] - g1[2]) * g1[10]; q = [*q[:4], g1[7] + L1 * np.cos(d), g1[8] + L1 * np.sin(d), *q[6:]]
            h1 = Q.get('h', [None] * 4)[i]
            if h1: C[i] = head(C[i], [h1[0] + x0, h1[1] + y0, h1[2] + x0, h1[3] + y0], (h1[4] + x0, h1[5] + y0), h1[6]); q = [*q[:4], h1[4] + (q[4] - h1[4]) * h1[6], h1[5] + (q[5] - h1[5]) * h1[6], *q[6:]]
            c = Image.fromarray(C[i]); b = c.getchannel('A').getbbox(); c = c.crop(b); c = c.resize((round(c.width * s), round(c.height * s)), Image.LANCZOS); P = lambda x, y: [r1(x * s), r1(y * s)]; ox, oy, hx, hy, tx, ty, ex, ey = q
            M[n] = {'p': [0, 0, *c.size, round((b[0] - x0) * s), round((b[1] - y0) * s)], 'o': P(ox, oy), 'e': P(ex, ey), 'n': [*P(hx, hy), r1(np.degrees(np.arctan2(ty - hy, tx - hx)))], 't': P(tx, ty)}; l.append((n, c))
    im, pos = pack(l)
    for n, m in M.items(): m['p'][:2] = pos[n]
    f = O / f'ws_{key}.webp'; im.save(f, quality=87, alpha_quality=100, method=4); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(O / f'ws_{key}_s.webp', quality=87, alpha_quality=100, method=4); print(key, im.size, f.stat().st_size // 1024, 'KB', len(l), '张'); return M
if __name__ == '__main__':
    a = sys.argv[1:]
    if 'fx' in a: fx()
    elif a and a[0] == '标尺': [ruler(k) for k in a[1:]]
    else:
        D = json.loads(ART.read_text().split('/*D*/')[1]) if ART.exists() else {}
        for k in a or json.loads(POS.read_text()): D[k] = one(k)
        ART.write_text('// 自动生成（scripts/ship-dunslash.py），别手改。剑客普攻：连人带剑一整张，一款一张 ws_<款>.webp。p 在图上哪儿、画在哪儿；o 脚底、e 头、n 握剑的手和剑朝哪、t 剑尖\nexport const SLASH = /*D*/' + json.dumps(D, separators=(',', ':')) + '/*D*/;\n')
