# 太刀普攻的骨架小人（2027-01-01）：先在这里把动作排顺，再照它一格一格画正式图。只在电脑上跑
#   单位和游戏一样（站直连头发约 118）。x 朝前（右）、y 往上、z 朝我们。角度：az 0 朝前、90 朝我们、180 身后；el 抬多高。yaw 胸口朝哪边（0 侧着朝右、90 正对我们、-90 背对我们）
#   每样东西（盆骨、胸、手、剑……）各有自己的时间表；发力先后：脚 → 腰 → 肩 → 手 → 剑，靠 LEAD 错开
import numpy as np; from scipy.interpolate import PchipInterpolator as PC; from PIL import Image, ImageDraw
D2R = np.pi / 180; PIT = 17 * D2R; CP, SP = np.cos(PIT), np.sin(PIT)
UL, LL, AK = 26., 26.5, 4.; UA, FA = 18., 18.; SH, HP = 10.5, 5.5; TOR = 31.; BL = 84.; GR = 13.  # 大腿 小腿 脚踝高 上臂 前臂 肩半宽 胯半宽 躯干 剑身 剑柄
# 四种家伙：bl 手到头有多长、gr 手后面的柄有多长、two 两手握时隔多远、w 一边有多宽。长度照游戏里手上拿的图（wd_b_*）量的，巨剑全程就这么长
WP = dict(kat=dict(bl=88., gr=13., two=8.5, w=4.), grt=dict(bl=118., gr=27., two=13., w=11.5), mac=dict(bl=55., gr=15., two=11., w=14.), lit=dict(bl=96., gr=12., two=8., w=3.4))
LEAD = dict(feet=20, pel=18, chest=8, arm=0, off=2, sw=0, head=4)  # 毫秒：正的早动，负的晚动
def vec(az, el): az, el = az * D2R, el * D2R; return np.array([np.cos(el) * np.cos(az), np.sin(el), np.cos(el) * np.sin(az)])
def nz(v): return v / (np.linalg.norm(v) + 1e-9)
def pr(p): return np.array([p[0], -p[1] * CP + p[2] * SP])  # 屏幕：x 右、y 下，脚底原点
def dep(p): return p[2] * CP + p[1] * SP
class Track:  # 一串 (时间, 数) → 顺的曲线
    def __init__(s, k): k = sorted(k, key=lambda q: q[0]); s.t = np.array([q[0] for q in k], float); s.v = np.array([np.atleast_1d(q[1]) for q in k], float); s.f = PC(s.t, s.v, axis=0) if len(k) > 1 else None
    def __call__(s, t): return s.v[0] if s.f is None else s.f(np.clip(t, s.t[0], s.t[-1]))
def ik(a, b, l1, l2, pole):  # 两节骨头：返回中间关节、够不够得着后的末端
    d = b - a; L = np.linalg.norm(d); m = (l1 + l2) * .995
    if L > m: b = a + d * m / L; d = b - a; L = m
    n = d / (L + 1e-9); c = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = np.sqrt(max(0, l1 * l1 - c * c)); q = pole - n * np.dot(pole, n); return a + n * c + nz(q) * h, b
def arc(k):  # 剑尖走球面：az 可以一直往下减（转整圈），中间每 4 毫秒补一个方向，正上方、正下方也过得去
    out = []; V = [vec(a, e) for _, a, e in k]; T = np.array([q[0] for q in k], float); W = [np.array([0., 0, 0])]
    for i in range(1, len(k)):  # 两格之间：平着转的照 az 走（能超过 180 度），竖着转的走最短的弧
        n = max(2, int((T[i] - T[i - 1]) / 4)); a0, e0, a1, e1 = k[i - 1][1], k[i - 1][2], k[i][1], k[i][2]; flat = max(abs(e0), abs(e1)) < 45 and abs(a1 - a0) < 200
        for j in range(n): u = j / n; g = np.dot(V[i - 1], V[i]); w = np.arccos(np.clip(g, -1, 1)); out.append((T[i - 1] + u * (T[i] - T[i - 1]), vec(a0 + (a1 - a0) * u, e0 + (e1 - e0) * u) if flat or w < 1e-3 or w > 3.05 else (np.sin((1 - u) * w) * V[i - 1] + np.sin(u * w) * V[i]) / np.sin(w)))
    out.append((T[-1], V[-1])); t = np.array([q[0] for q in out]); v = np.array([q[1] for q in out]); g = np.arange(T[0], T[-1] + 1, 4.); q = np.stack([np.interp(g, t, v[:, i]) for i in range(3)], 1); from scipy.ndimage import gaussian_filter1d as G; q = G(q, 1.6, axis=0, mode='nearest'); q /= np.linalg.norm(q, axis=1, keepdims=True); return list(zip(g, q))
