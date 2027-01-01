# 巨剑的剑柄加长一截（2027-01-01，主人：两只手要一前一后都握在柄上，柄和柄头看得见）：python3 -W ignore scripts/kat/hilt.py
#   原来的图 wd_<款>_great（别的组的，不改）柄只放得下一只拳头；这里把缠绳那一段接长，另存 dun/kh_<款>_great.webp，位置写进 scripts/kat/柄.json（ship.py 装的时候一起写进 kat-art.js 的 KH）
#   q 和 wk-art.js 的一样：[图上 x, y, 宽, 高, 握哪儿 x, y, 尖 x, y, 中 x, y, 粗]，握哪儿 = 前面那只拳头的正中；two 后面那只拳头离它多远；end 柄头到哪儿
import re, json, numpy as np; from pathlib import Path; from PIL import Image
R = Path(__file__).resolve().parents[2]; O = R / 'public/sprites/dun'; ART = (R / 'public/js/dun/wk-art.js').read_text()
WRAP = dict(b=(44, 107, 46), f=(37, 99, 51), i=(48, 119, 51), s=(44, 111, 51), w=(53, 120, 51), z=(39, 103, 51))  # 缠绳从哪儿到哪儿、加长多少像素
def one(r):
    a, b, ext = WRAP[r]; q = json.loads(re.search(rf'"{r}_great":(\[.*?\])', ART)[1]); im = np.asarray(Image.open(O / f'wd_{r}_great.webp').convert('RGBA')).astype(float); im = im[int(q[1]):int(q[1] + q[3]), int(q[0]):int(q[0] + q[2])]; im[..., :3] *= im[..., 3:] / 255
    F = 5; best = min((float(abs(im[:, c - F:c + F] - im[:, c - e - F:c - e + F]).mean()), c, e) for e in range(ext - 5, ext + 6) for c in range(a + e + F, b - F + 1)); _, c, e = best; w = np.clip((np.arange(im.shape[1] + e) - (c - F)) / (2 * F), 0, 1)[None, :, None]  # 接缝挑两边最像的地方，再匀 10 个像素
    L = np.zeros((im.shape[0], im.shape[1] + e, 4)); H = L.copy(); L[:, :im.shape[1]] = im; H[:, e:] = im; o = L * (1 - w) + H * w; al = o[..., 3:]; o[..., :3] = np.where(al > 0, o[..., :3] * 255 / np.maximum(al, 1), 0); im2 = Image.new('RGBA', (o.shape[1] + 12, o.shape[0] + 12)); im2.paste(Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)), (6, 6)); im2.save(O / f'kh_{r}_great.webp', quality=90, alpha_quality=100, method=6)
    g = al[:, a + 10:b + e - 10, 0] > 120; my = round(float((np.nonzero(g)[0] + .5).mean()) + 0, 1); u = 113 / (q[6] - q[4]); hand = round(b + 3 + e - (5.3 + 3) / u, 1); print(r, '接缝', c, '加长', e, '差', round(best[0], 1), '手', hand, my, '原来', q[5]); return [6, 6, round(q[2] + e), q[3], hand, my, q[6] + e, *q[7:8], q[8] + e, *q[9:]], round(13 / u, 1)
if __name__ == '__main__':
    D = {}; 
    for r in WRAP: D[r], two = one(r); D[r] = dict(q=D[r], two=two)
    (R / 'scripts/kat/柄.json').write_text(json.dumps(D)); print(D['b'])
