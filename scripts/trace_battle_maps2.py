# 每日对战第 2 版地图（2026-12-11）：按美术图描路的中线
# 每条路给几个大致的路点（看格子图读的），程序沿路面颜色找最短路，靠近路中间走（桥、石板这种颜色不一样的短距离也能过去）
# 输出 art-inbox/battle_maps2/traced.json，再画一张叠加图检查
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra

W, H = 360, 480
INBOX = 'art-inbox/battle_maps2'

WAY = {
  'meadow': None,  # 用示意图的路（路基本对得上）
  'river': None,
  'farm': [[(0.5, 0.04), (0.5, 0.1), (0.72, 0.13), (0.72, 0.25), (0.5, 0.28), (0.27, 0.3), (0.27, 0.42), (0.5, 0.44), (0.7, 0.47), (0.7, 0.58), (0.5, 0.6), (0.27, 0.62), (0.27, 0.75), (0.4, 0.8), (0.5, 0.83), (0.5, 0.88)]],
  'orchard': [[(0.325, -0.03), (0.33, 0.05), (0.4, 0.17), (0.5, 0.28), (0.6, 0.37), (0.73, 0.33), (0.78, 0.24), (0.7, 0.13), (0.6, 0.11), (0.5, 0.17), (0.47, 0.28), (0.43, 0.38), (0.33, 0.47), (0.22, 0.55), (0.2, 0.65), (0.28, 0.75), (0.45, 0.75), (0.53, 0.65), (0.5, 0.55), (0.57, 0.48), (0.7, 0.5), (0.77, 0.62), (0.72, 0.75), (0.6, 0.83), (0.52, 0.88), (0.5, 0.93)]],
  'beach': [[(0.17, 0.03), (0.17, 0.08), (0.25, 0.2), (0.2, 0.38), (0.24, 0.5), (0.2, 0.64), (0.33, 0.71), (0.45, 0.71), (0.5, 0.62), (0.5, 0.5), (0.48, 0.4), (0.42, 0.3), (0.42, 0.2), (0.52, 0.15), (0.65, 0.15), (0.78, 0.25), (0.79, 0.36), (0.78, 0.42), (0.775, 0.47), (0.765, 0.53), (0.72, 0.62), (0.6, 0.7), (0.52, 0.72), (0.5, 0.8), (0.5, 0.86)]],
  'snow': [[(0.28, 0.02), (0.3, 0.06), (0.36, 0.11), (0.41, 0.16), (0.34, 0.24), (0.28, 0.28), (0.26, 0.32), (0.29, 0.36), (0.39, 0.4), (0.53, 0.47), (0.59, 0.52), (0.68, 0.56), (0.71, 0.6), (0.66, 0.64), (0.55, 0.68), (0.4, 0.72), (0.3, 0.76), (0.35, 0.8), (0.4, 0.85), (0.47, 0.9)],
           [(0.72, 0.02), (0.68, 0.06), (0.6, 0.1), (0.57, 0.15), (0.6, 0.2), (0.66, 0.24), (0.71, 0.28), (0.72, 0.32), (0.69, 0.36), (0.6, 0.4), (0.53, 0.47), (0.59, 0.52), (0.68, 0.56), (0.71, 0.6), (0.66, 0.64), (0.55, 0.68), (0.4, 0.72), (0.3, 0.76), (0.35, 0.8), (0.4, 0.85), (0.47, 0.9)]],
  # 12-12 周三换成火山岩地：右上绕一圈、在 (0.417, 0.333) 和自己交叉一次（交叉前后各放一个点，让它直着穿过去）
  'volcano': [[(0.253, 0.03), (0.254, 0.12), (0.29, 0.21), (0.34, 0.26), (0.39, 0.305), (0.417, 0.333), (0.45, 0.365), (0.486, 0.39), (0.555, 0.443), (0.625, 0.453),
               (0.73, 0.437), (0.785, 0.365), (0.778, 0.27), (0.694, 0.219), (0.59, 0.214), (0.486, 0.24), (0.445, 0.275), (0.43, 0.3), (0.417, 0.333), (0.4, 0.36),
               (0.37, 0.4), (0.333, 0.4375), (0.264, 0.495), (0.236, 0.552), (0.264, 0.604), (0.333, 0.635), (0.451, 0.651), (0.59, 0.667), (0.694, 0.698), (0.722, 0.755),
               (0.68, 0.797), (0.59, 0.8125), (0.514, 0.833), (0.493, 0.85)]],
  'mushroom': [[(0.5, 0.04), (0.5, 0.12), (0.4, 0.13), (0.33, 0.17), (0.5, 0.26), (0.7, 0.33), (0.78, 0.36), (0.7, 0.42), (0.5, 0.47), (0.3, 0.53), (0.2, 0.58), (0.3, 0.63), (0.5, 0.7), (0.7, 0.78), (0.78, 0.82), (0.66, 0.87), (0.55, 0.9)],
               [(0.5, 0.04), (0.5, 0.12), (0.6, 0.13), (0.67, 0.17), (0.5, 0.26), (0.3, 0.33), (0.22, 0.36), (0.3, 0.42), (0.5, 0.47), (0.7, 0.53), (0.8, 0.58), (0.7, 0.63), (0.5, 0.7), (0.3, 0.78), (0.22, 0.82), (0.34, 0.87), (0.45, 0.9)]],
}
GUIDE = json.load(open('art-inbox/_guide/battle_maps2/layout2.json'))

