# 雾海宠物第二步（2027-01-02，TAI-124）：半大、长大的小狐狸，还有点心、爪印、雾，把 Codex 画的零件切出来 → pet_fox2 / pet_fox3 / pet_chew / pet_snack / pet_paw / pet_grow.webp + 位置表 pet-parts2.js
#   python3 -W ignore scripts/ship-dunpet2.py [three|nine|sheets] [草稿]：不写就全切，约 3 秒；写「草稿」只存到 mini-test/out/petgrow/draft/
#   原图在 art-inbox/2027-01-02-pet/out/（洋红底）：H1 长大的腿、H2 长大的脸、H4 三条尾巴（半大的由它换色）、K1 半大身子和腿、K2 半大的脸和嚼东西的脸、K3 长大的身子、颈圈、飘带、K4 点心和爪印、K5 K6 坐着和趴着、K7 雾
#   关节在原图哪儿是量好写死的；腿在 pet-rig.js 的 FORM 里再放大一点
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = f'{R}/art-inbox/2027-01-02-pet/out'; Q = 0.48
def key(n):   # 抠洋红：边上半透明的那一圈把洋红减掉，不留粉边
    a = np.array(Image.open(f'{A}/{n}.png').convert('RGB')).astype(np.float32); bg = np.median(a[:8].reshape(-1, 3), 0); s = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; s0 = min(bg[0], bg[2]) - bg[1]
    al = np.clip(1 - (s - 6) / (s0 - 30), 0, 1); near = nd.binary_dilation(al < 0.5, iterations=5); al = np.where(near, al, 1); al3 = np.maximum(al, 0.05)[..., None]; c = (a - (1 - al3) * bg) / al3
    lim = np.maximum(c[..., 1], 0) + 34; edge = near & (np.minimum(c[..., 0], c[..., 2]) > lim); c[..., 0] = np.where(edge, lim - 14, c[..., 0]); return Image.fromarray(np.dstack([np.clip(c, 0, 255), al * 255]).astype('uint8'))
def blobs(n, rows):
    a = np.array(key(n)); lab, _ = nd.label(a[..., 3] > 40); big = np.bincount(lab.ravel()); L = []
    for i, s in enumerate(nd.find_objects(lab)):
        if big[i + 1] < 1500: continue
        y, x = [slice(max(0, t.start - 3), t.stop + 3) for t in s]; q = a[y, x].copy(); q[~nd.binary_dilation(lab[y, x] == i + 1, iterations=3)] = 0; L.append((Image.fromarray(q), x.start, y.start))
    L.sort(key=lambda b: (min(range(len(rows)), key=lambda r: abs(rows[r] - b[2] - b[0].height / 2)), b[1])); return L
parts = {}
def add(n, im, ox, oy, px, py, z): parts[n] = (im, px - ox, py - oy, z)   # z：原图一个像素在骨架里多长
def ramp(im, y0, y1, up=True):
    a = np.array(im).astype(float); r = np.arange(a.shape[0])[:, None]; a[..., 3] *= np.clip((r - y0) / (y1 - y0), 0, 1); return Image.fromarray(a.astype('uint8'))
COOL = 1
def dark(im, k): a = np.array(im).astype(float); a[..., :3] *= np.array([k * 0.97, k, k * 1.05] if COOL else [k, k, k]); return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
def poly(im, pts):
    m = Image.new('L', (im.width * 2, im.height * 2), 0); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in pts], fill=255); a = np.array(im); a[..., 3] = (a[..., 3].astype(float) * np.array(m.resize(im.size, Image.LANCZOS)) / 255).astype('uint8'); return Image.fromarray(a)
