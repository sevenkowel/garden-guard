#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""切水果的声音（12-26，用户要一刀两个、三个、碰炸弹都不一样）：全部现算的原创声音，不用别人的录音。
  python3 scripts/slice-sfx.py            → public/audio/play/sl_*.mp3（约 5 秒，要 lame）
  python3 scripts/slice-sfx.py --look 图   顺便画一张波形 + 频谱图，看每个长什么样"""
import os, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter, sosfilt
SR = 44100; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{ROOT}/public/audio/play'
R = np.random.default_rng(26)
T = lambda d: np.arange(int(SR * d)) / SR
def band(x, lo, hi, n=2):
    if lo <= 0: return sosfilt(butter(n, hi, 'low', fs=SR, output='sos'), x)
    if hi >= SR / 2: return sosfilt(butter(n, lo, 'high', fs=SR, output='sos'), x)
    return sosfilt(butter(n, [lo, hi], 'band', fs=SR, output='sos'), x)
def put(out, x, at=0.0, v=1.0):
    i = int(at * SR); j = min(len(out), i + len(x)); out[i:j] += x[:j - i] * v; return out
def sweep(f0, f1, d, k=1.0):  # 音高从 f0 滑到 f1
    t = T(d); f = f1 + (f0 - f1) * np.exp(-t / d * 5 * k); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def air(d, f0, f1, f2, q=0.35):  # 风声：一条会移动的窄带噪声
    n = int(SR * d); x = R.standard_normal(n); u = np.linspace(0, 1, n); f = np.where(u < 0.5, f0 + (f1 - f0) * u * 2, f1 + (f2 - f1) * (u * 2 - 1)); lo = bp = 0.0; y = np.empty(n)
    for i in range(n):
        g = 2 * np.sin(np.pi * min(f[i], 9000) / SR / 1.0); lo += g * bp; hi = x[i] - lo - q * bp; bp += g * hi; y[i] = bp
    return y
def norm(x, p=0.85): return x / (np.abs(x).max() + 1e-9) * p
def swish(d, top):
    x = air(d, 700, top, 1300); t = np.linspace(0, 1, len(x)); return norm(x * np.sin(np.pi * t ** 0.7) ** 2.2)
def bubble(f, d):  # 一滴水：音高往上弹一下
    t = T(d); return np.sin(2 * np.pi * (f * t + f * 1.6 * t * t / d / 2)) * np.exp(-t / d * 5) * np.minimum(1, t / 0.0015)
def splat(d, body, n, bright):  # 切开：刀口一声脆的 + 果肉裂开 + 汁水溅出来
    o = np.zeros(int(SR * d)); t = T(0.03); put(o, band(R.standard_normal(len(t)), 2600, 9500) * np.exp(-t / 0.005), 0, 0.85 * bright)
    t = T(0.09); put(o, sum(np.sin(2 * np.pi * f * t) * np.exp(-t / s) for f, s in ((3170, 0.03), (4710, 0.022), (6260, 0.016))), 0, 0.09 * bright)
    t = T(0.13); wet = air(0.13, body * 4.4, body * 2.4, body * 1.2, 0.22) * np.exp(-t / 0.045) * (0.65 + 0.35 * np.sin(2 * np.pi * 62 * t + R.random() * 6)); put(o, norm(wet), 0.006, 0.9)
    put(o, sweep(body, body * 0.42, 0.1) * np.exp(-T(0.1) / 0.035), 0.003, 0.75)
    for _ in range(n): put(o, bubble(R.uniform(420, 1500), R.uniform(0.014, 0.036)), 0.03 + R.random() ** 1.4 * (d - 0.09), R.uniform(0.1, 0.3))
    return norm(o)
def pluck(m, d=0.7, soft=0.5):  # 拨一下琴弦
    f = 440 * 2 ** ((m - 69) / 12); n = int(SR / f); b = R.uniform(-1, 1, n); b = b * (1 - soft) + np.roll(b, 1) * soft; N = int(SR * d); y = np.empty(N); 
    for i in range(N): j = i % n; y[i] = b[j]; b[j] = (b[j] + b[(j + 1) % n]) * 0.4985
    t = T(d)[:N]; return norm((y + 0.35 * np.sin(2 * np.pi * f * t) * np.exp(-t / 0.18)) * np.exp(-t / (d * 0.42)) * np.minimum(1, t / 0.001))
def drum(f=95, d=0.32): t = T(d); return norm(sweep(f * 1.9, f, d, 3) * np.exp(-t / (d * 0.3)) + band(R.standard_normal(len(t)), 200, 1400) * np.exp(-t / 0.012) * 0.5)
def shine(d): t = T(d); return norm(sum(np.sin(2 * np.pi * f * t + R.random() * 6) * np.exp(-t / (d * k)) for f, k in ((2093, .34), (3136, .26), (4186, .3), (5274, .2), (6272, .16)))) * np.minimum(1, t / 0.02)
def combo(notes, gap, d, drums=(), sh=0.0, gong=0.0):
    o = np.zeros(int(SR * d))
    for i, m in enumerate(notes): put(o, pluck(m, min(0.9, d - i * gap)), i * gap, 0.6 + 0.1 * i)
    for at, f, v in drums: put(o, drum(f), at, v)
    if sh: put(o, shine(d * 0.7), len(notes) * gap - 0.02, sh)
    if gong: t = T(d - 0.1); put(o, sum(np.sin(2 * np.pi * f * t * (1 + 0.0006 * np.sin(2 * np.pi * 5 * t))) * np.exp(-t / s) * v for f, s, v in ((131, .8, 1), (197, .6, .7), (277, .45, .5), (391, .35, .4), (612, .2, .25))) * np.minimum(1, t / 0.004), 0.05, gong)
    return norm(np.tanh(o * 1.1))
def bomb():
    o = np.zeros(int(SR * 1.35)); t = T(0.06); put(o, R.standard_normal(len(t)) * np.exp(-t / 0.012), 0, 1.1)
    t = T(0.75); put(o, np.tanh(2.6 * sweep(150, 38, 0.75, 1.3)) * np.exp(-t / 0.24), 0.004, 1.0)
    t = T(1.3); put(o, norm(band(R.standard_normal(len(t)), 0, 700) * np.exp(-t / 0.33)), 0.01, 0.9); put(o, norm(band(R.standard_normal(len(t)), 900, 3600) * np.exp(-t / 0.13)), 0.004, 0.55)
    for _ in range(26): d = R.uniform(0.004, 0.014); t = T(d); put(o, band(R.standard_normal(len(t)), 1200, 6000) * np.exp(-t / d * 4), 0.16 + R.random() ** 1.5 * 0.9, R.uniform(0.08, 0.3))
    return norm(np.tanh(o * 1.3), 0.95)
def fuse():
    d = 0.72; t = T(d); o = band(R.standard_normal(len(t)), 3800, 10500) * (0.16 + 0.07 * np.sin(2 * np.pi * 23 * t)) * np.sin(np.pi * np.linspace(0, 1, len(t))) ** 0.5
    for _ in range(20): k = R.uniform(0.002, 0.006); s = T(k); put(o, band(R.standard_normal(len(s)), 2200, 9000) * np.exp(-s / k * 4), R.random() * (d - 0.02), R.uniform(0.3, 0.9))
    return norm(o, 0.6)
def throw():
    d = 0.2; t = T(d); u = t / d; return norm(np.sin(2 * np.pi * np.cumsum(170 + 260 * u) / SR) * np.sin(np.pi * u) ** 1.5 + 0.3 * norm(air(d, 500, 1500, 2300)) * np.sin(np.pi * u) ** 2)
def miss():
    o = np.zeros(int(SR * 0.46))
    for at, a, b in ((0, 392, 330), (0.15, 294, 165)): d = 0.16 if not at else 0.3; t = T(d); f = a + (b - a) * t / d; p = 2 * np.pi * np.cumsum(f) / SR; put(o, (np.sin(p) + 0.35 * np.sin(2 * p) + 0.12 * np.sin(3 * p)) * np.exp(-t / (d * 0.5)) * np.minimum(1, t / 0.006), at)
    return norm(o)
MAKE = {
    'sl_swish1': lambda: swish(0.17, 4200), 'sl_swish2': lambda: swish(0.21, 3400), 'sl_swish3': lambda: swish(0.15, 5200),
    'sl_cut1': lambda: splat(0.26, 210, 11, 1), 'sl_cut2': lambda: splat(0.3, 170, 14, 0.85), 'sl_cut3': lambda: splat(0.24, 250, 9, 1.1),
    'sl_chop1': lambda: splat(0.15, 380, 5, 1.1), 'sl_chop2': lambda: splat(0.13, 460, 4, 1.2),
    # 连切：都是五声音阶。两个 = 叮咚两声；三个 = 三声往上加一下鼓；四个 = 一串加两下鼓和亮光；五个以上 = 一长串加锣
    'sl_combo2': lambda: combo([76, 81], 0.085, 0.6), 'sl_combo3': lambda: combo([74, 78, 81], 0.08, 0.8, [(0.16, 105, 0.8)]),
    'sl_combo4': lambda: combo([74, 78, 81, 86], 0.07, 1.0, [(0, 100, 0.7), (0.21, 120, 0.95)], 0.28), 'sl_combo5': lambda: combo([69, 74, 76, 78, 81, 86, 90], 0.05, 1.5, [(0, 85, 0.9), (0.15, 95, 0.8), (0.3, 80, 1.1)], 0.34, 0.6),
    'sl_bomb': bomb, 'sl_fuse': fuse, 'sl_throw': throw, 'sl_miss': miss,
}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); all_ = {}
    for k, f in MAKE.items():
        x = f(); n = min(len(x), int(SR * 0.012)); x[-n:] *= np.linspace(1, 0, n); all_[k] = x
        with tempfile.NamedTemporaryFile(suffix='.wav') as w:
            with wave.open(w.name, 'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(SR); h.writeframes((np.clip(x, -1, 1) * 32000).astype('<i2').tobytes())
            subprocess.run(['lame', '--quiet', '-m', 'm', '-V', '5', w.name, f'{OUT}/{k}.mp3'], check=True)
        sp = np.abs(np.fft.rfft(x)) ** 2; fr = np.fft.rfftfreq(len(x), 1 / SR); print(f"{k:10s} {len(x) / SR:.2f} 秒  响度 {20 * np.log10(np.sqrt((x ** 2).mean())):6.1f}  重心 {(sp * fr).sum() / sp.sum():5.0f} Hz  {os.path.getsize(f'{OUT}/{k}.mp3') / 1024:.1f}KB")
    if '--look' in sys.argv:
        from scipy.signal import spectrogram
        from PIL import Image, ImageDraw
        W = Image.new('RGB', (4 * 330, 4 * 190), '#222'); d = ImageDraw.Draw(W)
        for i, (k, x) in enumerate(all_.items()):
            X, Y = i % 4 * 330, i // 4 * 190; x = np.pad(x, (0, max(0, int(SR * 1.5) - len(x)))); _, _, p = spectrogram(x, SR, nperseg=1024, noverlap=768); g = np.clip((10 * np.log10(p[:260] + 1e-12) + 95) / 70, 0, 1); im = Image.fromarray((g[::-1] * 255).astype('uint8')).resize((320, 110)); W.paste(im.convert('RGB'), (X, Y + 18)); d.text((X + 4, Y + 3), k, fill='#fff')
            m = len(x) // 320
            for c in range(320): v = np.abs(x[c * m:(c + 1) * m]).max(); d.line((X + c, Y + 158 - v * 26, X + c, Y + 158 + v * 26), fill='#8fd36a')
        W.save(sys.argv[sys.argv.index('--look') + 1])
