# 手爪站直打的新姿势（01-01 主人：腿别叉开、别半蹲）：out/B_claw2_a|b.png → 成品/人/claw2_*.webp + 数据.json 的 claw2；再跑 头.py claw2、ship-dunweapon.py claw2
# 跑是另画的十二格（01-01 第二版，out/B_claw2_r|q.png）：近脚先落地六格 r0～r5、远脚先落地六格 r6～r11，两只手真的一前一后摆；被身子挡住的远手写在 HID
# 在 art-inbox/2026-12-31-weapon 里跑：python3 ../../scripts/weapon/手爪站.py。ANG 是爪子朝哪边（顺着小臂），照图标的
import json, os, subprocess, sys; from PIL import Image
NM = ['s0', 'a0', 'a1', 'a2', 'a4', 'a5', 'b0', 'b3', 'b4', 'b5', 'd0', 'd1'] + [f'r{i}' for i in range(12)]
ANG = {'s0': (-25, -37), 'a0': (-75, -40), 'a1': (37, -70), 'a2': (125, -3), 'a4': (-35, -70), 'a5': (-2, 95), 'b0': (180, -160), 'b3': (147, -50), 'b4': (128, 8), 'b5': (-72, -30), 'd0': (-8, -42), 'd1': (0, 25), **{f'r{i}': v for i, v in enumerate([(88, -55), (82, -48), (56, -5), (36, 30), (-3, 75), (-52, 90), (-45, 92), (-28, 82), (0, 62), (38, 36), (72, -2), (90, -45)])}}
HEAD = [241, 231, 221, 224, 241, 250, 245, 251, 238.5, 257, 233.5, 237.5]  # 每格头的正中
HID = {'r3': (212, 200), 'r4': (179, 203), 'r8': (180, 224), 'r9': (229, 212)}
S = json.load(open('比例.json')); S.update({'claw2_a': 1.165, 'claw2_b': 1.18, 'claw2_r': 1.165, 'claw2_q': 1.125}); json.dump(S, open('比例.json', 'w'))
def run(): subprocess.run([sys.executable, 'cut2.py', 'claw2'], check=True, capture_output=True)
F = json.load(open('手工.json')) if os.path.exists('手工.json') else {}; F = {k: v for k, v in F.items() if not k.startswith('claw2')}; json.dump(F, open('手工.json', 'w')); run()
J = json.load(open('tmp/b/claw2.json')); O = '../../public/_mock/武器重做/成品/'; D = json.load(open(O + '数据.json')); P = {}
for i, n in enumerate(NM):
    c = f'{"abrq"[i // 6]}{i % 6}'; p = J[c]; p.setdefault('f', [*HID.get(n, (0, 0)), 0]); Image.open(f'tmp/b/claw2_{c}.png').save(f'{O}人/claw2_{n}.webp', quality=90, method=3)
    P[n] = {'w': p['w'], 'h': p['h'], '脚': round(p['fx'], 1), 'n': [round(p['n'][0], 1), round(p['n'][1], 1), ANG[n][0]], 'f': [round(p['f'][0], 1), round(p['f'][1], 1), ANG[n][1]], **({'z': D['种类']['claw']['姿势'][n]['z']} if 'z' in D['种类']['claw']['姿势'].get(n, {}) else {})}
for i in range(12): P[f'r{i}']['脚'] = round(HEAD[i] - 32, 1); P[f'r{i}']['h'] = 53 + [389, 390, 389, 387, 383, 391, 389, 389, 389, 394, 385, 392][i]  # 十二格一律按头对齐：头比身子正中靠前 32，不前后晃；地面按头往下量，两张大图才一样高
D['种类']['claw2'] = {**D['种类']['claw'], '姿势': P}; 
for n, z in {'a1': {'n': 1, 'f': -1}, 'a4': {'n': 1, 'f': -1}, 'd1': {'n': 1, 'f': 1}, **{f'r{i}': {'n': 1, 'f': -1} for i in range(12)}}.items(): P[n]['z'] = z  # 远手在身子前面的
P['a4']['f'] = [316, 128, -34]  # 远手挪到下巴前面，爪子别挡脸
json.dump(D, open(O + '数据.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(P)
