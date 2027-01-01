# 空手图的单子：python3 -W ignore scripts/kat/sayempty.py g_3 → tmp/说明_空_g_3.txt。每一格写明两只拳头在画里的坐标（从底稿算、按画对过位置），巨剑用：后面那只拳头一挪开，套上真剑就落空
import sys, numpy as np; sys.path.insert(0, 'scripts/kat'); from ship import cells, A, PXV, pr, WP; import art
n = sys.argv[1]; v, s = n.split('_'); s = int(s); PX = art.PXN = PXV.get(v, 2.38); L = []
for sh, i, t, J, ox, oy, _, _ in cells(v):
    if sh != s: continue
    a, P = art.raw(A, v, s, i); m = art.alpha(a)[P:P + art.CW, P:P + art.CW]; _, k, dx, dy = art.fit(art.alpha(art.gcell(A, v, s, i)), m, [art.scale(A, v, s)]); f = lambda p: [round(float(q)) for q in np.array([(ox - dx) / k + i % 3 * 512, (oy - dy) / k + i // 3 * 512]) + pr(p) * PX / k]
    a_, b_ = f(J['rw']), f(J['rw'] - J['sd'] * WP['grt']['two']); L.append(f'Cell {i + 1}: front fist (silver arm) about x={a_[0]}, y={a_[1]}; rear fist (arm with the brown bracer) about x={b_[0]}, y={b_[1]}.')
T = (A / 'tmp/说明_空_g_4.txt').read_text() if (A / 'tmp/说明_空_g_4.txt').exists() else ''
p = A / f'tmp/说明_空_{n}.txt'; o = p.read_text() if p.exists() else (A / 'tmp/说明_空_g_0.txt').read_text().replace('out/g_0.png', f'out/{n}.png'); o = o.split('\nMOST IMPORTANT')[0].rstrip()
p.write_text(o + '\nMOST IMPORTANT, checked with a ruler: the two fists must stay on ONE STRAIGHT LINE, the line of the removed handle, one right behind the other, at EXACTLY the pixel positions of the input. Another sword will be put into these fists afterwards: if a fist moves by more than 4 pixels it grabs the air and the picture is useless. Do not turn, lift or spread the forearms. Fist positions in the 1536x1024 picture:\n' + '\n'.join(L) + '\n'); print(p.read_text()[-700:])
