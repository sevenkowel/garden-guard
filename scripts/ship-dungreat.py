# 巨剑普攻的光效（12-31 第二版，主人要「势大力沉」）：python3 -W ignore scripts/ship-dungreat.py [看]   （约 10 秒）
#   原料 public/_mock/武器重做/成品/巨剑/：G2_sweep 横抡、G2_smash 下砸（各两格：刚砍到、散开）、G2_crack 地裂三格（炸开、裂到头、冷下来）、G2_rock 石块四格、G2_dust 尘浪三格
#   原图的光是红的、石头和尘土是灰的：红的那部分按明暗换成这把剑自己的颜色，石头不动 → 一款一张 sprites/dun/gt_<地方>.webp + _s，位置写进 public/js/dun/great-art.js（自动生成，别手改）
import json, sys; from pathlib import Path; import numpy as np; from PIL import Image; from scipy import ndimage as nd
R = Path(__file__).resolve().parents[1]; A = R / 'public/_mock/武器重做/成品/巨剑'; O = R / 'public/sprites/dun'; K = 2.2  # 游戏里一个单位存几个像素
# 从最暗到最亮五档：最外面的风、厚重的身子、过渡、亮边、白刃
C = {'b': ((40, 50, 68), (82, 104, 132), (140, 168, 198), (208, 228, 244), (252, 254, 255)), 'f': ((32, 62, 20), (66, 128, 30), (136, 198, 44), (214, 242, 120), (253, 255, 238)), 's': ((108, 62, 12), (188, 114, 18), (240, 172, 38), (255, 224, 116), (255, 253, 238)), 'w': ((8, 62, 78), (14, 124, 142), (40, 190, 200), (140, 238, 236), (244, 255, 254)), 'i': ((112, 14, 16), (204, 40, 22), (246, 120, 24), (255, 204, 66), (255, 250, 235)), 'z': ((54, 22, 94), (110, 48, 182), (168, 98, 236), (220, 174, 255), (252, 246, 255))}
RGB = {'b': '170,200,230', 'f': '160,220,70', 's': '250,190,60', 'w': '70,220,225', 'i': '255,120,40', 'z': '185,120,250'}
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def dye(im, c):
    a = np.asarray(im).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]; mx = a[..., :3].max(-1); mn = a[..., :3].min(-1); sat = (mx - mn) / np.maximum(mx, 1); lum = (.30 * r + .59 * g + .11 * b) / 255
    m = np.maximum(ss(.30, .48, sat) * (r >= b), ss(.88, .94, lum)); e = np.interp(lum, [.08, .22, .30, .52, .76, .95], [0, .9, 1.3, 2.1, 3.1, 4.]); P = np.array(c, np.float32); i = np.clip(e.astype(int), 0, 3); t = (e - i)[..., None]; col = P[i] * (1 - t) + P[i + 1] * t; k = np.clip(lum / .16, .35, 1)[..., None]
    out = a.copy(); out[..., :3] = a[..., :3] * (1 - m[..., None]) + col * k * m[..., None]; return Image.fromarray(out.clip(0, 255).astype(np.uint8))
def clean(q): a = np.array(q); a[a[..., 3] < 14] = 0; return Image.fromarray(a)
def pack(l, W=1400):
    x = y = h = 0; pos = {}
    for n, im in sorted(l.items(), key=lambda t: -t[1].height):
        if x + im.width + 2 > W: x = 0; y += h + 2; h = 0
        pos[n] = (x, y); x += im.width + 2; h = max(h, im.height)
    o = Image.new('RGBA', (W, y + h)); [o.paste(l[n], pos[n]) for n in l]; return o, pos
def main():
    l = {}; at = {}
    def put(n, sheet, box, s, ax, ay, sy=1):  # s：原图一个像素是游戏里几个单位；ax ay：对齐的那一点在格子里哪儿（ay 不写就是最底下）
        q = clean(Image.open(A / sheet).convert('RGBA').crop(box)); b = q.getchannel('A').getbbox(); q = q.crop(b); ay = b[3] if ay is None else ay; q = q.resize((round(q.width * s * K), round(q.height * s * sy * K)), Image.LANCZOS); l[n] = q; at[n] = (round((b[0] - ax) * s, 1), round((b[1] - ay) * s * sy, 1), round((b[2] - b[0]) * s, 1), round((b[3] - b[1]) * s * sy, 1))
    for i in range(2): put(f'a{i}', 'G2_sweep.png', (0, i * 512, 1536, i * 512 + 512), .226, 1498, 52, .82); put(f'b{i}', 'G2_smash.png', (i * 768, 0, i * 768 + 768, 1024), .262, 474, 950)
    for i, (y0, y1, cy) in enumerate(((0, 335, 218), (335, 682, 188), (682, 1024, 190))): put(f'c{i}', 'G2_crack.png', (0, y0, 1536, y1), .148, 418, cy)
    for i in range(4): put(f'r{i}', 'G2_rock.png', (i % 2 * 768, i // 2 * 512, i % 2 * 768 + 768, i // 2 * 512 + 512), .2, 96, None)
    D = np.array(Image.open(A / 'G2_dust.png').getchannel('A')).max(1) > 20; lab, n = nd.label(nd.binary_closing(D, iterations=6)); big = sorted(sorted(range(1, n + 1), key=lambda j: -(lab == j).sum())[:3])
    for i, j in enumerate(big): ys = np.where(lab == j)[0]; put(f'd{i}', 'G2_dust.png', (0, int(ys[0]), 1536, int(ys[-1]) + 1), .205, 760, None)
    J = json.loads((R / 'public/js/dun/wk-art.js').read_text().split('/*D*/')[1])['kind']['grt']['fx'][4]; x, y, w, h = J; q = Image.open(O / 'wk_grt.webp').convert('RGBA').crop((x, y, x + w, y + h)); s = 66 / w; l['h0'] = q.resize((round(66 * K), round(h * s * K)), Image.LANCZOS); at['h0'] = (-33, round(-h * s / 2, 1), 66, round(h * s, 1))
    for r, c in C.items():
        m = {n: (dye(im, c) if n[0] != 'd' else im) for n, im in l.items()}; im, pos = pack(m); im.save(O / f'gt_{r}.webp', quality=88, alpha_quality=95, method=5); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(O / f'gt_{r}_s.webp', quality=88, alpha_quality=95, method=5); print(r, im.size, (O / f'gt_{r}.webp').stat().st_size // 1024, 'KB')
    (R / 'public/js/dun/great-art.js').write_text('// 自动生成（scripts/ship-dungreat.py），别手改。巨剑的光：a 横抡、b 下砸（各两格）、c 地裂三格、r 石块四格、d 尘浪三格、h 打中；[图里的 x y 宽 高, 左上角离对齐点多远（游戏单位）x y, 画多宽 多高]，rgb 飘着的火星什么颜色\nexport const GREAT = ' + json.dumps({'rgb': RGB, 'p': {n: [*pos[n], *l[n].size, *at[n]] for n in sorted(l)}}, separators=(',', ':')) + ';\n')
if __name__ == '__main__': main()