def trace(key):
    img = Image.open(f'{INBOX}/bg2_{key}.png').convert('RGB').resize((W, H), Image.LANCZOS)
    a = np.asarray(img).astype(float)
    ways = WAY[key]
    if ways is None:
        ways = [[tuple(p) for p in path[::4]] + [tuple(path[-1])] for path in GUIDE[key]['paths']]
    # 路面颜色：路点附近像素的中位数
    samp = []
    for path in ways:
        for x, y in path:
            px, py = int(np.clip(x * W, 2, W - 3)), int(np.clip(y * H, 2, H - 3))
            samp.append(a[py - 2:py + 3, px - 2:px + 3].reshape(-1, 3))
    samp = np.concatenate(samp)
    col = np.median(samp, axis=0)
    dist = np.sqrt(((a - col) ** 2).sum(-1))
    mask = dist < 48
    if key == 'snow':  # 雪地的路是灰蓝色，和白雪比亮度就行
        mask = a.mean(-1) < 222
    if key == 'beach':  # 沙滩上的路比沙子黄一点（蓝色少），描边和木桥更深
        mask = (a[..., 2] < 140) & (a[..., 0] > 220)
    mask = ndimage.binary_closing(ndimage.binary_opening(mask, iterations=1), iterations=2)
    edt = ndimage.distance_transform_edt(mask)
    cost = np.where(mask, 1.0 / (0.6 + edt) ** 1.5 + 0.02, 3.0)
    # 8 邻接图
    idx = np.arange(W * H).reshape(H, W)
    rows, cols, vals = [], [], []
    for dy, dx in [(0, 1), (1, 0), (1, 1), (1, -1)]:
        y0, y1 = max(0, -dy), H - max(0, dy)
        x0, x1 = max(0, -dx), W - max(0, dx)
        A = idx[y0:y1, x0:x1].ravel(); B = idx[y0 + dy:y1 + dy, x0 + dx:x1 + dx].ravel()
        c = (cost[y0:y1, x0:x1].ravel() + cost[y0 + dy:y1 + dy, x0 + dx:x1 + dx].ravel()) / 2 * (1.414 if dx and dy else 1)
        rows += [A, B]; cols += [B, A]; vals += [c, c]
    G = csr_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), shape=(W * H, W * H))
    out = []
    for path in ways:
        pts = []
        for (xa, ya), (xb, yb) in zip(path, path[1:]):
            sa = (int(np.clip(ya * H, 0, H - 1)), int(np.clip(xa * W, 0, W - 1)))
            sb = (int(np.clip(yb * H, 0, H - 1)), int(np.clip(xb * W, 0, W - 1)))
            _, pred = dijkstra(G, indices=idx[sa], return_predecessors=True)
            seg = []; n = idx[sb]
            while n != idx[sa] and n >= 0:
                seg.append(n); n = pred[n]
            seg.append(idx[sa]); seg.reverse()
            pts += [(i % W, i // W) for i in (seg if not pts else seg[1:])]
        p = np.array(pts, float)
        # 平滑 + 等距取点（大约每 0.02 个画面高一个点）
        k = 7
        if len(p) > 2 * k:
            ps = p.copy()
            for d in range(2):
                ps[:, d] = np.convolve(np.pad(p[:, d], k, mode='edge'), np.ones(2 * k + 1) / (2 * k + 1), mode='valid')
            p = ps
        seglen = np.sqrt((np.diff(p, axis=0) ** 2).sum(1)); s = np.concatenate([[0], np.cumsum(seglen)])
        step = 0.02 * H
        t = np.arange(0, s[-1], step); t = np.append(t, s[-1])
        rp = np.stack([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])], 1)
        res = [[round(x / W, 3), round(y / H, 3)] for x, y in rp]
        # 起点挪到画面上边外面（僵尸从外面走进来），终点到家门口
        res.insert(0, [res[0][0], -0.05])
        out.append(res)
    return out, mask, img

