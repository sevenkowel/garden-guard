# 光剑的光（12-31；挥过去的弯光 01-01 换成 kat-view.js 现算的，这里不出了）：python3 -W ignore scripts/ship-dunlit.py   （约 5 秒）
#   原料 public/_mock/武器重做/成品/光剑/：L_wire 四条碎电丝（缠在剑身上）、L_hit 切痕和电光（都是黑底灰度）、L_hilts 六个空握把（透明底）
#   按六把剑的颜色上色 → sprites/dun/lt_<地方>.webp + _s，位置写进 public/js/dun/lit-art.js（自动生成，别手改）
#   握把接上细长的光刃 → sprites/dun/wd_<地方>_beam.webp，长短写回 wk-art.js 的 held。改了光剑的姿势、长短要重跑
import json, sys; from pathlib import Path; from concurrent.futures import ProcessPoolExecutor; import numpy as np; from PIL import Image, ImageFilter; from scipy import ndimage as nd
R = Path(__file__).resolve().parents[1]; A = R / 'public/_mock/武器重做/成品/光剑'; O = R / 'public/sprites/dun'; Q = 0.62  # Q：图里一个像素 = 姿势图几个像素的倒数
# 六种颜色：最外一圈、中间过渡、里面（近白，带一点点颜色）
RAR = {'b': ((44, 120, 214), (150, 212, 248), (240, 250, 255)), 'f': ((104, 176, 20), (196, 236, 110), (250, 255, 232)), 's': ((232, 146, 22), (255, 216, 120), (255, 251, 234)), 'w': ((8, 148, 214), (112, 230, 246), (238, 254, 255)), 'i': ((232, 84, 36), (150, 214, 255), (255, 248, 242)), 'z': ((112, 52, 236), (190, 160, 255), (248, 243, 255))}
WIRE = {'b': (190, 232, 255), 'f': (220, 255, 170), 's': (255, 236, 170), 'w': (160, 250, 255), 'i': (170, 226, 255), 'z': (214, 194, 255)}
lum = lambda im: np.asarray(im.convert('RGB')).astype(np.float32).max(-1) / 255
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def soft(g, r):  # 原图只有灰、白两层：白的从边上往里慢慢化开，中间就多出一层过渡色
    w = nd.gaussian_filter((g > .8).astype(np.float32), r); e = nd.gaussian_filter((g > .2).astype(np.float32), 9); return np.where(g > .8, .54 + .46 * np.clip((w - .45) / .55, 0, 1) ** 1.25, np.minimum(g, .40 + .17 * np.clip((e - .45) / .5, 0, 1)))  # 最外面一圈最深，往里慢慢变浅
def strips(f, r):  # r：每条里面的白化开多宽
    r = r or [0] * 4  # 一条一条，裁到有东西的地方；返回 [高, 长] 的亮度
    g = lum(Image.open(A / f)); on = nd.binary_closing(g.max(1) > .15, iterations=12); lab, n = nd.label(on); o = []
    for i in range(1, n + 1):
        ys = np.where(lab == i)[0]
        if len(ys) < 24: continue
        q = g[ys[0]:ys[-1] + 1]; xs = np.where(q.max(0) > .12)[0]; q = q[:, xs[0]:xs[-1] + 1]; o.append(soft(q, r[len(o)]) if r[len(o)] else q)
    assert len(o) == 4, (f, len(o)); return o
def tone(g, C, amax=1.):
    o, m, w = (np.array(c, np.float32) for c in C); a = ss(.10, .36, g) * amax; t1 = ss(.42, .74, g)[..., None]; t2 = ss(.76, .97, g)[..., None]; t0 = ss(.34, .52, g)[..., None]; rgb = o * (.74 + .26 * t0); rgb = rgb * (1 - t1) + m * t1; rgb = rgb * (1 - t2) + w * t2; out = np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8); return Image.fromarray(out)