class Move:
    # K：{轨道名: [(毫秒, 数…)…]}  px py pz / pyaw / lean(lx, lz) / cyaw / roll / head(yaw, 点头) / rf lf(x, 高, z, 脚尖抬几度) / arm(az, el, 伸几成) / off(同) / two(0～1 左手也握着) / sw(az, el)
    def __init__(s, K, wp='kat'):
        s.K = K; s.tr = {}; s.wp = wp; s.w = WP[wp]
        for n, k in K.items():
            if n == 'sw': k = arc([(q[0], q[1], q[2]) for q in k])
            elif n in ('arm', 'off'): k = [(q[0], np.append(vec(q[1], q[2]), q[3])) for q in k]
            else: k = [(q[0], q[1:]) for q in k]
            s.tr[n] = Track(k)
    def g(s, n, t, lead, d=0): return s.tr[n](t + LEAD[lead]) if n in s.tr else np.atleast_1d(d).astype(float)
    def pose(s, t):
        J = {}; p = s.g('p', t, 'pel'); py = s.g('pyaw', t, 'pel')[0] * D2R; lx, lz = s.g('lean', t, 'chest') * D2R; cy = s.g('cyaw', t, 'chest')[0] * D2R; ro = s.g('roll', t, 'chest', 0)[0] * D2R; up = s.g('air', t, 'pel', 0)[0]
        P = np.array([p[0], p[1] + up, p[2] if len(p) > 2 else 0.]); R = lambda a: np.array([-np.sin(a), 0, np.cos(a)]); F = lambda a: np.array([np.cos(a), 0, np.sin(a)])
        u = nz(np.array([np.tan(lx), 1, np.tan(lz)])); C = P + u * TOR; cr = nz(R(cy) * np.cos(ro) + u * np.sin(ro)); J.update(pel=P, che=C, u=u, cr=cr, cf=F(cy), pf=F(py))
        J['rs'] = C + cr * SH - u * 2; J['ls'] = C - cr * SH - u * 2; J['rh'] = P + R(py) * HP; J['lh'] = P - R(py) * HP
        for k, sg in (('r', 1), ('l', -1)):
            f = s.g(k + 'f', t, 'feet'); fp = np.array([f[0], f[1], f[2]]); a = fp + np.array([0, AK, 0]) + np.array([-np.sin(f[3] * D2R) * 5, (1 - np.cos(f[3] * D2R)) * 5 + max(0, np.sin(f[3] * D2R)) * 7, 0]); kn, e = ik(J[k + 'h'], a, UL, LL, F(py) * 1.2 + np.array([.7, 0, 0]) + R(py) * sg * .35); J[k + 'k'] = kn; J[k + 'a'] = e; J[k + 'toe'] = f[3]; J[k + 'f'] = e
        hd = s.g('head', t, 'head', (0, 0)); hu = nz(u * .55 + np.array([.12 - hd[1] / 60, .75, 0])); J['neck'] = C + u * 2; J['hd'] = C + u * 3 + hu * 15; J['hf'] = F(hd[0] * D2R); J['hu'] = hu
        a = s.g('arm', t, 'arm'); rd = nz(a[:3]) * (UA + FA) * min(1, a[3]); J['rw'] = J['rs'] + rd; J['re'], J['rw'] = ik(J['rs'], J['rw'], UA, FA, -F(cy) * .5 + cr * .7 + np.array([0, -.8, 0]))
        J['sd'] = nz(s.g('sw', t, 'sw')); two = float(s.g('two', t, 'arm', 0)[0]); o = s.g('off', t, 'off'); lw = J['ls'] + nz(o[:3]) * (UA + FA) * min(1, o[3]); lw = lw * (1 - two) + (J['rw'] - J['sd'] * s.w['two']) * two; J['le'], J['lw'] = ik(J['ls'], lw, UA, FA, -F(cy) * .4 - cr * .7 + np.array([0, -.8, 0]))
        J['tip'] = J['rw'] + J['sd'] * s.w['bl']; J['pom'] = J['rw'] - J['sd'] * s.w['gr']; J['up'] = up; J['wp'] = s.wp; J['two'] = two; return J