def main_trace():
    keys = [k for k in sys.argv[1:] if not k.startswith('--')] or list(WAY)
    res = {}
    try: res = json.load(open(f'{INBOX}/traced.json'))
    except Exception: pass
    for k in keys:
        paths, mask, img = trace(k)
        res[k] = paths
        ov = img.copy().resize((480, 640)); d = ImageDraw.Draw(ov)
        cols = [(255, 0, 0), (0, 80, 255)]
        for i, p in enumerate(paths):
            d.line([(x * 480, y * 640) for x, y in p], fill=cols[i], width=3)
            for x, y in p[::5]: d.ellipse([x * 480 - 3, y * 640 - 3, x * 480 + 3, y * 640 + 3], fill=cols[i])
        ov.save(f'/private/tmp/claude-501/s/615550377215/scratchpad/maps2/tr_{k}.png')
        Image.fromarray((mask * 255).astype(np.uint8)).save(f'/private/tmp/claude-501/s/615550377215/scratchpad/maps2/mask_{k}.png')
        ln = [round(sum(np.hypot(np.diff(np.array(p)[:, 0]) * 0.75, np.diff(np.array(p)[:, 1]))), 2) for p in paths]
        print(k, [len(p) for p in paths], 'len(屏高)', ln)
    json.dump(res, open(f'{INBOX}/traced.json', 'w'))

