// 推箱子出关卡（12-25）：随机屋子 → 从「箱子都在圈上」倒着拉，挑推得最多的摆法，再正着解一遍确认能过 → 写进 public/js/play/box-lv.js
// node scripts/gen-box.mjs          改了规则才需要重跑；同样的种子出来的关一样
import fs from 'node:fs';
const D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// 一关想要：宽、高、箱子数、最少推几下、最多推几下
const PLAN = [[6, 6, 1, 3, 6], [6, 6, 1, 6, 9], [6, 7, 2, 4, 8], [6, 7, 2, 6, 11], [7, 7, 2, 8, 14], [7, 7, 2, 10, 16], [7, 7, 2, 13, 19], [7, 8, 2, 15, 22], [7, 8, 3, 9, 15], [7, 8, 3, 12, 18], [7, 8, 3, 14, 21], [7, 8, 3, 16, 24], [8, 8, 3, 17, 26], [8, 8, 3, 19, 28], [8, 8, 3, 21, 30], [8, 8, 3, 23, 34], [8, 8, 3, 25, 38], [8, 9, 3, 26, 40], [7, 8, 4, 16, 24], [7, 8, 4, 19, 27], [7, 8, 4, 21, 30], [8, 8, 4, 22, 32], [8, 8, 4, 24, 34], [8, 8, 4, 26, 38], [8, 8, 4, 28, 40], [8, 9, 4, 29, 42], [8, 9, 4, 31, 46], [8, 9, 4, 33, 50], [8, 9, 4, 35, 54], [8, 9, 4, 37, 60],
  // 12-26 加的 30 关：每 10 关从容易一点的重新往上爬，屋子换成高的、宽的、五个箱子的
  [8, 9, 3, 20, 30], [8, 9, 3, 23, 33], [8, 10, 3, 25, 36], [8, 10, 3, 27, 38], [8, 8, 4, 25, 36], [8, 8, 4, 28, 39], [8, 9, 4, 30, 42], [8, 9, 4, 32, 45], [8, 9, 4, 34, 48], [8, 9, 4, 36, 52],
  [8, 8, 5, 18, 28], [8, 8, 5, 20, 30], [8, 8, 5, 22, 32], [8, 8, 5, 24, 34], [8, 8, 5, 26, 36], [8, 9, 4, 33, 46], [8, 9, 4, 35, 48], [8, 9, 4, 37, 52], [8, 9, 4, 38, 54], [8, 9, 4, 39, 56],
  [8, 10, 3, 30, 42], [8, 10, 3, 32, 45], [8, 10, 3, 34, 48], [8, 8, 5, 25, 36], [8, 8, 5, 27, 38], [8, 8, 5, 29, 40], [8, 9, 4, 38, 56], [8, 9, 4, 40, 58], [8, 9, 4, 41, 60], [8, 9, 4, 42, 62]];
