#!/usr/bin/env python3
# 雾海传说觉醒用的图（12-29）：python3 -W ignore scripts/ship-dunaw.py（约 3 秒），从 art-inbox/2026-12-29-dunaw/ 切
#   frames.png 三个职业的头像框（洋红底，中间也是洋红），洞心对准图的正中，洞的半径正好是图宽的 0.315；proof.png 觉醒之证；mirror.png 试炼的镜湖
from PIL import Image
import numpy as np
from pathlib import Path
R = Path(__file__).resolve().parent.parent; S = R / 'art-inbox/2026-12-29-dunaw'; O = R / 'public/sprites/dun'
def key(im):
    a = np.asarray(im.convert('RGB')).astype(float); m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    k = np.clip((m - 60) / 130, 0, 1); k[(a[..., 0] < 150) | (a[..., 2] < 150)] = 0  # 只认又亮又洋红的，紫水晶不动
    b = a.copy(); edge = k > 0; s = np.clip(m, 0, None) * k; b[..., 0] -= s * edge; b[..., 2] -= s * edge
    return Image.fromarray(np.dstack([np.clip(b, 0, 255), (1 - k) * 255]).astype('uint8'), 'RGBA')
im = key(Image.open(S / 'frames.png')); W = im.width // 3; hole = 0.315; N = 220
for i, n in enumerate(['sword', 'fist', 'gun']):
    p = im.crop((i * W, 0, (i + 1) * W, im.height)); a = np.asarray(p)[..., 3] > 128; x0, y0, x1, y1 = p.getchannel('A').point(lambda v: 255 if v > 128 else 0).getbbox()
    cx = (x0 + x1) // 2; col = np.where(a[:, cx])[0]; g = np.argmax(np.diff(col)); top, bot = col[g], col[g + 1]; cy = (top + bot) // 2
    row = np.where(a[cy])[0]; g = np.argmax(np.diff(row)); l, r = row[g], row[g + 1]; cx = (l + r) // 2; rad = (r - l) / 2; cy = int(top + rad); h = int(rad / hole / 2 * 2) // 2 + 1
    h = int(rad / hole / 1) // 2; q = Image.new('RGBA', (h * 2, h * 2)); q.paste(p, (h - cx, h - cy)); print(n, 'hole', round(rad), 'half', h, 'box', x0 - cx, y0 - cy, x1 - cx, y1 - cy)
    q.resize((N, N), Image.LANCZOS).save(O / f'aw_{n}.webp', quality=88)
p = key(Image.open(S / 'proof.png')); p = p.crop(p.getbbox()); k = 168 / max(p.size); p = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS); q = Image.new('RGBA', (180, 180)); q.paste(p, ((180 - p.width) // 2, (180 - p.height) // 2)); q.save(O / 'aw_proof.webp', quality=88)
m = Image.open(S / 'mirror.png').convert('RGB'); m.resize((1500, round(m.height * 1500 / m.width)), Image.LANCZOS).save(O / 'mirror_boss.webp', quality=80)
