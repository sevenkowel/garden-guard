"""火焰豆的「红椒武士」皮肤：把 codex 出的两张（嘴里带火、手里蓝球）修成三个姿势（ship-awaken.py 调用）
idle 平时：闭嘴，不喷火；charge 蓄力：手里搓的球改成火球；breath 出手：张着嘴。火不画在图上：怪在哪个方向、多远都不一样，由 arena.js 从嘴边真的喷到怪身上（嘴在 202, 203）
坐标都是 448 方图上的"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def ell(box, size=(448, 448), blur=0.8):
    m = Image.new('L', (size[0] * 4, size[1] * 4)); ImageDraw.Draw(m).ellipse([v * 4 for v in box], fill=255)
    return m.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))



def no_flame(a):
    """去掉火：脸外面的火苗火星擦掉；脸左边被火盖住的一条，用上面没被盖住的那一行顺着脸的边补出来"""
    A = np.array(a).astype(np.float32); B = A.copy(); y0, y1 = 175, 222; row = A[y0, 160:186].copy(); row[:8, 3] = 0  # 160～168 是空的，169 起是描边、高光、红色
    edge = lambda y: 6 * max(0, (y - y0) / (y1 - y0)) ** 2
    for y in range(158, 229): B[y, 90:int(168 + edge(y)), 3] = 0
    for y in range(y0, y1 + 1):
        d = edge(y); xs = np.arange(160, 201)
        for x in xs:
            u = np.clip(x - d - 160, 0, 25); k = int(u); f = u - k; B[y, x] = row[k] * (1 - f) + row[min(25, k + 1)] * f
        dark = np.clip((y - 208) / 14, 0, 1) * np.clip((xs - 172) / 12, 0, 1); B[y, xs, :3] *= (1 - 0.16 * dark)[:, None]
    for y in range(210, y1 + 1): t = ((y - 209) / (y1 - 209)) ** 1.5; m = A[225, 182:201]; B[y, 182:201, :3] = B[y, 182:201, :3] * (1 - t) + m[:, :3] * t  # 接到下面没被盖住的一行
    return Image.fromarray(np.clip(B, 0, 255).astype(np.uint8))


def snout(to, b, box):
    """把 b 的猪鼻子（没有张嘴）贴到 box 上"""
    sb = (184, 189, 243, 240); p = b.crop(sb); m = ell((0.5, 0.5, sb[2] - sb[0] - 0.5, sb[3] - sb[1] - 0.5), p.size, 0.6); W, H = box[2] - box[0], box[3] - box[1]
    out = to.copy(); out.paste(p.resize((W, H), Image.LANCZOS), box[:2], m.resize((W, H), Image.LANCZOS)); return out


def fire_ball(b):
    """蓝球 → 火球：越亮越黄白，越暗越红；旁边被蓝光照到的一圈也改暖"""
    A = np.array(b).astype(np.float32); yy, xx = np.mgrid[0:448, 0:448]; d = np.hypot(xx - 303, yy - 251); r, g, bl = A[..., 0], A[..., 1], A[..., 2]
    cool = (bl > r + 8) & (d < 36.5); v = np.clip(r * 0.5 + g * 0.5, 0, 255) / 255
    ramp = np.array([[150, 20, 0], [226, 52, 6], [255, 122, 10], [255, 196, 40], [255, 240, 150], [255, 255, 240]], np.float32); t = np.clip(v, 0, 1) * 5; i = np.clip(t.astype(int), 0, 4); f = (t - i)[..., None]
    A[cool, :3] = (ramp[i] * (1 - f) + ramp[i + 1] * f)[cool]
    rim = (bl > g + 25) & (r > 90) & (d < 90) & (r > g + 30) & ~cool; A[..., 2][rim] = g[rim] * 0.9 + 8
    return Image.fromarray(np.clip(A, 0, 255).astype(np.uint8))


def poses(a, b):
    idle0 = no_flame(a); idle = snout(idle0, b, (181, 164, 240, 222)); charge = fire_ball(b)
    # 喷火：原来那张张着嘴的鼻子留着（嘴在 196..208, 192..214），外面的小火苗去掉
    fire = idle0.copy(); keep = ell((181, 164, 239, 223), blur=0.6); fire.paste(a, (0, 0), keep)
    return idle, charge, fire