# ---------- 种植坑：10 个，放在干净的空地上（周围没有树、石头、花丛的描边），离路中线 0.075～0.11 个画面高，彼此隔开 ----------
# 用法：python3 scripts/trace_battle_maps2.py --slots [地图…]
def place_slots(key, paths, n=10):
    img = Image.open(f'{INBOX}/bg2_{key}.png').convert('RGB').resize((W, H), Image.LANCZOS)
    a = np.asarray(img).astype(float)
    g = a.mean(-1)
    # 障碍 = 既不像地面、也不像路的颜色（树、花丛、石头、救生圈、冰块……）
    road_pts = np.concatenate([np.array(p) for p in paths]); road_pts = road_pts[(road_pts[:, 1] > 0.02) & (road_pts[:, 1] < 0.95)]
    rc = np.median(np.stack([a[int(y * H), int(np.clip(x * W, 0, W - 1))] for x, y in road_pts]), 0)
    mid = a[int(0.1 * H):int(0.85 * H), int(0.2 * W):int(0.8 * W)].reshape(-1, 3)
    far = np.sqrt(((mid - rc) ** 2).sum(-1)) > 60
    gc = np.median(mid[far], 0)
    obst = (np.sqrt(((a - gc) ** 2).sum(-1)) > 60) & (np.sqrt(((a - rc) ** 2).sum(-1)) > 60)
    obst = ndimage.binary_opening(obst, iterations=1)
    r = int(0.06 * H)
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]; disc = (xx ** 2 + yy ** 2 <= r * r).astype(float); disc /= disc.sum()
    busy = ndimage.convolve(obst.astype(float), disc, mode='nearest')
    water = ((a[..., 2] > a[..., 0] + 25) & (a[..., 2] > 150)) if key in ('river', 'beach') else np.zeros(g.shape, bool)  # 河水、海水上不放坑（雪地本来就偏蓝，不算）
    wet = ndimage.convolve(water.astype(float), disc, mode='nearest')
    road = np.concatenate([np.array(p) for p in paths])
    road = road[(road[:, 1] > 0.02) & (road[:, 1] < 0.98)]
    # 路点加密（每 0.005 一个）算距离更准
    dense = []
    for p in paths:
        p = np.array(p)
        for i in range(len(p) - 1):
            for t in np.linspace(0, 1, 5, endpoint=False): dense.append(p[i] + (p[i + 1] - p[i]) * t)
    dense = np.array(dense)
    cands = []
    for y in np.arange(0.1, 0.84, 0.01):
        for x in np.arange(0.22, 0.785, 0.01):
            d = np.hypot((dense[:, 0] - x) * 0.75, dense[:, 1] - y)
            dm = d.min()
            if not (0.07 <= dm <= 0.12): continue
            px, py = int(x * W), int(y * H)
            if wet[py, px] > 0.02: continue
            cover = (d < 0.2).sum() / 5 * 0.02  # 0.2 个屏高范围内有多长的路
            if busy[py, px] > 0.14: continue
            cands.append((x, y, busy[py, px], cover, dm))
    if not cands: return [], []
    c = np.array(cands)
    # 分数：干净优先，其次能打到的路多
    score = -c[:, 2] * 6 + 0.35 * c[:, 3]
    order = np.argsort(-score)
    picked = []
    for i in order:
        x, y = c[i, 0], c[i, 1]
        if all(np.hypot((x - q[0]) * 0.75, y - q[1]) >= 0.12 for q in picked):
            picked.append(c[i])
        if len(picked) == n: break
    picked.sort(key=lambda q: (round(q[1] / 0.04), q[0]))
    slots = [[round(q[0], 2), round(q[1], 2)] for q in picked]
    # 开局的 3 个坑：上、中、下各挑一个能打到最多路的
    third = [[i for i, q in enumerate(picked) if lo <= q[1] < hi] for lo, hi in [(0, 0.38), (0.38, 0.62), (0.62, 1)]]
    first = []
    for grp in third:
        if grp: first.append(max(grp, key=lambda i: picked[i][3]))
    while len(first) < 3: first.append(max((i for i in range(len(picked)) if i not in first), key=lambda i: picked[i][3]))
    return slots, sorted(first)

def main_slots():
    keys = [k for k in sys.argv[1:] if not k.startswith('--')] or list(WAY)
    tr = json.load(open(f'{INBOX}/traced.json'))
    res = {}
    try: res = json.load(open(f'{INBOX}/slots.json'))
    except Exception: pass
    for k in keys:
        slots, first = place_slots(k, tr[k])
        res[k] = {'slots': slots, 'openFirst': first}
        ov = Image.open(f'{INBOX}/bg2_{k}.png').convert('RGB').resize((480, 640)); d = ImageDraw.Draw(ov)
        for i, p in enumerate(tr[k]): d.line([(x * 480, y * 640) for x, y in p], fill=[(255, 0, 0), (0, 80, 255)][i], width=2)
        for i, (x, y) in enumerate(slots):
            rr = 0.066 * 640
            d.ellipse([x * 480 - rr, y * 640 - rr, x * 480 + rr, y * 640 + rr], outline=(255, 255, 0) if i in first else (255, 255, 255), width=3)
            d.text((x * 480 - 3, y * 640 - 5), str(i), fill=(0, 0, 0))
        for x in (0.19, 0.81): d.line([(x * 480, 0), (x * 480, 640)], fill=(255, 255, 255), width=1)
        ov.save(f'/private/tmp/claude-501/s/615550377215/scratchpad/maps2/sl_{k}.png')
        print(k, len(slots), first)
    json.dump(res, open(f'{INBOX}/slots.json', 'w'))

if __name__ == '__main__':
    main_slots() if '--slots' in sys.argv else main_trace()