def disc(im, x, y, r, out):   # 小腿上头多留一个带描边的圆，垫在大腿底下：脚跟弯得再厉害，转角也是圆的、有边
    m = Image.new('L', (im.width * 2, im.height * 2), 0); ImageDraw.Draw(m).ellipse([(x - r) * 2, (y - r) * 2, (x + r) * 2, (y + r) * 2], fill=255); a = np.array(im); b = np.array(out); k = np.array(m.resize(im.size, Image.LANCZOS)) / 255; b[..., :3] = a[..., :3]; yy, xx = np.mgrid[:im.height, :im.width]; d = np.hypot(xx - x, yy - y); rim = (np.clip((d - r + 9) / 2, 0, 1) * (b[..., 3] < 40))[..., None]; line = np.median(a[(a[..., 3] > 250) & (a[..., :3].sum(-1) < 260)][:, :3], 0); b[..., :3] = b[..., :3] * (1 - rim) + line * rim; b[..., 3] = np.maximum(b[..., 3], (a[..., 3] * k).astype('uint8')); return Image.fromarray(b)
def teal(im):   # 花纹偏草绿，往线上围巾的青色收一点；银白的毛不动
    a = np.array(im).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]; k = nd.gaussian_filter(np.clip((g - np.maximum(r, b) + 1) / 9, 0, 1), 1.2); a[..., 2] += k * (np.maximum(g - b, 0) + 12); a[..., 0] -= k * 6; return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
def tone(ims, refs):   # 几张画的毛色有一点点偏：照同样明暗的地方，把颜色往参考那几张靠（只挪颜色，不动明暗）
    def pix(l): a = np.concatenate([np.array(i).reshape(-1, 4) for i in l]).astype(np.float32); a = a[a[:, 3] > 240][:, :3]; v = a @ np.array([.3, .59, .11], np.float32); k = (a.max(1) - a.min(1)) < 95; return a[k], v[k]
    (a, va), (b, vb) = pix(ims), pix(refs); xs = np.arange(20, 256, 24); f = lambda q, v: np.array([[np.median((q[:, c] - v)[np.abs(v - x) < 18]) if (np.abs(v - x) < 18).sum() > 300 else np.nan for c in range(3)] for x in xs]); d = f(b, vb) - f(a, va); ok = ~np.isnan(d).any(1); out = []
    for i in ims: q = np.array(i).astype(np.float32); v = q[..., :3] @ np.array([.3, .59, .11], np.float32); q[..., :3] += np.dstack([np.interp(v, xs[ok], d[ok][:, c]) for c in range(3)]); out.append(Image.fromarray(np.clip(q, 0, 255).astype('uint8')))
    return out
def tail3(brown=None):
    B = blobs('H4', [500])
    if brown: B = [(i, *b[1:]) for i, b in zip(tone([tan(b[0]) for b in B], brown), B)]; B = [(tip(i, q[0], q[2]), *q[1:]) for i, q in zip([t[0] for t in B], blobs('H4', [500]))]
    for n, (im, ox, oy), x in zip(['tail', 'tail2', 'tail3'], B, [200, 712, 1135]): add(n, im, ox, oy, x, 930, 450 / 866)   # 三条尾巴，x 是根在原图的哪一列，930 是根那一行，64 是尖
RAMP = [0, .12, .35, .55, .72, .88, 1]
def lum(a): return (a[..., :3] @ np.array([.3, .59, .11], np.float32)) / 255
def tan(im):   # 银白尾巴换成半大的灰棕，深浅照 K1 身子量的
    a = np.array(im).astype(np.float32); v = lum(a); t = np.array([[48, 30, 23], [56, 36, 28], [98, 70, 56], [136, 106, 88], [172, 142, 120], [208, 182, 160], [232, 212, 192]]); a[..., :3] = np.dstack([np.interp(v, RAMP, t[:, i]) for i in range(3)]); return Image.fromarray(a.astype('uint8'))
def tip(im, src, oy):   # 尖上留一截奶白带一点银
    a = np.array(im).astype(np.float32); v = lum(np.array(src).astype(np.float32)); t = np.array([[48, 30, 23], [60, 42, 36], [132, 114, 110], [178, 162, 156], [214, 202, 196], [238, 230, 224], [248, 243, 239]]); y = (np.arange(a.shape[0]) + oy - 64) / 866; k = np.clip((0.46 - y) / 0.24, 0, 1)[:, None, None]; a[..., :3] = a[..., :3] * (1 - k) + np.dstack([np.interp(v, RAMP, t[:, i]) for i in range(3)]) * k; return Image.fromarray(a.astype('uint8'))
