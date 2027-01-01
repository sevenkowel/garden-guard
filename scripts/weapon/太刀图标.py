# 太刀（普通款）的背包图标、铁匠铺大图：01-01 重画成细长的，和手里那把一样。用法：python3 -W ignore scripts/weapon/太刀图标.py，再跑 ship-dunweapon.py kat
# 原图 art-inbox/2026-12-31-weapon/out/太刀细.png（洋红底）。抠底 → 照手里那把的宽窄、弯度校一下 → 存进 成品/图标、成品/大图；老的留在 成品/弃/
from pathlib import Path
import numpy as np
import scipy.ndimage as nd
from PIL import Image, ImageFilter
R = Path(__file__).resolve().parents[2]; A = R / 'public/_mock/武器重做/成品'; N = 'b_katana'
a = np.array(Image.open(R / 'art-inbox/2026-12-31-weapon/out/太刀细.png').convert('RGB')).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = np.clip((np.minimum(r, b) - g) / 255, 0, 1)  # 洋红有多浓；刀上没有这种颜色
al = np.clip(1 - m * 1.02, 0, 1); al[al < .06] = 0; l, n = nd.label(al > .15); big = 1 + int(np.argmax(nd.sum(al > .15, l, range(1, n + 1)))); al[~nd.binary_dilation(l == big, iterations=2)] = 0  # 只留刀，底上的碎点不要
k = np.maximum(al, .05)[..., None]; c = np.clip((a - np.array([255, 0, 255.]) * (1 - k)) / k, 0, 255); lim = np.maximum(c[..., 1] * 1.6 + 12, 0); edge = al < .97; c[..., 0] = np.where(edge, np.minimum(c[..., 0], lim), c[..., 0]); c[..., 2] = np.where(edge, np.minimum(c[..., 2], lim), c[..., 2])
im = Image.fromarray(np.dstack([c, al * 255]).round().astype('uint8')); im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox())
W, H = im.size; H2 = round(H * 1.2); im = im.resize((W, H2), Image.LANCZOS); up = 46; x0 = W * .26  # 刀身从护手往尖慢慢翘起来
q = np.array(im).astype(float); q[..., :3] *= q[..., 3:] / 255; o = np.zeros((H2 + up, W, 4)); ys = np.arange(H2 + up)
for x in range(W):
    d = up - up * max(0, (x - x0) / (W - x0)) ** 1.7
    for i in range(4): o[:, x, i] = np.interp(ys - d, np.arange(H2), q[:, x, i], left=0, right=0)
o[..., :3] = o[..., :3] * 255 / np.maximum(o[..., 3:], 1); im = Image.fromarray(np.clip(o, 0, 255).round().astype('uint8')); im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox())
(A / '弃').mkdir(exist_ok=True)
for p in (A / f'图标/{N}.webp', A / f'大图/{N}.png'):
    d = A / '弃' / f'{p.stem}_短{p.suffix}'
    if not d.exists(): d.write_bytes(p.read_bytes())
im.resize((760, round(im.height * 760 / im.width)), Image.LANCZOS).save(A / f'大图/{N}.png')
t = im.rotate(45, expand=True, resample=Image.BICUBIC); t = t.crop(t.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox()); f = 142 / max(t.size); t = t.resize((round(t.width * f), round(t.height * f)), Image.LANCZOS)
ic = Image.new('RGBA', (148, 148)); ic.alpha_composite(t, ((148 - t.width) // 2, (148 - t.height) // 2)); e = ic.getchannel('A').filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.6)); out = Image.new('RGBA', ic.size, (18, 20, 30, 255)); out.putalpha(e); out.alpha_composite(ic); out.save(A / f'图标/{N}.webp', quality=92, method=6)