# 披风、腰带、头发：一节跟着一节，越往下越慢半拍；平时往身后斜着飘，身子一冲就往后甩、一停就往前荡
class Cloth:
    W = 5; H = 8; STEP = 6.6
    def __init__(s): s.D = None
    def step(s, J, dt, T, wind=1.):
        A = J['che'] - J['cf'] * 5 + J['u'] * 1.5; B = J['pel'] - J['cf'] * 5 + np.array([-3, 2, 3.]); cr = J['cr'].copy()
        if s.D is None: s.a = A.copy(); s.b = B.copy(); s.v = np.zeros(3); s.vb = np.zeros(3); s.D = np.tile(nz(np.array([-.72, -.68, 0])), (s.H, 1)); s.E = np.tile(nz(np.array([-.8, -.6, 0])), (6, 1)); s.V = np.tile(cr, (s.H, 1)); s.hair = np.zeros(2); s.hv = np.zeros(2); s.hp = J['hd'][[0, 1]].copy()
        k = min(1, dt / .025); s.v += ((A - s.a) / dt - s.v) * k; s.vb += ((B - s.b) / dt - s.vb) * k; s.a, s.b = A.copy(), B.copy()
        for D, v, n, bs in ((s.D, s.v, s.H, (-.72, -.68)), (s.E, s.vb, 6, (-.8, -.6))):
            for r in range(n):
                fl = np.sin(T * 12 - r * .95); w = np.array([bs[0] + .05 * r * 0, bs[1] + .13 * fl, .1 * np.cos(T * 9 - r * .8)]) - J['cf'] * np.array([.32, 0, .75]) - np.clip(v, -420, 420) / 330.; w[0] = min(w[0], -.28); D[r] = nz(D[r] + (nz(w) - D[r]) * min(1, dt / (.016 + .013 * r)))
        for r in range(s.H): s.V[r] += (cr - s.V[r]) * min(1, dt / (.012 + .012 * r))
        p = np.zeros((s.H, s.W, 3)); c = A.copy()
        for r in range(s.H):
            if r: c = c + s.D[r] * s.STEP
            for i, q in enumerate(np.linspace(-1, 1, s.W)): p[r, i] = c + s.V[r] * q * (SH * .95 + r * 1.1) - J['cf'] * 2.5 * (1 - q * q) + np.array([0, 1, 0]) * (1.6 * np.sin(T * 10 - r * .9 + i * 1.3) * r / s.H - 2.2 * abs(q) * r / s.H)
        p[..., 1] = np.maximum(p[..., 1], 4); g = [B]; [g.append(g[-1] + s.E[r] * 6.6) for r in range(1, 6)]
        x = J['hd'][[0, 1]]; v = (x - s.hp) / dt; s.hp = x.copy(); s.hv += ((-v * .012 - s.hair) * 420 - s.hv * 22) * dt; s.hair = np.clip(s.hair + s.hv * dt, -7, 7)
        J['cape'] = p; J['sash'] = np.array(g); J['hair'] = s.hair.copy()
def simulate(m, t0, t1, fps=240, pre=600):  # 跑一遍，返回每毫秒附近的姿势
    c = Cloth(); out = []; dt = 1 / fps; n = int((t1 - t0 + pre) / 1000 * fps)
    for i in range(n + 1): t = t0 - pre + i * 1000 * dt; J = m.pose(max(t, t0)); c.step(J, dt, i * dt); t >= t0 - 1e-6 and out.append((t, J))
    T = np.array([q[0] for q in out]); return lambda t: out[int(np.argmin(abs(T - t)))][1]