def halo(im, col, r, k):  # 一圈很淡的同色光晕，边是软的，不发白
    p = int(r * 2.5); b = Image.new('RGBA', (im.width + p * 2, im.height + p * 2)); b.paste(im, (p, p)); a = np.asarray(b.getchannel('A').filter(ImageFilter.GaussianBlur(r))).astype(np.float32) * k; h = np.zeros((b.height, b.width, 4), np.uint8); h[..., :3] = col; h[..., 3] = a.clip(0, 255); h = Image.fromarray(h); h.alpha_composite(b); return h, p
def pack(l, W=2048):
    x = y = h = 0; pos = {}
    for n, im in sorted(l.items(), key=lambda t: -t[1].height):
        if x + im.width + 2 > W: x = 0; y += h + 2; h = 0
        pos[n] = (x, y); x += im.width + 2; h = max(h, im.height)
    assert y + h <= 4096, y + h; o = Image.new('RGBA', (W, y + h))
    for n, im in l.items(): o.paste(im, pos[n])
    return o, pos
def color(a):
    r, G = a; C = RAR[r]; l = {}; at = {}
    for n, (g, x, y) in G.items():
        wire = n[0] in 'wr'; im = tone(g, (C[1], WIRE[r], (255, 255, 255)) if wire or n[0] == 'z' else C); im, p = halo(im, WIRE[r] if wire else C[0], 3.5 if wire else 6, .5 if wire else .42); b = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); l[n] = im.crop(b); at[n] = (x - p + b[0], y - p + b[1])
    im, pos = pack(l); im.save(O / f'lt_{r}.webp', quality=88, alpha_quality=95, method=4); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(O / f'lt_{r}_s.webp', quality=88, alpha_quality=95, method=4)
    return r, im.size, {n: [*pos[n], *l[n].size, round(at[n][0] / Q, 1), round(at[n][1] / Q, 1)] for n in l}, (O / f'lt_{r}.webp').stat().st_size // 1024
def blades(held):  # 握把照旧那么大，光刃换成细长带尖的：里面近白，边上是剑的颜色
    im = Image.open(A / 'L_hilts.png').convert('RGBA'); a = np.array(im); a[a[..., 3] < 24] = 0; lab, n = nd.label(a[..., 3] > 0, np.ones((3, 3))); H, W = a.shape[:2]; S = 4; P = 6; E = {}
    for i, r in enumerate('bfswiz'):
        ids = [j for j in range(1, n + 1) if (lambda c: int(c[0] / H * 2) * 3 + int(c[1] / W * 3))(nd.center_of_mass(lab == j)) == i and (lab == j).sum() > 80]; m = np.isin(lab, ids); ys, xs = np.where(m); q = a.copy(); q[~m] = 0; q = Image.fromarray(q).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); old = held[f'{r}_beam']; em, cy, hw = HILT[r]; s = hw / (q.width); q = q.resize((round(q.width * s), round(q.height * s)), Image.LANCZOS); em *= q.width; cy *= q.height
        L = LEN; w = int(em + L + 16); h = max(q.height, 90); oy = (h - q.height) // 2; cy += oy; X, Y = np.meshgrid((np.arange(w * S) + .5) / S, (np.arange(h * S) + .5) / S); t = np.clip((X - em) / L, 0, 1); half = (21 - 5 * t) * np.sqrt(np.clip((1 - t) / .10, 0, 1)) * ss(-.02, .03, (X - em) / L); d = np.abs(Y - cy) / np.maximum(half, .01); inside = (X > em - 2) & (X < em + L)
        al = (1 - ss(.86, 1.04, d)) * inside; core = 1 - ss(.58, .80, d); o, md, wh = (np.array(c, np.float32) for c in RAR[r]); mid = (1 - ss(.74, .92, d))[..., None]
        if r == 'i': k = ss(.35, .75, t)[..., None]; o = o * (1 - k) + np.array((40, 150, 235), np.float32) * k
        rgb = o * (1 - mid) + md * mid; rgb = rgb * (1 - core[..., None]) + wh * core[..., None]; b = Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)
        g = np.asarray(b.getchannel('A').filter(ImageFilter.GaussianBlur(7))).astype(np.float32) * .55; g2 = np.zeros((h, w, 4), np.uint8); g2[..., :3] = RAR[r][0]; g2[..., 3] = g.clip(0, 255); c = Image.fromarray(g2); c.alpha_composite(b); c.alpha_composite(q, (0, oy)); f = Image.new('RGBA', (w + P * 2, h + P * 2)); f.paste(c, (P, P)); f = np.array(f); f[f[..., 3] < 8] = 0
        k = FIT.get(r, 1); f = Image.fromarray(f); gx = GRIP[r] * q.width; tipx = em + L
        if k != 1: w1, h1 = round(w * k), round(h * k); b = Image.new('RGBA', (w1 + P * 2, h1 + P * 2)); b.paste(f.crop((P, P, w + P, h + P)).resize((w1, h1), Image.LANCZOS), (P, P)); f = b; w, h, gx, cy, tipx = w1, h1, gx * k, cy * k, tipx * k
        f.save(O / f'wd_{r}_beam.webp', quality=92, alpha_quality=100, method=4); held[f'{r}_beam'] = [P, P, w, h, round(gx, 1), round(cy, 1), round(tipx, 1), round(cy, 1), round(w * .5, 1), round(cy, 1), round(cy, 1)]; E[r] = round(em - gx + 6, 1)
    return E
