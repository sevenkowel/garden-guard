#!/usr/bin/env python3
"""第 3 版对战地图接进游戏（2026-12-19）：先 trace_battle_maps3.py 描好 traced_<图>.json

  python3 scripts/ship_map3.py farm                 # 图转 webp、路线坑位写进 learn/map-geo.js、maps.js 换底图 / aspect / scale / walk / 介绍
  python3 scripts/ship_map3.py farm --walk 1.4      # 指定走路时间倍数（不给就按路长和第 2 版的比例算）

walk：怪物走完全程的时间固定是 walkMs × walk，路变长了要跟着加，不然怪物跑得飞快。
"""
import json, math, os, re, subprocess, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'art-inbox/battle_maps3')
KEY = {'meadow': 'meadow', 'farm': 'farm', 'volcano': 'river', 'orchard': 'orchard', 'beach': 'beach', 'snow': 'snow', 'mushroom': 'mushroom'}
INTRO = {
    'farm': '田埂往里绕一圈半，家在菜园正中间',
    'volcano': '石板路在火山岩上打两个圈，每个圈都从自己身上穿过',
    'orchard': '小路左右来回，每趟都拱个弯绕过一棵小果树',
    'beach': '小路斜着来回，像一道道海浪往岸上涌',
    'snow': '左右两个出兵口，各自弯弯折折下来，到家门口才汇合',
    'mushroom': '两条石板路像辫子一样来回交叉，交叉口的坑两边都能打',
}
A3 = 0.5625


def rdp(pts, eps):
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]; dx, dy = (x2 - x1) * A3, y2 - y1; n = math.hypot(dx, dy) or 1e-9
    dmax, idx = 0, 0
    for i, (x, y) in enumerate(pts[1:-1], 1):
        d = abs(dy * (x - x1) * A3 - dx * (y - y1)) / n
        if d > dmax: dmax, idx = d, i
    return rdp(pts[:idx + 1], eps)[:-1] + rdp(pts[idx:], eps) if dmax > eps else [pts[0], pts[-1]]


def plen(P, asp):
    return sum(math.hypot((b[0] - a[0]) * asp, b[1] - a[1]) for a, b in zip(P, P[1:]))


def old_geo(k):
    """改之前（git HEAD）这张图的路线，算第 2 版的路长"""
    src = subprocess.run(['git', 'show', 'HEAD:public/js/maps.js'], cwd=ROOT, capture_output=True, text=True).stdout
    a = src.index(f'  {k}: {{'); b = src.index('\n  },\n', a); blk = src[a:b]
    m = re.search(r'paths: \[(.*?)\n    \],', blk, re.S); walk = re.search(r'walk: ([\d.]+)', blk)
    paths = [json.loads(line.strip().rstrip(',')) for line in m.group(1).strip().split('\n') if line.strip().startswith('[[')]
    return paths, float(walk.group(1)) if walk else 1.0


def main():
    key = sys.argv[1]; k = KEY[key]; args = sys.argv[2:]
    walk = float(args[args.index('--walk') + 1]) if '--walk' in args else None
    T = json.load(open(os.path.join(D, f'traced_{key}.json')))
    paths = [[[round(x, 3), round(y, 3)] for x, y in rdp([tuple(p) for p in P], 0.0025)] for P in T['paths']]
    slots = T['slots']
    # 开局开的 3 个坑：中段（y 0.3～0.8）里打得到路最多的，彼此隔开
    sys.path.insert(0, os.path.join(ROOT, 'scripts')); import map3_layout as L
    Dall = [q for P in T['paths'] for q in L.dense([(x * A3, y) for x, y in P])]
    sc = sorted(((L.cover(Dall, x * A3, y, L.PEA)[0], i) for i, (x, y) in enumerate(slots) if 0.3 <= y <= 0.8), reverse=True)
    first = []
    for c, i in sc:
        if all(abs(slots[i][1] - slots[j][1]) > 0.15 for j in first): first.append(i)
        if len(first) == 3: break
    first.sort()
    # 走路时间
    if walk is None:
        op, ow = old_geo(k)
        new_len = sum(plen(P, A3) for P in paths) / len(paths); old_len = sum(plen(P, 0.75) for P in op) / len(op)
        walk = round(ow * new_len / old_len, 2); print(f'路长 第 2 版 {old_len:.2f} → {new_len:.2f}，walk {ow} → {walk}')
    # 底图
    im = Image.open(os.path.join(D, f'bg3_{key}.png')).convert('RGB')
    if im.height > 1920: im = im.resize((1080, 1920), Image.LANCZOS)
    out = os.path.join(ROOT, f'public/sprites/battle/bg3_{key}.webp'); im.save(out, 'WEBP', quality=85); print('底图', out, os.path.getsize(out))
    # map-geo.js
    gp = os.path.join(ROOT, 'public/js/learn/map-geo.js'); g = open(gp).read()
    a = g.index(f'  {k}: {{\n'); b = g.index('\n  },\n', a) + len('\n  },\n')
    fmt = lambda P: '[' + ', '.join(f'[{x}, {y}]' for x, y in P) + ']'
    blk = f'  {k}: {{ // 第 3 版 bg3_{key}（scripts/trace_battle_maps3.py 描的）\n    paths: [\n' + ''.join(f'      {fmt(P)},\n' for P in paths) + \
        f'    ],\n    slots: {fmt(slots)},\n    openFirst: [{", ".join(map(str, first))}],\n  }},\n'
    g = g[:a] + blk + g[b:]; open(gp, 'w').write(g)
    # maps.js
    mp = os.path.join(ROOT, 'public/js/maps.js'); s = open(mp).read()
    a = s.index(f'  {k}: {{\n'); b = s.index('\n  },\n', a); e = s[a:b]
    e = re.sub(r"bg: 'bg2_\w+', scale: 0\.75", f"bg: 'bg3_{key}', aspect: {A3}, scale: 0.55", e)
    e = re.sub(r', walk: [\d.]+', '', e); e = e.replace(', scale: 0.55', f', scale: 0.55, walk: {walk}', 1)
    e = re.sub(r"intro: '[^']*'", f"intro: '{INTRO[key]}'", e)
    e = '\n'.join(l for l in e.split('\n') if not l.strip().startswith('//'))  # 第 2 版的路线说明作废了
    s = s[:a] + e + s[b:]
    # 这张图上面那行注释换成一句
    lines = s[:a].rstrip('\n').split('\n'); i = len(lines) - 1
    while lines[i].strip().startswith('//'): i -= 1
    head = [l for l in lines[i + 1:]][:1]; day = re.sub(r'：.*', '', head[0]) if head else f'  // {key}'
    s = '\n'.join(lines[:i + 1] + [f'{day}：第 3 版（12-19）{INTRO[key]}']) + '\n' + s[a:]
    open(mp, 'w').write(s)
    print(f'{k}：{len(paths)} 条路 {[len(P) for P in paths]} 个点，{len(slots)} 个坑，开局开 {first}，walk {walk}')


if __name__ == '__main__':
    main()