COL = dict(cape=(38, 74, 160), capei=(24, 48, 112), skin=(238, 190, 150), hair=(52, 46, 56), arm=(206, 210, 216), brace=(120, 78, 50), torso=(40, 56, 96), pant=(88, 78, 92), boot=(124, 84, 52), gold=(226, 178, 74), blade=(238, 244, 250), sash=(232, 216, 186), line=(24, 20, 30))
def draw(J, S=3.4, W=900, H=640, ox=430, oy=520, im=None, bg=None, sword=1):  # 画一格彩色小人
    q = 2; im = im or Image.new('RGBA', (W * q, H * q), bg or (0, 0, 0, 0)); d = ImageDraw.Draw(im); k = S * q; X = lambda p: tuple(np.array([ox * q, oy * q]) + pr(p) * k)
    items = []
    def cap(a, b, r1, r2, col, bias=0.): items.append((dep((a + b) / 2) + bias, 'c', a, b, r1, r2, col))
    def capsule(a, b, r1, r2, col, o=0):
        A, B = np.array(X(a)), np.array(X(b)); r1, r2 = r1 * k + o, r2 * k + o; n = B - A; n = n / (np.hypot(*n) + 1e-9); m = np.array([-n[1], n[0]]); d.polygon([tuple(A + m * r1), tuple(B + m * r2), tuple(B - m * r2), tuple(A - m * r1)], fill=col); d.ellipse([A[0] - r1, A[1] - r1, A[0] + r1, A[1] + r1], fill=col); d.ellipse([B[0] - r2, B[1] - r2, B[0] + r2, B[1] + r2], fill=col)
    C = COL; o = 1.1 * q * S / 3
    for s in 'rl':
        dk = 1 if s == 'r' else .86; f = lambda c: tuple(int(v * dk) for v in c); toe = J[s + 'toe'] * D2R; fa = J[s + 'a']; tv = np.array([np.cos(toe), -np.sin(toe), .12 if s == 'r' else -.05])
        cap(J[s + 'h'], J[s + 'k'], 6.6, 5.2, f(C['pant'])); cap(J[s + 'k'], fa, 5., 4., f(C['boot']), .5); cap(fa + tv * 1 - np.array([0, 1, 0]), fa + tv * 8 - np.array([0, 1.6, 0]), 3.4, 2.6, f(C['boot']), .7)
    cap(J['rs'], J['re'], 5.6, 4.6, C['arm'], 4 * J['cr'][2]); cap(J['re'], J['rw'], 4.5, 3.6, C['arm'], 5 * J['cr'][2] + 1); cap(J['rw'], J['rw'], 3.7, 3.7, C['skin'], 5 * J['cr'][2] + 2)
    cap(J['ls'], J['le'], 4.2, 3.6, C['skin'], -4 * J['cr'][2]); cap(J['le'], J['lw'], 3.8, 3.2, C['brace'], -5 * J['cr'][2] + 1); cap(J['lw'], J['lw'], 3.6, 3.6, C['skin'], -5 * J['cr'][2] + 2)
    items.append((dep((J['pel'] + J['che']) / 2), 't')); items.append((dep(J['hd']) + 6, 'h')); cz = J['cape'][1:, :].mean((0, 1)); items.append((dep((J['pel'] + J['che']) / 2) + (12 if J['cf'][2] < -.15 else -14), 'cape'))
    if sword: items.append((dep(J['rw'] + J['sd'] * 30) + 3, 's'))
    for it in sorted(items, key=lambda z: z[0]):
        if it[1] == 'c': capsule(*it[2:6], C['line'], o); capsule(*it[2:6], it[6])
        elif it[1] == 'cape':
            p = J['cape']; rows, cols = p.shape[:2]; ring = [X(p[r, 0]) for r in range(rows)] + [X(p[-1, i]) for i in range(cols)] + [X(p[r, -1]) for r in range(rows - 1, -1, -1)]
            for r in range(rows - 1):
                for i in range(cols - 1): a, b, c_, e = (X(p[r, i]), X(p[r, i + 1]), X(p[r + 1, i + 1]), X(p[r + 1, i])); back = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]); d.polygon([a, b, c_, e], fill=C['cape'] if back < 0 else C['capei'])
            d.line([X(p[-1, i]) for i in range(cols)], fill=C['gold'], width=int(1.6 * k)); d.line([X(p[r, 0]) for r in range(rows)], fill=C['line'], width=int(o * 1.4)); d.line([X(p[r, -1]) for r in range(rows)], fill=C['line'], width=int(o * 1.4))
        elif it[1] == 't':
            a, b, c_, e = J['ls'], J['rs'], J['pel'] + (J['rh'] - J['pel']) * 1.35, J['pel'] + (J['lh'] - J['pel']) * 1.35
            for oo, col in ((o, C['line']), (0, C['torso'])):
                capsule(J['pel'], J['che'] - J['u'] * 7, 7.5, 9.2, col, oo); capsule(a, b, 5, 5, col, oo)
                sk = J['pel'] - np.array([0, 9, 0]); w = 12 + abs(J['rk'][0] - J['lk'][0]) * .12; d.polygon([X(J['pel'] + np.array([-7.5, 2, 0])), X(J['pel'] + np.array([7.5, 2, 0])), X(sk + np.array([w, 0, 0])), X(sk + np.array([-w, 0, 0]))], fill=col)
            capsule(J['pel'] + np.array([-6.5, 3, 0]), J['pel'] + np.array([6.5, 3, 0]), 1.5, 1.5, C['brace']); v = J['cf']; fr = lambda h, s: J['pel'] + J['u'] * h + v * 8.5 + J['cr'] * s
            if v[2] > -.1: d.line([X(fr(4, 0)), X(fr(27, 0))], fill=C['gold'], width=int(1.3 * k))
            sa = J['sash']; [capsule(sa[i], sa[i + 1], 3 - i * .2, 3 - (i + 1) * .2, C['sash']) for i in range(5)]
        elif it[1] == 'h':
            h, f, hu = J['hd'], J['hf'], J['hu']; capsule(J['neck'], h - hu * 6, 3.4, 3.6, C['line'], o); capsule(J['neck'], h - hu * 6, 3.4, 3.6, C['skin']); rt = np.array([-f[2], 0, f[0]]); hr = np.array([J['hair'][0], J['hair'][1], 0])
            capsule(h - hu * 2.4, h, 7, 9, C['line'], o); capsule(h - hu * 2.4, h, 7, 9, C['skin'])
            for dx, dy, r in ((-5.8, 4.4, 7.2), (0, 7, 7.4), (4.2, 6.6, 5.6), (-8.2, 0, 5.2), (-7.4, -3.4, 4.2)): b = h + f * dx + hu * dy; e = b + hu * 5 - f * 3.5 + hr; capsule(b, e, r, r * .35, C['line'], o); 
            for dx, dy, r in ((-5.8, 4.4, 7.2), (0, 7, 7.4), (4.2, 6.6, 5.6), (-8.2, 0, 5.2), (-7.4, -3.4, 4.2)): b = h + f * dx + hu * dy; e = b + hu * 5 - f * 3.5 + hr; capsule(b, e, r, r * .35, C['hair'])
            capsule(h + f * 6.6 + hu * 7.4, h + f * 7.4 + hu * 2.6 + rt * 1.6, 1.9, .9, (70, 150, 230)); 
            for sg in (1, -1):
                e = h + f * 7.9 + rt * sg * 3.5 - hu * 1.2
                if dep(e) > dep(h) + 1.: capsule(e + hu * 1.4, e - hu * 1.4, 1.25, 1.25, (40, 60, 110))
            nn = h + f * 9.1 - hu * 3; capsule(nn, nn, 1.1, 1.1, (214, 150, 116))
        elif J.get('wp', 'kat') != 'kat': other(J, X, d, capsule, k, o)
        else:
            w, s = J['rw'], J['sd']; sid = nz(np.cross(s, np.array([0, SP, CP]))); sid = sid if sid[1] >= 0 else -sid; n = 14; bl = [w + s * (5 + BL * i / n) + sid * (-(5.2 * (i / n) ** 2) + 2) for i in range(n + 1)]; wd = [4.0 * (1 - .12 * i / n) if i < n - 1 else (2.4 if i == n - 1 else 0.2) for i in range(n + 1)]
            capsule(w - s * GR, w + s * 4, 2.3, 2.3, C['line'], o); capsule(w - s * GR, w + s * 4, 2.3, 2.3, C['brace'])
            for oo, col, u_ in ((o / k * 1.5, C['line'], 1), (0, C['blade'], 1), (0, (150, 164, 184), 0)): d.polygon([X(b + sid * (v * u_ + oo if u_ else -v * .2)) for b, v in zip(bl, wd)] + [X(b - sid * (v + oo)) for b, v in zip(bl[::-1], wd[::-1])], fill=col)
            capsule(w + s * 4.5 - sid * 6, w + s * 4.5 + sid * 6, 1.8, 1.8, C['line'], o); capsule(w + s * 4.5 - sid * 6, w + s * 4.5 + sid * 6, 1.8, 1.8, (150, 154, 164))
    return im
