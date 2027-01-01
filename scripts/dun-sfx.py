#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""新地下城的声音（12-27）：全部现算的原创声音，不用别人的录音。python3 scripts/dun-sfx.py [名字…] → public/audio/dun2/*.mp3（约 12 秒，要 lame）
12-27 晚重做：手机喇叭放不出 200 赫兹以下，打击的力气都放在 200～900（身子）和 2000～6000（脆的那一下），低音只当陪衬；打击类再压一道（PUNCH），听着更实
换了声音要换文件名（线上同名的不会重传），名单在 public/js/dun/snd.js"""
import os, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter, sosfilt
SR = 44100; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{ROOT}/public/audio/dun2'; os.makedirs(OUT, exist_ok=True); R = np.random.default_rng(60)
T = lambda d: np.arange(int(SR * d)) / SR
def band(x, lo, hi, n=2):
    if lo <= 0: return sosfilt(butter(n, hi, 'low', fs=SR, output='sos'), x)
    if hi >= SR / 2: return sosfilt(butter(n, lo, 'high', fs=SR, output='sos'), x)
    return sosfilt(butter(n, [lo, hi], 'band', fs=SR, output='sos'), x)
def nz(d): return R.standard_normal(int(SR * d))
def env(d, a=.004, k=6, p=1): t = T(d); return np.minimum(1, t / a) ** p * np.exp(-t / d * k)
def sweep(f0, f1, d, k=1.): t = T(d); f = f1 + (f0 - f1) * np.exp(-t / d * 5 * k); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def mixd(d, *l):
    o = np.zeros(int(SR * d))
    for x, at, v in l: i = int(at * SR); j = min(len(o), i + len(x)); o[i:j] += x[:j - i] * v
    return o
def wind(d, f0, f1, f2, peak=.45, q=.5):  # 挥刀的风：噪声的音色先升后降
    n = int(SR * d); x = R.standard_normal(n); out = np.zeros(n); B = 512; w = np.hanning(B * 2)
    for i in range(0, n - B * 2, B):
        u = i / n; f = f0 + (f1 - f0) * u / peak if u < peak else f1 + (f2 - f1) * (u - peak) / (1 - peak); out[i:i + B * 2] += band(x[i:i + B * 2], max(60, f * (1 - q)), min(20000, f * (1 + q)), 1) * w
    t = np.linspace(0, 1, n); return out * np.where(t < peak, (t / peak) ** 2, ((1 - t) / (1 - peak)) ** 1.8)
def ring(fs, d, k=6): t = T(d); return sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t / d * k * (1 + i * .35)) / (1 + i * .4) for i, f in enumerate(fs))
def thump(f0, f1, d, k=7): return sweep(f0, f1, d, 1.6) * env(d, .002, k)
def crunch(d, lo, hi, k=9): return band(nz(d), lo, hi) * env(d, .001, k)
def bell(ns, gap, d=.7, k=5): return mixd(gap * len(ns) + d, *[(ring([440 * 2 ** ((n - 69) / 12) * m for m in (1, 2, 3.01)], d, k), i * gap, .5) for i, n in enumerate(ns)])
def verb(x, d=.35, v=.22): y = nz(d) * np.exp(-T(d) / d * 5); z = np.convolve(x, band(y, 300, 6000) / 40)[:len(x) + int(SR * d * .7)]; z[:len(x)] = z[:len(x)] * v * 3 + x; return z
swing = lambda p: wind(.2, 700 * p, 3600 * p, 900 * p); big = lambda p: mixd(.34, (wind(.32, 300 * p, 2300 * p, 420 * p, .5, .7), 0, 1), (sweep(150 * p, 70, .3) * env(.3, .08, 5), 0, .35))
sat = lambda x, k=2.5: np.tanh(x * k) / np.tanh(k)  # 压饱和：低音长出泛音，小喇叭也听得见
def body(f0, f1, d, k=6, g=3): return sat(sweep(f0, f1, d, 1.7) * env(d, .0015, k), g)
click = lambda v=1: crunch(.018, 2500, 11000, 5) * v
hit = lambda p: mixd(.24, (click(), 0, 1), (crunch(.05, 1500 * p, 7000, 8), .002, .8), (body(760 * p, 210 * p, .12, 6), .003, 1.1), (body(300 * p, 90, .17, 6), .004, .7), (wind(.1, 5200, 2600, 1200, .1, .4), .012, .5))
heavy = lambda p: mixd(.6, (click(1.2), 0, 1), (crunch(.1, 900, 6500, 7), .002, 1), (body(620 * p, 150 * p, .24, 5, 4), .004, 1.3), (body(240 * p, 60, .36, 5, 3), .006, 1), (crunch(.34, 250, 1600, 6), .02, .7), (ring([1700 * p, 2900 * p, 4100], .24, 8), 0, .16), *[(crunch(.05, 700, 3800), .09 + i * .045, .34 - i * .06) for i in range(5)])
step = lambda p, lo, hi: mixd(.13, (crunch(.05, lo, hi, 7), 0, .8), (body(330 * p, 150 * p, .07, 7, 2), .002, .7), (crunch(.05, lo * 1.4, hi * 1.3, 8), .036, .3))
slice_ = lambda p: verb(mixd(.42, (wind(.2, 2600 * p, 9500 * min(p, 1.2), 2400 * p, .16, .35), 0, 1.2), (ring([2900 * p, 4350 * p, 6100 * p], .34, 7), .015, .26), (body(700 * p, 260 * p, .08, 7), .012, .6)), .3, .16)
def yip(k=1.):  # 小狐狸「呦」一声：音高先冲上去再落下来，带一点气声
    d = .2; t = T(d); f = (620 + 900 * np.sin(np.pi * np.minimum(1, t / .15)) ** .8) * k; ph = 2 * np.pi * np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * 31 * t))) / SR; v = np.sin(ph) + .42 * np.sin(2 * ph) + .2 * np.sin(3 * ph) + .08 * np.sin(4 * ph); return (v * .8 + band(nz(d), 2200, 7000) * .16) * np.minimum(1, t / .012) * np.clip((d - t) / .07, 0, 1) ** 1.4
S = {
 'yip1': lambda: verb(mixd(.42, (yip(1), 0, 1)), .5, .14), 'yip2': lambda: verb(mixd(.42, (yip(1.12)[:int(SR * .15)], 0, .8), (yip(1.05), .13, 1)), .5, .14),
 'swing1': lambda: swing(1), 'swing2x': lambda: swing(1.18), 'swing3': lambda: swing(.87), 'swing21': lambda: big(1), 'swing22': lambda: big(.86), 'hit1': lambda: hit(1), 'hit2': lambda: hit(1.16), 'hit3': lambda: hit(.88), 'heavy1': lambda: heavy(1), 'heavy2': lambda: heavy(.86),
 'crit1': lambda: verb(mixd(.6, (heavy(1.05), 0, 1), (ring([1320, 2640, 3970, 5300], .5, 5), .005, .42), (wind(.2, 2400, 7000, 3000, .2), 0, .5))), 'crit2': lambda: verb(mixd(.6, (heavy(.92), 0, 1), (ring([1180, 2370, 3560, 4900], .5, 5), .005, .42), (wind(.2, 2000, 6400, 2600, .2), 0, .5))),
 'cut1': lambda: mixd(.24, (wind(.16, 2000, 7600, 2600, .25, .4), 0, 1), (ring([3100, 4700], .2, 8), .02, .2)), 'cut2': lambda: mixd(.24, (wind(.16, 2400, 8800, 3000, .25, .4), 0, 1), (ring([3500, 5200], .2, 8), .02, .2)),
 'clang': lambda: verb(mixd(.6, (ring([920, 1490, 2310, 3170, 4430], .55, 6), 0, .7), (crunch(.05, 2000, 9000), 0, .8))), 'dash': lambda: wind(.26, 500, 2600, 400, .28, .8), 'jump': lambda: mixd(.2, (wind(.18, 400, 1500, 700, .4), 0, 1), (sweep(180, 330, .12) * env(.12, .01, 4), 0, .25)),
 'thud': lambda: mixd(.34, (body(320, 80, .24, 6), 0, 1.1), (crunch(.16, 100, 1200, 6), 0, .7)), 'quake': lambda: mixd(.7, (body(330, 60, .5, 5, 4), 0, 1.3), (crunch(.5, 90, 1500, 5), 0, 1), *[(crunch(.07, 700, 3200), .1 + i * .06, .3) for i in range(5)]), 'slam': lambda: verb(mixd(1.1, (body(300, 48, .8, 4, 4), 0, 1.5), (crunch(.8, 60, 1300, 4), 0, 1.1), *[(crunch(.1, 500, 3000), .14 + i * .07, .4) for i in range(8)]), .5),
 'step1': lambda: step(1, 500, 2600), 'step2': lambda: step(1.12, 600, 3000), 'step3': lambda: step(.92, 450, 2300), 'stone1': lambda: step(1.3, 1200, 5200), 'stone2': lambda: step(1.45, 1400, 6000), 'stone3': lambda: step(1.2, 1100, 4600),
 'landme': lambda: mixd(.26, (body(420, 130, .13, 6), 0, 1), (crunch(.12, 400, 3200, 7), 0, .8), (wind(.2, 900, 1700, 500, .2), .01, .3)), 'skid': lambda: mixd(.3, (wind(.28, 1700, 2600, 900, .2, .6), 0, 1), (crunch(.2, 600, 3000, 5), 0, .5)), 'sprint': lambda: wind(.32, 500, 2100, 600, .3, .7),
 'cutt1': lambda: slice_(.9), 'cutt2': lambda: slice_(1.04), 'cutt3': lambda: slice_(1.18), 'leap': lambda: mixd(.42, (wind(.4, 350, 2600, 900, .35, .7), 0, 1), (body(360, 160, .12, 6), 0, .8)),
 'crash': lambda: verb(mixd(1.1, (click(1.4), 0, 1), (heavy(.78), 0, 1.2), (body(420, 70, .5, 4, 4), .005, 1.3), (crunch(.7, 160, 2200, 4), .01, 1), *[(crunch(.08, 500, 4200), .1 + i * .06, .5 - i * .05) for i in range(8)]), .4), 'pillar1': lambda: mixd(.5, (body(300, 720, .16, 4), 0, .8), (wind(.36, 700, 5200, 1500, .25, .8), 0, 1), (crunch(.3, 400, 3000, 5), .02, .8)), 'pillar2': lambda: mixd(.5, (body(340, 840, .16, 4), 0, .8), (wind(.36, 800, 6000, 1700, .25, .8), 0, 1), (crunch(.3, 450, 3300, 5), .02, .8)),
 'sheath': lambda: verb(mixd(1.5, (wind(.24, 3000, 7000, 8000, .8, .3), 0, .5), (click(1.5), .24, 1), (ring([2093, 3136, 4186, 6272], 1.2, 5), .24, 1), (body(900, 420, .06, 7), .24, .8)), .7, .3),
 's1': lambda: verb(mixd(.6, (wind(.5, 400, 5200, 1400, .3, .7), 0, 1), (sweep(220, 900, .35) * env(.35, .03, 4), 0, .25), (thump(150, 50, .3), .08, .8))), 's2': lambda: verb(mixd(.55, (wind(.42, 600, 6200, 700, .22, .8), 0, 1.1), (sweep(1400, 300, .3) * env(.3, .01, 5), .02, .16))), 's3': lambda: mixd(.4, (wind(.36, 600, 4200, 1200, .3, .7), 0, 1)), 's5': lambda: mixd(.34, (wind(.3, 900, 5200, 2400, .7, .5), 0, 1), (bell([91, 96], .06, .25), .05, .2)), 's6': lambda: mixd(.34, (wind(.32, 260, 1500, 2400, .85, .7), 0, 1), (sweep(120, 420, .3, -.4) * env(.3, .1, 2), 0, .5)), 's7': lambda: mixd(.4, (wind(.38, 200, 1800, 3200, .9, .8), 0, 1), (sweep(90, 380, .36, -.4) * env(.36, .14, 2), 0, .7)),
 'ice': lambda: verb(mixd(.8, (click(1.3), 0, 1), (body(700, 180, .2, 6), 0, 1), (ring([2217, 3322, 4435, 5920], .6, 6), .01, .4), *[(crunch(.04, 3000, 11000), .03 + i * .05, .6 - i * .06) for i in range(7)]), .5, .25), 'icicle': lambda: mixd(.32, (click(.8), 0, 1), (crunch(.12, 2200, 9500, 6), 0, .9), (ring([2637, 3951, 5274], .28, 7), .004, .4), (body(420, 900, .1, 5), 0, .5)), 'freeze': lambda: verb(mixd(.6, (bell([88, 93, 96, 100], .035, .4, 6), 0, .7), (wind(.4, 5000, 8000, 3000, .3, .3), 0, .5)), .4), 'icebreak': lambda: verb(mixd(.7, (click(1.5), 0, 1), (body(640, 200, .16, 6), 0, .9), *[(ring([2300 + i * 390, 3700 + i * 510], .2, 8), .004 + i * .032, .4 - i * .03) for i in range(9)], *[(crunch(.05, 2500, 11000), i * .03, .7 - i * .07) for i in range(8)]), .4, .22),
 'evil': lambda: verb(mixd(1.1, (wind(.8, 900, 4600, 500, .15, .8), 0, 1), (body(520, 120, .4, 4, 4), 0, 1.1), (sat(sweep(210, 90, 1.0) * env(1.0, .01, 3), 4), 0, .5), (ring([1480, 2217], .7, 5), .02, .2)), .5, .25), 'rage': lambda: verb(mixd(1.3, (click(1.4), 0, 1), (heavy(.8), 0, 1.2), (roar()[:int(SR * 1.2)], 0, .9), (wind(.9, 400, 3800, 700, .2, .8), 0, .9)), .5, .25),
 'charge': lambda: mixd(.9, (sweep(140, 620, .85, -.35) * T(.85) / .85 * .5, 0, .5), (wind(.88, 300, 5200, 6000, .93, .6), 0, .8), (bell([76, 81, 88], .16, .4), .2, .2)), 'cutin': lambda: verb(mixd(.7, (wind(.3, 800, 7000, 1800, .3, .7), 0, 1), (ring([660, 1320, 1980, 2970], .6, 4), .1, .5), (thump(130, 45, .4), .1, .9)), .45),
 'ult': lambda: verb(mixd(.9, (wind(.7, 1200, 9000, 700, .12, .8), 0, 1.3), (body(500, 90, .5, 4, 3), .02, 1.2), (ring([1760, 2640, 3520, 5280], .8, 5), .03, .4)), .5), 'ultboom': lambda: verb(mixd(2, (click(1.6), 0, 1), (body(640, 60, 1.0, 3.6, 5), 0, 1.5), (body(210, 40, 1.4, 3.2, 4), .01, 1.3), (crunch(1.4, 180, 4200, 4), 0, 1.3), *[(crunch(.1, 600, 5000), .16 + i * .07, .6 - i * .05) for i in range(9)], (wind(1.2, 5000, 1800, 300, .06, .8), 0, .7), (bell([88, 93, 100, 105], .07, .8, 5), .1, .22)), .6),
 'warn': lambda: mixd(.24, (ring([1480, 2220], .2, 6), 0, .6), (ring([1860, 2790], .16, 6), .06, .5)), 'magic': lambda: mixd(.4, (sweep(500, 1300, .3, -.5) * env(.35, .02, 4)[:int(SR * .3)], 0, .5), (wind(.36, 900, 4200, 1600, .4, .5), 0, .6), (ring([1244, 1865], .3, 6), .05, .2)),
 'root': lambda: mixd(.4, (thump(150, 50, .3), 0, .9), *[(crunch(.05, 500, 2600), i * .028, .7) for i in range(7)]), 'break': lambda: verb(mixd(.7, (ring([780, 1240, 1990, 2860, 3920], .6, 5), 0, .7), (heavy(1.1), 0, .9), (wind(.3, 6000, 3000, 900, .1), .02, .5)), .4), 'perfect': lambda: verb(mixd(.8, (bell([81, 88, 93], .055, .55), 0, .8), (wind(.4, 3000, 900, 500, .15), 0, .5)), .45),
 'smash': lambda: mixd(.4, (thump(210, 80, .16), 0, .8), *[(crunch(.06, 500 + i * 180, 4000), .01 + i * .034, .8 - i * .08) for i in range(7)]), 'drop': lambda: bell([79, 84], .08, .4), 'epic': lambda: verb(mixd(1.4, (bell([72, 76, 79, 84, 88], .085, .8, 4), 0, .9), (wind(.6, 1500, 7000, 5000, .6), 0, .35)), .5), 'ready': lambda: verb(bell([76, 83, 88], .07, .6), .35),
 'roar': lambda: roar(), 'me1': lambda: mixd(.24, (body(420, 110, .18, 6), 0, 1), (crunch(.08, 500, 3000), 0, .8)), 'me2': lambda: mixd(.24, (body(380, 100, .18, 6), 0, 1), (crunch(.08, 420, 2600), 0, .8)), 'down1': lambda: fall(1), 'down2': lambda: fall(.85), 'bossdown': lambda: verb(mixd(2.2, (roar() * .8, 0, .8), (thump(80, 22, 1.4, 3), .5, 1.6), *[(crunch(.16, 200, 2400), .4 + i * .13, .7) for i in range(9)], (bell([72, 79, 84, 91], .1, .9), 1.1, .3)), .6),
 # 枪手、术士（12-27）：枪声 = 一声脆的 + 一团气 + 一点尾巴
 'gun1': lambda: shot(1), 'gun2': lambda: shot(1.12), 'gun3': lambda: shot(.92), 'gunb1': lambda: verb(mixd(.7, (shot(.62), 0, 1.3), (body(380, 70, .4, 5, 4), .003, 1.1), (crunch(.4, 200, 2400, 5), .01, .8)), .4), 'gunb2': lambda: verb(mixd(.7, (shot(.55), 0, 1.3), (body(340, 62, .4, 5, 4), .003, 1.1), (crunch(.42, 180, 2100, 5), .01, .8)), .4),
 'boomg': lambda: verb(mixd(1, (click(1.4), 0, 1), (body(480, 60, .6, 4, 5), 0, 1.4), (crunch(.8, 140, 3000, 4.5), .004, 1.2), *[(crunch(.07, 600, 4200), .12 + i * .06, .4 - i * .05) for i in range(6)]), .45), 'spin': lambda: mixd(.5, *[(click(.8), i * .035, .5) for i in range(10)], (sweep(180, 720, .45, -.3) * env(.45, .1, 2), 0, .3), (wind(.45, 400, 2400, 2600, .8), 0, .5)),
 'laser': lambda: verb(mixd(.8, (sat(sweep(2600, 320, .6, .7) * env(.6, .003, 3), 3), 0, .6), (sat(sweep(1310, 170, .6, .7) * env(.6, .003, 3), 3), 0, .5), (wind(.6, 5200, 7600, 1200, .1, .6), 0, .9), (click(1.2), 0, 1)), .4), 'beam': lambda: verb(mixd(.9, (sat(sweep(420, 150, .8, .5) * env(.8, .01, 2.6), 4), 0, .7), (wind(.8, 2600, 6800, 900, .12, .8), 0, 1), (body(420, 80, .4, 5, 4), 0, 1)), .45),
 'mag1': lambda: spell(1), 'mag2': lambda: spell(1.16), 'mag3': lambda: spell(.88), 'magb': lambda: verb(mixd(.7, (spell(.72), 0, 1.2), (body(420, 110, .3, 5, 3), .02, 1), (crunch(.2, 500, 4200, 6), .02, .6)), .45), 'fire': lambda: verb(mixd(.7, (wind(.6, 500, 3200, 420, .18, .8), 0, 1.4), (body(460, 90, .3, 5, 4), 0, 1), *[(crunch(.03, 900, 5200), .1 + i * .05, .5 - i * .05) for i in range(8)]), .35),
 'zap1': lambda: zap(1), 'zap2': lambda: zap(1.2), 'wind': lambda: mixd(1.2, (wind(1.15, 260, 2400, 500, .4, .8), 0, 1), (wind(.9, 700, 4200, 900, .5, .5), .15, .5)), 'holy': lambda: verb(mixd(.9, (bell([84, 91, 96], .03, .7), 0, .6), (wind(.5, 7000, 2600, 900, .15, .6), 0, .8), (body(520, 120, .3, 5, 3), .03, .9)), .55, .3),
 # 格斗家（12-27）：拳头 = 皮套子拍上去的「啪」+ 胸口的「砰」；腿 = 先来一道风再砸实
 **{f'pun{i + 1}': (lambda p: lambda: punch(p))(p) for i, p in enumerate((1, 1.13, .9))}, **{f'punb{i + 1}': (lambda p: lambda: punchb(p))(p) for i, p in enumerate((1, .88))}, **{f'kik{i + 1}': (lambda p: lambda: mixd(.34, (wind(.14, 900, 4200 * p, 1200, .55, .6), 0, .7), (punch(.86 * p), .035, 1.1)))(p) for i, p in enumerate((1, 1.12))},
 # 12-31 巨剑（主人：「巨剑应该是势大力沉的效果」）：gsw 又宽又低的一阵风，越挥越快；gsmash 砸进地里：闷的一声、石头裂开、碎石滚落
 'gsw1': lambda: mixd(.62, (wind(.6, 130, 760, 170, .62, .7), 0, 1.5), (wind(.5, 320, 1500, 300, .66, .35), .06, .35), (sweep(90, 190, .5, -.6) * env(.5, .16, 3), .02, .35)), 'gsw2': lambda: mixd(.6, (wind(.58, 110, 640, 150, .64, .7), 0, 1.6), (wind(.46, 280, 1250, 260, .68, .35), .07, .35), (sweep(80, 165, .48, -.6) * env(.48, .16, 3), .03, .4)),
 'gsmash': lambda: verb(mixd(1.15, (body(300, 58, .62, 3.6, 6), 0, 1.7), (body(520, 130, .16, 6, 4), 0, .8), (crunch(.5, 110, 1300, 4), .004, 1.2), (crunch(.09, 700, 3400, 5), .001, .6), *[(crunch(.1, 260 + i * 60, 1900), .13 + i * .07, .55 - i * .055) for i in range(8)]), .5, .2),
 'kikb': lambda: verb(mixd(.6, (wind(.18, 700, 3600, 900, .5, .7), 0, .7), (punchb(.8), .04, 1.2)), .3, .16), 'gndb': lambda: verb(mixd(1, (click(1.4), 0, 1), (body(460, 62, .5, 4, 5), 0, 1.5), (body(900, 200, .1, 7), 0, .8), (crunch(.6, 150, 2400, 4.5), .004, 1.1), *[(crunch(.08, 600, 4200), .1 + i * .055, .5 - i * .05) for i in range(8)]), .4),
 'tiger': lambda: verb(mixd(1, (growl(), 0, 1.1), (wind(.5, 500, 4200, 700, .2, .8), 0, .9), (body(420, 90, .35, 5, 4), .01, 1), (click(1.2), .01, .8)), .5, .25), 'palm': lambda: verb(mixd(.7, (click(1.2), 0, 1), (body(560, 120, .3, 5, 4), 0, 1.2), (wind(.45, 5200, 2400, 500, .08, .8), 0, .9), (ring([740, 1110, 1480], .5, 5), .01, .25)), .45, .26),
 'grab': lambda: mixd(.3, (crunch(.05, 700, 5200, 6), 0, .9), (crunch(.07, 500, 3600, 6), .05, .8), (body(420, 170, .1, 6), .01, .9)), 'whoosh1': lambda: wind(.16, 800, 3600, 900, .45, .6), 'whoosh2': lambda: wind(.18, 650, 3000, 800, .45, .6),
 # 丧钟修女的大钟（12-31）：「当——」，一口老铁钟，几个不太齐的音慢慢散
 'toll': lambda: verb(mixd(1.7, (click(1.1), 0, .8), (ring([311, 622, 742, 934, 1245, 1871, 2650], 1.6, 4.2), .001, 1), (ring([313.5, 626, 1251], 1.6, 3.4), .002, .5), (body(520, 230, .16, 6, 3), 0, .7)), .6, .24),
 # 铁匠铺、工坊的炉子（12-30）：风箱一口气、夹出来带一串火星、搁上砧「当」一小声、没成时「嗤」一口白汽、退回来的石头落地
 'fgblow': lambda: mixd(.42, (band(wind(.38, 240, 900, 380, .42, .75), 160, 1700), 0, 1), (wind(.3, 1200, 2200, 1500, .4, .4), .03, .07), (crunch(.03, 500, 1700, 6), .01, .18), (crunch(.03, 400, 1500, 6), .3, .12)),
 'fgout': lambda: mixd(.34, (wind(.26, 420, 2300, 700, .35, .7), 0, 1), *[(crunch(.012, 2600, 9000, 6), .05 + i * .032, .34 - i * .035) for i in range(7)]),
 'fgset': lambda: verb(mixd(.36, (click(.6), 0, 1), (body(520, 190, .09, 7, 2), 0, .8), (ring([1180, 1930, 2790, 4120], .28, 8), .002, .34)), .22, .12),
 'fgfizz': lambda: (lambda d: mixd(d + .1, (band(nz(d), 2300, 9500) * np.minimum(1, T(d) / .02) * np.exp(-T(d) * 4.2) * (1 + .25 * np.sin(2 * np.pi * 9 * T(d))), 0, 1), (band(nz(d), 700, 2400) * np.minimum(1, T(d) / .05) * np.exp(-T(d) * 6), .01, .55), (body(300, 110, .16, 6), 0, .35)))(1.0),
 **{f'fgpeb{i + 1}': (lambda q: lambda: mixd(.24, (click(.5), 0, 1), (body(1250 * q, 640 * q, .045, 7, 2), 0, .9), (ring([2350 * q, 3720 * q], .07, 8), .001, .3), (click(.25), .085, 1), (body(1350 * q, 760 * q, .03, 7, 2), .085, .34), (click(.12), .14, 1)))(q) for i, q in enumerate((1, 1.18))},
}
def punch(p): return mixd(.24, (click(1.2), 0, 1), (crunch(.028, 1100 * p, 6200, 6), .001, 1.3), (body(560 * p, 150 * p, .11, 5, 4), .002, 1.4), (body(250 * p, 82, .17, 5, 4), .003, 1), (crunch(.09, 350, 1700, 7), .004, .5))
def punchb(p): return verb(mixd(.6, (punch(p * .86), 0, 1.3), (body(440 * p, 78, .34, 4.5, 5), .004, 1.4), (crunch(.24, 260, 2200, 6), .01, .8), *[(crunch(.05, 800, 4000), .08 + i * .05, .3 - i * .06) for i in range(4)]), .28, .16)
def growl(): d = .8; t = T(d); f = 120 + 90 * np.sin(np.pi * np.minimum(1, t / .35)) - 60 * t / d + 9 * np.sin(2 * np.pi * 34 * t); ph = np.cumsum(f) / SR; x = 2 * (ph % 1) - 1; x = band(x, 180, 900) * 1.2 + band(x, 900, 2600) * .8 + band(nz(d), 400, 3000)[:len(t)] * .5 * (.5 + .5 * np.sin(2 * np.pi * 34 * t)); return np.tanh(x * 1.8) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .4) ** 1.3
def shot(p): return mixd(.34, (click(1.5), 0, 1), (crunch(.06, 1300 * p, 9000, 8), .001, 1.1), (body(820 * p, 170 * p, .12, 6, 4), .001, 1.2), (crunch(.22, 300 * p, 2600, 7), .01, .5), (wind(.18, 5200, 2200, 900, .08), .02, .3))
def spell(p): return verb(mixd(.4, (ring([1046 * p, 1568 * p, 2349 * p], .34, 6), 0, .35), (sweep(420 * p, 1500 * p, .16, -.5) * env(.16, .01, 4), 0, .5), (wind(.3, 1100 * p, 5200, 1500, .25, .6), 0, 1), (body(640 * p, 240 * p, .1, 7), .02, .7)), .35, .2)
def zap(p):
    d = .4; g = np.repeat(R.random(int(d * 90) + 1) > .35, int(SR / 90) + 1)[:int(SR * d)]; return verb(mixd(.45, (click(1.5), 0, 1), (band(nz(d), 1800 * p, 9500) * env(d, .001, 5) * (g * .85 + .15), 0, 1.1), (sat(sweep(1500 * p, 160, .3) * env(.3, .001, 5) * g[:int(SR * .3)], 4), 0, .6)), .35, .2)
def roar():  # 大木头开裂一样的吼：低音锯齿抖着往下滑 + 沙沙的气声
    d = 1.5; t = T(d); f = 74 + 26 * np.sin(np.pi * np.minimum(1, t / .5)) - 30 * t / d + 5 * np.sin(2 * np.pi * 23 * t); ph = np.cumsum(f) / SR; x = 2 * (ph % 1) - 1 + .7 * (2 * ((ph * 1.498) % 1) - 1); x = band(x, 60, 1500) + .5 * band(x, 480, 900) + band(R.standard_normal(len(t)), 250, 2200) * .45 * (.6 + .4 * np.sin(2 * np.pi * 31 * t)); return verb(np.tanh(x * 1.4) * np.minimum(1, t / .09) * np.minimum(1, (d - t) / .6) ** 1.4, .6, .2)
def fall(p): return mixd(.36, (sweep(330 * p, 110 * p, .3) * env(.3, .01, 4), 0, .5), (crunch(.2, 200, 1500, 6), .02, .6), (thump(130, 46, .22), .06, .8))
PUNCH = {'pun1', 'pun2', 'pun3', 'punb1', 'punb2', 'kik1', 'kik2', 'kikb', 'gndb', 'tiger', 'palm', 'grab', 'gun1', 'gun2', 'gun3', 'gunb1', 'gunb2', 'boomg', 'fire', 'zap1', 'zap2', 'hit1', 'hit2', 'hit3', 'heavy1', 'heavy2', 'crit1', 'crit2', 'crash', 'pillar1', 'pillar2', 'ultboom', 'quake', 'slam', 'thud', 'landme', 'ice', 'icicle', 'icebreak', 'evil', 'rage', 'cutt1', 'cutt2', 'cutt3', 'me1', 'me2', 'step1', 'step2', 'step3', 'stone1', 'stone2', 'stone3', 'break'}
NAME = {'swing2x': 'swing2', 'swing21': 'swing2_1', 'swing22': 'swing2_2'}
def crisp(x):  # 去掉小喇叭放不出的超低音，提一点脆的，再压实
    x = band(x, 95, SR); x = x + 2.2 * band(x, 1800, 8000); return np.tanh(x / (np.abs(x).max() + 1e-9) * 2.8)
def one(n):
    x = S[n](); x = crisp(x) if n in PUNCH else x; x = x / (np.abs(x).max() + 1e-9) * .89; x[-400:] *= np.linspace(1, 0, 400)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        w = wave.open(f.name, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close(); subprocess.run(['lame', '--quiet', '-b', '96', f.name, f'{OUT}/{NAME.get(n, n)}.mp3'], check=True)
from concurrent.futures import ThreadPoolExecutor
list(ThreadPoolExecutor(6).map(one, sys.argv[1:] or S)); print(len(os.listdir(OUT)), '个', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024, 'KB')