def silk(im):   # 飘带染成浅海青，和围巾是一家；两头慢慢透明，接在毛里看不出边
    a = np.array(im).astype(np.float32); v = lum(a); t = np.array([[34, 40, 36], [44, 58, 54], [84, 116, 110], [122, 158, 150], [160, 194, 186], [206, 228, 222], [240, 248, 245]]); a[..., :3] = a[..., :3] * .25 + np.dstack([np.interp(v, RAMP, t[:, i]) for i in range(3)]) * .75; x = np.arange(a.shape[1]); a[..., 3] *= np.clip((a.shape[1] - 14 - x) / 90, 0, 1); return Image.fromarray(a.astype('uint8'))
def ankle(im, x, y):   # 脚掌上头那一截削成半圆：脚掌和小腿夹着角的时候，不会支出一个尖
    a = np.array(im); w = np.where(a[int(y), :, 3] > 120)[0]; w = w[np.abs(w - x) < 70]; cx = (w[0] + w[-1]) / 2; rr = (w[-1] - w[0]) / 2 + 1; yy, xx = np.mgrid[:im.height, :im.width]; m = np.where(yy >= y, 1, np.clip(rr - np.hypot(xx - cx, yy - y) + .5, 0, 1)); a[..., 3] = (a[..., 3] * m).astype('uint8'); return Image.fromarray(a)
def legs(fl, hl, far, fade):   # 一条前腿、一条后腿切成能弯的几截；远的两条压暗。fade：大腿根从哪儿到哪儿慢慢透明，好融进身子
    def front(n, k, soft):
        im, ox, oy = fl; im = dark(im, k) if k < 1 else im; im = ramp(im, 10, 84) if soft else im; jx, jy = 992, 324; an = jy + 189 / ZL; c = int(an - oy)
        add(n, im.crop((0, 0, im.width, c + 5)), ox, oy, jx, jy, ZL); p = ramp(im.crop((0, c - 34, im.width, im.height)), 0, 20); p = ankle(p, jx - 8 / ZL - ox, 34); add(n + 'p', p, ox, oy + c - 34, jx - 8 / ZL, an, ZL)
    def hind(n, k, soft):
        im, ox, oy = hl; im = dark(im, k) if k < 1 else im; hx, hy = 1284, 384; u = lambda x, y: (hx + (x - 750) / ZL - ox, hy + (y - 745) / ZL - oy); w = im.width
        kx, ky = 1227 - ox, 566 - oy; lo = disc(im, kx - 2, ky, 48, poly(im, [u(500, 838), u(900, 862), u(900, 904), u(500, 904)])); y0 = int(ky - 48); y1 = int(u(0, 904)[1]); add(n + 'l', lo.crop((0, y0, w, y1)), ox, oy + y0, hx - 38 / ZL, hy + 103 / ZL, ZL)  # 脚腕以上
        y2 = int(u(0, 874)[1]); add(n + 'p', ankle(ramp(im.crop((0, y2, w, im.height)), 0, 26), hx - 30 / ZL - ox, hy + 154 / ZL - oy - y2), ox, oy + y2, hx - 30 / ZL, hy + 154 / ZL, ZL)
        th = poly(im, [(0, 0), (w, 0), (w, ky + 20), (0, ky - 8)]); th = ramp(th, *fade) if soft else th; add(n, th.crop((0, 0, w, int(ky + 48))), ox, oy, hx, hy, ZL)
    front('f', 1, 1); front('f2', far, 0); hind('h', 1, 1); hind('h2', far, 0)
