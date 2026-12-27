// ⚠️ 自动生成：从 public/js 复制过来，不要在这里改。改 public/js 里的原文件，再运行 scripts/sync-core.sh
// 斗兽棋的规则和电脑（只算数）。7 × 9 格，正数是孩子（下面）、负数是对手；大小 1 鼠 2 猫 3 狗 4 狼 5 豹 6 虎 7 狮 8 象
export const JW = 7; export const JH = 9; const Z = 63; const { abs, sign, random, max, min } = Math;
export const water = (i) => { const x = i % 7; const y = (i - x) / 7; return y >= 3 && y <= 5 && x !== 0 && x !== 3 && x !== 6; };
export const DEN = [59, 3]; export const TRAP = [[58, 60, 52], [2, 4, 10]]; // [孩子的, 对手的]
export function start() { const b = new Array(Z).fill(0); for (const [i, v] of [[0, 7], [6, 6], [8, 3], [12, 2], [14, 1], [16, 5], [18, 4], [20, 8]]) { b[i] = -v; b[62 - i] = v; } return b; }
const D = [-7, 1, 7, -1]; const step = (i, d) => { const x = i % 7; const j = i + D[d]; return j < 0 || j >= Z || (d === 1 && x === 6) || (d === 3 && x === 0) ? -1 : j; };
const TR = [new Set(TRAP[0]), new Set(TRAP[1])];
export function eats(b, i, j) { const a = b[i]; const v = b[j]; if (!v) return true; if (sign(a) === sign(v)) return false; const wi = water(i); const wj = water(j); if (wi !== wj) return false; if (wi) return true; if (TR[a > 0 ? 0 : 1].has(j)) return true; const p = abs(a); const q = abs(v); if (p === 1 && q === 8) return true; if (p === 8 && q === 1) return false; return p >= q; }
export function moves(b, s, only = -1) {
  const out = []; for (let i = 0; i < Z; i++) { const a = b[i]; if (!a || sign(a) !== s || (only >= 0 && only !== i)) continue; const p = abs(a); for (let d = 0; d < 4; d++) { let j = step(i, d); if (j < 0 || j === DEN[s > 0 ? 0 : 1]) continue; if (water(j)) { if (p === 6 || p === 7) { let ok = true; while (water(j)) { if (b[j]) { ok = false; break; } j = step(j, d); } if (!ok) continue; } else if (p !== 1) continue; } if (eats(b, i, j)) out.push([i, j]); } } return out;
}
export const winner = (b) => (b[DEN[1]] > 0 ? 1 : b[DEN[0]] < 0 ? -1 : !b.some((v) => v < 0) ? 1 : !b.some((v) => v > 0) ? -1 : 0);
const VAL = [0, 420, 220, 260, 330, 480, 820, 900, 860]; const dist = (i, g) => abs((i % 7) - (g % 7)) + abs(((i / 7) | 0) - ((g / 7) | 0));
export function evalB(b) { let s = 0; for (let i = 0; i < Z; i++) { const v = b[i]; if (!v) continue; const me = v > 0; const g = DEN[me ? 1 : 0]; const d = dist(i, g); const t = VAL[abs(v)] + (13 - d) * (abs(v) >= 5 ? 9 : 6) + (d <= 2 ? 40 : 0) - (TR[me ? 1 : 0].has(i) ? 30 : 0); s += me ? t : -t; } return s; }
const CONF = [{ d: 1, mis: 0.4 }, { d: 2, mis: 0.15 }, { d: 3, mis: 0 }, { d: 4, mis: 0 }, { d: 6, mis: 0 }]; const MS = 1100;
// 返回一个函数，每次给几毫秒；想好了返回 [从, 到]。ban：走了会第三次出现同一个局面的
export function thinker(b0, s, lv, ban = () => false) {
  const C = CONF[lv - 1]; const b = b0.slice(); let root = moves(b, s).map((m) => ({ m, v: 0 })); const ok = root.filter((r) => { const t = b[r.m[1]]; b[r.m[1]] = b[r.m[0]]; b[r.m[0]] = 0; const x = ban(b); b[r.m[0]] = b[r.m[1]]; b[r.m[1]] = t; return !x; }); if (ok.length) root = ok;
  let depth = 1; let k = 0; let spent = 0; let end = 0; let best = root[0]; let alpha = -1e9; const OUT = {};
  const nega = (c, d, a, z) => { const w = winner(b); if (w) return (w === c ? 1 : -1) * (90000 + d); if (d <= 0) return evalB(b) * c; if (Date.now() > end) throw OUT; const l = moves(b, c); if (!l.length) return -90000 - d; l.sort((p, q) => abs(b[q[1]]) - abs(b[p[1]]) || dist(p[1], DEN[c > 0 ? 1 : 0]) - dist(q[1], DEN[c > 0 ? 1 : 0])); for (const [i, j] of l) { const t = b[j]; b[j] = b[i]; b[i] = 0; let v; try { v = -nega(-c, d - 1, -z, -a); } finally { b[i] = b[j]; b[j] = t; } if (v > a) a = v; if (a >= z) break; } return a; };
  return (ms) => {
    if (!root.length) return []; const t0 = Date.now(); const stop = t0 + ms;
    while (Date.now() < stop) { const r = root[k]; const [i, j] = r.m; const t = b[j]; b[j] = b[i]; b[i] = 0; end = Date.now() + max(40, MS - spent); try { r.v = -nega(-s, depth - 1, -1e9, -alpha + (lv < 3 ? 60 : 8)) + random() * 4; } catch (e) { if (e !== OUT) throw e; b[i] = b[j]; b[j] = t; return best.m; } b[i] = b[j]; b[j] = t; alpha = max(alpha, r.v); if (++k >= root.length) { root.sort((p, q) => q.v - p.v); best = root[0]; k = 0; alpha = -1e9; if (++depth > C.d || best.v > 80000) { if (C.mis && random() < C.mis && best.v < 80000) best = root[min(root.length - 1, 1 + ((random() * 4) | 0))]; return best.m; } } if (spent + Date.now() - t0 > MS) return best.m; }
    spent += Date.now() - t0; return null;
  };
}
