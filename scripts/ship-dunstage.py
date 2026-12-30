"""雾海传说结算画面的「胜利舞台」（12-30）：五个地方各一套，门外的景、台子、门楣、旗，打赢和没打赢两个样子。
用法：python3 -W ignore scripts/ship-dunstage.py [f s w i z com …]（不写就全部，约 40 秒）
原图 art-inbox/2026-12-30-bg/，选中的是第几张写在 PICK；切到 public/sprites/dun/rs_<地方>_*.webp。换图要换文件名（线上同名的不会重传）
  台子是绿底抠出来的，右边按石柱的间距接长，平板才铺得满；没打赢的台子、旗是同一张换成冷的暗色。怎么摆写在 public/js/dun/stage.js
"""
import sys, os, subprocess, tempfile
import cv2, numpy as np
from scipy import ndimage as ND
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B = f'{R}/art-inbox/2026-12-30-bg/'; O = f'{R}/public/sprites/dun/rs_'
# 台子、打赢的门外、没打赢的门外、旗、门楣
PICK = {
    'z': ['乙3_台子/台_王城_1', '乙2_舞台/门外_王城_赢_2', '乙2_舞台/门外_王城_没赢_2', '乙4_旗盆/旗_王城_1', '乙5_门楣/门楣_王城_3'],
    'f': ['乙3_台子/台_森林_2', '乙2_舞台/门外_森林_赢_2', '乙2_舞台/门外_森林_没赢_1', '乙4_旗盆/旗_森林_2', '乙5_门楣/门楣_森林_4'],
    's': ['乙5_钟楼/台_钟楼_2', '乙5_钟楼/门外_钟楼_赢_1', '乙5_钟楼/门外_钟楼_没赢_1', '乙5_钟楼/旗_钟楼_1', '乙5_钟楼/门楣_钟楼_2'],
    'w': ['乙5_深海/台_深海_1', '乙5_深海/门外_深海_赢_2', '乙5_深海/门外_深海_没赢_2', '乙5_深海/旗_深海_1', '乙5_深海/门楣_深海_1'],
    'i': ['乙5_雪山/台_雪山_1', '乙5_雪山/门外_雪山_赢_1', '乙5_雪山/门外_雪山_没赢_4', '乙5_雪山/旗_雪山_1', '乙5_雪山/门楣_雪山_1'],
}
# 没打赢时整体往哪个颜色压；台子往右接长时一段墙多宽
COLD = {'z': (.52, .60, .98), 'f': (.50, .80, .92), 's': (.56, .66, .92), 'w': (.52, .72, .86), 'i': (.58, .68, .92)}
PER = {'z': 166.5, 'f': 166.5, 's': 168.5, 'w': 168, 'i': 168}
WIN = {'z': (1.7, (.93, .84, .88)), 'f': (1.7, (.93, .84, .88)), 's': (1.55, (.92, .88, .90)), 'w': (1.25, (.92, .94, .94)), 'i': (1.6, (.92, .86, .90))}  # 门外的景压暗多少：太亮会抢人
FSAT = {'s': .72, 'w': .86, 'i': .86}  # 旗子的鲜艳度收一点
LOSE = {'f': (.80, .80, .86)}
MIST = {'z': ((150, 140, 200), (214, 208, 250)), 'f': ((130, 190, 190), (206, 238, 232)), 's': ((150, 170, 210), (226, 236, 252)), 'w': ((90, 160, 180), (180, 232, 240)), 'i': ((150, 176, 214), (232, 242, 255))}
CLOUD = {'z': ((96, 84, 160), (236, 222, 250)), 'f': ((92, 150, 160), (240, 240, 214)), 's': ((140, 156, 206), (250, 248, 255)), 'w': ((40, 130, 160), (170, 230, 240)), 'i': ((140, 150, 200), (252, 240, 250))}