function room(w, h, R) { const g = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (x === 0 || y === 0 || x === w - 1 || y === h - 1 ? 1 : 0))); const n = Math.floor((w - 2) * (h - 2) * (0.14 + R() * 0.16)); for (let i = 0; i < n; i++) g[1 + Math.floor(R() * (h - 2))][1 + Math.floor(R() * (w - 2))] = 1; return g; }
const flood = (g, boxes, from, w) => { const s = new Uint8Array(g.length * w); const q = [from]; s[from] = 1; let m = from; while (q.length) { const c = q.pop(); if (c < m) m = c; for (const [a, b] of D4) { const n = c + a + b * w; if (!s[n] && !g[(n / w) | 0][n % w] && !boxes.includes(n)) { s[n] = 1; q.push(n); } } } return [s, m]; };
// 倒着拉：从终点往回走，返回离得最远、又落在要求范围里的摆法
function pull(g, w, goals, lo, hi) {
  let cur = new Map(); const seen = new Set(); const free = []; for (let y = 0; y < g.length; y++) for (let x = 0; x < w; x++) if (!g[y][x]) free.push(y * w + x);
  for (const f of free) if (!goals.includes(f)) { const [, m] = flood(g, goals, f, w); const k = goals.join() + '|' + m; if (!seen.has(k)) { seen.add(k); cur.set(k, [goals.slice(), m]); } }
  let best = null;
  for (let d = 1; d <= hi && cur.size; d++) { const nx = new Map(); for (const [bs, m] of cur.values()) { const [s] = flood(g, bs, m, w); for (let i = 0; i < bs.length; i++) for (const [a, b] of D4) { const o = a + b * w; const p = bs[i] + o; const p2 = p + o; if (!s[p] || g[(p2 / w) | 0]?.[p2 % w] !== 0 || bs.includes(p2)) continue; const nb = bs.slice(); nb[i] = p; nb.sort((x, y) => x - y); const [, m2] = flood(g, nb, p2, w); const k = nb.join() + '|' + m2; if (seen.has(k)) continue; seen.add(k); nx.set(k, [nb, p2]); } } if (seen.size > 260000) return null; cur = nx; if (d >= lo && cur.size) for (const v of cur.values()) if (!v[0].some((x) => goals.includes(x))) best = [d, v]; }
  return best;
}
// 正着解：最少推几下
export function solve(rows, cap = 400000) {
  const w = Math.max(...rows.map((r) => r.length)); const g = rows.map((r) => Array.from({ length: w }, (_, x) => (r[x] === '#' || r[x] == null ? 1 : 0))); const goals = []; let bs = []; let me = 0; rows.forEach((r, y) => [...r].forEach((c, x) => { const i = y * w + x; if ('.*+'.includes(c)) goals.push(i); if ('$*'.includes(c)) bs.push(i); if ('@+'.includes(c)) me = i; }));
  let cur = [[bs.sort((a, b) => a - b), me]]; const seen = new Set(); const ok = (b) => b.every((x) => goals.includes(x)); if (ok(bs)) return 0;
  const dead = (i) => { const W = (n) => g[(n / w) | 0][n % w]; return !goals.includes(i) && (W(i - 1) || W(i + 1)) && (W(i - w) || W(i + w)); };
  for (let d = 1; cur.length; d++) { const nx = []; for (const [b, m] of cur) { const [s] = flood(g, b, m, w); for (let i = 0; i < b.length; i++) for (const [a, c] of D4) { const o = a + c * w; const to = b[i] + o; if (!s[b[i] - o] || g[(to / w) | 0][to % w] || b.includes(to) || dead(to)) continue; const nb = b.slice(); const p = nb[i]; nb[i] = to; nb.sort((x, y) => x - y); if (ok(nb)) return d; const [, m2] = flood(g, nb, p, w); const k = nb.join() + '|' + m2; if (!seen.has(k)) { seen.add(k); nx.push([nb, p]); } } } if (seen.size > cap) return -1; cur = nx; }
  return -1;
}
if (process.argv[1]?.endsWith('gen-box.mjs')) {
  // 已经有的关不重算（孩子的进度跟着关号走，旧关不能换）；要全部重来就加 --all。ONLY=31-40 只算这几关，打印出来
  const old = process.argv.includes('--all') ? { LV: [], PAR: [] } : await import('../public/js/play/box-lv.js'); const out = old.LV.slice(); const par = old.PAR.slice(); const [a0, b0] = (process.env.ONLY || '').split('-').map(Number);
  for (const [li, [w, h, n, lo, hi]] of PLAN.entries()) {
    if (a0 ? li + 1 < a0 || li + 1 > b0 : li < old.LV.length) continue;
    for (let t = 0; ; t++) {
      const R = rng(li * 9973 + t + 1); const g = room(w, h, R); const free = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!g[y][x]) free.push(y * w + x); if (free.length < n * 3 + 6) continue; if (flood(g, [], free[0], w)[0].reduce((a, b) => a + b, 0) !== free.length) continue;
      const base = free[Math.floor(R() * free.length)]; const goals = free.slice().sort((a, b) => Math.hypot(a % w - base % w, ((a / w) | 0) - ((base / w) | 0)) - Math.hypot(b % w - base % w, ((b / w) | 0) - ((base / w) | 0))).slice(0, n).sort((a, b) => a - b);
      const r = pull(g, w, goals, lo, hi); if (!r) continue; const [, [bs, me]] = r; const rows = g.map((l, y) => l.map((v, x) => { const i = y * w + x; const G = goals.includes(i); return v ? '#' : bs.includes(i) ? (G ? '*' : '$') : i === me ? (G ? '+' : '@') : G ? '.' : ' '; }).join('')); const s = solve(rows); if (s < lo) continue; if (a0) { console.log(JSON.stringify([li + 1, rows.join('/'), s])); break; } out.push(rows.join('/')); par.push(s); break;
    }
  }
  if (!a0) fs.writeFileSync(new URL('../public/js/play/box-lv.js', import.meta.url), `// 推箱子的关（node scripts/gen-box.mjs 自动写，不要手改）：# 墙、$ 箱子、. 圈、* 箱子在圈上、@ 人、+ 人站在圈上；PAR 最少推几下\nexport const LV = [\n${out.map((l) => `  '${l}',`).join('\n')}\n];\nexport const PAR = [${par.join(', ')}];\n`); console.log(`${out.length} 关，最少推 ${par.join(' ')}`);
}
