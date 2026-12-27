// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 造桥的规则（12-26，方案 docs/design/2026-12-26-造桥小游戏方案.md）：只算数，不碰画面，Node 里也能跑（scripts/gen-bridge.mjs 出关、scripts/test-bridge.mjs 自测）
//   木条两头是钉子，会转；拉得太狠、压得太狠就断。单位是格，y 往上为正。算法里不用 hypot / sin：各家手机算出来的末位不一样，同一座桥要到处都一样结实
export const T = {
  road: { n: '路板', max: 2.01, m: 0.34, lim: 72 }, wood: { n: '木棍', max: 2.3, m: 0.15, lim: 76 }, rope: { n: '绳子', max: 4.3, m: 0.05, lim: 44 },
};
export const KINDS = ['road', 'wood', 'rope'];
const MASS = [1, 1.12, 1.2, 1.1, 1.35]; const { sqrt, abs, min, max } = Math; const R = 0.3; const G = 10; const SUB = 24; const h = 1 / 60 / SUB;
export const key = (p) => `${p[0]},${p[1]}`; export const len = (a, b) => sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
export const same = (b, p, q) => (key(b.a) === key(p) && key(b.b) === key(q)) || (key(b.a) === key(q) && key(b.b) === key(p));
// 点 q 正好在木条中间（不是两头）：返回在几成的地方，不在上面是 0
export const at = (b, q) => { const dx = b.b[0] - b.a[0]; const dy = b.b[1] - b.a[1]; const ex = q[0] - b.a[0]; const ey = q[1] - b.a[1]; const d = dx * ex + dy * ey; const l2 = dx * dx + dy * dy; return dx * ey === dy * ex && d > 0 && d < l2 ? d / l2 : 0; };
// 和已经有的叠在同一段上（一样长的、长的盖住短的、错开半截的都算）：不让放，不然两块长板错开一叠就自己撑住了，不用搭三角形。绳子是软的，不管
export const over = (b, p, q, t) => { if (b.t === 'rope' || t === 'rope') return false; const c = { a: p, b: q }; const dx = q[0] - p[0]; const dy = q[1] - p[1]; if (dx * (b.b[1] - b.a[1]) !== dy * (b.b[0] - b.a[0])) return false; return same(b, p, q) || !!(at(b, p) || at(b, q) || at(c, b.a) || at(c, b.b)); };
// 关：{ g 沟多宽, dy 右岸比左岸高几格, deep 水面在下面几格, pin 金钉子, rock 河里的石头 [x, 顶有多高], pole 岸上的高柱子 [x, 顶有多高] }
export const canPut = (L, p) => { const [x, y] = p; if (L.pin.some((q) => key(q) === key(p))) return true; if (x < 0 || x > L.g || y > (L.top ?? 3) || y <= -L.deep) return false; if (x === 0) return y > 0; if (x === L.g) return y > L.dy; return !L.rock.some((r) => abs(x - r[0]) < 1 && y < r[1]); };
export const fits = (L, t, a, b) => { const l = len(a, b); const dx = abs(a[0] - b[0]); const dy = abs(a[1] - b[1]); return l > 0 && l <= T[t].max && canPut(L, b) && (t !== 'road' || dy <= dx / 2 + 0.01 || (dx === 1 && dy === 1)); };
export const dec = (s) => (s ? s.split(' ').map((q) => { const [t, ...n] = q.split(','); const v = n.map(Number); return { t: KINDS[+t], a: [v[0], v[1]], b: [v[2], v[3]] }; }) : []);
export const enc = (l) => l.map((b) => [KINDS.indexOf(b.t), ...b.a, ...b.b].join()).join(' ');