rd = lambda p: cv2.imdecode(np.fromfile(p, np.uint8), 1)[:, :, ::-1].astype(np.float32)
src = lambda n: f'{B}{n}.png'
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def out(n, im, q=82):
    im = np.clip(im, 0, 255).astype(np.uint8); im = im[..., [2, 1, 0] + ([3] if im.shape[2] == 4 else [])]
    with tempfile.NamedTemporaryFile(suffix='.png') as t:
        cv2.imwrite(t.name, im); subprocess.run(['cwebp', '-quiet', '-m', '6', '-q', str(q), '-alpha_q', '90', '-sharp_yuv', t.name, '-o', f'{O}{n}.webp'], check=True)
    print(n, im.shape[1], im.shape[0], os.path.getsize(f'{O}{n}.webp') // 1024, 'KB', flush=True)
def key(f, col, hard=False):  # 抠绿底 / 洋红底，边上的颜色换成里面的
    a = rd(f); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if col == 'g': d = g - np.maximum(r, b); bg = np.median(d[d > 150])
    else: d = np.minimum(r, b) - g; bg = np.median(d[d > 130])
    al = 1 - np.clip((d - bg * .12) / (bg * .70), 0, 1); al = np.where(al > .97, 1, al); al = np.where(al < .04, 0, al)
    if hard: al = np.where(ND.distance_transform_edt(~(d > bg * .8)) > 3.2, 1, al)  # 紫布和洋红底像，离底远的一律算实的
    lb, n = ND.label(al > .4); sz = ND.sum(al > .4, lb, range(1, n + 1)); al *= ND.binary_dilation(np.isin(lb, [i + 1 for i in range(n) if sz[i] > 400]), iterations=3)
    idx = ND.distance_transform_edt(~(al > .98), return_distances=False, return_indices=True); e = al < .98; a = np.where(e[..., None], a[idx[0], idx[1]], a); ed = ND.binary_dilation(e, iterations=3)
    if col == 'g': a[..., 1] = np.where(ed, np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2])), a[..., 1])
    else: ex = np.clip(np.minimum(a[..., 0], a[..., 2]) - a[..., 1], 0, None) * ed * .85; a[..., 0] -= ex; a[..., 2] -= ex
    return np.dstack([a, al * 255])
def bb(im, pad=2, t=20): y, x = np.nonzero(im[..., 3] > t); return [max(0, x.min() - pad), max(0, y.min() - pad), min(im.shape[1], x.max() + pad), min(im.shape[0], y.max() + pad)]
crop = lambda im, b: im[b[1]:b[3], b[0]:b[2]]
def fitw(im, w):
    k = w / im.shape[1]
    if k >= 1: return im
    al = im[..., 3:] / 255; q = cv2.resize(np.dstack([im[..., :3] * al, al]), None, fx=k, fy=k, interpolation=cv2.INTER_AREA); return np.dstack([q[..., :3] / np.maximum(q[..., 3:], 1e-3), q[..., 3] * 255])
def black(f, tint=None, lo=8, gam=1.0, w=None):  # 黑底的光、云、火变成透明
    a = rd(f); m = a.max(2); al = np.clip((m - lo) / (255 - lo), 0, 1) ** gam; c = a / np.maximum(m[..., None], 1) * 255
    if tint is not None: v = np.clip(m / 255, 0, 1)[..., None]; c = np.array(tint[0]) * (1 - v) + np.array(tint[1]) * v
    im = np.dstack([c, al * 255]); return fitw(im, w) if w else im
def dark(im, mul): im = im.copy(); g = im[..., :3].mean(2, keepdims=True); im[..., :3] = (im[..., :3] * .55 + g * .45) * np.array(mul); return im
def seam(im, n=90): w = im.shape[1] - n; o = im[:, :w].copy(); u = (np.arange(n) / n)[None, :, None]; o[:, :n] = im[:, :n] * u + im[:, w:] * (1 - u); return o  # 左右接起来
def shad(im, dx, dy, bl, a):  # 自己带一圈淡影子，贴在墙上才像挂着
    p = int(bl * 3); A = np.pad(im, ((p, p + dy), (p + abs(dx), p), (0, 0))); al = A[..., 3:] / 255; s = cv2.GaussianBlur(np.roll(A[..., 3], (dy, dx), (0, 1)), (0, 0), bl)[..., None] / 255 * a; o = al + s * (1 - al)
    r = np.dstack([A[..., :3] * al / np.maximum(o, 1e-3) + np.array([8, 6, 18]) * (s * (1 - al)) / np.maximum(o, 1e-3), o * 255]); return crop(r, bb(r, 1))

def stage(r):
    im = key(src(PICK[r][0]), 'g'); im = cv2.resize(im, (1491, 1055), interpolation=cv2.INTER_AREA) if im.shape[1] != 1491 else im; h, w = im.shape[:2]; p = w / 565; n = round(310 * p) + 4; per = PER[r]; ys = np.repeat(np.arange(h)[:, None].astype(np.float32), n, 1)
    ex = np.arange(w, w + n); sx = ex - np.ceil((ex - w + 1) / per) * per; e = cv2.remap(im.astype(np.float32), np.repeat(sx[None].astype(np.float32), h, 0), ys, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); A = np.concatenate([im, e], 1); C = A.copy(); k = 14; x = w
    while x < w + n - k:  # 每个接缝左右各揉 14 像素
        x0 = int(round(x)); t = np.linspace(0, 1, 2 * k)[None, :, None]; L = A[:, x0 - k:x0 + k]; a = np.arange(x0 - k, x0 + k) - per; q = cv2.remap(A.astype(np.float32), np.repeat(a[None].astype(np.float32), h, 0), ys[:, :2 * k], cv2.INTER_LINEAR)
        C[:, x0 - k:x0 + k] = q * t + np.where(np.arange(2 * k)[None, :, None] < k, L, q) * (1 - t); x += per
    out(f'{r}_st', C, 80); out(f'{r}_stx', dark(C, COLD[r]), 78)
