# 被拦的那几张（g_1、g_4、m_3）不再叫 Codex 画空手的，自己把剑剪掉：python3 -W ignore scripts/kat/cut.py [看] → out/空_g_1.png、空_g_4.png …
#   CUT：(哪张, 第几格): (剑在哪边, 沿着拳头边的那条线（512 格里的坐标）)；线那一侧的全擦掉
import sys; import numpy as np; from PIL import Image, ImageDraw; from pathlib import Path
A = Path(__file__).resolve().parents[2] / 'art-inbox/2027-01-01-kat'; N = 512
CUT = {
    ('g_1', 0): ('右', [(246, 0), (243, 226), (242, 240), (240, 252), (237, 262), (230, 270), (226, 300), (226, 512)]),
    ('g_1', 1): ('右', [(246, 0), (243, 236), (242, 256), (236, 270), (225, 285), (222, 330), (222, 512)]),
    ('g_1', 2): ('右', [(240, 0), (238, 245), (237, 258), (234, 268), (228, 277), (222, 284), (215.5, 292), (215, 300), (217, 312), (222, 320), (236, 330), (262, 345), (300, 380), (400, 512)]),
    ('g_1', 4): ('左', [(238, 0), (238, 236), (234, 246), (236, 252), (240, 258), (244, 262), (252, 268), (259, 275), (259, 292), (265, 330), (262, 400), (262, 512)]),
    ('g_1', 5): ('左', [(266, 0), (266, 245), (259, 256), (258, 262), (261, 270), (266, 277), (272, 285), (278, 300), (278, 512)]),
    ('g_4', 0): ('右', [(262, 0), (260, 245), (258.5, 252), (256, 257), (253, 265), (250.5, 272), (247, 276), (243, 282), (238, 300), (238, 512)]),
    ('g_4', 1): ('右', [(264, 0), (262, 244), (260.5, 252), (258, 258), (256, 265), (253, 271), (249, 276), (244, 284), (238, 300), (238, 512)]),
    ('g_4', 2): ('右', [(262, 0), (256, 236), (254.5, 247), (250, 252), (246, 257), (242, 262.5), (237, 266), (231, 271), (226.5, 278), (230.5, 285), (234, 290), (240, 305), (250, 322), (264, 335), (300, 345), (400, 512)]),
}
SWORD = [(207.5, 249), (222, 253), (243, 252.5), (256, 251.5), (270, 247), (284, 238), (294, 268), (282, 275), (302, 381), (283, 444), (268, 444), (243, 393), (226, 312), (214, 306), (212, 286), (206.5, 284)]  # g_1 第 3 格：剑竖着挡住裙摆和前腿，挖掉这块，底下垫第 2 格的裙摆和腿（横着收一点，脚对齐）
SKIRT = [(232, 250), (262, 238), (269, 236), (277, 247), (283, 258), (290, 266), (304, 290), (304, 332), (300, 352), (262, 352), (262, 338), (232, 338)]  # 第 2 格借来的那块：整条裙摆下半截和前腿（躲开它自己的胳膊）
def legs(im):
    a, b = cell(im, 3), erase(cell(im, 2), *CUT['g_1', 2]); k = .886; u = b.transform((N, N), Image.AFFINE, (1 / k, 0, 99 - 189 / k, 0, 1, 366 - 349), Image.BICUBIC); Z = 4; m = Image.new('L', (N * Z, N * Z), 0); ImageDraw.Draw(m).polygon([(x * Z, y * Z) for x, y in SWORD], fill=255); m = np.asarray(m.resize((N, N), Image.LANCZOS)).astype(float) / 255
    t = np.asarray(a).copy(); t[..., 3] = (t[..., 3] * (1 - m)).astype(np.uint8); q = np.asarray(u).copy(); w = np.clip(m * 1.3, 0, 1); g = Image.new('L', (N * Z, N * Z), 0); ImageDraw.Draw(g).polygon([(x * Z, y * Z) for x, y in SKIRT], fill=255); w = np.maximum(w * (np.indices((N, N))[1] < 262), np.asarray(g.resize((N, N), Image.LANCZOS)) / 255.); q[..., 3] = (q[..., 3] * w).astype(np.uint8); o = Image.fromarray(q); o.alpha_composite(Image.fromarray(t)); return o
def cell(im, i): return im.crop((i % 3 * N, i // 3 * N, i % 3 * N + N, i // 3 * N + N))
def erase(c, side, line):
    Z = 4; m = Image.new('L', (N * Z, N * Z), 0); q = [(x * Z, y * Z) for x, y in line]; x = N * Z if side == '右' else 0; ImageDraw.Draw(m).polygon([*q, (x, N * Z), (x, 0)], fill=255); a = np.asarray(c).copy(); k = 1 - np.asarray(m.resize((N, N), Image.LANCZOS)).astype(float) / 255; a[..., 3] = (a[..., 3] * k).astype(np.uint8); return Image.fromarray(a)
def run(n):
    im = Image.open(A / f'out/{n}.png').convert('RGBA'); o = Image.new('RGBA', im.size)
    for i in range(6):
        c = cell(im, i)
        if (n, i) in CUT: c = erase(c, *CUT[n, i])
        if (n, i) == ('g_1', 3): c = legs(im)
        o.paste(c, (i % 3 * N, i // 3 * N))
    return o
if __name__ == '__main__':
    for n in ('g_1', 'g_4'): run(n).save(A / f'out/空_{n}.png')