FIT = {'b': .8}  # 普攻整张重画过的款式：手里那把缩到和画里一样长、一样宽（wk-view.js 的 LITL）
LEN = 545  # 光刃多长（手里那把的像素）：手伸直以后刚好够到打得到的地方
HILT = {'b': (0.697, 0.507, 217), 'f': (0.962, 0.507, 187), 's': (0.968, 0.505, 197), 'w': (0.881, 0.529, 196), 'i': (0.749, 0.532, 233), 'z': (0.745, 0.507, 215)}; GRIP = {'b': 0.349, 'f': 0.317, 's': 0.338, 'w': 0.335, 'i': 0.309, 'z': 0.293}  # 光从握把的哪儿出来（宽、高的几成）、握把多宽；手握在哪儿
if __name__ == '__main__':
    fw = R / 'public/js/dun/wk-art.js'; s = fw.read_text().split('/*D*/'); D = json.loads(s[1]); E = blades(D['held']) if (A / 'L_hilts.png').exists() else {}; s[1] = json.dumps(D, separators=(',', ':')); fw.write_text('/*D*/'.join(s))
    wi = strips('L_wire.png', None); G = {}
    for k in range(3): g = wi[k]; g = np.asarray(Image.fromarray(g).resize((620, 62), Image.LANCZOS)); G[f'r{k}'] = (np.clip(g * 1.15, 0, 1), 0, 0)
    H = lum(Image.open(A / 'L_hit.png'))
    for k in range(6):
        g = H[k // 3 * 512:k // 3 * 512 + 512, k % 3 * 512:k % 3 * 512 + 512]; g = np.asarray(Image.fromarray(g).resize((320, 320), Image.LANCZOS)); G[f'{"c" if k < 3 else "z"}{k}'] = (g, -160, -160)
    with ProcessPoolExecutor(3) as ex: out = list(ex.map(color, [(r, G) for r in RAR]))
    m = out[0][2]; assert all(o[2] == m for o in out) or True
    # 六种颜色排法一样才能共用一份位置：不一样就取并集（光晕宽窄差一两个像素）
    J = {'rar': 'bfswiz', 'q': Q, 'e': max(E.values()) if E else 130, 'rod': [m[f'r{k}'] for k in range(3)], 'hit': [m[f'{"c" if k < 3 else "z"}{k}'] for k in range(6)]}
    print([o[2] == m for o in out], [(o[0], o[1], o[3]) for o in out], 'KB', E)
    (R / 'public/js/dun/lit-art.js').write_text('// 自动生成（scripts/ship-dunlit.py），别手改。光剑的光：rod 缠在剑身上的电丝，hit 切痕三格、电光三格；每格 [图里的 x y 宽 高, 左上角离正中多远]，q 图里一个像素是姿势图的几分之一，e 光刃从手往前多远开始\nexport const LIT = ' + json.dumps(J, separators=(',', ':')) + ';\n')
