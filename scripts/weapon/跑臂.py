# 手爪跑：画出来的六格上身一样、只有腿在动，跑着像上身定住（01-01）。把近臂、远臂、肩甲拆开跟着步子摆，一左一右两步做成 12 格 r0～r11；手爪站.py 最后会叫 go(P, 图夹)
import math; from PIL import Image, ImageDraw
OF = [(0, 0), (31, -4), (15, 1), (5, 2), (43, 3), (29, 4)]  # 每格上身比第 0 格挪了多少
ARM = [(141, 126), (150, 121), (158, 117), (166, 118), (176, 124), (184, 131), (188, 131), (184, 139), (180, 147), (175, 153), (171, 157), (190, 162), (210, 166), (210, 188), (185, 189), (158, 189), (143, 184), (128, 179), (122, 171), (126, 154), (134, 138)]
PLATE = [(141, 122), (147, 128), (152, 122), (160, 118), (170, 120), (180, 127), (186, 133), (193, 131), (197, 125), (201, 118), (214, 118), (214, 95), (197, 78), (170, 77), (148, 98), (142, 112)]
NAVY, INK, SKIN, SK2 = (54, 53, 80), (26, 20, 26), (203, 146, 108), (176, 118, 86)
PV, FV = (171, 121), (231, 114)  # 近肩、远肩在哪
ERASE = ARM[:11] + [(190, 160), (217, 163), (217, 192), (185, 192), (158, 191)] + ARM[16:]  # 擦掉旧胳膊时放宽一点，不留边角
Z = 4
def layer(sz, f, blur=0):  # 放大四倍画再缩，边才软
    im = Image.new('RGBA', (sz[0] * Z, sz[1] * Z)); f(ImageDraw.Draw(im)); return im.resize(sz, Image.LANCZOS)
def mask(sz, poly): im = Image.new('L', (sz[0] * Z, sz[1] * Z)); ImageDraw.Draw(im).polygon([(x * Z, y * Z) for x, y in poly], fill=255); return im.resize(sz, Image.LANCZOS)
def cut(im, m, out=False):
    from PIL import ImageChops as C; a = im.getchannel('A'); r = im.copy(); r.putalpha(C.multiply(a, C.invert(m) if out else m)); return r
def spin(p, c, deg): t = math.radians(-deg); x, y = p[0] - c[0], p[1] - c[1]; return (c[0] + x * math.cos(t) - y * math.sin(t), c[1] + x * math.sin(t) + y * math.cos(t))
def tube(d, pts, w, col): 
    for ww, cc in ((w + 5, INK), (w, col)):
        d.line([(x * Z, y * Z) for x, y in pts], fill=cc, width=ww * Z, joint='curve')
        for x, y in pts: d.ellipse(((x - ww / 2) * Z, (y - ww / 2) * Z, (x + ww / 2) * Z, (y + ww / 2) * Z), fill=cc)
def go(P, D):
    src = [Image.open(f'{D}claw2_r{i}.webp').convert('RGBA') for i in range(6)]; base = [dict(P[f'r{i}']) for i in range(6)]
    pad = 26  # 四边留一点，手臂摆出去才不切边
    big = []
    for im in src: b = Image.new('RGBA', (im.width + pad * 2, im.height + pad * 2)); b.paste(im, (pad, pad)); big.append(b)
    q = lambda L, i, dx=0, dy=0: [(x + OF[i][0] + pad + dx, y + OF[i][1] + pad + dy) for x, y in L]
    arm0 = cut(big[0], mask(big[0].size, q(ARM, 0)))
    for k in range(12):
        i = k % 6; b = big[i]; sz = b.size; p = base[i]; ph = -math.cos(math.pi * k / 6); th = ph * (21 if ph > 0 else 24); sx, sy = round(4 * ph), round(-1.5 * abs(ph))
        (ox, oy) = q([(0, 0)], i)[0]; pv = (PV[0] + ox + sx, PV[1] + oy + sy); fb = max(0, ph); fv = (FV[0] + ox, FV[1] + oy)
        # 远臂：小臂那一截单独在右边，绕远肩反着转；上臂、胳膊肘补画在身子后面
        fm = mask(sz, q([(241, 134), (300, 100), (330, 150), (300, 200), (241, 200)], i)); far = cut(b, fm); ft = -ph * (30 if ph > 0 else 15); mv = (round(-56 * fb - 5 * min(0, ph)), round(12 * fb))  # 近手摆到前面时，远手往后收、朝下，两只爪子分开
        el = spin((246 + ox, 171 + oy), fv, ft); mid = spin((266 + ox, 163 + oy), fv, ft)
        out = layer(sz, lambda d: tube(d, [(fv[0] + 2, fv[1] + 8), el, mid], 21, SK2)); far = far.rotate(ft, Image.BICUBIC, center=fv); t = Image.new('RGBA', sz); t.paste(out, mv); f1 = Image.new('RGBA', sz); f1.paste(far, mv); out = t; out.alpha_composite(f1)
        body = cut(cut(b, fm, True), mask(sz, q(ERASE, i)), True)
        # 胳膊挪开以后露出来的后背和肚子
        back = q([(150, 116), (146, 135), (141, 160), (138, 189), (205, 192), (209, 170), (213, 158), (190, 120)], i)
        fill = layer(sz, lambda d: (d.polygon([(x * Z, y * Z) for x, y in back], fill=NAVY), d.line([(x * Z, y * Z) for x, y in back[:4]], fill=INK, width=3 * Z), d.line([(x * Z, y * Z) for x, y in back[4:7]], fill=INK, width=3 * Z)))
        out.alpha_composite(fill); out.alpha_composite(body)
        a = Image.new('RGBA', sz); a.paste(arm0, (OF[i][0] + sx, OF[i][1] + sy)); a = a.rotate(th, Image.BICUBIC, center=pv)
        top = layer(sz, lambda d: d.ellipse(((pv[0] - 17) * Z, (pv[1] - 6) * Z, (pv[0] + 11) * Z, (pv[1] + 16) * Z), fill=SKIN)); out.alpha_composite(top); out.alpha_composite(a)
        pl = cut(b, mask(sz, q(PLATE, i))); s = Image.new('RGBA', sz); s.paste(pl.rotate(th * .25, Image.BICUBIC, center=(pv[0] - sx, pv[1] - sy)), (sx, sy)); out.alpha_composite(s)
        n0 = (232 + ox - .1, 172.5 + oy); n = spin((n0[0] + sx, n0[1] + sy), pv, th); f = spin((p['f'][0] + pad, p['f'][1] + pad), fv, ft); f = (f[0] + mv[0], f[1] + mv[1])
        out.save(f'{D}claw2_r{k}.webp', quality=90, method=3)
        P[f'r{k}'] = {**p, 'w': sz[0], 'h': p['h'] + pad, '脚': p['脚'] + pad, 'n': [round(n[0], 1), round(n[1], 1), round(p['n'][2] - th)], 'f': [round(f[0], 1), round(f[1], 1), round(p["f"][2] - ft + 26 * fb)]}
