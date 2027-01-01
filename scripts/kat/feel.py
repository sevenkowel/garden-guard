# 从录像量手感：python3 -W ignore scripts/kat/feel.py 录像…（旁边要有同名 .json，录的时候自动存）→ 每一下：镜头晃几个像素（手机上的）、打中新冒出来的亮光占屏幕百分之几、那一刻多响
import json, subprocess, sys, numpy as np
W, H = 844, 390
def load(f): d = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout; return np.frombuffer(d, np.uint8).reshape(-1, H, W, 3)
def audio(f): d = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '24000', '-f', 'f32le', '-'], capture_output=True).stdout; return np.frombuffer(d, np.float32)
for f in sys.argv[1:]:
    V = load(f); M = json.load(open(f.replace('.mp4', '.json'))); off = len(M) - len(V); M = M[off:] if off > 0 else M; n = min(len(V), len(M)); a = audio(f); R = {}
    x = np.array([[m[0][1] * m[0][3], m[0][2] * m[0][3]] for m in M[:n]]); warm = np.array([((v[40:380, :560, 0] > 210) & (v[40:380, :560, 1] > 140) & ((v[40:380, :560, 1].astype(int) - v[40:380, :560, 2] > 40) | (v[40:380, :560].min(-1) > 240))).sum() for v in V[:n]]) / (W * H) * 100
    for i in range(6, n - 10):
        if M[i][1] > M[i - 1][1]:  # 连击加一 = 打中
            base = np.median(x[i - 5:i], 0); sh = float(np.hypot(*(x[i:i + 9] - base).T).max()); li = float(warm[i:i + 5].max() - np.median(warm[i - 6:i - 1])); s = a[int((i / 60 - .02) * 24000):int((i / 60 + .1) * 24000)]; R.setdefault(M[i][3], []).append((sh, li, 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)))
    print(f.split('/')[-1]); [print(f'  {k}  {len(v)} 次  镜头晃 {np.mean([q[0] for q in v]):.1f} 像素  光占屏 {np.mean([q[1] for q in v]):.1f}%  响度 {np.mean([q[2] for q in v]):.0f} dB  （每次镜头 {" ".join(f"{q[0]:.1f}" for q in v)}；响度 {" ".join(f"{q[2]:.0f}" for q in v)}）') for k, v in sorted(R.items())]