def other(J, X, d, capsule, k, o):  # 巨剑、钝器、光剑：宽面一直朝着我们，粗细不变
    C = COL; w, s, wp = J['rw'], J['sd'], J['wp']; W = WP[wp]; sid = nz(np.cross(s, np.array([0, SP, CP]))); sid = sid if sid[1] >= 0 else -sid; L = W['bl']; poly = lambda pts, col: d.polygon([X(w + s * a + sid * b) for a, b in pts], fill=col); e = o / k
    def both(pts, col, c=None):  # 先描深边再上色
        m = (min(a for a, _ in pts) + max(a for a, _ in pts)) / 2; poly([(a + (e * 1.5 if a > m else -e * 1.5), b + (e * 1.5 if b > 0 else -e * 1.5 if b < 0 else 0)) for a, b in pts], C['line']); poly(pts, col)
    grip = 13 if wp == 'grt' else 26 if wp == 'mac' else 5
    capsule(w - s * W['gr'], w + s * grip, 2.5, 2.5, C['line'], o); capsule(w - s * W['gr'], w + s * grip, 2.5, 2.5, C['brace']); capsule(w - s * W['gr'], w - s * (W['gr'] - 3), 4, 4, C['line'], o); capsule(w - s * W['gr'], w - s * (W['gr'] - 3), 4, 4, (150, 154, 164))
    if wp == 'grt':
        h = W['w']; both([(17, h), (L - 20, h), (L, 0), (L - 20, -h), (17, -h)], (206, 212, 222)); poly([(17, h * .42), (L - 20, h * .42), (L - 8, 0), (L - 20, -h * .42), (17, -h * .42)], (150, 158, 172)); both([(12, 17), (19, 15), (19, -15), (12, -17)], (122, 126, 138))
        for q, c in ((W['two'], C['skin']), (0, (196, 202, 214))): p = w - s * q; capsule(p - sid * 2, p + sid * 2, 5, 5, C['line'], o); capsule(p - sid * 2, p + sid * 2, 5, 5, c)  # 两只拳头一前一后都画在柄上面：前面银甲、后面光手
    elif wp == 'mac':
        h = W['w']; both([(28, 7), (33, 7), (33, -7), (28, -7)], (122, 126, 138)); both([(31, h - 3), (34, h), (L - 3, h), (L, h - 3), (L, 3 - h), (L - 3, -h), (34, -h), (31, 3 - h)], (168, 172, 184)); poly([(36, h - 5), (L - 5, h - 5), (L - 5, 5 - h), (36, 5 - h)], (136, 140, 152))
    else:
        h = W['w']; poly([(8, h + 2.2), (L - 6, h + 1.8), (L + 2, 0), (L - 6, -h - 1.8), (8, -h - 2.2)], (58, 140, 238)); poly([(8, h), (L - 7, h * .8), (L, 0), (L - 7, -h * .8), (8, -h)], (236, 250, 255))
        for g in (1, -1): both([(5, 2 * g), (12, 10 * g), (18, 11 * g), (11, 6 * g)], (150, 154, 164))
def shrink(im): return im.resize((im.width // 2, im.height // 2), Image.LANCZOS)

H0 = 118.
def size(J):  # 头顶多高（站直是 1）、两脚离多开（身高的几成）
    top = (J['hd'] + J['hu'] * 13.5)[1]; return top / H0, abs(J['ra'][0] - J['la'][0]) / H0
