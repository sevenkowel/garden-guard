# 放大看手：python3 -W ignore scripts/kat/zoomhand.py x 3,4,6 → tmp/手_<版>.png（每格三张：原图、空手、套好的；黄十字 = 骨架的手，格子 10 像素，红点 = 现在认的拳头）
import sys; sys.path.insert(0, 'scripts/kat'); from take import *; from PIL import ImageDraw; from ship import cells, A, PXV
OUT = __import__("os").environ.get("TAG", ""); v = sys.argv[1]; ids = [int(x) for x in sys.argv[2].split(',')]; Z = 3; N = int(sys.argv[3]) if len(sys.argv) > 3 else 108; o = Image.new('RGB', (3 * N * Z // 1 + 8, 0 + len(ids) * (N * Z + 4))); cols = 2; o = Image.new('RGB', (cols * (3 * N * Z + 12), -(-len(ids) // cols) * (N * Z + 4))); k = 0
for s, i, t, J, ox, oy, _, _ in cells(v):
    no = s * 6 + i
    if no not in ids: continue
    b, ov, (px, py), I, a = cell(A, v, s, i, ox, oy, J); im, _ = wear(b, ov, I['hand'], I['tip'], J['wp'], .74 * PXV.get(v, 2.38) * 118 / 400 / I['k'], 'b', I['cut']); h = I['h0']; X, Y = k % cols * (3 * N * Z + 12), k // cols * (N * Z + 4); k += 1
    for j, q in enumerate((a, b, im)):
        c = q.crop((round(h[0]) - N // 2, round(h[1]) - N // 2, round(h[0]) + N // 2, round(h[1]) + N // 2)).resize((N * Z, N * Z), Image.LANCZOS); g = Image.new('RGB', c.size, (150, 176, 150)); g.paste(c, (0, 0), c); d = ImageDraw.Draw(g)
        if j < 2:
            for e in range(-N // 20 * 10 + 10, N // 2, 10): w = (e + N // 2) * Z; d.line((w, 0, w, N * Z), fill=(255, 230, 0) if e == 0 else (70, 110, 90)); d.line((0, w, N * Z, w), fill=(255, 230, 0) if e == 0 else (70, 110, 90))
            r = (I['fist'] - h + N // 2) * Z; d.ellipse((r[0] - 5, r[1] - 5, r[0] + 5, r[1] + 5), fill=(240, 0, 0))
        d.text((4, 2), str(no), fill=(255, 255, 255)); o.paste(g, (X + j * (N * Z + 2), Y))
o.save(A / f'tmp/手_{v}{OUT}.png')
