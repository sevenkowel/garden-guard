// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 五子棋的规则和电脑（12-25，纯计算）：13 × 13，1 黑先走、2 白；给每个空点打分（自己能连成什么、不下对方能连成什么）
export const N = 13; const D = [[1, 0], [0, 1], [1, 1], [1, -1]]; const inn = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
// 刚下在 (x, y) 的这颗连成五个了吗：连成了返回这五颗
export function five(b, x, y) { const v = b[y * N + x]; for (const [a, c] of D) { const l = [[x, y]]; for (const s of [1, -1]) for (let k = 1; k < 5; k++) { const X = x + a * k * s; const Y = y + c * k * s; if (!inn(X, Y) || b[Y * N + X] !== v) break; l.push([X, Y]); } if (l.length >= 5) return l; } return null; }
// 一条线上能连多长、两头堵没堵（中间空一格的也算）
const LINE = { 5: [100000, 100000, 100000], 4: [0, 1200, 12000], 3: [0, 110, 1000], 2: [0, 16, 90], 1: [0, 2, 8] };
function dirScore(b, x, y, a, c, v) { let n = 1; let open = 0; let gap = 0; for (const s of [1, -1]) { let k = 1; while (k < 5 && inn(x + a * k * s, y + c * k * s) && b[(y + c * k * s) * N + x + a * k * s] === v) { n++; k++; } const X = x + a * k * s; const Y = y + c * k * s; if (inn(X, Y) && !b[Y * N + X]) { open++; let g = 0; let q = k + 1; while (q < k + 4 && inn(x + a * q * s, y + c * q * s) && b[(y + c * q * s) * N + x + a * q * s] === v) { g++; q++; } gap = Math.max(gap, g); } } if (n >= 5) return LINE[5][0]; const base = LINE[n][open]; const m = Math.min(4, n + gap); return gap ? Math.max(base, m >= 4 ? 1150 : LINE[m][open] * 0.8) : base; }
export function spot(b, x, y, v) { let s = 0; let four = 0; let three = 0; for (const [a, c] of D) { const q = dirScore(b, x, y, a, c, v); s += q; if (q >= 1100) four++; else if (q >= 700) three++; } if (four >= 2 || (four && three)) s += 9000; else if (three >= 2) s += 5000; return s; }
export function cands(b) { const out = []; let any = false; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (b[y * N + x]) { any = true; continue; } let near = false; for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) if (inn(x + dx, y + dy) && b[(y + dy) * N + x + dx]) { near = true; break; } if (near) out.push([x, y]); } return any ? out : [[(N - 1) / 2, (N - 1) / 2]]; }
// 五档：def 防得多认真、miss 看漏的机会、noise 随手下的成分；vcf 会不会算「一直冲四，最后赢」（往后算几步）
export const LEVEL = [{ def: 0.15, miss: 0.5, noise: 150 }, { def: 0.55, miss: 0.16, noise: 40 }, { def: 0.85, miss: 0.04, noise: 14 }, { def: 0.95, miss: 0, noise: 4 }, { def: 0.95, miss: 0, noise: 2, vcf: 7 }];
// v 下在哪儿能立刻连成五个
const wins = (b, v) => cands(b).filter(([x, y]) => D.some(([a, c]) => dirScore(b, x, y, a, c, v) >= 90000));
// 一直冲四能不能赢：能就给出第一步
let left = 0; // 最多想几步，手机慢，不能卡住
export function vcf(b, v, n) {
  if (left-- <= 0) return null; const w = wins(b, v); if (w.length) return w[0]; if (!n || wins(b, 3 - v).length) return null;
  for (const [x, y] of cands(b)) { if (!D.some(([a, c]) => dirScore(b, x, y, a, c, v) >= 1100)) continue; b[y * N + x] = v; const t = wins(b, v); let ok = t.length > 1; if (t.length === 1) { const [p, q] = t[0]; b[q * N + p] = 3 - v; ok = !!vcf(b, v, n - 1); b[q * N + p] = 0; } b[y * N + x] = 0; if (ok) return [x, y]; }
  return null;
}
export function best(b, v, lv, rnd = Math.random) {
  const L = LEVEL[lv - 1]; const o = 3 - v; const l = cands(b).map(([x, y]) => { const me = spot(b, x, y, v); let he = spot(b, x, y, o); if (he >= 900 && he < 90000 && rnd() < L.miss) he = 0; if (he >= 90000 && rnd() < L.miss * 0.6) he = 0; const mid = 6 - Math.max(Math.abs(x - 6), Math.abs(y - 6)); return { x, y, me, s: (me >= 90000 ? 1e7 : 0) + me * 1.05 + he * L.def + mid + rnd() * L.noise }; }).sort((p, q) => q.s - p.s);
  if (!L.vcf || l[0].me >= 90000) return l[0]; if (!wins(b, o).length) { left = 90; const w = vcf(b, v, L.vcf); if (w) return { x: w[0], y: w[1], me: 1000 }; }
  // 挑一步：下完以后对方不能一直冲四赢我
  for (const c of l.slice(0, 7)) { b[c.y * N + c.x] = v; left = 14; const bad = vcf(b, o, 4); b[c.y * N + c.x] = 0; if (!bad) return c; }
  return l[0];
}
