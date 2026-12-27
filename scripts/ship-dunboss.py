#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""新地下城的大王（12-27 重做，用户：像积木木偶拼在一起的）：python3 -W ignore scripts/ship-dunboss.py [body|key] [名字…]，不写就全做（约 1 分钟）
从 art-inbox/2026-12-27-dgboss 切：body_<大王>.png 八件（①连裙甲的整个身子 ②整条胳膊 ③整条腿 ④披风 ⑤拳头 ⑥张开的手 ⑦脚 ⑧肩甲），胳膊、腿、身子都是一整块，由 rig.js 的 big 那一段掰弯，没有接缝；
三张脸还是老图里的头。key_<大王>.png 三个整张画的大动作（举拳吼、砸地、跪下）。坐标写进 parts.js（和 ship-dun*.py 写同一个文件，**别同时跑**）"""
import importlib.util, json, math, os, sys
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
sp = importlib.util.spec_from_file_location('dunall', R + 'scripts/ship-dunall.py'); D = importlib.util.module_from_spec(sp); sp.loader.exec_module(D); S = D.S; A = S.ART + '/2026-12-27-dgboss/'
BOSS = ['boss', *D.BOSS]; Z = .74  # 成品是原图的几成
NAMES = ['torso', 'arm', 'leg', 'cape', 'fist', 'hand', 'foot', 'moss']
K = dict(torso=1, arm=.84, leg=.84, cape=1, fist=.6, hand=.58, foot=.68, moss=.7, head=.86); WX = dict(torso=1.14, arm=1.14, leg=1.16)  # 每一件和身子比放大几倍
# 关节在这一件的框里几成（原图朝左）。身子：腰带、脖子、近肩、远肩、近胯、远胯、胸口
P0 = dict(torso=[(.47, .55), (.50, .09), (.85, .22), (.17, .22), (.64, .64), (.33, .64), (.40, .30)], arm=[(.54, .16), (.52, .56), (.50, .95)], leg=[(.50, .10), (.48, .52), (.50, .95)], cape=[(.5, .06), (.5, .97)], fist=[(.86, .56), (.18, .5)], hand=[(.86, .62), (.22, .45)], foot=[(.70, .16), (.05, .97)], moss=[(.55, .55)])
FIX = {}  # {大王: {件: dict(p={第几个: (x, y)}, k=再放大几倍)}}
SWAP = {'boss', 's_wing', 'w_fish'}  # 这几张先画的跪下、后画的砸地
def op(n): p = f'{A}{n}.png'; return Image.open(p).convert('RGBA') if os.path.exists(p) else None
def heads(n):  # 老图里的三张脸
    if n == 'boss': F = S.FIG['boss']; return {h: S.piece(S.load(q[0]), q[1], q[2], q[3] * F['fig'], 1) for h, q in F['parts'].items() if h.startswith('head')}
    cap = {}; old = S.pack; S.pack = lambda got, *a: (cap.update(got), {k: 0 for k in got})[1]; D.fig(n, 'boss'); S.pack = old; return {h: v for h, v in cap.items() if h.startswith('head')}
def body(n):
    im = op('body_' + n)
    if not im: return None
    cs, lab = D.comps(im); cs = sorted(cs, key=lambda c: -(c[0][2] - c[0][0]) * (c[0][3] - c[0][1]))[:8]
    if len(cs) != 8: print('  ✗', n, '只有', len(cs), '件'); return None
    cs = sorted(cs, key=lambda c: (D.mid(c[0])[1] > im.height * .58, D.mid(c[0])[0])); got = {}; F = FIX.get(n, {}); u = 500 / (cs[0][0][3] - cs[0][0][1])  # 身子都算 500 高
    for nm, (b, ids) in zip(NAMES, cs):
        p = D.cut(im, lab, b, ids); f = F.get(nm, {}); pos = [f.get('p', {}).get(i, q) for i, q in enumerate(P0[nm])]; P = [(x * p.width, y * p.height) for x, y in pos]; h0 = {'arm': 490, 'leg': 490, 'cape': 490}.get(nm); z = Z * K[nm] * f.get('k', 1) * (h0 / p.height if h0 else u)
        if nm in ('arm', 'leg'):  # 两头摆成上下一条直线，横着切成条才不歪
            rot = math.degrees(math.atan2(P[2][0] - P[0][0], P[2][1] - P[0][1])); w, h = p.size; q = p.rotate(-rot, Image.BICUBIC, expand=True); c, s = math.cos(math.radians(-rot)), math.sin(math.radians(-rot)); P = [((x - w / 2) * c + (y - h / 2) * s + q.width / 2, -(x - w / 2) * s + (y - h / 2) * c + q.height / 2) for x, y in P]; b2 = q.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); p = q.crop(b2); P = [(x - b2[0], y - b2[1]) for x, y in P]
        p = p.transpose(Image.FLIP_LEFT_RIGHT); P = [(p.width - x, y) for x, y in P]; wx = WX.get(nm, 1) * f.get('wx', 1); p = p.resize((round(p.width * z * wx), round(p.height * z)), Image.LANCZOS); got[nm] = (p, [round(v * z * (1 if i else wx), 1) for q in P for i, v in enumerate(q)])
    kh = F.get('head', {}).get('k', 1) * K['head']
    for h, (p, P) in heads(n).items(): got[h] = (p.resize((round(p.width * kh), round(p.height * kh)), Image.LANCZOS), [round(v * kh, 1) for v in P])
    return S.pack(got, n, 1000, 84)
def key(n):
    im = op('key_' + n) if n != 'boss' else S.load('boss_key')
    if not im: return None
    cs, lab = D.comps(im); cs = sorted(sorted(cs, key=lambda c: -(c[0][2] - c[0][0]) * (c[0][3] - c[0][1]))[:3], key=lambda c: c[0][0]); got = {}; cs = [cs[0], cs[2], cs[1]] if n in SWAP else cs
    for i, (b, ids) in enumerate(cs):
        p = D.cut(im, lab, b, ids).transpose(Image.FLIP_LEFT_RIGHT); z = 620 / (cs[0][0][3] - cs[0][0][1]); q = np.array(p.getchannel('A'))[-30:].sum(0).astype(float); foot = np.flatnonzero(q > 0); x = (foot.min() + foot.max()) / 2; p = p.resize((round(p.width * z), round(p.height * z)), Image.LANCZOS); got[str(i)] = (p, [round(x * z, 1), p.height - 6])
    return S.pack(got, 'key_' + n, 1500, 82)
def main():
    f = R + 'public/js/dun/parts.js'; old = json.loads(open(f, encoding='utf8').read().split('ART = ')[1].rstrip().rstrip(';')); arg = sys.argv[1:]; g = [a for a in arg if a in ('body', 'key')] or ('body', 'key')
    for n in [a for a in arg if a in BOSS] or BOSS:
        if 'body' in g: o = body(n); old['FIG'].update({n: o} if o else {}); o or print('  缺 body_' + n)
        if 'key' in g: o = key(n); old['KEY'].update({'key_' + n: o} if o else {}); o or print('  缺 key_' + n)
    open(f, 'w', encoding='utf8').write('// 自动生成（scripts/ship-dun.py、ship-dunall.py、ship-duncls.py、ship-dunboss.py），别手改。每件：在大图里的 x y 宽 高，再接着是关节点（一对一对，离这件左上角多远）\nexport const ART = {' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v, separators=(',', ':')) for k, v in old.items()) + '};\n')
if __name__ == '__main__': main()