export function makeSim(L, beams) {
  const N = new Map(); const pins = new Set(L.pin.map(key));
  const node = (p) => { const k = key(p); if (!N.has(k)) N.set(k, { x: p[0], y: p[1], px: p[0], py: p[1], m: 0.05, w: 0, fix: pins.has(k) }); return N.get(k); };
  const B = beams.map((src) => { const a = node(src.a); const c = node(src.b); const l = len(src.a, src.b); const t = T[src.t]; a.m += (t.m * l) / 2; c.m += (t.m * l) / 2; return { a, c, l, t: src.t, lim: t.lim, f: 0, bend: 0, pk: 0, cut: 0, src }; });
  // 12-27：钉在别的木条中间也算钉牢（孩子把木棍顶在两格长的路板正中间，以前一开车就掉）。路板、木棍是直的一整根，中间不会折；绳子中间有钉子就分成几段
  for (const q of L.pin) if (B.some((b) => at(b.src, q))) node(q);
  for (const b of B) { const l = []; for (const [k, n] of N) { const u = at(b.src, k.split(',').map(Number)); if (u) l.push({ n, u }); } if (!l.length) continue; l.sort((p, q) => p.u - q.u); if (b.t !== 'rope') { b.mid = l; continue; } b.ks = [b.a, ...l.map((q) => q.n), b.c]; const us = [0, ...l.map((q) => q.u), 1]; b.ls = us.slice(1).map((u, i) => (u - us[i]) * b.l); }
  const nodes = [...N.values()]; for (const n of nodes) n.w = n.fix ? 0 : 1 / n.m; const roads = B.filter((b) => b.t === 'road');
  const W = [-2.1, -1.1].map((x) => ({ x, y: 0.4, px: x, py: 0.4, w: 1 / MASS[L.car], ox: 0, oy: 0, on: 0, car: 1 })); const all = [...nodes, ...W];
  const S = { N, B, W, t: 0, over: '', cuts: [], first: null, far: -9, idle: 0 }; const { g, dy } = L;
  const link = (a, c, l, al, only) => {
    const dx = c.x - a.x; const ey = c.y - a.y; const d = sqrt(dx * dx + ey * ey) || 1e-6; const C = d - l; if (only && C < 0) return 0; const w = a.w + c.w; if (!w) return 0;
    const lam = -C / (w + al / (h * h)); const ux = dx / d; const uy = ey / d; a.x -= a.w * lam * ux; a.y -= a.w * lam * uy; c.x += c.w * lam * ux; c.y += c.w * lam * uy; return -lam / (h * h);
  };
  const bolt = (n, a, c, u) => { // 把 n 钉在 a、c 之间，返回这颗钉子吃多大力
    const v = 1 - u; const w = n.w + a.w * v * v + c.w * u * u; if (!w) return 0; const k = 1 / (w + 2e-5 / (h * h)); const lx = (a.x * v + c.x * u - n.x) * k; const ly = (a.y * v + c.y * u - n.y) * k;
    n.x += n.w * lx; n.y += n.w * ly; a.x -= a.w * v * lx; a.y -= a.w * v * ly; c.x -= c.w * u * lx; c.y -= c.w * u * ly; return sqrt(lx * lx + ly * ly) / (h * h);
  };
  const pull = (b) => { if (!b.ks) return link(b.a, b.c, b.l, 2e-5, b.t === 'rope'); let f = 0; for (let i = 0; i < b.ls.length; i++) f = max(f, link(b.ks[i], b.ks[i + 1], b.ls[i], 2e-5, true)); return f; };
  S.step = () => { // 1/60 秒
    if (S.over) return; S.t += 1 / 60;
    for (let s = 0; s < SUB; s++) {
      for (const n of all) {
        if (!n.w) continue; let vx = (n.x - n.px) / h; let vy = (n.y - n.py) / h; if (!n.car) { vx *= 0.9985; vy *= 0.9985; } else if (n.on && S.t > 0.9) { const sp = vx * n.ox + vy * n.oy; const a = max(-9, min(9, (1.9 - sp) * 14)); vx += n.ox * a * h; vy += n.oy * a * h; }
        vy -= G * h; n.px = n.x; n.py = n.y; n.x += vx * h; n.y += vy * h;
      }
      for (const b of B) { if (b.cut) continue; const f = pull(b); b.f += (f - b.f) * 0.03; if (b.mid) { let m = 0; for (const j of b.mid) m = max(m, bolt(j.n, b.a, b.c, j.u)); b.bend += (m - b.bend) * 0.03; } const q = max(abs(b.f), b.bend); if (q > b.pk) b.pk = q; if (S.t > 0.25 && q > b.lim) { b.cut = S.t; S.first ||= b; S.cuts.push(b); } }
      link(W[0], W[1], 1, 0);
      for (const w of W) {
        w.on = 0; const gy = w.x <= 0 ? 0 : w.x >= g ? dy : null; const rr = R + 0.1;
        if (gy !== null && w.y < gy + rr && w.y > gy - 0.3) { w.y = gy + rr; w.on = 1; w.ox = 1; w.oy = 0; }
        else for (const [ex, sx, ey] of [[0, 1, 0], [g, -1, dy]]) { const o = (w.x - ex) * sx; if (w.y < ey + R * 0.5 && w.y > -L.deep && o < R * 0.8 && o > -0.6) w.x = ex + sx * R * 0.8; }
        for (const b of roads) {
          if (b.cut) continue; let { a, c } = b; if (a.x > c.x) [a, c] = [c, a]; const dx = c.x - a.x; const ey = c.y - a.y; const l2 = dx * dx + ey * ey; const u = max(0, min(1, ((w.x - a.x) * dx + (w.y - a.y) * ey) / l2));
          let nx = w.x - (a.x + dx * u); let ny = w.y - (a.y + ey * u); const d = sqrt(nx * nx + ny * ny); if (d >= rr || ny < 0 || d < 1e-6) continue; nx /= d; ny /= d;
          const lam = (rr - d) / (w.w + a.w * (1 - u) ** 2 + c.w * u * u); w.x += w.w * lam * nx; w.y += w.w * lam * ny; a.x -= a.w * (1 - u) * lam * nx; a.y -= a.w * (1 - u) * lam * ny; c.x -= c.w * u * lam * nx; c.y -= c.w * u * lam * ny; const il = 1 / sqrt(l2); w.on = 1; w.ox = dx * il; w.oy = ey * il;
        }
      }
    }
    if (W[1].x > S.far + 0.04) { S.far = W[1].x; S.idle = 0; } else S.idle += 1 / 60;
    if (W[0].x > g + 0.9) S.over = 'win'; else if (min(W[0].y, W[1].y) < -L.deep) S.over = 'fall'; else if (S.t > 20 || S.idle > 2.6) S.over = 'stuck';
  };
  return S;
}
// 从头算到尾（出关、自测用）：over 怎么结束的，peak 最吃力的一根用了几成力气
export function trial(L, beams) { const S = makeSim(L, beams); while (!S.over && !S.cuts.length) S.step(); return { over: S.cuts.length ? 'cut' : S.over, peak: max(0, ...S.B.map((b) => b.pk / b.lim)), t: S.t }; }
// 讲解用：车从头开到尾，每一根最吃力的时候是被压（-1）还是被拉（1），基本不吃力的是 0
export function feel(L, beams) { const S = makeSim(L, beams); const m = S.B.map(() => 0); while (!S.over) { S.step(); S.B.forEach((b, i) => { if (S.t > 0.4 && abs(b.f) > abs(m[i])) m[i] = b.f; }); } return m.map((f, i) => (abs(f) < S.B[i].lim * 0.08 ? 0 : f > 0 ? 1 : -1)); }
