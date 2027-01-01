#!/usr/bin/env python3
# 万象进化豆豆 5 号的跑步（2027-01-01）：这一张没有单独画，用它自己别的姿势拼
#   python3 -W ignore scripts/evo-pea5run.py      约 10 秒；出 pea5_R / _Su / _Sd 三张原图，再跑 ship-evopose.py pea5
#   上半身：pea5_A 里平着、朝上、朝下端炮的三格；腿：pea5_U 第四格右边那条整腿，弯成八格（角度照 pea4_R）。远的那条压暗一点
import os
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates
D = f'{os.path.dirname(os.path.dirname(os.path.abspath(__file__)))}/art-inbox/2026-12-31-evo/out/'; SS = 2; K = 1.06  # K：腿那张比上半身画得小一点
A = np.array(Image.open(D + 'pea5_A.png').convert('RGBa')).astype(float); U = np.array(Image.open(D + 'pea5_U.png').convert('RGBa')).astype(float)
def poly(p, shape, z=4):
    m = Image.new('L', (shape[1] * z, shape[0] * z)); ImageDraw.Draw(m).polygon([(x * z, y * z) for x, y in p], fill=255); return np.array(m.resize((shape[1], shape[0]), Image.BOX)).astype(float) / 255
# ---- 腿：切出来，腿根往上接一截直的（藏在衣摆底下）
LX, LY, LW, LH = 270, 770, 135, 235; leg = U[LY:LY + LH, LX:LX + LW].copy(); leg *= poly([(0, 60), (70, 60), (72, 100), (72, 165), (135, 175), (135, 235), (0, 235)], leg.shape)[..., None]; leg[:64, :] = leg[64]; leg[:92, :18] = 0; leg[:66, 70:] = 0; yy, xx = np.mgrid[:LH, :LW]; leg *= np.clip((1.06 - np.hypot((xx - 43) / 25, (yy - 33) / 9)) * 9, 0, 1)[..., None] * (yy < 33)[..., None] + (yy >= 33)[..., None]  # 腿根收成圆的，不从衣摆上头露角
H, KN, AN = np.array([43., 32.]), np.array([42., 98.]), np.array([44., 172.])
ease = lambda u: np.clip(u, 0, 1) ** 2 * (3 - 2 * np.clip(u, 0, 1))
def rot(a): a = np.radians(a); return np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])
def bend(a1, a2, a3, size, hip):
    """大腿、小腿、脚掌各朝哪边（度，往前、脚尖往上是正的）→ 弯好的腿（放大 SS 倍的画布）"""
    R1, R2, R3 = rot(a1), rot(a2), rot(a3); k2 = R1 @ (KN - H); a_ = k2 + R2 @ (AN - KN); g = 3; xs = np.arange(0, LW + g, g).astype(float); ys = np.arange(12, LH + g, g).astype(float); X, Y = np.meshgrid(xs, ys); P = np.stack([X, Y], -1)
    w2 = ease((Y - (KN[1] - 20)) / 38)[..., None]; w3 = ease((Y - (AN[1] - 16)) / 26)[..., None]
    Q = (((P - H) @ R1.T) * (1 - w2) + (k2 + (P - KN) @ R2.T) * w2) * (1 - w3) + (a_ + (P - AN) @ R3.T) * w3; Q = (Q * K + hip) * SS
    h, w = size[1] * SS, size[0] * SS; mx = np.full((h, w), -9.); my = mx.copy(); a0 = leg[..., 3]
    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1):
            y0, x0 = int(ys[j]), int(xs[i])
            if not a0[max(0, y0 - 1):y0 + g + 2, max(0, x0 - 1):x0 + g + 2].any(): continue
            for t in (((j, i), (j, i + 1), (j + 1, i)), ((j, i + 1), (j + 1, i + 1), (j + 1, i))):
                q = [Q[c] for c in t]; p = [P[c] for c in t]; lx, ly = np.floor(np.min(q, 0)).astype(int); hx, hy = np.ceil(np.max(q, 0)).astype(int) + 1; lx, ly = max(lx, 0), max(ly, 0); hx, hy = min(hx, w), min(hy, h)
                if hx <= lx or hy <= ly: continue
                gx, gy = np.meshgrid(np.arange(lx, hx), np.arange(ly, hy)); d = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1])
                if abs(d) < 1e-6: continue
                u = ((gx - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (gy - q[0][1])) / d; v = ((q[1][0] - q[0][0]) * (gy - q[0][1]) - (gx - q[0][0]) * (q[1][1] - q[0][1])) / d; ok = (u >= -.02) & (v >= -.02) & (u + v <= 1.02)
                sx = p[0][0] + u * (p[1][0] - p[0][0]) + v * (p[2][0] - p[0][0]); sy = p[0][1] + u * (p[1][1] - p[0][1]) + v * (p[2][1] - p[0][1])
                new = ok & (map_coordinates(a0, [sy, sx], order=1) > 8); S = (slice(ly, hy), slice(lx, hx)); mx[S] = np.where(new, sx, mx[S]); my[S] = np.where(new, sy, my[S])
    return np.stack([map_coordinates(leg[..., c], [my, mx], order=1, cval=0) for c in range(4)], -1)
# ---- 上半身：格子范围、留下来的边（这条线以上）、胯那一块（腿要压在它上面）、近的和远的腿根在哪
TOP = {
  'R': ((20, 0, 460, 345), [(0, 345), (170, 345), (180, 333), (187, 327), (193, 320), (201, 316.5), (212, 314), (224, 315), (233, 317.5), (239, 320), (241, 330), (237, 342), (246, 337), (258, 327), (264, 316), (275, 314.5), (285, 309), (297, 306), (560, 306), (560, 0), (0, 0)], [(236, 304), (240, 320), (243, 330), (236, 345), (268, 318), (255, 311), (252, 304), (245, 303)], (213, 303), (249, 306)),
  'Su': ((1085, 0, 400, 345), [(1040, 345), (1205, 345), (1217, 329), (1223, 321), (1232, 314), (1243, 308), (1255, 304), (1268, 302.5), (1274, 305), (1276, 318), (1271, 331), (1283, 328), (1293, 320), (1300, 309), (1304, 298), (1305, 287), (1500, 287), (1500, 0), (1040, 0)], [(1270, 288), (1274, 305), (1278, 318), (1269, 334), (1310, 320), (1306, 290), (1290, 296)], (1246, 291), (1277, 296)),
  'Sd': ((580, 510, 380, 385), [(520, 850), (665, 850), (676, 838), (684, 836), (688, 829), (700, 819), (712, 812), (725, 810), (735, 811), (741, 815), (742, 830), (741, 845), (748, 842), (753, 844), (761, 846), (769, 843), (772, 839), (786, 840), (796, 836), (798, 845), (806, 853), (812, 860), (824, 865), (834, 865), (840, 861), (846, 864), (846, 876), (856, 888), (868, 891), (882, 888), (1000, 895), (1000, 510), (520, 510)], [(738, 800), (743, 815), (744, 830), (740, 849), (748, 843), (745, 825), (745, 805)], (714, 799), (752, 808)),
}
#       近的腿（大腿、小腿、脚）、远的腿
RUN = [((38, 27, 22), (-38, -58, -66)), ((24, -7, 0), (-12, -88, -78)), ((6, -9, 0), (14, -66, -48)), ((-26, -40, -28), (58, -6, 2))]; RUN += [(f, n) for n, f in RUN]
def make(key):
    (x0, y0, w, h), edge, cro, hn, hf = TOP[key]; cell = A[y0:y0 + h, x0:x0 + w]; mv = lambda p: [(x - x0, y - y0) for x, y in p]; body = cell * poly(mv(edge), cell.shape)[..., None]; over = body * (1 - poly(mv(cro), cell.shape)[..., None])
    CW, CH = 620, 600; PX, PY = 290, 335; s = Image.new('RGBa', (CW * 4, CH * 2))
    big = lambda a: np.array(Image.fromarray(np.clip(a, 0, 255).astype('uint8'), 'RGBa').resize((a.shape[1] * SS, a.shape[0] * SS), Image.LANCZOS)).astype(float)
    B, O = big(body), big(over); on = lambda d, t: t + d * (1 - t[..., 3:] / 255); hips = []
    for i, (n, f) in enumerate(RUN):
        N = bend(*n, (CW, CH), (PX, PY)); F = bend(*f, (CW, CH), (PX + hf[0] - hn[0], PY + (hf[1] - hn[1]) * .5)); F[..., :3] *= .84; c = F
        def put(c, t): X, Y = (PX - hn[0] + x0) * SS, (PY - hn[1] + y0) * SS; z = c.copy(); z[Y:Y + t.shape[0], X:X + t.shape[1]] = on(c[Y:Y + t.shape[0], X:X + t.shape[1]], t); return z
        c = put(on(put(c, B), N), O); im = Image.fromarray(np.clip(c, 0, 255).astype('uint8'), 'RGBa').resize((CW, CH), Image.BOX); low = np.where(np.array(im)[..., 3].max(1) > 60)[0].max(); hips.append(low - PY)
        s.paste(im.transform((CW, CH), Image.AFFINE, (1, 0, 0, 0, 1, low - (CH - 24)), Image.NEAREST), (i % 4 * CW, i // 4 * CH))
    print(key, '腿根离地', hips); s = s.convert('RGBA'); s.save(f'{D}pea5_{key}.png')
for k in TOP: make(k)
