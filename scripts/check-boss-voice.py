# 每个 Boss 的声音像不像：量音高、亮不亮、说话快慢，找出听着差不多的两个。python3 scripts/check-boss-voice.py
import glob, os, re, subprocess, sys
import numpy as np
D = os.path.join(os.path.dirname(__file__), '../public/sprites/voice/line/')
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
def feat(files):
    f0 = []; cen = []; bands = []
    for f in files:
        x = load(f); N = 1024
        for i in range(0, len(x) - N, 400):
            w = x[i:i + N] * np.hanning(N); e = float(np.sum(w * w))
            if e < 0.3: continue
            S = np.abs(np.fft.rfft(w)) ** 2; fr = np.fft.rfftfreq(N, 1 / 16000); cen.append(np.sum(S * fr) / S.sum())
            b = np.log10([S[(fr >= a) & (fr < c)].sum() + 1e-6 for a, c in ((60, 250), (250, 600), (600, 1200), (1200, 2400), (2400, 4500), (4500, 8000))]); bands.append(b - b.mean())
            r = np.fft.irfft(np.abs(np.fft.rfft(w, 2 * N)) ** 2)[:N]; lo, hi = 16000 // 400, 16000 // 55; k = lo + int(np.argmax(r[lo:hi]))
            if r[k] > 0.45 * r[0]: f0.append(16000 / k)
    return (12 * np.log2(np.median(f0) / 100) if f0 else 0, np.median(cen), np.mean(bands, 0))
keys = sorted({re.sub(r'^b_(.*)_(in|half)\d[a-z]?\.mp3$', r'\1', os.path.basename(f)) for f in glob.glob(D + 'b_*.mp3')}); F = {k: feat(sorted(glob.glob(f'{D}b_{k}_in*.mp3') + glob.glob(f'{D}b_{k}_half*.mp3'))) for k in keys}
def dist(a, b): return abs(a[0] - b[0]) / 3 + abs(a[1] - b[1]) / 400 + float(np.linalg.norm(a[2] - b[2])) / 0.8
P = sorted((dist(F[a], F[b]), a, b) for i, a in enumerate(keys) for b in keys[i + 1:])
print(f'{len(keys)} 个 Boss，两两平均差 {np.mean([p[0] for p in P]):.2f}，音高从 {min(100 * 2 ** (f[0] / 12) for f in F.values()):.0f} 到 {max(100 * 2 ** (f[0] / 12) for f in F.values()):.0f} Hz')
print('最像的几对：', '；'.join(f'{a} / {b} {d:.2f}' for d, a, b in P[:8]))