ZB = 0.6; ZL = 0.55; ZH = 0.62 * 395 / 300   # K2 里的脸比 H2 小
def torso(b): add('body', *b, 640 - 92 / ZB, 560 + 267 / ZB, ZB)         # 身子：前腿根在 (640, 560)，对到骨架的 (92, -267)
def head(n, b, z): add(n, *b, b[1] + 129, b[2] + 243, z)
def rest(f, z, zs, sx, fix=lambda i: i):   # 坐着的身子（没有头、尾巴）和四张趴着的；脚底是最下面那一行
    for n, (im, ox, oy), x in zip(['sit', 'lie1', 'lie3', 'lie2', 'sleep'], blobs(f, [300, 760]), sx): im = fix(im); add(n, im, 0, 0, x, im.height - 5, zs if n == 'sit' else z)
def old():   # 爱心、刨出来的土：还用小时候那张上的
    P = json.loads(re.search(r'P = (\{.*?\});', open(f'{R}/public/js/dun/pet-parts.js').read()).group(1)); raw = Image.open(f'{R}/public/sprites/dun/pet_fox.webp').convert('RGBA'); g = lambda n: raw.crop((P[n][0], P[n][1], P[n][0] + P[n][2], P[n][1] + P[n][3]))
    for n in ('heart', 'dirt', 'peb'): add(n, g(n), 0, 0, *P[n][4:], 1 / Q)
    return P, g
FACE = ['side', 'blink', 'bark', 'look', 'smile', 'yawn']
def three():
    global parts, COOL; parts = {}; COOL = 0; K = blobs('K2', [170, 510, 850]); ref = [k[0] for k in K[:7]]; B = blobs('K1', [500]); b, fl, hl = [(i, *q[1:]) for i, q in zip(tone([q[0] for q in B], ref), B)]; torso(b); legs(fl, hl, 0.76, (8, 84)); [head(n, k, ZH) for n, k in zip(FACE + ['chew'], K)]; tail3(ref); P, g = old()
    for n in ('scarf', 'band', 'knot'): add(n, g(n), 0, 0, *P[n][4:], 0.84 / Q)
    rest('K5', 1.3, 1.3, [188, 430, 200, 228, 210], lambda i: tone([i], ref)[0])
def nine():
    global parts, COOL; parts = {}; COOL = 1; _, fl, hl = [(teal(b[0]), *b[1:]) for b in blobs('H1', [500])]; b, ring, veil = blobs('K3', [300, 800]); torso((teal(b[0]), *b[1:])); legs(fl, hl, 0.8, (8, 84)); H = blobs('H2', [250, 750]); tail3(); old()
    for n, k in zip(FACE, H): add(n, *k, k[1] + 168, k[2] + 318, 0.62)
    k = blobs('K2', [170, 510, 850])[8]; head('chew', (tone([k[0]], [h[0] for h in H])[0], *k[1:]), ZH); zc = 0.5; add('scarf', ring[0], 0, 0, 150, 78, zc); w, h = ring[0].size; add('band', poly(ring[0], [(0, 66), (40, 84), (176, 106), (300, 128), (w, 120), (w, h), (0, h)]), 0, 0, 150, 78, zc)
    add('veil', silk(veil[0]), 0, 0, veil[0].width - 22, 40, 0.6); rest('K6', 1.5, 1.35, [165, 560, 220, 300, 230], teal)
