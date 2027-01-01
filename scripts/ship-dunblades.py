# 万剑归宗身后那六把：游戏里四种剑挑最帅的，六把都不一样（主人 2027-01-02 定：光剑、巨剑、太刀、钝器都要有，五六把，别太松），做成发光的虚影 → fxp_blades.webp
#   python3 -W ignore scripts/ship-dunblades.py    六行 = 弯月太刀、冰火巨剑、羽翼光剑、船锚钝器、羽翼太刀、鲨齿巨剑（粗的细的隔开，从身后到头顶）；三格 = 正在凝出来、悬着、射出去（带拖尾）。尖头朝右
import os
import numpy as np
from PIL import Image, ImageFilter
D = 'public/sprites/dun/'; CW, CH = 420, 170; SS = 2
PICK = [('z_katana', 290), ('i_great', 300), ('s_beam', 300), ('w_mace', 250), ('s_katana', 290), ('w_great', 300)] # 哪一把、格子里多长
rng = np.random.default_rng(7)
def blur(a, r): return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255
def ramp(v): X = [0, .3, .62, 1]; C = [(14, 40, 120), (30, 104, 228), (120, 204, 255), (240, 251, 255)]; return np.stack([np.interp(v, X, [c[k] for c in C]) for k in range(3)], -1)
def over(dst, rgb, a): # 正常叠
    A = dst[..., 3:]; a = a[..., None]; o = a + A * (1 - a); dst[..., :3] = np.where(o > 1e-4, (rgb * a + dst[..., :3] * A * (1 - a)) / np.maximum(o, 1e-4), rgb); dst[..., 3:] = o
def noise(w, h, n): return np.asarray(Image.fromarray((rng.random((h // n + 2, w // n + 2)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(float) / 255
W, H = CW * SS, CH * SS; out = Image.new('RGBA', (CW * 3, CH * 6))
for r, (n, L) in enumerate(PICK):
    im = Image.open(f'{D}wd_{n}.webp').convert('RGBA'); z = L * SS / im.width; im = im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS)
    for f in range(3):
        P = Image.new('RGBA', (W, H)); x0 = (W - im.width) // 2 if f < 2 else W - im.width - 14 * SS; P.paste(im, (x0, (H - im.height) // 2)); a = np.asarray(P).astype(float); A = a[..., 3] / 255; rgb = a[..., :3]
        lum = (rgb @ [.3, .5, .2]) / 255; m = A > .5; lo, hi = np.percentile(lum[m], [4, 96]); v = np.clip((lum - lo) / (hi - lo), 0, 1) ** 1.05
        ero = np.asarray(Image.fromarray((A * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(2 * SS + 3))).astype(float) / 255; rim = np.clip(A - blur(ero, 1.5), 0, 1)
        v = np.clip(v * .9 + .1 + rim * .8, 0, 1); col = ramp(v) * .74 + np.clip(rgb * 1.25 + 20, 0, 255) * .26 # 留一点自己的颜色：翅膀、裂缝、月亮还认得出
        body = A * np.clip(.86 + .2 * v, 0, 1); o = np.zeros((H, W, 4))
        if f == 2: # 拖尾：从剑身往后拉出去几丝，越往后越淡
            t = np.zeros((H, W)); xs = np.arange(W); rows = np.where((A > .5).any(1))[0]; mid = (rows[0] + rows[-1]) / 2
            for y in range(rows[0], rows[-1] + 1):
                e = np.where(A[y] > .5)[0][0] + 30 * SS; k = max(0, 1 - abs(y - mid) / ((rows[-1] - rows[0]) * .5)); ln = (60 + 130 * k) * SS; t[y] = np.clip((xs - (e - ln)) / ln, 0, 1) ** 1.6 * (xs < e) * (.35 + .65 * k)
            s = noise(W, H, 6); s = np.repeat(s.mean(1, keepdims=True), W, 1); s = (s - s.min()) / (s.max() - s.min()); t = blur(t * (.35 + .9 * s), 2); over(o, ramp(np.clip(.45 + t * .5, 0, 1)), np.clip(t * .85, 0, 1))
        g = blur(A, 5 * SS); over(o, np.full((H, W, 3), (64, 150, 255.)), np.clip(g * .55, 0, .5) * (1 - A)) # 贴着边的一点蓝光，很窄
        e2 = np.asarray(Image.fromarray((A * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * SS + 3))).astype(float) / 255; over(o, np.full((H, W, 3), (16, 46, 122.)), np.clip(e2 * .92, 0, 1)) # 一道深蓝的细边，雪地里才看得清
        if f == 0: # 凝出来：从柄往尖长，没长到的地方是碎光
            u = (np.arange(W) - x0) / im.width; q = np.clip((.66 - u[None] + (noise(W, H, 16) - .5) * .5) * 5, 0, 1); body = body * q; col = col * .5 + 255 * .5; o[..., 3] *= np.clip(q + .25, 0, 1); sp = (noise(W, H, 7) > .8) * blur(A, 3) * (1 - q); over(o, np.full((H, W, 3), (214, 240, 255.)), np.clip(sp, 0, 1))
        over(o, col, body); q = Image.fromarray(np.dstack([np.clip(o[..., :3], 0, 255), np.clip(o[..., 3:], 0, 1) * 255]).astype(np.uint8)); out.paste(q.convert('RGBa').resize((CW, CH), Image.LANCZOS).convert('RGBA'), (f * CW, r * CH))
out.save(D + 'fxp_blades.webp', quality=88, alpha_quality=94, method=4); print(out.size, os.path.getsize(D + 'fxp_blades.webp') // 1024, 'KB')