def door(r):
    for s, n in (('dw', PICK[r][1]), ('dx', PICK[r][2])):
        a = rd(src(n)); a = a[:min(a.shape[0], round(a.shape[1] * 1.16))]; a = cv2.resize(a, (725, round(725 * a.shape[0] / a.shape[1])), interpolation=cv2.INTER_AREA)
        if s == 'dw': g, t = WIN[r]; a = 255 * (np.clip(a, 0, 255) / 255) ** g * np.array(t)
        elif r in LOSE: a = dark(np.dstack([a, a[..., 0]]), LOSE[r])[..., :3]
        out(f'{r}_{s}', a, 80)
def flag(r): im = key(src(PICK[r][3]), 'm', hard=True); k = FSAT.get(r, 1); im[..., :3] = im[..., :3] * k + im[..., :3].mean(2, keepdims=True) * (1 - k); im[..., :3] *= .5 + k / 2; im = shad(fitw(crop(im, bb(im)), 190), -9, 8, 5, .55); out(f'{r}_fl', im, 84); out(f'{r}_flx', dark(im, COLD[r]), 80)
def top(r):  # 门楣：柱子上面那道横梁。只要下沿往上 520 像素，左右揉一下接得上
    im = key(src(PICK[r][4]), 'g'); y = bb(im)[3]; a = im[..., 3]; y1 = int(np.nonzero((a > 200).mean(1) > .9)[0].max()) + 1; im = im[max(0, y1 - 620):min(y, y1 + 90)]; 
    # 颜色对到台子那张的上半面墙：两张不是一次画的，石头的深浅、颜色会差一点。只动石头，金线不动；花纹太跳的往平均收一收
    w = key(src(PICK[r][0]), 'g')[60:200, 1150:]; w = w[w[..., 3] > 200][:, :3]; g = im[..., 0] - im[..., 2]; st = (g < 12)[..., None] * 1.0; st = cv2.GaussianBlur(st, (0, 0), 1.5)[..., None]; m0 = im[..., :3][(g < 12) & (im[..., 3] > 200)]; Y = np.array([.3, .59, .11]); l0 = im[..., :3] @ Y; lm = m0 @ Y; f = min(1, (w @ Y).std() / lm.std() * 1.0); l1 = (l0 - lm.mean()) * f + (w @ Y).mean() * .92; tone = np.median(w, 0) / max(1, np.median(w @ Y)); q = np.clip(l1, 4, 255)[..., None] * tone; im[..., :3] = im[..., :3] * (1 - st) + q * st
    im = seam(fitw(im, 1100), 40); out(f'{r}_tp', im, 78); print('   下沿离图底', round((min(y, y1 + 90) - y1) * 1100 / 1536), '像素')
def air(r):
    im = black(src('特效/薄雾_1'), MIST[r], lo=3, gam=.75, w=1100); b = bb(im, 6); im = im[b[1]:b[3]]; im[..., 3] = np.clip(im[..., 3] * 1.6, 0, 255); out(f'{r}_mi', seam(im), 60)
    im = black(src('特效/云条_1'), CLOUD[r], lo=6, gam=.62, w=1000); b = bb(im, 4); im = im[b[1]:b[3]]; h = im.shape[0]; im[..., 3] *= (1 - ss(.62, 1, np.arange(h) / h))[:, None]; out(f'{r}_cl', seam(im), 66)
def com():
    out('beam', black(src('特效/光柱_1'), lo=4, w=1100), 60); f = black(src('特效/火_2'), w=1000, lo=6, gam=.8); out('fire', f, 70); g = f.copy(); g[..., :3] = f[..., [2, 1, 0]] * np.array([.55, 1.0, 1.0]); out('fireb', g, 70)  # 海底的火是蓝的
    out('dust', black(src('特效/扬灰_1'), lo=5, gam=.8, tint=((130, 120, 130), (236, 228, 220)), w=1100), 60); out('petal', fitw(key(src('特效/花叶_2'), 'm'), 640), 82); im = key(src('乙4_旗盆/火盆_1'), 'm'); out('braz', fitw(crop(im, bb(im)), 170), 84)
if __name__ == '__main__':
    for a in sys.argv[1:] or ['com', *PICK]:
        r, _, one = a.partition(':')
        if r == 'com': com(); continue
        for n, f in (('stage', stage), ('door', door), ('flag', flag), ('top', top), ('air', air)):
            if not one or one == n: f(r)