def sheets():   # 点心 3×3、爪印、长大那团雾一排四格
    D = f'{R}/public/sprites/dun'; K = key('K4'); o = Image.new('RGBA', (540, 540)); B = blobs('K4', [180, 510, 850]); B = [b for b in B if b[1] < 1100]
    for i, (im, x, y) in enumerate(B): k = 168 / 306; c = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); o.paste(c, (i % 3 * 180 + 90 - c.width // 2, i // 3 * 180 + 90 - c.height // 2))
    o.save(f'{D}/pet_snack.webp', quality=90, method=4); p = [b for b in blobs('K4', [180, 510, 850]) if b[1] > 1100][0][0]; q = Image.new('RGBA', (256, 256)); q.paste(p, (128 - p.width // 2, 128 - p.height // 2)); q.resize((128, 128), Image.LANCZOS).save(f'{D}/pet_paw.webp', quality=90, method=4)
    m = key('K7'); g = Image.new('RGBA', (1680, 360)); k = 0.58
    for i, (cx, cy) in enumerate([(394, 252), (1142, 258), (389, 755), (1149, 714)]): c = m.crop((cx - 360, cy - 256, cx + 360, cy + 256)); c.paste((0, 0, 0, 0), (0, 0, 720, 120 if i == 3 else 0)); c = c.resize((round(720 * k), round(512 * k)), Image.LANCZOS); g.paste(c, (i * 420 + 1, 32))
    g.save(f'{D}/pet_grow.webp', quality=86, method=4)
    P = json.loads(re.search(r'P = (\{.*?\});', open(f'{R}/public/js/dun/pet-parts.js').read()).group(1)); _, _, w, h, px, py = P['blink']; im = blobs('K2', [170, 510, 850])[7][0]; z = (im.width - 6) / (w - 4); c = im.crop((3, 3, im.width - 3, im.height - 3)).resize((w - 4, h - 4), Image.LANCZOS); o = Image.new('RGBA', (w, h)); o.paste(c, (2, 2)); o.save(f'{D}/pet_chew.webp', quality=90, method=4); print('小时候嚼东西的脸', o.size, im.size, round(z, 3))
def save(name):
    W = 1024; x = y = rh = 0; T = {}; pos = []
    for n, (im, px, py, z) in sorted(parts.items(), key=lambda t: -t[1][0].height * t[1][3]):
        q = Q * z; w, h = max(1, round(im.width * q)), max(1, round(im.height * q))
        if x + w + 4 > W: x = 0; y += rh + 4; rh = 0
        a = np.array(im).astype(np.float32); a[..., :3] *= a[..., 3:] / 255; t = np.dstack([np.array(Image.fromarray(a[..., i]).resize((w, h), Image.LANCZOS)) for i in range(4)]); al = np.clip(t[..., 3:], 0, 255); t[..., :3] = np.where(al > 0.5, t[..., :3] * 255 / np.maximum(al, 0.5), 0); t[..., 3:] = al   # 先乘透明度再缩，边上不发黑
        pos.append((Image.fromarray(np.clip(t, 0, 255).astype('uint8')), x + 2, y + 2)); T[n] = [x + 2, y + 2, w, h, round(px * q, 1), round(py * q, 1)]; x += w + 4; rh = max(rh, h)
    at = Image.new('RGBA', (W, y + rh + 4)); [at.paste(i, (a, b)) for i, a, b in pos]; D = f'{R}/scripts/mini-test/out/petgrow/draft' if '草稿' in sys.argv else f'{R}/public/sprites/dun'; at.save(f'{D}/{name}.webp', quality=90, method=4); json.dump(T, open(f'{R}/scripts/mini-test/out/petgrow/draft/{name}.json', 'w')); at.save(f'{R}/scripts/mini-test/out/petgrow/draft/{name}.webp', quality=90, method=4); print(name, at.size, os.path.getsize(f'{D}/{name}.webp') // 1024, 'KB')
if __name__ == '__main__':
    todo = [a for a in sys.argv[1:] if a != '草稿'] or ['three', 'nine', 'sheets']
    if 'three' in todo: three(); save('pet_fox2')
    if 'nine' in todo: nine(); save('pet_fox3')
    if 'sheets' in todo: sheets()
    T = [json.load(open(f'{R}/scripts/mini-test/out/petgrow/draft/pet_fox{i}.json')) for i in (2, 3)]; open(f'{R}/public/js/dun/pet-parts2.js', 'w').write('// scripts/ship-dunpet2.py 出的，别手改：半大、长大的零件 [图上 x, y, 宽, 高, 转动中心 x, y]\n' + ''.join(f'export const P{i} = {json.dumps(t, separators=(",", ":"))};\n' for i, t in zip((2, 3), T)))
